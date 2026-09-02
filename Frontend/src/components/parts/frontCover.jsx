import { animated } from "@react-spring/three";
import { Width, Depth, Height } from "../bookGeometry";
import { useCoverMaterial } from "../materials/useCoverMaterial";

export function FrontCover({ rotation, onClick }) {
  const coverMaterial = useCoverMaterial();
  return (
    <animated.group position={[0, 0, Depth / 2]} rotation-y={rotation} onClick={onClick}>
      <mesh position={[Width / 2, 0, 0]} material={coverMaterial}>
        <planeGeometry args={[Width, Height]} />
      </mesh>
    </animated.group>
  );
}