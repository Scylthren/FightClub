import { useEffect, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { BookScene } from "../components/BookScene.jsx";
import { useBookState } from "../components/useBookState.js";
import { useChannel, useChannelIndex } from "../data/useChronicleData.js";
import { SiteHeader } from "../components/SiteHeader.jsx";
import { BookBar } from "../components/BookBar.jsx";
import { useOnePage, usePageSide } from "../components/useOnePage.js";

// The book is drawn in WebGL, so keyboard and screen-reader users get a plain
// DOM version of what it offers: buttons to open the book, pick a channel and
// go back to the contents (hidden until focused), and the open spread's text
// (visually hidden, for screen readers and in-page search).
// The nav's buttons change with the book's state, so activating one (or Esc,
// or a corner control that goes away) would drop keyboard focus to <body>.
// When that happens while someone is using the keyboard, focus moves to the
// first control the new state offers.
function BookNav({ book, channels, onePage }) {
  const { status, actions } = book;
  const navRef = useRef(null);
  const usingKeyboard = useRef(false);

  useEffect(() => {
    const onKey = () => (usingKeyboard.current = true);
    const onPointer = () => (usingKeyboard.current = false);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);

  useEffect(() => {
    if (!usingKeyboard.current) return;
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    navRef.current?.querySelector("button")?.focus();
    // onePage: rotating the screen removes the page bar (or brings it back).
  }, [status, onePage]);

  return (
    <nav className="book-a11y" aria-label="Book" ref={navRef}>
      {status === "closed" && (
        <button type="button" onClick={actions.openToc}>
          Open the book
        </button>
      )}
      {status === "toc" && (
        <>
          <h2>Contents</h2>
          <ul>
            {channels.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => actions.goChannel(c.id)}>
                  {c.name} <span>({c.pageCount} pages)</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {status === "page" && (
        <button type="button" onClick={actions.openToc}>
          Back to the contents
        </button>
      )}
    </nav>
  );
}

// Announces what the book is showing after each change (screen readers only):
// the page range after a turn, or that a channel couldn't be loaded.
function BookStatus({ book, error, page }) {
  let text = "";
  if (book.status === "closed") text = "The book is closed.";
  else if (book.status === "toc") text = "Contents.";
  else if (error) text = `${book.channel.name} couldn't be loaded.`;
  else if (book.channel && page != null) text = `${book.channel.name}, page ${page + 1}.`;
  else if (book.channel) text = `${book.channel.name}, pages ${book.pageIndex + 1}–${book.pageIndex + 2}.`;
  return (
    <p className="sr-only" role="status">
      {text}
    </p>
  );
}

// `page` is the one page in view when reading a page at a time.
function SpreadText({ book, pages, page }) {
  if (book.status !== "page" || !pages) return null;
  const visible = (page != null ? [page] : [book.pageIndex, book.pageIndex + 1]).filter((i) => pages[i]);
  return (
    <article className="sr-only">
      <h2>
        {book.channel.name}, pages {visible.map((i) => i + 1).join("–")}
      </h2>
      {visible.flatMap((i) =>
        pages[i].map((entry, j) => (
          <p key={`${i}-${j}`}>
            {entry.who}: {entry.text}
          </p>
        )),
      )}
    </article>
  );
}

// Touch gestures for reading a page at a time: swipe left / right for the
// next / previous page, or tap the outer third of the screen on either side.
// Taps near the top are left alone (the bookmark hangs there), as are taps in
// the middle (the contents rows). Only a gesture that actually steps does
// anything: a tap that steps swallows the click that follows, so it can't also
// press whatever was under the finger; any other tap goes through untouched.
const SWIPE_PX = 50;
const SWIPE_MS = 600;
const TAP_PX = 10;
const TAP_MS = 400;

function useTouchPaging(ref, enabled, paging) {
  const latest = useRef(paging);
  latest.current = paging;

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return undefined;
    let start = null;
    let swallowClick = false;
    const onDown = (e) => {
      swallowClick = false; // a new touch: whatever came before is done
      start = e.pointerType === "touch" && e.isPrimary ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
    };
    const onUp = (e) => {
      if (!start || e.pointerType !== "touch") return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const dt = e.timeStamp - start.t;
      start = null;
      let step = 0;
      let tap = false;
      if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) && dt < SWIPE_MS) step = dx < 0 ? 1 : -1;
      else if (Math.hypot(dx, dy) < TAP_PX && dt < TAP_MS) {
        const box = el.getBoundingClientRect();
        const fx = (e.clientX - box.left) / box.width;
        const fy = (e.clientY - box.top) / box.height;
        if (fy > 0.25) step = fx < 1 / 3 ? -1 : fx > 2 / 3 ? 1 : 0;
        tap = true;
      }
      const { hasNext, hasPrev, next, prev } = latest.current;
      if (step > 0 && !hasNext) step = 0;
      if (step < 0 && !hasPrev) step = 0;
      if (!step) return;
      swallowClick = tap; // a swipe moves too far to produce a click
      if (step > 0) next();
      else prev();
    };
    const onCancel = () => (start = null);
    // Capture, so it runs before react-three-fiber's handlers on the canvas.
    const onClick = (e) => {
      if (!swallowClick) return;
      swallowClick = false;
      e.stopPropagation();
      e.preventDefault();
    };
    el.addEventListener("pointerdown", onDown, true);
    el.addEventListener("pointerup", onUp, true);
    el.addEventListener("pointercancel", onCancel, true);
    el.addEventListener("click", onClick, true);
    return () => {
      el.removeEventListener("pointerdown", onDown, true);
      el.removeEventListener("pointerup", onUp, true);
      el.removeEventListener("pointercancel", onCancel, true);
      el.removeEventListener("click", onClick, true);
    };
  }, [ref, enabled]);
}

