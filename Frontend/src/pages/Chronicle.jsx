import { useEffect, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { BookScene } from "../components/BookScene.jsx";
import { useBookState } from "../components/useBookState.js";
import { useChannel, useChannelIndex } from "../data/useChronicleData.js";
import { SiteHeader } from "../components/SiteHeader.jsx";

// The book is drawn in WebGL, so keyboard and screen-reader users get a plain
// DOM version of what it offers: buttons to open the book, pick a channel and
// go back to the contents (hidden until focused), and the open spread's text
// (visually hidden, for screen readers and in-page search).
// The nav's buttons change with the book's state, so activating one (or Esc,
// or a corner control that goes away) would drop keyboard focus to <body>.
// When that happens while someone is using the keyboard, focus moves to the
// first control the new state offers.
function BookNav({ book, channels }) {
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
  }, [status]);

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
function BookStatus({ book, error }) {
  let text = "";
  if (book.status === "closed") text = "The book is closed.";
  else if (book.status === "toc") text = "Contents.";
  else if (error) text = `${book.channel.name} couldn't be loaded.`;
  else if (book.channel) text = `${book.channel.name}, pages ${book.pageIndex + 1}–${book.pageIndex + 2}.`;
  return (
    <p className="sr-only" role="status">
      {text}
    </p>
  );
}

function SpreadText({ book, pages }) {
  if (book.status !== "page" || !pages) return null;
  const visible = [book.pageIndex, book.pageIndex + 1].filter((i) => pages[i]);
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
        ))
      )}
    </article>
  );
}

export default function Chronicle() {
  const index = useChannelIndex();
  const book = useBookState(index);
  const channel = useChannel(book.channel?.id);
  const { status, actions } = book;

  // ← / → turn the pages, Esc closes the book.
  useEffect(() => {
    if (status === "closed") return undefined;
    const onKey = (e) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
      if (e.key === "ArrowRight" && book.hasNext && !channel.error) actions.turnPage(1);
      else if (e.key === "ArrowLeft" && book.hasPrev) actions.turnPage(-1);
      else if (e.key === "Escape") actions.close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status, book.hasNext, book.hasPrev, channel.error, actions]);

  return (
    <>
      <SiteHeader section="The Notebook" />

      <div className="chronicle-page">
        <Canvas camera={{ position: [0, 0, 6], fov: 45 }}>
          <ambientLight intensity={1.2} color="#f6eeee" />
          <pointLight position={[3, 3, 3]} color="#ffcf9a" intensity={1.2} />
          <BookScene
            book={book}
            channels={index ?? []}
            pages={channel.data?.pages}
            loading={status === "page" && !channel.data && !channel.error}
            error={channel.error}
          />
        </Canvas>
        <BookNav book={book} channels={index ?? []} />
        <BookStatus book={book} error={channel.error} />
        <SpreadText book={book} pages={channel.data?.pages} />
      </div>
    </>
  );
}
