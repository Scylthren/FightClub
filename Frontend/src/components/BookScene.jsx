import { useCallback, useRef, useState } from "react";
import { useSpring } from "@react-spring/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Spine } from "./parts/spine";
import { FrontCover } from "./parts/frontCover";
import { ClosedPage } from "./parts/pageClosed";
import { BackCover } from "./parts/backCover";
import { PageBlocks } from "./parts/pageBlocks.jsx";
import { Bookmark } from "./parts/bookmark.jsx";
import { BookControls } from "./bookControls.jsx";
import { Leaf } from "./pages/leaf.jsx";
import { useSpread } from "./pages/useSpread.js";
import { LEAF_FONTS, uvToLeafPx } from "./pages/drawLeaf.js";
import { LEFT_X, RIGHT_X } from "./pages/leafGeometry.js";
import { useFontReady } from "./textures/useFontReady.js";

// How strongly the book follows the pointer. Reading needs a nearly still book.
const TILT_CLOSED = 0.35; // a gentle sway; at 1 the book turned edge-on near the screen edges
const TILT_OPEN = 0.12;

const TITLE = "The Seven";
const AUTHOR = "Himmothy";

function rowAt(uv, meta) {
  if (!uv || !meta?.rows) return null;
  const { y } = uvToLeafPx(uv);
  return meta.rows.find((r) => y >= r.y0 && y < r.y1) ?? null;
}

export function BookScene({ book, channels, pages, loading }) {
  const { status, channel, pageIndex, hasPrev, hasNext, actions } = book;
  const bookRef = useRef();
  const { pointer } = useThree();
  const isClosed = status === "closed";
  const fontsReady = useFontReady(LEAF_FONTS);
  const [tocHover, setTocHover] = useState(null);

  const spread = useSpread({
    status,
    channels,
    channelId: channel?.id,
    pages,
    pageIndex,
    loading,
    tocHover: status === "toc" ? tocHover : null,
    title: TITLE,
    author: AUTHOR,
  });

  const { coverRotation } = useSpring({
    // Open flat, so the inside of the cover carries the left page.
    coverRotation: isClosed ? 0 : -Math.PI,
    config: { tension: 120, friction: 20 },
  });

  useFrame(() => {
    if (!bookRef.current) return;
    const strength = isClosed ? TILT_CLOSED : TILT_OPEN;
    const dist = Math.min(1, Math.hypot(pointer.x, pointer.y) * 3);
    const targetY = pointer.x * 1.5 * dist * strength;
    const targetX = -pointer.y * 0.9 * dist * strength;

    const rot = bookRef.current.rotation;
    rot.y = THREE.MathUtils.lerp(rot.y, targetY, 0.08);
    rot.x = THREE.MathUtils.lerp(rot.x, targetX, 0.08);
  });

  // Contents page: hover highlights a row, click opens that channel.
  const onTocHover = useCallback((uv, meta) => {
    const row = rowAt(uv, meta);
    setTocHover(row?.id ?? null);
    document.body.style.cursor = row ? "pointer" : "";
  }, []);
  const onTocClick = useCallback(
    (uv, meta) => {
      const row = rowAt(uv, meta);
      if (!row) return;
      document.body.style.cursor = "";
      setTocHover(null);
      actions.goChannel(row.id);
    },
    [actions]
  );
  const isToc = status === "toc";

  return (
    <group ref={bookRef} position={[-1, 0, 0]}>
      <FrontCover
        title={TITLE}
        author={AUTHOR}
        rotation={coverRotation}
        onClick={isClosed ? actions.openToc : undefined}
      />
      {isClosed && <ClosedPage />}
      <Spine />
      <BackCover />
      {!isClosed && spread && (
        <>
          <PageBlocks />
          <Leaf x={LEFT_X} leaf={spread.left} fontsReady={fontsReady} />
          <Leaf
            x={RIGHT_X}
            leaf={spread.right}
            fontsReady={fontsReady}
            onClickUv={isToc ? onTocClick : undefined}
            onHoverUv={isToc ? onTocHover : undefined}
          />
          <Bookmark visible={status === "page"} onClick={actions.openToc} />
          <BookControls
            status={status}
            hasPrev={hasPrev}
            hasNext={hasNext}
            onPrev={() => actions.turnPage(-1)}
            onNext={() => actions.turnPage(1)}
            onClose={actions.close}
          />
        </>
      )}
    </group>
  );
}
