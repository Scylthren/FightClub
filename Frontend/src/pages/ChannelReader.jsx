import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader.jsx";
import { useChannel, useChannelIndex } from "../data/useChronicleData.js";

// A channel exactly as written, on one long sheet of ruled paper. Pages from
// the data are kept as small dividers so you can jump to one, link to it, or
// open the same spot in the notebook. Only a window of pages is rendered: more
// load as you scroll down, and earlier ones on request.
const WINDOW = 15; // pages added at a time
const READ_LINE = 140; // px from the top of the window: just below the header and the sticky bar

function clampPage(p, count) {
  const n = Number.parseInt(p ?? "1", 10);
  if (!Number.isFinite(n)) return 1;
  return Math.min(Math.max(n, 1), Math.max(count, 1));
}

export default function ChannelReader() {
  const { channelId } = useParams();
  const [params, setParams] = useSearchParams();
  const index = useChannelIndex();
  const meta = index?.find((c) => c.id === channelId) ?? null;
  const { data, error } = useChannel(meta ? channelId : undefined);
  const pages = data?.pages;
  const count = pages?.length ?? meta?.pageCount ?? 1;

  // The page in the URL (1-based) is where reading starts; scrolling updates
  // it. Nothing is read from or written to the URL until the channel's page
  // count is known, or a deep link would be clamped to page 1 while the index
  // is still loading.
  const ready = Boolean(meta);
  const [range, setRange] = useState({ start: 0, end: WINDOW });
  const [current, setCurrent] = useState(null);
  const jumpTarget = useRef(null);

  // A new channel, or a jump: start the window at that page and scroll to it.
  const jump = useCallback((page) => {
    jumpTarget.current = page;
    setRange({ start: page - 1, end: page - 1 + WINDOW });
    setCurrent(page);
  }, []);
  // The URL's page drives reading whenever it changes from outside: a deep
  // link, back/forward, an edited address, the jump box. `wrote` remembers the
  // value this component last put there itself (from scrolling), so its own
  // writes don't trigger a jump.
  const urlP = params.get("p");
  const wrote = useRef(null);
  useEffect(() => {
    if (!ready || urlP === wrote.current) return;
    jump(clampPage(urlP, count));
    // count is fixed once ready; jump is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelId, ready, urlP]);

  useLayoutEffect(() => {
    if (jumpTarget.current == null || !pages) return;
    const el = document.getElementById(`page-${jumpTarget.current}`);
    if (el) {
      el.scrollIntoView({ block: "start" });
      jumpTarget.current = null;
    }
  }, [range, pages]);

  // Load more when the bottom of the window comes into view. Re-observed after
  // each load: if the new pages are short and the marker is still on screen,
  // a fresh observer reports it straight away (an old one wouldn't fire again).
  const bottomRef = useRef(null);
  useEffect(() => {
    const el = bottomRef.current;
    if (!el || !pages) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRange((r) => (r.end >= pages.length ? r : { ...r, end: Math.min(r.end + WINDOW, pages.length) }));
        }
      },
      { rootMargin: "600px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [pages, range.end]);

  // Track which page is at the top of the reading area: the last page divider
  // that has scrolled up past the sticky bar. A scroll listener (once per
  // frame) rather than an IntersectionObserver, which can miss a divider when
  // the page is scrolled a long way at once.
  useEffect(() => {
    if (!pages) return undefined;
    let frame = 0;
    const measure = () => {
      frame = 0;
      let page = null;
      for (const el of document.querySelectorAll(".page-divider")) {
        if (el.getBoundingClientRect().top <= READ_LINE) page = Number(el.dataset.page);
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
  // Keep the page being read in the URL (replace, so the back button isn't
  // flooded). Runs only when `current` changes: also reacting to URL changes
  // would write the old page back over a new one before the jump happens.
  useEffect(() => {
    if (current == null) return;
    const value = String(current);
    wrote.current = value;
    if (value !== params.get("p")) setParams({ p: value }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  const visible = useMemo(() => {
    if (!pages) return [];
    return pages.slice(range.start, range.end).map((entries, i) => ({ n: range.start + i + 1, entries }));
  }, [pages, range]);

  const [jumpText, setJumpText] = useState("");
  const onJump = (e) => {
    e.preventDefault();
    const page = clampPage(jumpText, count);
    setJumpText("");
    if (String(page) === urlP) jump(page); // same page: the URL won't change, so jump directly
    else setParams({ p: String(page) }); // a history entry, so Back returns to where you were
  };

  if (index && !meta) return <Navigate to="/channels" replace />;

  const shown = current ?? 1;
  const notebookPage = shown - 1 - ((shown - 1) % 2); // the spread's left page

  return (
    <>
      <SiteHeader section="Channels" />
      <div className="reader">
        <nav className="reader-bar" aria-label="Channel">
          <Link to="/channels" className="reader-back">
            ‹ All channels
          </Link>
          <span className="reader-name">{meta?.name ?? "…"}</span>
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
          <Link to={`/book/${channelId}/${notebookPage}`} className="reader-notebook">
            Open in notebook
          </Link>
        </nav>

        <article className="paper" aria-label={meta?.name}>
          {error && <p className="paper-note">This channel couldn&apos;t be loaded.</p>}
          {!pages && !error && <p className="paper-note">Turning to the page…</p>}
          {pages && range.start > 0 && (
            <button
              type="button"
              className="paper-more"
              onClick={() => setRange((r) => ({ ...r, start: Math.max(0, r.start - WINDOW) }))}
            >
              Show earlier pages
            </button>
          )}
          {visible.map(({ n, entries }) => (
            <section key={n} className="paper-page" aria-label={`Page ${n}`}>
              <h3 className="page-divider" id={`page-${n}`} data-page={n}>
                page {n}
              </h3>
              {entries.map((entry, j) => (
                <p key={j} className="paper-entry">
                  <span className="paper-who">{entry.who}</span>
                  <span className="paper-text">{entry.text}</span>
                </p>
              ))}
            </section>
          ))}
          {pages && range.end < pages.length && (
            <div ref={bottomRef} className="paper-note">
              More pages…
            </div>
          )}
          {pages && range.end >= pages.length && <p className="paper-note">The end.</p>}
        </article>
      </div>
    </>
  );
}
