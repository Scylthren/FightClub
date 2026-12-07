import { animated } from "@react-spring/three";
import layout from "./leafLayout.json";
import { LEAF_PX_W, LEAF_Z, PAGE_HEIGHT, PAGE_WIDTH, RIGHT_X } from "./leafGeometry.js";

// A faint red-pen wash over the hovered contents row, drawn as its own quad on
// top of the page so hovering never redraws the page texture. `z` follows the
// page height (a react-spring value) so it sits on the paper mid-animation,
// and it ignores raycasts so it never gets between the pointer and the page.
const COL_LEFT = layout.marginLinePx + layout.columnInsetPx - 4;
const COL_RIGHT = LEAF_PX_W - layout.columnRightPx + 4;
const px = (v) => v / layout.pxPerUnit;
const noRaycast = () => null;

export function TocHighlight({ row, z }) {
  const width = px(COL_RIGHT - COL_LEFT);
  const height = px(row.y1 - row.y0);
  const x = RIGHT_X - PAGE_WIDTH / 2 + px((COL_LEFT + COL_RIGHT) / 2);
  const y = PAGE_HEIGHT / 2 - px((row.y0 + row.y1) / 2);
  return (
    <animated.mesh position-x={x} position-y={y} position-z={z ?? LEAF_Z + 0.0015} renderOrder={1} raycast={noRaycast}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial color="#b03a2e" transparent opacity={0.1} depthWrite={false} toneMapped={false} />
    </animated.mesh>
  );
}
