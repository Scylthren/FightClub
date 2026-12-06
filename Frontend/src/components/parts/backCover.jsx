// backCover.jsx
import { useMemo } from 'react';
import * as THREE from 'three';
import { Width, Height, Depth, CoverCornerRadius, EXTRUDE_SETTINGS } from '../geometry/bookGeometry.js';
import { useCoverMaterial } from '../materials/useCoverMaterial.jsx';
import { useBackCoverTexture } from '../textures/useBackCoverTexture.js';
import { createRoundedCoverShape } from '../geometry/roundedCoverShape.js';
import { applyPlanarUVs } from '../geometry/applyPlanarUVs.js';
import { useDisposable } from '../useDisposable.js';

export function BackCover() {
  const coverTexture = useBackCoverTexture();
  const coverMaterial = useDisposable(useCoverMaterial(coverTexture));

  const geometry = useDisposable(useMemo(() => {
    const shape = createRoundedCoverShape(Width, Height, CoverCornerRadius, 'left');
    const geo = new THREE.ExtrudeGeometry(shape, EXTRUDE_SETTINGS);
    applyPlanarUVs(geo, Width, Height);
    return geo;
  }, []));

  // Extrusion grows toward +z, so start one cover-thickness further back;
  // otherwise the board pokes through the page block.
  return (
    <mesh
      position={[Width / 2, 0, -Depth / 2 - EXTRUDE_SETTINGS.depth]}
      material={coverMaterial}
      geometry={geometry}
    />
  );
}
