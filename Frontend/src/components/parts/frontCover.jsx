// frontCover.jsx
import { useMemo } from 'react';
import * as THREE from 'three';
import { animated } from '@react-spring/three';
import { useCoverMaterial } from '../materials/useCoverMaterial.jsx';
import { Width, Height, Depth, CoverCornerRadius, EXTRUDE_SETTINGS } from '../geometry/bookGeometry.js';
import { createRoundedCoverShape } from '../geometry/roundedCoverShape.js';
import { applyPlanarUVs } from '../geometry/applyPlanarUVs.js';
import { useFrontCoverTexture } from '../textures/useFrontCoverTexture.js';
import { useFontReady } from '../textures/useFontReady.js';
import { COVER_FONT } from '../textures/fonts.js';
import { useDisposable } from '../useDisposable.js';
import { Endpaper } from './endpaper.jsx';

const COVER_FONT_SPECS = [`64px ${COVER_FONT}`];

// `rotation` is a react-spring value (radians about Y). The outer group sits on
// the spine edge (x = 0) so the cover swings open around its hinge instead of
// its centre.
// `children` ride on the inside of the cover as it swings: they're given in
// the frame the cover has when lying open flat (relative to the hinge), which
// is how the left page stack opens and closes with it.
export function FrontCover({ title, author, rotation, onClick, children }) {
  const fontReady = useFontReady(COVER_FONT_SPECS);
  const coverTexture = useFrontCoverTexture(title, author, fontReady);
  const coverMaterial = useDisposable(useCoverMaterial(coverTexture));
  const geometry = useDisposable(useMemo(() => {
    const shape = createRoundedCoverShape(Width, Height, CoverCornerRadius, 'left');
    const geo = new THREE.ExtrudeGeometry(shape, EXTRUDE_SETTINGS);
    applyPlanarUVs(geo, Width, Height);
    return geo;
  }, []));

  return (
    <animated.group position={[0, 0, Depth / 2]} rotation-y={rotation}>
      <mesh
        position={[Width / 2, 0, 0]}
        material={coverMaterial}
        geometry={geometry}
        onClick={(e) => {
          if (!onClick) return;
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={() => {
          if (onClick) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => (document.body.style.cursor = '')}
      />
      <Endpaper position={[Width / 2, 0, -0.002]} />
      <group rotation-y={Math.PI}>{children}</group>
    </animated.group>
  );
}
