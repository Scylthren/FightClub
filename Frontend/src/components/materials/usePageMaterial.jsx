import * as THREE from "three";
import { useMemo } from "react";

export const usePageMaterial = (paperTexture) => useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: paperTexture,
        color: "#fffef9",
        roughness: 1,
      }),
    [paperTexture]
  );