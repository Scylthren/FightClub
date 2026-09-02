import { Width, Height, Depth, useSpineGeometry } from '../bookGeometry';
import { useSpineMaterial } from '../materials/useSpineMaterial.jsx';
import { useSpineTexture } from '../textures/useSpineTexture.js';
import { useFontReady } from '../textures/useFontReady.js';
import { FONT_FAMILY, FONT_FAMILY2 } from '../textures/fonts.js';

export function Spine({title, author}) {
    const { spineRadius, spineOffset, spineCurve, halfSpineCurve } = useSpineGeometry();
    const fontReady = useFontReady([`70px ${FONT_FAMILY}`, `30px ${FONT_FAMILY2}`]);
    const spineTexture = useSpineTexture(title, author, fontReady);
    const spineMaterial = useSpineMaterial(spineTexture);
  
    return (
      <mesh position={[spineOffset, 0, 0]} material={spineMaterial}>
        <cylinderGeometry args={[spineRadius, spineRadius, Height, 32, 1, true, -Math.PI/2 - halfSpineCurve, (spineCurve - halfSpineCurve) * 2]} />
      </mesh>
    );
}