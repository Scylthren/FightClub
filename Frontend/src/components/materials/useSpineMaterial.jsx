// useSpineMaterial.jsx
import { useMemo } from 'react';
import * as THREE from 'three';

// Takes the weave texture as a param, same separation pattern as before:
// this hook doesn't know how the texture was generated, just consumes it.
export const useSpineMaterial = (weaveMap) => useMemo(
  () =>
    new THREE.MeshStandardMaterial({
      color: '#0a0a0a',       // composition-book black cloth
      normalMap: weaveMap,
      normalScale: new THREE.Vector2(0.4, 0.4), // subtle — tune to taste
      roughnessMap: weaveMap,
      roughness: 1,
      metalness: 0,
      side: THREE.DoubleSide,
    }),
  [weaveMap]
);