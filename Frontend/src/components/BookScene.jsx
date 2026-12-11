import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { animated, useSpring } from "@react-spring/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Spine } from "./parts/spine";
import { FrontCover } from "./parts/frontCover";
import { BackCover, BACK_COVER_CLOSED_Z } from "./parts/backCover";
import { CLOSED_PAGES_TOP, LeftStack, OPEN_COVER_TOP, RightStack } from "./parts/pageBlocks.jsx";
import { Depth, EXTRUDE_SETTINGS } from "./geometry/bookGeometry.js";
import { Bookmark } from "./parts/bookmark.jsx";
import { BookControls } from "./bookControls.jsx";
import { Leaf } from "./pages/leaf.jsx";
import { TurningSheet } from "./pages/turningSheet.jsx";
import { TocHighlight } from "./pages/tocHighlight.jsx";
import { useSpread } from "./pages/useSpread.js";
import { LEAF_FONTS, uvToLeafPx } from "./pages/drawLeaf.js";
import { LEAF_Z, LEFT_X, RIGHT_X } from "./pages/leafGeometry.js";
import { useFontReady } from "./textures/useFontReady.js";
import { useBookCamera } from "./useBookCamera.js";

// How strongly the book follows the pointer. Reading needs a nearly still book.
const TILT_CLOSED = 0.35; // a gentle sway; at 1 the book turned edge-on near the screen edges
const TILT_OPEN = 0.05; // the camera is closer when open, so keep the pages steady

const BLANK_SPREAD = {
  left: { key: "blank:left", content: { kind: "blank" } },
  right: { key: "blank:right", content: { kind: "blank" } },
};

const TITLE = "The Seven";
const AUTHOR = "Himmothy";

// Where a spread sits in reading order: the contents come first, then the
// channel's spreads by left page. Turning goes forward when this increases.
function spreadOrder(status, pageIndex) {
  if (status === "toc") return -1;
  if (status === "page") return pageIndex;
  return null;
}

function rowAt(uv, meta) {
  if (!uv || !meta?.rows) return null;
  const { y } = uvToLeafPx(uv);
  return meta.rows.find((r) => y >= r.y0 && y < r.y1) ?? null;
}

