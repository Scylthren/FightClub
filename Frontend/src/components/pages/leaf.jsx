import { animated } from "@react-spring/three";
import { useLeafTexture } from "./useLeafTexture.js";
import { LEAF_Z, PAGE_HEIGHT, PAGE_WIDTH } from "./leafGeometry.js";

// One page of the open spread: a paper plane with its text drawn into a
// texture. Pointer events stop here so they never reach the covers beneath.
// `z` may be a number or a react-spring value (defaults to the open surface).
export function Leaf({ x, z = LEAF_Z + 0.001, leaf, fontsReady, onClickUv, onHoverUv }) {
  const texture = useLeafTexture(leaf.key, leaf.content, fontsReady);

  return (
    <animated.mesh
      position-x={x}
      position-z={z}
      onClick={(e) => {
        e.stopPropagation();
        onClickUv?.(e.uv, texture.userData.meta);
      }}
      onPointerMove={(e) => {
        e.stopPropagation();
        onHoverUv?.(e.uv, texture.userData.meta);
      }}
      onPointerOut={() => onHoverUv?.(null, texture.userData.meta)}
    >
      <planeGeometry args={[PAGE_WIDTH, PAGE_HEIGHT]} />
      <meshStandardMaterial map={texture} roughness={1} />
    </animated.mesh>
  );
}
