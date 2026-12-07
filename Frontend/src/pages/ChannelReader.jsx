import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader.jsx";
import { useChannel, useChannelIndex } from "../data/useChronicleData.js";

// A channel exactly as written, on one long sheet of ruled paper. Pages from
// the data are kept as small markers so you can jump to one, link to it, or
// open the same spot in the notebook.
//
// Only a window of pages is in the DOM: more load as you scroll down (and the
// oldest drop off once the window is full), earlier ones on request. Whenever
// pages are added or removed above what you're reading, the scroll position is
// corrected so the text under your eyes doesn't move.
const STEP = 15; // pages added at a time
const MAX_WINDOW = 60; // pages kept in the DOM at once

const encode = encodeURIComponent;

function clampPage(p, count) {
  const n = Number.parseInt(p ?? "1", 10);
  if (!Number.isFinite(n)) return 1;
  return Math.min(Math.max(n, 1), Math.max(count, 1));
}

// The y (in the window) just below the fixed header and the sticky bar, which
// wraps onto more lines on narrow screens, so it's measured, not assumed.
function readLine() {
  const bar = document.querySelector(".reader-bar");
  return (bar ? bar.getBoundingClientRect().bottom : 140) + 4;
}

// Keyed by channel, so switching channels starts from fresh state.
export default function ChannelReaderPage() {
  const { channelId } = useParams();
  return <ChannelReader key={channelId} channelId={channelId} />;
}

