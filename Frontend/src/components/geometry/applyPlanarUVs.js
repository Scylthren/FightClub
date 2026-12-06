// geometry/applyPlanarUVs.js
import * as THREE from 'three';

// Overwrites a geometry's UVs with a straightforward planar projection,
// mapping each vertex's (x, y) position to (u, v) in [0, 1].
// Needed because ExtrudeGeometry's default UV generator distorts badly
// on shapes with curves (like our rounded corners), stretching/compressing
// any texture sampled from it.
export function applyPlanarUVs(geometry, width, height) {
  const pos = geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv[i * 2] = (x + width / 2) / width;
    uv[i * 2 + 1] = (y + height / 2) / height;
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}