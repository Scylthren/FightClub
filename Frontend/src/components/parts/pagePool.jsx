import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { Width, Height } from "../geometry/bookGeometry";
import { createPageTexture } from "../textures/usePageTexture.js";

const POOL_SIZE = 5;

function usePagePoolTextures(count) {
  const { gl } = useThree();
  return useMemo(
    () => Array.from({ length: count }, () => createPageTexture(gl)),
    [gl, count]
  );
}

function usePagePoolMaterials(textures) {
  return useMemo(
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
  );
}

export function PagePool({ status }) {
  const textures = usePagePoolTextures(POOL_SIZE);
  const materials = usePagePoolMaterials(textures);
  const visible = status !== "closed";

  if (!visible) return null;

  return (
    <group position={[Width / 2, 0, 0]}>
      {materials.map((material, i) => (
        <mesh key={i} position={[0, 0, (i - POOL_SIZE / 2) * 0.01]}>
          <planeGeometry args={[Width - 0.2, Height - 0.15]} />
          <primitive object={material} attach="material" />
        </mesh>
      ))}
    </group>
  );
}