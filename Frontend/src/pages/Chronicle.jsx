import { Canvas } from "@react-three/fiber";
import { BookScene } from "../components/BookScene.jsx";
import { useBookState } from "../components/useBookState.js";
import { useChannel, useChannelIndex } from "../data/useChronicleData.js";

export default function Chronicle() {
  const index = useChannelIndex();
  const book = useBookState(index);
  const channelData = useChannel(book.channel?.id);
  const { status, pageIndex, actions } = book;
  const pageCount = book.channel?.pageCount ?? 0;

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
            status={status}
            channels={index ?? []}
            page={channelData?.pages?.[pageIndex]}
            pageIndex={pageIndex}
            loading={status === "page" && !channelData}
            actions={actions}
          />
        </Canvas>

        {status !== "closed" && (
          <nav className="book-controls" aria-label="Book navigation">
            {status === "page" && (
              <button onClick={() => actions.turnPage(-1)} disabled={pageIndex <= 0}>
                ‹ prev
              </button>
            )}
            {status === "page" && <button onClick={actions.openToc}>contents</button>}
            <button onClick={actions.close}>close</button>
            {status === "page" && (
              <button onClick={() => actions.turnPage(1)} disabled={pageIndex >= pageCount - 1}>
                next ›
              </button>
            )}
          </nav>
        )}
      </div>
    </>
  );
}
