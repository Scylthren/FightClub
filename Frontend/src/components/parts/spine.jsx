// spine.jsx
import { Height, useSpineGeometry } from '../geometry/bookGeometry';
import { useSpineMaterial } from '../materials/useSpineMaterial.jsx';
import { useSpineTexture } from '../textures/useSpineTexture.js';

export function Spine() {
  const { spineRadius, spineOffset, spineCurve, halfSpineCurve } = useSpineGeometry();
  const weaveMap = useSpineTexture();
  const spineMaterial = useSpineMaterial(weaveMap);

  return (
    <mesh position={[spineOffset, 0, 0]} material={spineMaterial}>
      <cylinderGeometry
        args={[spineRadius, spineRadius, Height, 32, 1, true, -Math.PI / 2 - halfSpineCurve, (spineCurve - halfSpineCurve) * 2]}
      />
    </mesh>
  );
}