// textures/marble.js
// Pure canvas-drawing utilities — no hooks, no React, usable from any texture hook.

// Lightweight value-noise (no external noise lib) — good enough for a marble field.
function makeValueNoise(seed = 1) {
  const grid = {};
  const rand = (ix, iy) => {
    const key = `${ix},${iy}`;
    if (grid[key] === undefined) {
      const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453;
      grid[key] = n - Math.floor(n);
    }
    return grid[key];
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

// Draws a marble field directly into the given 2D context.
// Pure function of (ctx, width, height, seed) — same seed always reproduces
// the same marble, different seeds give front/back covers distinct patterns
// while sharing the same visual "recipe".
export function drawMarble(ctx, width, height, seed = Math.random() * 1000) {
  const noise = makeValueNoise(seed);
  const imageData = ctx.createImageData(width, height);
  const data = imageData.data;

  const scale = 0.015; // lower = larger marble veins, higher = finer mottling

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;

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
}