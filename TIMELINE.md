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
- [ ] **Browser checks** (originally listed on PR #2), to run against `main`. Waiting on Claude Code connecting to the Chrome extension (`/chrome`).
  - [ ] cover → contents → channel → prev/next updates the URL → refresh keeps the page → close returns to `#/`
  - [ ] `#/book/nope/99` falls back to the contents
  - [ ] Visuals: Zeyada label on the cover, no z-fighting on the back cover, cloth shading on the spine
- [x] Merge PR #2.
- [x] Remove the pre-rewrite commits from GitHub (done by recreating the repo, D13).
- [ ] Delete the backups in the Claude scratchpad; `repo-before-rewrite.bundle` and `worktree.tgz` still contain raw data.
- [ ] Later: narrow the channel list if wanted (D7), and split the large three.js bundle (~1 MB).
