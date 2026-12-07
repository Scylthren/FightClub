import { useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { BookScene } from "../components/BookScene.jsx";
import { useBookState } from "../components/useBookState.js";
import { useChannel, useChannelIndex } from "../data/useChronicleData.js";

// The page text is drawn into WebGL textures, so screen readers and in-page
// search get the open spread's text from this visually hidden copy.
function SpreadText({ book, pages }) {
  if (book.status !== "page" || !pages) return null;
  const visible = [book.pageIndex, book.pageIndex + 1].filter((i) => pages[i]);
  return (
    <article className="sr-only" aria-live="polite">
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
  const channelData = useChannel(book.channel?.id);
  const { status, actions } = book;

  // ← / → turn the pages, Esc closes the book.
  useEffect(() => {
    if (status === "closed") return undefined;
    const onKey = (e) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
      if (e.key === "ArrowRight" && book.hasNext) actions.turnPage(1);
      else if (e.key === "ArrowLeft" && book.hasPrev) actions.turnPage(-1);
      else if (e.key === "Escape") actions.close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status, book.hasNext, book.hasPrev, actions]);

  return (
    <>
      <header className="chronicle-header">
        <h1>Chronicle</h1>
      </header>

      <div className="chronicle-page">
        <Canvas camera={{ position: [0, 0, 6], fov: 45 }}>
          <ambientLight intensity={1.2} color="#f6eeee" />
          <pointLight position={[3, 3, 3]} color="#ffcf9a" intensity={1.2} />
          <BookScene
            book={book}
            channels={index ?? []}
            pages={channelData?.pages}
            loading={status === "page" && !channelData}
          />
        </Canvas>
        <SpreadText book={book} pages={channelData?.pages} />
      </div>
    </>
  );
}
