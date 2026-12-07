import { Html } from "@react-three/drei";
import { Width } from "./geometry/bookGeometry";
import { TocList } from "./paperPages/tocList.jsx";
import { PageContent } from "./paperPages/pageContent.jsx";
import { PAGE_HEIGHT, PAGE_SURFACE_Z, PAGE_WIDTH } from "./parts/pagePool.jsx";
import layout from "./pages/leafLayout.json";

// CSS pixels per world unit for the page HTML. In transform mode drei renders
// 1px as distanceFactor / 400 world units, so this pins the HTML box to the
// exact size of the paper sheet underneath it.
const PX_PER_UNIT = layout.pxPerUnit;
const DISTANCE_FACTOR = 400 / PX_PER_UNIT;
// Padding and type sizes come from the layout the data pipeline paginates with
// (pages/leafLayout.json), exposed to index.css as custom properties.
const LEAF_STYLE = {
  width: `${PAGE_WIDTH * PX_PER_UNIT}px`,
  height: `${PAGE_HEIGHT * PX_PER_UNIT}px`,
  "--leaf-pad-top": `${layout.paddingTop}px`,
  "--leaf-pad-bottom": `${layout.paddingBottom}px`,
  "--leaf-pad-x": `${layout.paddingX}px`,
  "--leaf-body-size": `${layout.bodyFontPx}px`,
  "--leaf-body-lh": layout.bodyLineHeight,
  "--leaf-who-size": `${layout.whoFontPx}px`,
  "--leaf-gap": `${layout.entryGapPx}px`,
};

// The overlay is portalled into the canvas container, so DOM events on it
// would bubble up to react-three-fiber and be raycast against the book (a
// click on the page text would hit the cover and close the book).
const stop = (e) => e.stopPropagation();

// Sits just above the top sheet of the page pool so the HTML reads as printed
// on the paper rather than floating over it.
export function BookOverlay({ status, channels, page, pageIndex, loading, onSelectChannel }) {
  if (status === "closed") return null;

  return (
    <Html
      transform
      position={[Width / 2, 0, PAGE_SURFACE_Z + 0.005]}
      distanceFactor={DISTANCE_FACTOR}
      zIndexRange={[5, 0]}
    >
      <div
        className="leaf-frame"
        style={LEAF_STYLE}
        onClick={stop}
        onDoubleClick={stop}
        onPointerDown={stop}
        onPointerUp={stop}
      >
        {status === "toc" && <TocList channels={channels} onSelect={onSelectChannel} />}
        {status === "page" && <PageContent page={page} pageIndex={pageIndex} loading={loading} />}
      </div>
    </Html>
  );
}
