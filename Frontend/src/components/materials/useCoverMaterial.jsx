// useCoverMaterial.jsx
import { useMemo } from 'react';
import * as THREE from 'three';

export const useCoverMaterial = (coverTexture) => useMemo(
  () =>
    new THREE.MeshStandardMaterial({
      map: coverTexture,
      roughness: 0.85,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  [coverTexture]
);