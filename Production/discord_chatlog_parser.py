"""
Discord HTML chatlog parser (for DiscordChatExporter exports).

Usage:
    python discord_chatlog_parser.py "path/to/folder/with/html/files"

Requires:
    pip install beautifulsoup4 lxml

What it does:
    - Finds every .html file in the given folder
    - Parses each one (handles grouped/consecutive messages from the same author)
    - Tags each message with which file/channel it came from
    - Combines everything, sorts chronologically
    - Writes messages.json and messages.csv into that same folder

Notes specific to this format:
    - The visible on-screen name (e.g. "Noah") can be a shared nickname and
      is NOT a reliable way to tell people apart. Use `author_tag`
      (the real username#discriminator, pulled from the title attribute)
      or `user_id` instead.
"""

import json
import csv
import glob
import os
import sys
from collections import defaultdict
from datetime import datetime
from bs4 import BeautifulSoup


def channel_name_from_filename(path):
    return os.path.splitext(os.path.basename(path))[0]


def parse_chatlog(path, tag_mentions=False):
    """Parse one DiscordChatExporter HTML file into a list of message dicts.

    tag_mentions: replace each @mention with "@<author_tag>" (taken from the
    mention's title attribute) so callers can remap it, instead of the
    exported display name.
    """
    with open(path, "rb") as f:
        soup = BeautifulSoup(f, "lxml")

    messages = []

    for group in soup.select(".chatlog__message-group"):
        author_tag = group.select_one(".chatlog__author")
        user_id = author_tag.get("data-user-id") if author_tag else None
        real_tag = author_tag.get("title") if author_tag else "Unknown"
        display_name = author_tag.get_text(strip=True) if author_tag else "Unknown"

        for container in group.select(".chatlog__message-container"):
            msg_id = container.get("data-message-id")

            ts_tag = container.select_one(".chatlog__timestamp a")
            short_ts_tag = container.select_one(".chatlog__short-timestamp")
            if ts_tag:
                timestamp_str = ts_tag.get_text(strip=True)
            elif short_ts_tag:
                timestamp_str = short_ts_tag.get("title", short_ts_tag.get_text(strip=True))
            else:
                timestamp_str = None

            content_tag = container.select_one(".chatlog__content .chatlog__markdown-preserve")
            if not content_tag:
                continue

            if tag_mentions:
                for mention in content_tag.select(".chatlog__markdown-mention"):
                    if mention.get("title"):
                        mention.string = "@" + mention["title"]
            text = content_tag.get_text(separator=" ", strip=True)
            edited = bool(container.select_one(".chatlog__edited-timestamp"))
            reply_tag = container.select_one(".chatlog__reply-author")
            reply_to = reply_tag.get_text(strip=True) if reply_tag else None

            messages.append({
                "source_channel": channel_name_from_filename(path),
                "message_id": msg_id,
                "user_id": user_id,
                "author_tag": real_tag,
                "display_name": display_name,
                "timestamp_str": timestamp_str,
                "edited": edited,
                "reply_to": reply_to,
                "text": text,
            })

    return messages


# DiscordChatExporter's date format follows the exporting machine's locale.
TIMESTAMP_FORMATS = (
    "%m/%d/%Y %I:%M %p",
    "%m/%d/%Y %I:%M:%S %p",
    "%d/%m/%Y %H:%M",
    "%d-%b-%y %I:%M %p",
    "%Y-%m-%d %H:%M",
)


def parse_timestamp(ts_str):
    for fmt in TIMESTAMP_FORMATS:
        try:
            return datetime.strptime(ts_str, fmt)
        except (ValueError, TypeError):
            continue
    return None


def message_sort_key(m):
    """Discord message IDs are snowflakes that encode creation time, so they
    give a reliable chronological order even when a timestamp didn't parse."""
    try:
        return int(m["message_id"])
    except (TypeError, ValueError, KeyError):
        return 0


def main():
    if len(sys.argv) < 2:
        print("Usage: python discord_chatlog_parser.py <folder_with_html_files>")
        sys.exit(1)

    folder = sys.argv[1]
    html_files = sorted(glob.glob(os.path.join(folder, "*.html")))

    if not html_files:
        print(f"No .html files found in: {folder}")
        sys.exit(1)

    print(f"Found {len(html_files)} HTML file(s):")
    for p in html_files:
        size_mb = os.path.getsize(p) / (1024 * 1024)
        print(f"  {os.path.basename(p)}  ({size_mb:.1f} MB)")
    print()

    messages = []
    for p in html_files:
        file_messages = parse_chatlog(p)
        print(f"  parsed {len(file_messages)} messages from {os.path.basename(p)}")
        messages.extend(file_messages)

    for m in messages:
        m["dt"] = parse_timestamp(m["timestamp_str"])
    messages.sort(key=message_sort_key)
    unparsed = sum(1 for m in messages if m["dt"] is None)
    if unparsed:
        print(f"Warning: {unparsed} timestamps didn't match TIMESTAMP_FORMATS")

    print(f"\nTotal messages parsed: {len(messages)}")

    speakers = {}
    for m in messages:
        speakers.setdefault(m["author_tag"], m["display_name"])
    print("\nSpeakers found (author_tag -> display name):")
    for tag, name in speakers.items():
        print(f"  {tag}  ({name})")

    
    # out_json = os.path.join(folder, "messages.json")
    # with open(out_json, "w", encoding="utf-8") as f:
    #     json.dump(
    #         [{**m, "dt": m["dt"].isoformat() if m["dt"] else None} for m in messages],
    #         f, indent=2, ensure_ascii=False
    #     )

    # out_csv = os.path.join(folder, "messages.csv")
    # with open(out_csv, "w", newline="", encoding="utf-8") as f:
    #     writer = csv.writer(f)
    #     writer.writerow(["source_channel", "timestamp", "author_tag", "display_name",
    #                       "edited", "reply_to", "text"])
    #     for m in messages:
    #         writer.writerow([m["source_channel"], m["timestamp_str"], m["author_tag"],
    #                           m["display_name"], m["edited"], m["reply_to"], m["text"]])

    # print(f"\nWrote:\n  {out_json}\n  {out_csv}")
    


if __name__ == "__main__":
    main()
