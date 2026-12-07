import { animated } from "@react-spring/three";
import { useLeafTexture } from "./useLeafTexture.js";
import { LEAF_Z, PAGE_HEIGHT, PAGE_WIDTH } from "./leafGeometry.js";

// Paper should read as white notebook paper under the scene's dim, warm
// lighting: the texture is also an emissive map, so most of the brightness is
// the page's own colour and the lights only add shading (which matters for the
// curl of a turning page). Tone mapping off, so white stays white.
export function paperMaterial(map, extra = {}) {
  return {
    map,
    emissiveMap: map,
    emissive: "#ffffff",
    emissiveIntensity: 0.8,
    roughness: 1,
    toneMapped: false,
    ...extra,
  };
}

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
      <meshStandardMaterial {...paperMaterial(texture)} />
    </animated.mesh>
  );
}
