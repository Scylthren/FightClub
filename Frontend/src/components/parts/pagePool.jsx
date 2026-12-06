import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { Width } from "../geometry/bookGeometry";
import leafLayout from "../pages/leafLayout.json";
import { createPageTexture } from "../textures/usePageTexture.js";
import { useDisposable } from "../useDisposable.js";

const POOL_SIZE = 5;
const SHEET_GAP = 0.01;
const sheetZ = (i) => (i - POOL_SIZE / 2) * SHEET_GAP;

// Size of one sheet in world units, from the layout shared with the data
// pipeline (pages/leafLayout.json). The HTML overlay is sized from these.
export const PAGE_WIDTH = leafLayout.leafWidthUnits;
export const PAGE_HEIGHT = leafLayout.leafHeightUnits;

// z of the top sheet: anything drawn "on" the open page should sit just above this.
export const PAGE_SURFACE_Z = sheetZ(POOL_SIZE - 1);

function usePagePoolTextures(count) {
  const { gl } = useThree();
  return useDisposable(useMemo(
    () => Array.from({ length: count }, () => createPageTexture(gl)),
    [gl, count]
  ));
}

function usePagePoolMaterials(textures) {
  return useDisposable(useMemo(
    () =>
      textures.map(
        (tex) =>
          new THREE.MeshStandardMaterial({
            map: tex,
            color: "#f9f4ea",
            roughness: 1,
          })
      ),
    [textures]
  ));
}

export function PagePool({ visible }) {
  // Hooks run even while hidden so textures aren't regenerated on every open.
  const textures = usePagePoolTextures(POOL_SIZE);
  const materials = usePagePoolMaterials(textures);

  if (!visible) return null;

  return (
    <group position={[Width / 2, 0, 0]}>
      {materials.map((material, i) => (
        <mesh key={i} position={[0, 0, sheetZ(i)]} material={material}>
          <planeGeometry args={[PAGE_WIDTH, PAGE_HEIGHT]} />
        </mesh>
      ))}
    </group>
  );
}
