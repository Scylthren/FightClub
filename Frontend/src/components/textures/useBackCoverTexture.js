// textures/useBackCoverTexture.js
import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { drawMarble } from "./marble.js";
import { drawSpineBinding } from "./coverbinding.js";
import { useDisposable } from "../useDisposable.js";

// Different fixed seed from the front cover — same marble "recipe",
// visually distinct pattern, like two different sheets of the same material.
const BACK_SEED = 137;

export const useBackCoverTexture = () => {
  const { gl } = useThree();

  return useDisposable(useMemo(() => {
    const width = 1024, height = 1024;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");

    drawMarble(ctx, width, height, BACK_SEED);
    drawSpineBinding(ctx, width, height, 0.08, 'left'); // match hingeSide used in geometry

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = gl.capabilities.getMaxAnisotropy();
    texture.needsUpdate = true;
    return texture;
  }, [gl]));
};