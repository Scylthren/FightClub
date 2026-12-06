"""
Map where the roleplay is: classify every scene of every channel.

    python find_rp.py --dry-run                 # scene + cost estimate, no API calls
    python find_rp.py                           # submit / resume the batch, write the report
    python find_rp.py --apply-exclusions all    # exclude every scene labelled real_life
    python find_rp.py --apply-exclusions secret-general-0412,secret-general-0413

Each channel is split into scenes (a new scene starts after a gap of more than
SCENE_GAP, or every SCENE_MAX_MESSAGES messages). Each scene's anonymized text
(character names only, no tags, IDs or URLs) is sent to Claude through the
Message Batches API and labelled:

    rp                in-character roleplay / story
    campaign_excerpt  write-up or recap of a game session
    planning          OOC planning of RP: ideas, "what if", scheduling
    ooc               ordinary chat, memes, dice rolls
    real_life         players talking about their own real lives

Outputs (gitignored, under Production/novel/):
    rp_map.json     every scene: channel, message-ID range, dates, label, ...
    rp_report.md    human-readable report, with a REAL-LIFE section to review
    find_rp_state.json  batch id + cached results, so reruns are free

Needs an Anthropic API key (ANTHROPIC_API_KEY) for everything except --dry-run.
"""

import argparse
import hashlib
import json
import os
import sys
import time
from datetime import timedelta

from discord_chatlog_parser import message_sort_key, parse_chatlog
from pipeline_common import (
    DEFAULT_EXPORTS,
    HERE,
    channel_slug,
    clean_text,
    exclusion_ranges,
    export_files,
    is_excluded,
    load_config,
    save_config,
    snowflake_time,
)

MODEL = "claude-haiku-5-5"
# Claude Haiku 5.5 list price per MTok (input, output); batches are billed at 50%.
PRICE_IN, PRICE_OUT, BATCH_DISCOUNT = 0.10, 0.50, 0.5
EST_OUTPUT_TOKENS = 400  # per scene, thinking included (rough)

SCENE_GAP = timedelta(hours=2)
SCENE_MAX_MESSAGES = 60
PROMPT_VERSION = "v1"  # bump when the prompt changes, to invalidate cached results

OUT_DIR = os.path.join(HERE, "novel")
STATE_PATH = os.path.join(OUT_DIR, "find_rp_state.json")
MAP_PATH = os.path.join(OUT_DIR, "rp_map.json")
REPORT_PATH = os.path.join(OUT_DIR, "rp_report.md")

LABELS = ["rp", "campaign_excerpt", "planning", "ooc", "real_life"]

SYSTEM_PROMPT = """You classify excerpts from a private Discord server where a group of friends \
roleplay (RP) together. Names in the excerpt are the players' character names.

The group has at least two storylines:
- modern: a present-day story (school, college, families, relationships), with characters such \
as Rayna/Reyna, Kharis, Nheela, Rurik, Uru, D.J.
- fantasy: a D&D-style campaign (knights, dragons, fey, magic, game sessions).

Label the excerpt with the ONE label that best describes most of it:
- "rp": in-character roleplay or story prose: characters acting, speaking, narrated scenes.
- "campaign_excerpt": a written-up recap or excerpt of a game session, or a character backstory.
- "planning": out-of-character discussion ABOUT the story: ideas, what-ifs, timelines, \
character facts, scheduling RP.
- "ooc": ordinary chat, jokes, memes, dice commands, reactions, unrelated to the story.
- "real_life": players talking about their OWN real lives: family, health, school, work, \
relationships, trauma, real events, real dreams. Use this even when only part of the excerpt \
is real-life personal disclosure, if that part is substantial (a paragraph or more).

Also report:
- storyline: "modern", "fantasy", or "none" (for ooc/real_life, usually "none").
- characters: names of characters who appear in-story (empty for ooc/real_life).
- real_life_detail: if any real-life personal disclosure appears (even if it is not the main \
label), a short neutral description of what kind (e.g. "family history", "health"); else "".
- confidence: "high", "medium" or "low".
- summary: one short sentence describing the excerpt."""

