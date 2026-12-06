// backCover.jsx
import { useMemo } from 'react';
import * as THREE from 'three';
import { Width, Height, Depth, CoverCornerRadius, EXTRUDE_SETTINGS } from '../geometry/bookGeometry.js';
import { useCoverMaterial } from '../materials/useCoverMaterial.jsx'; // reused as-is — see note below
import { useBackCoverTexture } from '../textures/useBackCoverTexture.js';
import { createRoundedCoverShape } from '../geometry/roundedCoverShape.js';
import { applyPlanarUVs } from '../geometry/applyPlanarUVs.js';

export function BackCover() {
  const coverTexture = useBackCoverTexture();
  const coverMaterial = useCoverMaterial(coverTexture);

  const geometry = useMemo(() => {
    const shape = createRoundedCoverShape(Width, Height, CoverCornerRadius, 'left');
    const geo = new THREE.ExtrudeGeometry(shape, EXTRUDE_SETTINGS);
     applyPlanarUVs(geo, Width, Height);
      return geo;
    }, []);

  return (
    <mesh position={[Width / 2, 0, -Depth / 2]} material={coverMaterial} geometry={geometry}></mesh>
  );
}