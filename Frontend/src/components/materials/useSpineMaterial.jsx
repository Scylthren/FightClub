import { useMemo } from 'react';
import * as THREE from 'three';

export const useSpineMaterial = (spineTexture) => useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: spineTexture,
        roughness: 0.96,
        metalness: 0.03,
        side: THREE.DoubleSide,
      }),
    [spineTexture]
  );