SCHEMA = {
    "type": "object",
    "properties": {
        "label": {"type": "string", "enum": LABELS},
        "storyline": {"type": "string", "enum": ["modern", "fantasy", "none"]},
        "characters": {"type": "array", "items": {"type": "string"}},
        "real_life_detail": {"type": "string"},
        "confidence": {"type": "string", "enum": ["high", "medium", "low"]},
        "summary": {"type": "string"},
    },
    "required": ["label", "storyline", "characters", "real_life_detail", "confidence", "summary"],
    "additionalProperties": False,
}


# ---------- scenes ----------

def build_scenes(exports, cfg):
    authors = cfg["authors"]
    excluded_authors = set(cfg["exclude_authors"])
    scenes = []
    for path in export_files(exports):
        slug = channel_slug(path)
        ranges = exclusion_ranges(cfg, slug)
        messages = sorted(parse_chatlog(path, tag_mentions=True), key=message_sort_key)
        current, last_time = [], None
        for m in messages:
            if m["author_tag"] in excluded_authors or not m.get("message_id"):
                continue
            text = clean_text(m["text"], authors)
            if not text:
                continue
            t = snowflake_time(m["message_id"])
            if current and (t - last_time > SCENE_GAP or len(current) >= SCENE_MAX_MESSAGES):
                scenes.append(make_scene(slug, current, ranges))
                current = []
            current.append({
                "id": m["message_id"],
                "who": authors.get(m["author_tag"], "Unknown"),
                "text": text,
                "time": t,
            })
            last_time = t
        if current:
            scenes.append(make_scene(slug, current, ranges))

    # number scenes per channel
    counters = {}
    for s in scenes:
        n = counters.get(s["channel"], 0)
        counters[s["channel"]] = n + 1
        s["key"] = f"{s['channel']}-{n:04d}"
    return scenes


def make_scene(slug, msgs, ranges):
    text = "\n".join(f"[{m['who']}] {m['text']}" for m in msgs)
    return {
        "channel": slug,
        "from_id": msgs[0]["id"],
        "to_id": msgs[-1]["id"],
        "start": msgs[0]["time"].isoformat(timespec="minutes"),
        "end": msgs[-1]["time"].isoformat(timespec="minutes"),
        "n_messages": len(msgs),
        "speakers": sorted({m["who"] for m in msgs}),
        "already_excluded": all(is_excluded(m["id"], ranges) for m in msgs),
        "text": text,
        "hash": hashlib.sha256((PROMPT_VERSION + text).encode()).hexdigest()[:16],
    }


def estimate(scenes):
    chars = sum(len(s["text"]) for s in scenes) + len(SYSTEM_PROMPT) * len(scenes)
    tokens_in = chars / 3.5
    tokens_out = EST_OUTPUT_TOKENS * len(scenes)
    cost = (tokens_in * PRICE_IN + tokens_out * PRICE_OUT) / 1e6 * BATCH_DISCOUNT
    return tokens_in, tokens_out, cost


# ---------- state ----------

def load_state():
    if os.path.exists(STATE_PATH):
        with open(STATE_PATH, encoding="utf-8") as f:
            return json.load(f)
    return {"batch_id": None, "pending": {}, "results": {}}


def save_state(state):
    with open(STATE_PATH, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=1)


# ---------- batch ----------

def request_for(scene):
    from anthropic.types.message_create_params import MessageCreateParamsNonStreaming
    from anthropic.types.messages.batch_create_params import Request

    return Request(
        custom_id=scene["key"],
        params=MessageCreateParamsNonStreaming(
            model=MODEL,
            max_tokens=4096,  # thinking counts toward this
            output_config={
                "effort": "low",
                "format": {"type": "json_schema", "schema": SCHEMA},
            },
            system=SYSTEM_PROMPT,
            messages=[{
                "role": "user",
                "content": f"Channel: #{scene['channel']}\n\n<excerpt>\n{scene['text']}\n</excerpt>",
            }],
        ),
    )


