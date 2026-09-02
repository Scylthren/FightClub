import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useMemo } from "react";

// Plain function — not a hook, safe to call in loops/pools
export function createPageTexture(gl) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 1024;
  const context = canvas.getContext("2d");

  const paperPalette = ["#f4efe6", "#efe4d1", "#e8dcc0", "#f7f2ea"];
  const base = paperPalette[Math.floor(Math.random() * paperPalette.length)];
  context.fillStyle = base;
  context.fillRect(0, 0, canvas.width, canvas.height);

  for (let x = 0; x < canvas.width; x += 4) {
    const shade = Math.random() > 0.5 ? "#d9cdb6" : "#c9b99d";
    context.strokeStyle = shade;
    context.globalAlpha = 0.12 + Math.random() * 0.25;
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, canvas.height);
    context.stroke();
  }

  for (let i = 0; i < canvas.height; i += 10) {
    const tone = Math.random() > 0.5 ? "#d8c8a5" : "#c7b99a";
    context.strokeStyle = tone;
    context.globalAlpha = 0.18 + Math.random() * 0.35;
    const jitter = Math.random() * 2;
    context.beginPath();
    context.moveTo(0, i + jitter);
    context.lineTo(canvas.width, i + jitter);
    context.stroke();
  }

  context.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 1);
  texture.anisotropy = gl.capabilities.getMaxAnisotropy();
  texture.needsUpdate = true;

  return texture;
}

// Hook wrapper for existing single-texture call sites
export function usePageTexture() {
  const { gl } = useThree();
  return useMemo(() => createPageTexture(gl), [gl]);
}