export default function Chronicle() {
  const index = useChannelIndex();
  const book = useBookState(index);
  const channel = useChannel(book.channel?.id);
  const { status, actions } = book;

  // Portrait screens read one page at a time (see useOnePage.js).
  const onePage = useOnePage() && status !== "closed";
  const paging = usePageSide(book);
  const side = onePage ? paging.side : null;
  const page = onePage ? paging.page : null;
  const hasNext = (onePage ? paging.hasNext : book.hasNext) && !channel.error;
  const hasPrev = onePage ? paging.hasPrev : book.hasPrev;
  const next = onePage ? paging.next : () => actions.turnPage(1);
  const prev = onePage ? paging.prev : () => actions.turnPage(-1);
  const stageRef = useRef(null);
  useTouchPaging(stageRef, onePage, { hasNext, hasPrev, next, prev });

  // ← / → turn the pages, Esc closes the book.
  const keys = useRef();
  keys.current = { hasNext, hasPrev, next, prev };
  useEffect(() => {
    if (status === "closed") return undefined;
    const onKey = (e) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
      const k = keys.current;
      if (e.key === "ArrowRight" && k.hasNext) k.next();
      else if (e.key === "ArrowLeft" && k.hasPrev) k.prev();
      else if (e.key === "Escape") actions.close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status, actions]);

  return (
    <>
      <SiteHeader section="The Notebook" />

      <div className={`chronicle-page${onePage ? " chronicle-page--one" : ""}`}>
        <div className="chronicle-stage" ref={stageRef}>
          <Canvas camera={{ position: [0, 0, 6], fov: 45 }}>
            <ambientLight intensity={1.2} color="#f6eeee" />
            <pointLight position={[3, 3, 3]} color="#ffcf9a" intensity={1.2} />
            <BookScene
              book={book}
              channels={index ?? []}
              pages={channel.data?.pages}
              loading={status === "page" && !channel.data && !channel.error}
              error={channel.error}
              side={side}
            />
          </Canvas>
        </div>
        {onePage && (
          <BookBar
            status={status}
            page={page}
            pageCount={book.channel?.pageCount ?? 0}
            hasPrev={hasPrev}
            hasNext={hasNext}
            onPrev={prev}
            onNext={next}
            onClose={actions.close}
            onContents={actions.openToc}
          />
        )}
        <BookNav book={book} channels={index ?? []} onePage={onePage} />
        <BookStatus book={book} error={channel.error} page={page} />
        <SpreadText book={book} pages={channel.data?.pages} page={page} />
      </div>
    </>
  );
}