def run_batch(scenes, state):
    import anthropic

    client = anthropic.Anthropic()
    by_key = {s["key"]: s for s in scenes}

    if not state["batch_id"]:
        todo = [s for s in scenes if state["results"].get(s["key"], {}).get("hash") != s["hash"]]
        if not todo:
            print("All scenes already classified.")
            return
        batch = client.messages.batches.create(requests=[request_for(s) for s in todo])
        state["batch_id"] = batch.id
        state["pending"] = {s["key"]: s["hash"] for s in todo}
        save_state(state)
        print(f"Submitted batch {batch.id} with {len(todo)} scenes.")

    while True:
        batch = client.messages.batches.retrieve(state["batch_id"])
        if batch.processing_status == "ended":
            break
        c = batch.request_counts
        print(f"  {batch.processing_status}: {c.succeeded} done, {c.processing} processing")
        time.sleep(30)

    failed = []
    for r in client.messages.batches.results(state["batch_id"]):
        key = r.custom_id
        if r.result.type != "succeeded":
            failed.append((key, r.result.type))
            continue
        msg = r.result.message
        if msg.stop_reason == "refusal":
            failed.append((key, "refusal"))
            continue
        text = next((b.text for b in msg.content if b.type == "text"), "")
        try:
            data = json.loads(text)
        except json.JSONDecodeError:
            failed.append((key, f"bad json ({msg.stop_reason})"))
            continue
        data["hash"] = state["pending"].get(key, by_key.get(key, {}).get("hash"))
        state["results"][key] = data

    state["batch_id"] = None
    state["pending"] = {}
    save_state(state)
    if failed:
        print(f"{len(failed)} scenes failed; rerun to retry them:")
        for key, why in failed[:20]:
            print(f"  {key}: {why}")


# ---------- outputs ----------

def write_outputs(scenes, state):
    rows = []
    for s in scenes:
        r = state["results"].get(s["key"])
        if not r or r.get("hash") != s["hash"]:
            r = {"label": "unclassified"}
        rows.append({k: v for k, v in s.items() if k not in ("text", "hash")} | {
            k: v for k, v in r.items() if k != "hash"
        } | {"first_lines": s["text"][:300]})

    with open(MAP_PATH, "w", encoding="utf-8") as f:
        json.dump(rows, f, ensure_ascii=False, indent=1)

    lines = ["# RP map", "", f"Model: `{MODEL}`, prompt {PROMPT_VERSION}. "
             "Scene keys are what `--apply-exclusions` takes.", ""]

    real = [r for r in rows if r.get("label") == "real_life" or r.get("real_life_detail")]
    lines += ["## REAL-LIFE: review these", "",
              "Scenes labelled `real_life`, or with real-life detail inside another label. "
              "Exclude with `python find_rp.py --apply-exclusions <keys>` "
              "(or `all` for every scene labelled real_life).", ""]
    for r in real:
        mark = " (already excluded)" if r["already_excluded"] else ""
        lines.append(f"- **{r['key']}**{mark} [{r['label']}] {r['start'][:10]}, "
                     f"{r['n_messages']} msgs, {', '.join(r['speakers'])}: "
                     f"{r.get('real_life_detail') or ''}. {r.get('summary', '')}")
        lines.append(f"  > {r['first_lines'][:200].replace(chr(10), ' / ')}")
    lines.append("")

    lines += ["## Summary by channel", "",
              "| channel | scenes | " + " | ".join(LABELS) + " | modern | fantasy |",
              "|---|---|" + "---|" * (len(LABELS) + 2)]
    channels = list(dict.fromkeys(r["channel"] for r in rows))
    for ch in channels:
        rs = [r for r in rows if r["channel"] == ch]
        msgs = {lab: sum(r["n_messages"] for r in rs if r.get("label") == lab) for lab in LABELS}
        story = {st: sum(r["n_messages"] for r in rs
                         if r.get("label") in ("rp", "campaign_excerpt") and r.get("storyline") == st)
                 for st in ("modern", "fantasy")}
        lines.append(f"| {ch} | {len(rs)} | " + " | ".join(str(msgs[lab]) for lab in LABELS)
                     + f" | {story['modern']} | {story['fantasy']} |")
    lines += ["", "(counts are messages)", ""]

    lines += ["## RP scenes by channel", ""]
    for ch in channels:
        rp = [r for r in rows if r["channel"] == ch and r.get("label") in ("rp", "campaign_excerpt")]
        if not rp:
            continue
        lines += [f"### {ch} ({len(rp)} scenes)", ""]
        for r in rp:
            lines.append(f"- `{r['key']}` {r['start'][:10]} [{r['label']}/{r.get('storyline')}, "
                         f"{r.get('confidence')}] {', '.join(r.get('characters') or [])}: "
                         f"{r.get('summary', '')}")
        lines.append("")

    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"Wrote {MAP_PATH}\nWrote {REPORT_PATH}")
    print(f"{sum(r.get('label') == 'real_life' for r in rows)} scenes labelled real_life, "
          f"{len(real)} flagged for review.")


