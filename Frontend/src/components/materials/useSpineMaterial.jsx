// useSpineMaterial.jsx
import { useMemo } from 'react';
import * as THREE from 'three';

// The weave canvas is a grayscale height field, so it's a bumpMap, not a
// normalMap (normal maps need RGB-encoded normals; mid-gray decodes to a
// zero-length normal and breaks the lighting).
export const useSpineMaterial = (weaveMap) => useMemo(
  () =>
    new THREE.MeshStandardMaterial({
      color: '#0a0a0a',       // composition-book black cloth
      bumpMap: weaveMap,
      bumpScale: 0.6,         // subtle — tune to taste
      roughnessMap: weaveMap,
      roughness: 1,
      metalness: 0,
      side: THREE.DoubleSide,
    }),
  [weaveMap]
);
