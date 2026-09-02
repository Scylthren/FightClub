import * as THREE from "three";
import { useMemo } from "react";

export const usePageMaterial = (paperTexture) => useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: paperTexture,
        color: "#f9f4ea",
        roughness: 1,
      }),
    [paperTexture]
  );