def apply_exclusions(scenes, state, keys_arg, cfg):
    by_key = {s["key"]: s for s in scenes}
    if keys_arg == "all":
        keys = [k for k, r in state["results"].items()
                if r.get("label") == "real_life" and k in by_key and r.get("hash") == by_key[k]["hash"]]
    else:
        keys = [k.strip() for k in keys_arg.split(",") if k.strip()]
        unknown = [k for k in keys if k not in by_key]
        if unknown:
            sys.exit(f"Unknown scene keys: {', '.join(unknown)}")

    existing = {(x["channel"], str(x["from_id"]), str(x["to_id"])) for x in cfg["exclude"]}
    added = 0
    for k in keys:
        s = by_key[k]
        entry = (s["channel"], s["from_id"], s["to_id"])
        if entry in existing:
            continue
        cfg["exclude"].append({"channel": s["channel"], "from_id": s["from_id"],
                               "to_id": s["to_id"], "reason": f"real-life ({k})"})
        existing.add(entry)
        added += 1
    save_config(cfg)
    print(f"Added {added} exclusion(s) to prepare_config.json "
          f"({len(cfg['exclude'])} total). Rerun prepare_data.py to rebuild the site data.")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("exports", nargs="?", default=DEFAULT_EXPORTS)
    ap.add_argument("--dry-run", action="store_true", help="estimate scenes and cost only")
    ap.add_argument("--apply-exclusions", metavar="KEYS",
                    help="comma-separated scene keys, or 'all' for every real_life scene")
    args = ap.parse_args()

    cfg = load_config()
    os.makedirs(OUT_DIR, exist_ok=True)
    scenes = build_scenes(args.exports, cfg)
    state = load_state()

    if args.apply_exclusions:
        apply_exclusions(scenes, state, args.apply_exclusions, cfg)
        return

    todo = [s for s in scenes if state["results"].get(s["key"], {}).get("hash") != s["hash"]]
    tin, tout, cost = estimate(todo)
    print(f"{len(scenes)} scenes across {len({s['channel'] for s in scenes})} channels; "
          f"{len(todo)} need classifying.")
    print(f"Estimate: ~{tin / 1e3:.0f}k input + ~{tout / 1e3:.0f}k output tokens "
          f"= ~${cost:.2f} with {MODEL} (batch pricing).")
    if args.dry_run:
        return

    if todo or state["batch_id"]:
        run_batch(scenes, state)
    write_outputs(scenes, state)


if __name__ == "__main__":
    main()
