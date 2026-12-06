// textures/useFrontCoverTexture.js
import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { COVER_FONT } from "./fonts.js";
import { drawMarble } from "./marble.js";
import { drawSpineBinding } from "./coverbinding.js";
import { useDisposable } from "../useDisposable.js";

function drawLabel(ctx, width, height, title, author, fontFamily) {
  const labelW = width * 0.55;
  const labelH = height * 0.28;
  const labelX = (width - labelW) / 2;
  const labelY = height * 0.20;

  ctx.fillStyle = "#f5f0e6";
  ctx.fillRect(labelX, labelY, labelW, labelH);
  ctx.strokeStyle = "#2a2a2a";
  ctx.lineWidth = 3;
  ctx.strokeRect(labelX + 8, labelY + 8, labelW - 16, labelH - 16);

  ctx.fillStyle = "#1a1a1a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // No bold: the script fonts only ship a regular weight (bold gets faux-synthesized).
  ctx.font = `${Math.floor(labelH * 0.22)}px ${fontFamily}`;
  ctx.fillText(title, width / 2, labelY + labelH * 0.4);

  ctx.font = `${Math.floor(labelH * 0.14)}px ${fontFamily}`;
  ctx.fillText(author, width / 2, labelY + labelH * 0.72);
}

// Fixed seed so the front cover's marble is stable across re-renders
// and doesn't redraw differently if useMemo ever reruns for unrelated reasons.
const FRONT_SEED = 42;

export const useFrontCoverTexture = (title, author, fontReady) => {
  const { gl } = useThree();

  return useDisposable(useMemo(() => {
    const width = 1024, height = 1024;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");

    drawMarble(ctx, width, height, FRONT_SEED);
    drawSpineBinding(ctx, width, height, 0.08, 'left');
    drawLabel(ctx, width, height, title, author, COVER_FONT);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = gl.capabilities.getMaxAnisotropy();
    texture.needsUpdate = true;
    return texture;
    // fontReady isn't read inside, but flipping it must redraw the label once the font exists.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, title, author, fontReady]));
};