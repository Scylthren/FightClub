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
from collections import Counter

from discord_chatlog_parser import message_sort_key, parse_chatlog

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_EXPORTS = os.path.join(HERE, "secretpartytalks")
DEFAULT_OUT = os.path.join(HERE, "..", "Frontend", "public", "data")
CONFIG_PATH = os.path.join(HERE, "prepare_config.json")

# Roughly what fits on one 260x380px leaf at the page font size.
PAGE_CHAR_BUDGET = 600
ENTRY_OVERHEAD = 40  # the "who" line costs about this many characters of space

URL_RE = re.compile(r"https?://\S+|www\.\S+")
MENTION_RE = re.compile(r"@([^\s@#]+(?:[^\n@#]*?)#\d{4})")
LEAK_RES = [
    re.compile(r"#\d{4}\b"),     # username#1234 tags
    re.compile(r"\b\d{17,20}\b"),  # Discord snowflake IDs
]


def load_config():
    if not os.path.exists(CONFIG_PATH):
        sys.exit(
            f"Missing {CONFIG_PATH}.\n"
            "Copy prepare_config.example.json to prepare_config.json and map each "
            "Discord author tag to a character name."
        )
    with open(CONFIG_PATH, encoding="utf-8") as f:
        cfg = json.load(f)
    cfg.setdefault("authors", {})
    cfg.setdefault("exclude_authors", [])
    cfg.setdefault("channels", {})
    return cfg


def channel_slug(path):
    """'Secret Party Talks - The Pit - secret-rp1 [7555...]' -> 'secret-rp1'"""
    base = os.path.splitext(os.path.basename(path))[0]
    base = re.sub(r"\s*\[\d+\]\s*$", "", base)  # drop the channel ID
    last = base.split(" - ")[-1]
    return re.sub(r"[^a-z0-9]+", "-", last.lower()).strip("-")


def title_from_slug(slug):
    return " ".join(w.capitalize() for w in slug.split("-"))


def clean_text(text, authors):
    def mention(m):
        return "@" + authors.get(m.group(1), "someone")

    text = MENTION_RE.sub(mention, text)
    text = URL_RE.sub("", text)
    text = re.sub(r"[ \t]+", " ", text)
    return text.strip()


def merge_runs(entries):
    """Join consecutive messages from the same speaker into one entry."""
    merged = []
    for e in entries:
        if merged and merged[-1]["who"] == e["who"]:
            merged[-1]["text"] += "\n" + e["text"]
        else:
            merged.append(dict(e))
    return merged


def split_long(text, limit):
    """Split text into chunks of at most `limit` chars on word boundaries."""
    chunks, current = [], ""
    for word in re.split(r"(\s+)", text):
        if len(current) + len(word) > limit and current.strip():
            chunks.append(current.strip())
            current = word.lstrip()
        else:
            current += word
    if current.strip():
        chunks.append(current.strip())
    return chunks


def paginate(entries):
    pages, page, used = [], [], 0
    limit = PAGE_CHAR_BUDGET - ENTRY_OVERHEAD
    for entry in entries:
        for chunk in split_long(entry["text"], limit):
            cost = len(chunk) + ENTRY_OVERHEAD
            if page and used + cost > PAGE_CHAR_BUDGET:
                pages.append(page)
                page, used = [], 0
            page.append({"who": entry["who"], "text": chunk})
            used += cost
    if page:
        pages.append(page)
    return pages


def check_for_leaks(out_dir):
    problems = []
    for path in glob.glob(os.path.join(out_dir, "*.json")):
        with open(path, encoding="utf-8") as f:
            content = f.read()
        for rx in LEAK_RES:
            for m in rx.finditer(content):
                problems.append(f"{os.path.basename(path)}: {m.group(0)!r}")
    return problems


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("exports", nargs="?", default=DEFAULT_EXPORTS)
    ap.add_argument("--out", default=DEFAULT_OUT)
    args = ap.parse_args()

    cfg = load_config()
    authors = cfg["authors"]
    excluded = set(cfg["exclude_authors"])
    wanted = cfg["channels"]  # optional {slug: display name}; empty = all

    files = sorted(glob.glob(os.path.join(args.exports, "*.html")))
    if not files:
        sys.exit(f"No .html files found in {args.exports}")

    os.makedirs(args.out, exist_ok=True)
    for old in glob.glob(os.path.join(args.out, "*.json")):
        os.remove(old)

    unknown = Counter()
    index = []

    for path in files:
        slug = channel_slug(path)
        if wanted and slug not in wanted:
            continue

        messages = sorted(parse_chatlog(path, tag_mentions=True), key=message_sort_key)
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
