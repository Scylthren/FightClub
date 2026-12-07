"""
Build the anonymized, paginated chronicle data the frontend reads.

    python prepare_data.py [export_folder] [--out ../Frontend/public/data]

Reads every DiscordChatExporter .html file in export_folder (default:
secretpartytalks/) and writes:

    <out>/index.json      [{ "id", "name", "pageCount" }]
    <out>/<id>.json       { "id", "name", "pages": [[{ "who", "text" }, ...], ...] }

The output is published on a PUBLIC GitHub Pages site, so it is anonymized:
  * every author is mapped to a character name via prepare_config.json
    (gitignored); unmapped authors become "Unknown" and are reported
  * Discord tags, user/message IDs and channel IDs are never written
  * URLs are stripped; @mentions become "@<character>" or "@someone"
  * message ranges listed under "exclude" in prepare_config.json (e.g.
    real-life passages found by find_rp.py) are dropped entirely
  * the written files are re-scanned for anything that looks like a Discord
    tag or snowflake ID, and the script fails if one is found

Copy prepare_config.example.json to prepare_config.json and fill it in.
"""

import argparse
import glob
import json
import os
import re
import sys
import textwrap
from collections import Counter

from discord_chatlog_parser import message_sort_key, parse_chatlog
from pipeline_common import (
    DEFAULT_EXPORTS,
    HERE,
    channel_slug,
    check_for_leaks,
    clean_text,
    exclusion_ranges,
    export_files,
    is_excluded,
    load_config,
    merge_runs,
    title_from_slug,
)

DEFAULT_OUT = os.path.join(HERE, "..", "Frontend", "public", "data")

# Page layout comes from the same file the frontend draws a page with: a
# composition-notebook page with a fixed number of ruled lines. Every wrapped
# line of text takes one rule (speakers' names go in the margin, so they cost
# nothing), so pagination counts lines rather than characters.
LAYOUT_PATH = os.path.join(HERE, "..", "Frontend", "src", "components", "pages", "leafLayout.json")
with open(LAYOUT_PATH, encoding="utf-8") as _f:
    LAYOUT = json.load(_f)

LINES_PER_PAGE = LAYOUT["linesPerPage"]
CHARS_PER_LINE = LAYOUT["charsPerLine"]
MIN_LINES = LAYOUT["minLines"]


def wrap_lines(text):
    """Estimate the visual lines `text` takes: [(segment_index, line, glue), ...].

    `glue` is what joins the line to the previous one of the same segment when
    the text is put back together: " " where the wrap fell on whitespace, ""
    where a long word had to be broken mid-word. Hyphens are never treated as
    break points, so "well-known" is never split into "well- known".
    """
    out = []
    for i, seg in enumerate(text.split("\n")):
        lines = textwrap.wrap(seg, CHARS_PER_LINE, break_long_words=True, break_on_hyphens=False)
        if not lines:
            out.append((i, "", ""))
            continue
        pos = 0
        for n, line in enumerate(lines):
            start = seg.find(line, pos)
            if n == 0:
                glue = ""
            elif start == pos:  # continues the same word with no whitespace between
                glue = ""
            else:
                glue = " "
            if start >= 0:
                pos = start + len(line)
            out.append((i, line, glue))
    return out


def join_lines(lines):
    """Inverse of wrap_lines for a slice: same segment -> its glue, new segment -> newline."""
    parts, prev = [], None
    for seg, line, glue in lines:
        if prev is not None:
            parts.append(glue if seg == prev else "\n")
        parts.append(line)
        prev = seg
    return "".join(parts).strip()


def paginate(entries):
    """Fill each page's ruled lines; long entries continue onto the next page."""
    pages, page, used = [], [], 0
    for entry in entries:
        lines = wrap_lines(entry["text"])
        while lines:
            free = LINES_PER_PAGE - used
            if page and free < min(MIN_LINES, len(lines)):
                pages.append(page)
                page, used = [], 0
                continue
            take, lines = lines[:free], lines[free:]
            text = join_lines(take)
            if text:
                page.append({"who": entry["who"], "text": text})
                used += len(take)
    if page:
        pages.append(page)
    return pages


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("exports", nargs="?", default=DEFAULT_EXPORTS)
    ap.add_argument("--out", default=DEFAULT_OUT)
    args = ap.parse_args()

    cfg = load_config()
    authors = cfg["authors"]
    excluded = set(cfg["exclude_authors"])
    wanted = cfg["channels"]  # optional {slug: display name}; empty = all

    files = export_files(args.exports)

    os.makedirs(args.out, exist_ok=True)
    for old in glob.glob(os.path.join(args.out, "*.json")):
        os.remove(old)

    unknown = Counter()
    index = []
    dropped = 0

    for path in files:
        slug = channel_slug(path)
        if wanted and slug not in wanted:
            continue

        messages = sorted(parse_chatlog(path, tag_mentions=True), key=message_sort_key)
        ranges = exclusion_ranges(cfg, slug)
        if ranges:
            before = len(messages)
            messages = [m for m in messages if not is_excluded(m["message_id"], ranges)]
            dropped += before - len(messages)
        if not messages:
            continue
        entries = []
        for m in messages:
            tag = m["author_tag"]
            if tag in excluded:
                continue
            who = authors.get(tag)
            if who is None:
                unknown[tag] += 1
                who = "Unknown"
            text = clean_text(m["text"], authors)
            if re.search(r"[A-Za-z]", text):
                entries.append({"who": who, "text": text})

        pages = paginate(merge_runs(entries))
        if not pages:
            continue

        name = wanted.get(slug) or title_from_slug(slug)
        with open(os.path.join(args.out, f"{slug}.json"), "w", encoding="utf-8") as f:
            json.dump({"id": slug, "name": name, "pages": pages}, f, ensure_ascii=False)
        index.append({"id": slug, "name": name, "pageCount": len(pages), "_order": message_sort_key(messages[0])})
        print(f"  {slug}: {len(entries)} messages -> {len(pages)} pages")

    # Channels in the order they started, unless the config lists an explicit order.
    if wanted:
        order = list(wanted)
        index.sort(key=lambda c: order.index(c["id"]))
    else:
        index.sort(key=lambda c: c["_order"])
    for c in index:
        del c["_order"]

    with open(os.path.join(args.out, "index.json"), "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, indent=2)

    if dropped:
        print(f"\nExcluded {dropped} messages listed under 'exclude' in prepare_config.json.")

    if unknown:
        print("\nAuthors not in prepare_config.json (shown as 'Unknown'):")
        for tag, n in unknown.most_common():
            print(f"  {n:6d}  {tag}")
        print("Add them to 'authors' (or 'exclude_authors' for bots).")

    leaks = check_for_leaks(args.out)
    if leaks:
        print("\nPossible Discord identifiers in output — NOT safe to publish:")
        for p in leaks[:50]:
            print("  " + p)
        sys.exit(1)

    print(f"\nWrote {len(index)} channels to {os.path.abspath(args.out)}")


if __name__ == "__main__":
    main()