// `side` is null for the two-page spread, or "left" / "right" when the book
// is read one page at a time (portrait screens): the camera frames that page,
// and the bottom bar (outside the canvas) replaces the corner controls.
export function BookScene({ book, channels, pages, loading, error, side = null }) {
  const { status, channel, pageIndex, hasPrev, hasNext, actions } = book;
  const bookRef = useRef();
  const { pointer } = useThree();
  const isClosed = status === "closed";
  const fontsReady = useFontReady(LEAF_FONTS);
  const [tocHover, setTocHover] = useState(null);
  // Leaving a state (closing, turning to a channel) can skip the pointer-out
  // that would reset these, so reset them whenever the book changes state.
  useEffect(() => {
    setTocHover(null);
    document.body.style.cursor = "";
  }, [status, channel?.id, pageIndex]);

  const spread = useSpread({
    status,
    channels,
    channelId: channel?.id,
    pages,
    pageIndex,
    loading,
    error,
    title: TITLE,
    author: AUTHOR,
  });

  // Closed, the book sits at x = -1 so the cover is centred; open, it slides
  // so the spine is in the middle, while the cover swings flat (the inside of
  // the cover carries the left page) and the camera moves in.
  // While the cover closes, keep showing the spread it's closing over.
  const lastSpread = useRef(null);
  if (spread) lastSpread.current = spread;
  const shown = spread ?? lastSpread.current ?? BLANK_SPREAD;

  // Page turns. When the open book moves to another spread, a sheet turns
  // over: forward, the outgoing right page turns to become the new left page;
  // backward, the outgoing left page turns back to become the new right page.
  // The leaf the sheet is leaving keeps its old page until the sheet lands.
  // Decided during render (not in an effect) so the new spread never shows for
  // a frame before the sheet covers it; a new turn replaces a running one,
  // which snaps that one to its end.
  const [, landed] = useReducer((n) => n + 1, 0);
  const turn = useRef(null);
  const prev = useRef(null);
  const order = spreadOrder(status, pageIndex);
  const where = order == null ? null : `${channel?.id ?? ""}:${order}`;
  if (prev.current && where && prev.current.where !== where) {
    turn.current = {
      id: (turn.current?.id ?? 0) + 1,
      // Into a different channel (an edited address, say), pages don't
      // compare across channels: turn forward, unless going to the contents.
      dir: order > prev.current.order || (order >= 0 && prev.current.channelId !== channel?.id) ? 1 : -1,
      fromLeft: prev.current.spread.left,
      fromRight: prev.current.spread.right,
    };
  }
  if (where && spread) prev.current = { where, order, spread, channelId: channel?.id };
  else if (!where) {
    prev.current = null;
    turn.current = null;
  }
  const turning = turn.current;
  const onTurnDone = useCallback((id) => {
    if (turn.current?.id === id) {
      turn.current = null;
      landed();
    }
  }, []);
  const leftLeaf = turning?.dir > 0 ? turning.fromLeft : shown.left;
  const rightLeaf = turning?.dir < 0 ? turning.fromRight : shown.right;

  const { coverRotation, bookX, backZ, pagesTop } = useSpring({
    coverRotation: isClosed ? 0 : -Math.PI,
    bookX: isClosed ? -1 : 0,
    // Open flat, the back cover rises level with the open front cover.
    backZ: isClosed ? BACK_COVER_CLOSED_Z : OPEN_COVER_TOP - EXTRUDE_SETTINGS.depth,
    // Top of the right-hand pages: tucked under the closed cover, or level with
    // the left-hand pages when open.
    pagesTop: isClosed ? CLOSED_PAGES_TOP : LEAF_Z,
    config: { tension: 120, friction: 20 },
  });
  useBookCamera(!isClosed, side);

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
    setTocHover((prev) => (prev?.id === row?.id ? prev : row));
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
    [actions],
  );
  const isToc = status === "toc";

  return (
    <animated.group position-x={bookX}>
      <group ref={bookRef}>
        <FrontCover
          title={TITLE}
          author={AUTHOR}
          rotation={coverRotation}
          onClick={isClosed ? actions.openToc : undefined}
        >
          <LeftStack />
          <Leaf x={LEFT_X} z={LEAF_Z + 0.001 - Depth / 2} leaf={leftLeaf} fontsReady={fontsReady} />
        </FrontCover>
        <Spine />
        <BackCover z={backZ} />
        <RightStack bottom={backZ.to((z) => z + EXTRUDE_SETTINGS.depth)} top={pagesTop} />
        <Leaf
          x={RIGHT_X}
          z={pagesTop.to((t) => t + 0.001)}
          leaf={rightLeaf}
          fontsReady={fontsReady}
          onClickUv={isToc && !turning ? onTocClick : undefined}
          onHoverUv={isToc && !turning ? onTocHover : undefined}
        />
        {status === "toc" && tocHover && !turning && <TocHighlight row={tocHover} z={pagesTop.to((t) => t + 0.0015)} />}
        {turning && (
          <TurningSheet
            turnId={turning.id}
            dir={turning.dir}
            front={turning.dir > 0 ? turning.fromRight : shown.right}
            back={turning.dir > 0 ? shown.left : turning.fromLeft}
            fontsReady={fontsReady}
            onDone={onTurnDone}
          />
        )}
        {!isClosed && (
          <>
            <Bookmark visible={status === "page"} onClick={actions.openToc} z={pagesTop.to((t) => t - 0.0005)} />
            {!side && (
              <BookControls
                status={status}
                busy={Boolean(turning)}
                hasPrev={hasPrev}
                hasNext={hasNext && !error}
                onPrev={() => actions.turnPage(-1)}
                onNext={() => actions.turnPage(1)}
                onClose={actions.close}
              />
            )}
          </>
        )}
      </group>
    </animated.group>
  );
}
