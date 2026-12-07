// backCover.jsx
import { useMemo } from 'react';
import * as THREE from 'three';
import { animated } from '@react-spring/three';
import { Width, Height, Depth, CoverCornerRadius, EXTRUDE_SETTINGS } from '../geometry/bookGeometry.js';
import { useCoverMaterial } from '../materials/useCoverMaterial.jsx';
import { useBackCoverTexture } from '../textures/useBackCoverTexture.js';
import { createRoundedCoverShape } from '../geometry/roundedCoverShape.js';
import { applyPlanarUVs } from '../geometry/applyPlanarUVs.js';
import { useDisposable } from '../useDisposable.js';
import { Endpaper } from './endpaper.jsx';

// `z` (optional, a react-spring value) moves the board: the closed book needs it
// behind the page block; open flat, it rises level with the open front cover.
export const BACK_COVER_CLOSED_Z = -Depth / 2 - EXTRUDE_SETTINGS.depth;

export function BackCover({ z = BACK_COVER_CLOSED_Z }) {
  const coverTexture = useBackCoverTexture();
  const coverMaterial = useDisposable(useCoverMaterial(coverTexture));

  const geometry = useDisposable(useMemo(() => {
    const shape = createRoundedCoverShape(Width, Height, CoverCornerRadius, 'left');
    const geo = new THREE.ExtrudeGeometry(shape, EXTRUDE_SETTINGS);
    applyPlanarUVs(geo, Width, Height);
    return geo;
  }, []));

  // Extrusion grows toward +z, so when closed it starts one cover-thickness
  // further back; otherwise the board pokes through the page block.
  return (
    <animated.group position-z={z}>
      <mesh position={[Width / 2, 0, 0]} material={coverMaterial} geometry={geometry} />
      <Endpaper position={[Width / 2, 0, EXTRUDE_SETTINGS.depth + 0.002]} side={THREE.FrontSide} />
    </animated.group>
  );
}
