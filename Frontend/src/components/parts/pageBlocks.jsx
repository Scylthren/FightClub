import { useMemo } from "react";
import { Depth } from "../geometry/bookGeometry.js";
import { useClosedMaterials } from "../materials/useClosedMaterial.jsx";
import { LEAF_Z, LEFT_X, PAGE_HEIGHT, PAGE_WIDTH, RIGHT_X } from "../pages/leafGeometry.js";

// The stacks of paper under the two leaves of the open book. The right stack
// fills down to the back cover; the left one is a thin layer resting on the
// open front cover's endpaper (~z 0.152).
const RIGHT_BOTTOM = -Depth / 2;
const LEFT_BOTTOM = 0.1525;

export function PageBlocks() {
  // Box faces: +x, -x, +y, -y, +z, -z. Paper edges face outward on each side.
  const [edge, plain] = useClosedMaterials();
  const right = useMemo(() => [edge, plain, edge, edge, plain, plain], [edge, plain]);
  const left = useMemo(() => [plain, edge, edge, edge, plain, plain], [edge, plain]);

  const rightDepth = LEAF_Z - RIGHT_BOTTOM;
  const leftDepth = LEAF_Z - LEFT_BOTTOM;

  return (
    <group>
      <mesh position={[RIGHT_X, 0, RIGHT_BOTTOM + rightDepth / 2]} material={right}>
        <boxGeometry args={[PAGE_WIDTH, PAGE_HEIGHT, rightDepth]} />
      </mesh>
      <mesh position={[LEFT_X, 0, LEFT_BOTTOM + leftDepth / 2]} material={left}>
        <boxGeometry args={[PAGE_WIDTH, PAGE_HEIGHT, leftDepth]} />
      </mesh>
    </group>
  );
}
