# FightClub — Project Timeline

A record of decisions made and work completed. Newest entries at the bottom of each section.

---

## 2026-12-06 — Codebase review & fix pass (`book-redesign`)

### 1. Review
A full sweep of the codebase found these problems, grouped by severity:

| Area | Problem found |
|---|---|
| Book flow | Clicking the cover did nothing: the reducer action names (`OPEN_TOC`, `OPEN_PAGE`) didn't match. There was no `/book/:id/:page` route. `FrontCover` ignored its `rotation` and `onClick` props. The URL and the reducer disagreed about what was open. There were two sets of prev/next buttons. |
| Rendering | The `Rogue Script` font name was a typo, the cover waited for the wrong font, and Crimson Pro was never loaded. The back cover intersected the page block. The spine used a grayscale `normalMap`. The book tilted wildly while you were reading it. Page text floated above the paper. |
| Performance | The marble texture did ~20M string-keyed cache lookups per cover on the main thread. GPU resources were never disposed. |
| Data & privacy | ~30 MB of raw Discord exports (other players' messages, tags, IDs) were committed. Nothing connected the data pipeline to the frontend, and there was no anonymization or pagination. |
| Infra | No lockfile. `gh-pages` was missing from dependencies. The three/drei/fiber versions were at risk of breaking each other. The Dockerfile used Ubuntu. Python deps weren't pinned. No ESLint. |
| Cleanup | Unused components, CSS and dependencies. |

The full plan is in `~/.claude/plans/take-a-look-through-stateful-badger.md`.

### 2. Decisions

| # | Question | Choice | Why |
|---|---|---|---|
| D1 | Apply the review fixes? | **Yes, all of them** | Approved as planned. |
| D2 | Desktop app or website? | **Stay a website** | An app is harder to share (installs, signing, updates, no phones) and doesn't make the data any more private. |
| D3 | Where to host? | **Public GitHub Pages** | Free, and easy to share with a link. |
| D4 | How to handle privacy on a public site? | **Anonymize, stay public** | Every author is mapped to a character name; Discord tags, IDs, URLs and mentions are stripped; the build fails if anything that looks like a Discord tag or ID remains. |
| D5 | Player consent to publish the RP | **Obtained** | — |
| D6 | Unmapped author (the repo owner) | **Mapped to "D.J"** | It was the only unknown author left. |
| D7 | Which channels appear in the book? | **All 16, for now** | Can be narrowed later via `"channels"` in `prepare_config.json`. |
| D8 | Green point light | **Changed to warm amber `#ffcf9a`** | The green was only a test. |
| D9 | Raw exports already in git history | **Removed from history and force-pushed** | Keeps other players' raw data out of the repo. |
| D10 | Commit `Frontend/public/data/`? | **No: gitignored; deploy with `--no-history`** | Avoids re-committing big JSON on every rerun and keeps the published data out of permanent history. |
| D11 | Workflow going forward | **One PR per plan step** | Keeps each review small and each step buildable on its own. |
| D12 | Repo visibility | **Made public** | GitHub Pages hosting. |
| D13 | PR #1 still exposed the raw exports publicly | **Deleted and recreated the repo** | Repo owners can't delete GitHub's hidden PR references (`refs/pull/*`). Recreating closed the exposure in minutes instead of waiting days for GitHub Support. |

### 3. Work completed

| Step | What was done |
|---|---|
| Book flow | Made the URL the single source of truth. Added the `/book/:channelId/:pageIndex?` route; invalid links redirect. The cover opens and closes on click, swinging around the spine hinge. One set of controls (prev / contents / close / next). Tilt is damped while reading. |
| Rendering | Fixed the font typo; the cover waits for Zeyada, the font it draws with. Loaded Crimson Pro. Moved the back cover out of the page block. Switched the spine to a `bumpMap`. Page HTML now sits on the top sheet. Warmer light. |
| Performance | Marble is computed once per seed at 512px with no cache to grow. Added `useDisposable` to free GPU resources. |
| Data pipeline | Added `Production/prepare_data.py`: anonymized, paginated per-channel JSON, plus a leak check. The author map moved to the gitignored `prepare_config.json`, with `prepare_config.example.json` as a template. The frontend loads each channel only when opened and falls back to sample data. Output: 16 channels, ~2.9 MB, no unknown authors. |
| Git hygiene | Gitignored the raw exports, intermediates, config and generated data. Rewrote the history of `main` and `book-redesign`; the PR #1 merge commit was rebuilt on the cleaned history. Force-pushed with lease. Ran gc on the local repo. |
| Infra | Added `package-lock.json`, ESLint (`npm run lint`), and `gh-pages` deploy with `--no-history`. The leak check runs before every build. `node:20-slim` image; `requirements.txt`. The compose file mounts the data output folder. |
| Cleanup | Removed `Navbar`, `Buttons`, `CoverText`, dead CSS, and the `react-markdown`, `react-modal` and `react-use` dependencies. |
| Delivery | Commit `94b13ee` on `book-redesign` went into `main` via PR #2, merged as `dac4133`. `TIMELINE.md` was added in the same PR. |
| Hosting | Enabled GitHub Pages from `gh-pages` and made the repo public. |
| Leak fix | Found that PR #1's hidden reference still served the raw `messages.json` publicly. Scanned every local branch, including the deployed `gh-pages` data, for raw files and Discord tags/IDs: all clean. Bundled a backup, deleted the repo, recreated it as public, and pushed only `main`, `book-redesign` and `gh-pages`. Confirmed the old commit no longer exists and the site and data return 200. The PR #1 and #2 pages were lost; all code and commits were kept. |

**Verified:** `npm run lint`, `npm run build` (including the leak check), and `prepare_data.py` on the real exports.

### 4. Still open
- [x] **Browser checks** (originally listed on PR #2), run against `main` in the next section.
  - [x] cover → contents → channel → prev/next updates the URL → refresh keeps the page → close returns to `#/`
  - [x] `#/book/nope/99` falls back to the contents
  - [x] Visuals: Zeyada label on the cover, no z-fighting on the back cover, cloth shading on the spine
- [x] Merge PR #2.
- [x] Remove the pre-rewrite commits from GitHub (done by recreating the repo, D13).
- [ ] Delete the backups in the Claude scratchpad; `repo-before-rewrite.bundle` and `worktree.tgz` still contain raw data.
- [ ] Later: narrow the channel list if wanted (D7).
- [x] Split the large three.js bundle: the notebook is lazy-loaded (PR #12).

---

## 2026-12-06 — Browser check, privacy cleanup & RP map (`privacy-and-rp-map`)

### 1. Browser check of `main` (Claude in Chrome, local dev server)
- **Passed:** Zeyada cover label; the cover opens to the contents; choosing a channel sets `#/book/<id>/0`; refreshing keeps the page; `#/book/nope/99` falls back to the contents; no console errors.
- **Failed:** the page HTML (`<Html distanceFactor={5}>`) renders ~1.8× larger than the paper, so text spills off the page *and covers the control buttons*: real clicks on prev/next/close hit the overlay (clicking "next" closed the book; "close" opened a channel). The inside of the opened cover shows the front label mirrored (`DoubleSide` material). The contents view has no URL of its own.
- Fixes are planned as Steps 1–2 of the plan (`~/.claude/plans/review-the-findings-create-snuggly-fiddle.md`).

### 2. Decisions

| # | Question | Choice | Why |
|---|---|---|---|
| D14 | Two reading modes | **Novel** (RP rewritten as prose, 3rd person past, rotating POV) in the 3D book + **Channels** (as written) in a flat 2D reader | The original intent; secret-general (3,000+ pages) is too long to flip through in 3D. |
| D15 | How to write the novel | **Offline Claude API batch script** (`novelize.py`, Claude Opus 5.5); the site only serves static JSON | ~$10–30 for the whole book; no API key ever ships to the site. |
| D16 | Where is the RP? | **Classify every scene** with `find_rp.py` (Claude Haiku 5.5, Batch API) | A heuristic scan showed RP outside secret-rp1–3 (secret-general, freshman-year, childhood-rp, short stories). |
| D17 | Players' real-life conversations on the public site | **Remove all of them** (every scene labelled `real_life`) | Consent covered the RP, not personal disclosures. |

### 3. Work completed

| Step | What was done |
|---|---|
| Pipeline refactor | Shared helpers moved to `Production/pipeline_common.py`; `prepare_data.py` output verified byte-identical before/after. |
| Exclusions | `prepare_data.py` drops message-ID ranges listed under `"exclude"` in the gitignored `prepare_config.json`. |
| RP map | `Production/find_rp.py`: 1,127 scenes across 16 channels, labelled rp / campaign_excerpt / planning / ooc / real_life with storyline + characters. Only anonymized text is sent. Estimated cost ~$0.17. Outputs (`Production/novel/rp_map.json`, `rp_report.md`) are gitignored. |
| Findings | RP: secret-rp1–3 (~7,200 messages, almost all the modern storyline), secret-general (~2,600), freshman-year, childhood-rp, some in recommended-rp-ideas/short-stories/random. The fantasy campaign is small (~400 messages). |
| Privacy cleanup | First removed the known family-history passage (114 messages), then all 91 real-life scenes (4,233 messages, almost all in secret-general: 3,571 → 3,004 pages). Spot-checked that every excluded scene is gone from the built data; redeployed with `--no-history` and confirmed the live JSON updated. |
| Setup | `anthropic` added to `requirements.txt`; local `Production/.venv` (gitignored). |

### 4. Still open
- [x] **Real first names in message text**: the owner reviewed the list and decided the names can stay (D18).
- [ ] 58 more scenes mention some real-life detail inside other labels (mostly ooc/planning); not removed. Review if wanted.
- [x] Plan Steps 1–3: book overlay/controls fix, cover endpaper + contents route, reading modes (see the next section).
- [ ] Plan Steps 4–5: `novelize.py` and polish (on hold until the owner confirms the site is done).
- [x] Revoke the API key that was pasted into a chat session (the owner revoked it and created a new one).

---

## 2026-12-06 → 2026-12-10: Book rebuild, reading modes, phones (PRs #3–#15)

Each plan step went in as its own PR. A read-only Sonnet tester reviewed each PR from #11 on, and its findings were fixed on the same PR before merge. The site was redeployed after every merge.

### 1. Decisions

| # | Question | Choice | Why |
|---|---|---|---|
| D18 | Players' first names in message text | **Keep them** | The owner reviewed the list; the names are fine to show. |
| D19 | Novel pipeline timing | **On hold** until the site works and the owner confirms | Get the reading experience right first. |
| D20 | Book layout | **Two-page spread**; a red **bookmark** ribbon at the top opens the contents; ‹ › in the bottom page corners, ✕ top right | Reads like a real book; small, unobtrusive controls. |
| D21 | Page turns | **Curling** sheet that bends from the corner (not a stiff flip) | The owner's choice (an accidental "stiff flip" pick was corrected). |
| D22 | Page rendering | Page text drawn into **canvas textures** on the 3D pages instead of HTML overlays | HTML sits on top of WebGL, so a turning page could never pass over it. |
| D23 | Page look | **Composition notebook**: ruled lines, red margin, neat blue handwriting (Patrick Hand), names in the margin | Matches the marbled covers. |
| D24 | Entry point | **Landing page** with two choices: the notebook (channels page by page in 3D; the novel later) and **Channels**, a flat scrolling reader | Long channels need a fast way to read; the novel will move into the notebook when it exists. |
| D25 | Phones | Portrait screens read **one page at a time** with a bottom bar, swipe and tap | A whole spread is too small on a phone held upright. |

### 2. Work completed

| PR | What was done |
|---|---|
| #3, #4 | Page HTML sized from the page geometry; the controls became clickable (#3 merged into the wrong base, so it was re-landed to `main` as #4). |
| #5 | Endpaper inside the open cover (no mirrored label); `#/contents` route; gentler tilt. |
| #6 | More padding, readable page counts; `leafLayout.json` shared by the frontend and `prepare_data.py` pagination. |
| #7 | Two-page spread drawn into canvas textures (LRU cache), corner controls, bookmark ribbon, contents clicks by UV, hidden text for screen readers. |
| #8 | Opening slides the spine to the centre of the screen and zooms in to fit the spread below the header; the covers and page blocks move as one book. |
| #9 | Curling page turn: a 40×12 sheet rebuilt every frame, walking out from the spine so the paper never stretches; browser back and forward turn too. |
| #10 | Composition-notebook paper: ruled lines, margin, handwriting, names in the margin; pagination fills ruled lines. |
| #11 | Tester fixes: hyphen splits, keyboard access and focus, load errors, stale channel data, hover redraws, status announcements. |
| #12 | Landing page; flat channel reader (`#/channels/:id`, jump to page, `?p=` links, at most 60 pages in the DOM); the notebook moved to `#/book` and its three.js code loads only when it's opened (main bundle ~175 kB). |
| #13 | Landing icons: a marbled composition notebook and a manila folder, each tilting slightly and glowing on hover and focus. Built by a helper agent, then fixed after browser and tester review: marble, contrast, alignment, touch hover. |
| #14 | One page at a time on portrait screens: the camera frames one page and pans or turns; a bottom bar (‹ page › ☰ ✕), swipe and tap, odd-page links. |
| #15 | Polish (open): the back of a turning page mirrors its UVs instead of using a copied texture; texture cache 24 → 10 (~90 MB of GPU memory); overfull pages squeeze to fit; turns across channels always go forward. |

**Verified:** each PR in Chrome with real clicks and the keyboard, plus portrait and landscape frames for #13–#15. `npm run lint` and `npm run build` (leak check) pass.

### 3. Still open
- [ ] Merge #15 and redeploy.
- [ ] Novel pipeline (`novelize.py`, Claude Opus 5.5, scenes from `rp_map.json`); waiting for the owner's go-ahead (D19).
- [ ] 58 scenes that mention some real-life detail inside other labels: review if wanted.
- [ ] Delete the scratchpad backups that contain raw data (`repo-before-rewrite.bundle`, `worktree.tgz`).
