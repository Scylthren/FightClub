// geometry/roundedCoverShape.js
// Pure shape builder — no hooks, reusable by both covers, same spirit as your
// texture/material split: this just describes geometry, nothing else.
import * as THREE from 'three';

export function createRoundedCoverShape(width, height, radius, hingeSide = 'left') {
  const w = width / 2;
  const h = height / 2;
  const r = Math.min(radius, w, h); // clamp so it can't exceed the shape itself

  const shape = new THREE.Shape();

  if (hingeSide === 'left') {
    // Spine edge (left) stays perfectly square; only the two right corners round.
    shape.moveTo(-w, -h);
    shape.lineTo(w - r, -h);
    shape.quadraticCurveTo(w, -h, w, -h + r);
    shape.lineTo(w, h - r);
    shape.quadraticCurveTo(w, h, w - r, h);
    shape.lineTo(-w, h);
    shape.closePath();
  } else {
    // Mirrored, for a back cover authored with its hinge on the right
    // instead of relying on a parent-level mirror transform.
    shape.moveTo(w, -h);
    shape.lineTo(-w + r, -h);
    shape.quadraticCurveTo(-w, -h, -w, -h + r);
    shape.lineTo(-w, h - r);
    shape.quadraticCurveTo(-w, h, -w + r, h);
    shape.lineTo(w, h);
    shape.closePath();
  }

  return shape;
}