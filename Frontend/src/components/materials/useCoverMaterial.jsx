import * as THREE from "three";
import { useMemo } from "react";

export const useCoverMaterial = () => useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#8d5b3d",
        roughness: 0.92,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
    []
  );