function ChannelReader({ channelId }) {
  const [params, setParams] = useSearchParams();
  const index = useChannelIndex();
  const meta = index?.find((c) => c.id === channelId) ?? null;
  const { data, error } = useChannel(meta ? channelId : undefined);
  const pages = data?.pages;
  const count = pages?.length ?? meta?.pageCount ?? 0;

  const [range, setRange] = useState({ start: 0, end: STEP });
  const [current, setCurrent] = useState(null);
  const jumpTarget = useRef(null); // page to scroll to once it's rendered
  const anchor = useRef(null); // { page, top } to hold still across a range change

  const jump = useCallback((page) => {
    jumpTarget.current = page;
    anchor.current = null;
    setRange({ start: page - 1, end: page - 1 + STEP });
    setCurrent(page);
  }, []);

  // `?p=` (1-based) drives reading whenever it changes from outside: a deep
  // link, back/forward, an edited address, the jump box. `wrote` remembers the
  // value this component last put there itself (from scrolling), so its own
  // writes don't trigger a jump. Nothing is read until the page count is known,
  // or a deep link would be clamped to page 1 while the index loads. A layout
  // effect, so a cached channel doesn't paint page 1 before jumping.
  const urlP = params.get("p");
  const wrote = useRef(undefined);
  const ready = Boolean(meta);
  useLayoutEffect(() => {
    if (!ready || urlP === wrote.current) return;
    jump(clampPage(urlP, count));
    // count only matters once ready; jump is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, urlP]);

  // Once the pages arrive, the real count may be lower than the index said.
  useEffect(() => {
    if (pages && current != null && current > Math.max(pages.length, 1)) jump(Math.max(pages.length, 1));
  }, [pages, current, jump]);

  // Keep the page being read in the URL (replace, so the back button isn't
  // flooded). Only on `current` changes: also reacting to URL changes would
  // write the old page back over a new one before the jump happens.
  useEffect(() => {
    if (current == null) return;
    const value = String(current);
    wrote.current = value;
    if (value !== params.get("p")) setParams({ p: value }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  // After the window changes: scroll to a jump target, or hold the anchored
  // page still. The jump target is cleared once the pages are in, even if that
  // page doesn't exist, so it can't fire later.
  useLayoutEffect(() => {
    if (!pages) return;
    if (jumpTarget.current != null) {
      const el = document.getElementById(`page-${jumpTarget.current}`);
      if (el) window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - readLine() });
      jumpTarget.current = null;
      return;
    }
    if (anchor.current) {
      const el = document.getElementById(`page-${anchor.current.page}`);
      if (el) window.scrollBy(0, el.getBoundingClientRect().top - anchor.current.top);
      anchor.current = null;
    }
  }, [range, pages]);

  // Remember where the page being read sits, before pages above it change.
  const holdPosition = useCallback(() => {
    const page = current;
    const el = page != null && document.getElementById(`page-${page}`);
    anchor.current = el ? { page, top: el.getBoundingClientRect().top } : null;
  }, [current]);

  // Load more when the bottom of the window comes into view, dropping the
  // oldest pages once the window is full. Re-observed after each load: if the
  // new pages are short and the marker is still on screen, a fresh observer
  // reports it straight away (an old one wouldn't fire again).
  const bottomRef = useRef(null);
  useEffect(() => {
    const el = bottomRef.current;
    if (!el || !pages) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        holdPosition();
        setRange((r) => {
          if (r.end >= pages.length) return r;
          const end = Math.min(r.end + STEP, pages.length);
          return { start: Math.max(r.start, end - MAX_WINDOW), end };
        });
      },
      { rootMargin: "600px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [pages, range.end, holdPosition]);

  const showEarlier = () => {
    holdPosition();
    setRange((r) => {
      const start = Math.max(0, r.start - STEP);
      return { start, end: Math.min(r.end, start + MAX_WINDOW) };
    });
  };

  // Track which page is at the top of the reading area: the last page marker
  // that has scrolled up past the sticky bar. A scroll listener (once per
  // frame) rather than an IntersectionObserver, which can miss a marker when
  // the page is scrolled a long way at once.
  useEffect(() => {
    if (!pages) return undefined;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = readLine() + 2;
      let page = null;
      for (const el of document.querySelectorAll(".page-divider")) {
        if (el.getBoundingClientRect().top <= line) page = Number(el.dataset.page);
        else break;
      }
      if (page != null) setCurrent(page);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [pages]);

  const visible = useMemo(() => {
    if (!pages) return [];
    return pages.slice(range.start, range.end).map((entries, i) => ({ n: range.start + i + 1, entries }));
  }, [pages, range]);

  const [jumpText, setJumpText] = useState("");
  const onJump = (e) => {
    e.preventDefault();
    if (!jumpText) return;
    const page = clampPage(jumpText, count);
    setJumpText("");
    if (String(page) === urlP) jump(page); // same page: the URL won't change, so jump directly
    else setParams({ p: String(page) }); // a history entry, so Back returns to where you were
  };

  if (index && !meta) return <Navigate to="/channels" replace />;

  const shown = current ?? 1;
  const notebookPage = shown - 1 - ((shown - 1) % 2); // the spread's left page
  const empty = pages && pages.length === 0;

  return (
    <>
      <SiteHeader section="Channels" />
      <div className="reader">
        <nav className="reader-bar" aria-label="Channel reader">
          <Link to="/channels" className="reader-back">
            ‹ All channels
          </Link>
          <h2 className="reader-name">{meta?.name ?? "…"}</h2>
          {!empty && (
            <form className="reader-jump" onSubmit={onJump}>
              <label htmlFor="jump">Page</label>
              <input
                id="jump"
                inputMode="numeric"
                placeholder={`${shown} / ${count}`}
                value={jumpText}
                onChange={(e) => setJumpText(e.target.value.replace(/[^0-9]/g, ""))}
              />
            </form>
          )}
          {!empty && (
            <Link to={`/book/${encode(channelId)}/${notebookPage}`} className="reader-notebook">
              Open in notebook
            </Link>
          )}
        </nav>

        <article className="paper" aria-label={meta?.name}>
          {error && <p className="paper-note">This channel couldn&apos;t be loaded.</p>}
          {!pages && !error && <p className="paper-note">Turning to the page…</p>}
          {empty && <p className="paper-note">This channel is empty.</p>}
          {pages && range.start > 0 && (
            <button type="button" className="paper-more" onClick={showEarlier}>
              Show earlier pages
            </button>
          )}
          {visible.map(({ n, entries }) => (
            <div key={n} className="paper-page">
              <h3 className="page-divider" id={`page-${n}`} data-page={n}>
                page {n}
              </h3>
              {entries.map((entry, j) => (
                <p key={j} className="paper-entry">
                  <span className="paper-who">
                    {entry.who}
                    <span className="sr-only">: </span>
                  </span>
                  <span className="paper-text">{entry.text}</span>
                </p>
              ))}
            </div>
          ))}
          {pages && range.end < pages.length && (
            <div ref={bottomRef} className="paper-note">
              More pages…
            </div>
          )}
          {pages && !empty && range.end >= pages.length && <p className="paper-note">The end.</p>}
        </article>
      </div>
    </>
  );
}
