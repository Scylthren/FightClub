import { useMemo } from "react";
import { animated, to } from "@react-spring/three";
import { Depth } from "../geometry/bookGeometry.js";
import { useClosedMaterials } from "../materials/useClosedMaterial.jsx";
import { LEAF_Z, LEFT_X, PAGE_HEIGHT, PAGE_WIDTH, RIGHT_X } from "../pages/leafGeometry.js";

// The stacks of paper under the two leaves.
//
// Open flat, both covers lie level (the front cover's endpaper at ~z 0.152;
// BookScene raises the back cover to match) and each carries a thin layer of
// pages. Closed, the right stack is the whole page block between the covers.
export const OPEN_COVER_TOP = 0.1525;
export const CLOSED_PAGES_TOP = 0.14; // just under the closed front cover (z 0.15)
const HINGE_Z = Depth / 2;

// Box faces: +x, -x, +y, -y, +z, -z. Paper edges face outward on each side.
function useStackMaterials() {
  const [edge, plain] = useClosedMaterials();
  return useMemo(
    () => ({
      right: [edge, plain, edge, edge, plain, plain],
      left: [plain, edge, edge, edge, plain, plain],
    }),
    [edge, plain]
  );
}

// Rendered inside FrontCover, in its open-flat frame (relative to the hinge),
// so it swings with the cover.
export function LeftStack() {
  const { left } = useStackMaterials();
  const depth = LEAF_Z - OPEN_COVER_TOP;
  return (
    <mesh position={[LEFT_X, 0, OPEN_COVER_TOP + depth / 2 - HINGE_Z]} material={left}>
      <boxGeometry args={[PAGE_WIDTH, PAGE_HEIGHT, depth]} />
    </mesh>
  );
}

// `bottom` and `top` are react-spring values: the stack grows from a thin
// open layer to the full closed block as the back cover moves.
export function RightStack({ bottom, top }) {
  const { right } = useStackMaterials();
  return (
    <animated.mesh
      position-x={RIGHT_X}
      position-z={to([bottom, top], (b, t) => (b + t) / 2)}
      scale-z={to([bottom, top], (b, t) => Math.max(t - b, 0.001))}
      material={right}
    >
      <boxGeometry args={[PAGE_WIDTH, PAGE_HEIGHT, 1]} />
    </animated.mesh>
  );
}
