// frontCover.jsx
import { useMemo } from 'react';
import * as THREE from 'three';
import { useCoverMaterial } from '../materials/useCoverMaterial.jsx';
import { Width, Height, Depth, CoverCornerRadius, EXTRUDE_SETTINGS } from '../geometry/bookGeometry.js';
import { createRoundedCoverShape } from '../geometry/roundedCoverShape.js';
import { applyPlanarUVs } from '../geometry/applyPlanarUVs.js';
import { useFrontCoverTexture } from '../textures/useFrontCoverTexture.js';
import { useFontReady } from '../textures/useFontReady.js';
import { FONT_FAMILY } from '../textures/fonts.js';

export function FrontCover({ title, author }) {
  const fontReady = useFontReady([`bold 24px ${FONT_FAMILY}`, `14px ${FONT_FAMILY}`]);
  const coverTexture = useFrontCoverTexture(title, author, fontReady);
  const coverMaterial = useCoverMaterial(coverTexture);
  const geometry = useMemo(() => {
    const shape = createRoundedCoverShape(Width, Height, CoverCornerRadius, 'left');
    const geo = new THREE.ExtrudeGeometry(shape, EXTRUDE_SETTINGS);
    applyPlanarUVs(geo, Width, Height);
    return geo;
  }, []);

  return (
    <mesh position={[Width / 2, 0, Depth / 2]} material={coverMaterial} geometry={geometry} />
  );
}


