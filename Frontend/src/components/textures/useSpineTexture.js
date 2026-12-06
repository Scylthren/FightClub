// useSpineTexture.js
import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";

// Generates a small tileable canvas encoding a woven-cloth bump pattern.
// Used for normalMap/roughnessMap only — never as `map`, so material color stays black.
function createWeaveCanvas(size = 64) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");

  // Base mid-gray = "neutral" bump height
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);

  // Alternating light/dark threads, offset per row to fake over-under weave
  const threadWidth = 4;
  for (let y = 0; y < size; y += threadWidth) {
    const rowOffset = (y / threadWidth) % 2 === 0 ? 0 : threadWidth / 2;
    for (let x = -threadWidth; x < size + threadWidth; x += threadWidth * 2) {
      ctx.fillStyle = "#6e6e6e";
      ctx.fillRect(x + rowOffset, y, threadWidth, threadWidth);
      ctx.fillStyle = "#969696";
      ctx.fillRect(x + rowOffset + threadWidth, y, threadWidth, threadWidth);
    }
  }

  // Light noise on top so it's not perfectly regular
  const imageData = ctx.getImageData(0, 0, size, size);
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (Math.random() - 0.5) * 20;
    data[i] += n;
    data[i + 1] += n;
    data[i + 2] += n;
  }
  ctx.putImageData(imageData, 0, 0);

  return canvas;
}

export const useSpineTexture = (repeatX = 40, repeatY = 60) => {
  const { gl } = useThree();

  return useMemo(() => {
    const canvas = createWeaveCanvas();
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = gl.capabilities.getMaxAnisotropy();
    texture.needsUpdate = true;
    return texture;
  }, [gl, repeatX, repeatY]);
};