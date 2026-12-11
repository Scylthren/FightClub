import { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { renderLeaf } from "./drawLeaf.js";

// Leaves are cached by key (e.g. "secret-rp1:41") so turning back and forth
// doesn't redraw them. Only a handful are on screen at once (two static
// leaves plus the two sides of a turning sheet), so a small LRU is plenty;
// evicted textures free their GPU memory. Each leaf is about 9 MB on the GPU
// (1024×1621 RGBA plus mipmaps), so this keeps it near 90 MB, which phones
// can afford: enough for the visible leaves, a turn or two in flight, and
// stepping back a spread without redrawing.
const MAX_CACHED = 10;
const cache = new Map();

function getLeafTexture(gl, key, content) {
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const { canvas, meta } = renderLeaf(key, content);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = gl.capabilities.getMaxAnisotropy();
  texture.userData.meta = meta;
  cache.set(key, texture);
  while (cache.size > MAX_CACHED) {
    const [oldKey, old] = cache.entries().next().value;
    cache.delete(oldKey);
    old.dispose();
  }
  return texture;
}

// `key` must change whenever `content` would draw differently; the texture is
// rebuilt only when the key (or font readiness) changes.
export function useLeafTexture(key, content, fontsReady) {
  const { gl } = useThree();
  const fullKey = `${key}|${fontsReady ? "f" : "-"}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => getLeafTexture(gl, fullKey, content), [gl, fullKey]);
}
