// textures/marble.js
// Pure canvas-drawing utilities — no hooks, no React, usable from any texture hook.

// Lightweight value-noise (no external noise lib) — good enough for a marble field.
// The lattice hash is a pure function, so there's no per-cell cache to allocate
// or grow without bound (the old string-keyed cache did ~20M lookups per cover).
function makeValueNoise(seed = 1) {
  const rand = (ix, iy) => {
    const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  return (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = smooth(x - ix), fy = smooth(y - iy);
    const a = rand(ix, iy), b = rand(ix + 1, iy);
    const c = rand(ix, iy + 1), d = rand(ix + 1, iy + 1);
    return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
  };
}

// Fractal sum of octaves — gives the "turbulent" look marble needs.
function turbulence(noise, x, y, octaves = 5) {
  let sum = 0, amp = 1, freq = 1, maxAmp = 0;
  for (let i = 0; i < octaves; i++) {
    sum += Math.abs(noise(x * freq, y * freq) - 0.5) * amp;
    maxAmp += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / maxAmp;
}

// Marble is low-frequency, so it's computed at a reduced resolution and
// upscaled when drawn — a quarter of the pixel work for no visible loss.
const MARBLE_RES = 512;
const BASE_SCALE = 0.015 * (1024 / MARBLE_RES); // keeps vein size identical to the old 1024px render
const marbleCache = new Map();

function renderMarble(seed) {
  const size = MARBLE_RES;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const noise = makeValueNoise(seed);
  const imageData = ctx.createImageData(size, size);
  const data = imageData.data;
  const scale = BASE_SCALE; // lower = larger marble veins, higher = finer mottling

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;

      const warp = turbulence(noise, x * scale, y * scale) * 8;
      const marbleVal = Math.sin((x * scale + warp) * 3.0);
      const shade = (marbleVal + 1) / 2;

      const contrast = Math.pow(shade, 1.8);
      const gray = Math.floor(20 + contrast * 200);

      data[idx] = gray;
      data[idx + 1] = gray;
      data[idx + 2] = gray;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

// Draws a marble field into the given 2D context, stretched to width × height.
// Same seed always reproduces the same marble (and is computed only once per
// page load); different seeds give front/back covers distinct patterns.
export function drawMarble(ctx, width, height, seed = Math.random() * 1000) {
  if (!marbleCache.has(seed)) marbleCache.set(seed, renderMarble(seed));
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(marbleCache.get(seed), 0, 0, width, height);
}
