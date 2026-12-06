"""Helpers shared by prepare_data.py (public site data) and find_rp.py (RP map).

Everything here is about anonymizing: mapping Discord authors to character
names, stripping tags/IDs/URLs, and checking written output for leaks.
"""

import glob
import json
import os
import re
import sys
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_EXPORTS = os.path.join(HERE, "secretpartytalks")
CONFIG_PATH = os.path.join(HERE, "prepare_config.json")

URL_RE = re.compile(r"https?://\S+|www\.\S+")
MENTION_RE = re.compile(r"@([^\s@#]+(?:[^\n@#]*?)#\d{4})")
LEAK_RES = [
    re.compile(r"#\d{4}\b"),     # username#1234 tags
    re.compile(r"\b\d{17,20}\b"),  # Discord snowflake IDs
]

DISCORD_EPOCH_MS = 1420070400000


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
    cfg.setdefault("exclude", [])
    return cfg


def save_config(cfg):
    with open(CONFIG_PATH, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
        f.write("\n")


def export_files(folder):
    files = sorted(glob.glob(os.path.join(folder, "*.html")))
    if not files:
        sys.exit(f"No .html files found in {folder}")
    return files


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


def snowflake_time(message_id):
    """Discord snowflakes encode their creation time; returns a UTC datetime."""
    ms = (int(message_id) >> 22) + DISCORD_EPOCH_MS
    return datetime.fromtimestamp(ms / 1000, tz=timezone.utc)


def exclusion_ranges(cfg, slug):
    """[(from_id, to_id), ...] (inclusive, ints) excluded for this channel."""
    return [
        (int(x["from_id"]), int(x["to_id"]))
        for x in cfg.get("exclude", [])
        if x.get("channel") == slug
    ]


def is_excluded(message_id, ranges):
    try:
        mid = int(message_id)
    except (TypeError, ValueError):
        return False
    return any(lo <= mid <= hi for lo, hi in ranges)


def check_for_leaks(out_dir):
    problems = []
    for path in glob.glob(os.path.join(out_dir, "*.json")):
        with open(path, encoding="utf-8") as f:
            content = f.read()
        for rx in LEAK_RES:
            for m in rx.finditer(content):
                problems.append(f"{os.path.basename(path)}: {m.group(0)!r}")
    return problems
