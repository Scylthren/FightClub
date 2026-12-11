import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useLeafTexture } from "./useLeafTexture.js";
import { paperMaterial } from "./leaf.jsx";
import { LEAF_Z, PAGE_HEIGHT, PAGE_WIDTH, RIGHT_X } from "./leafGeometry.js";

// A page being turned: a sheet hinged at the spine that curls like paper as it
// goes over. Each frame the sheet is rebuilt by walking out from the spine one
// segment at a time, turning a little more per segment, so the paper bends
// without stretching:
//
//   θ(s, y) = θ₀(t) + dir · sin(πt) · ( −BEND · (s/W)²  +  CORNER · (s/W) · (½ − y/H) )
//
// θ₀ carries the sheet from flat-right (0) to flat-left (π). The BEND term
// makes the outer edge lag behind the spine side, so the page arcs; the
// CORNER term makes the bottom corner lead, as if lifted by a hand.
const SEGMENTS_X = 40;
const SEGMENTS_Y = 12;
const DURATION = 0.75; // seconds
const BEND = 0.9;
const CORNER = 0.45;
const LIFT = 0.03; // world units off the page surface mid-turn
const HINGE_GAP = RIGHT_X - PAGE_WIDTH / 2; // the leaf starts this far from the spine

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function makeGeometry() {
  // Laid out flat on the right page; positions are rewritten every frame.
  const geo = new THREE.PlaneGeometry(PAGE_WIDTH, PAGE_HEIGHT, SEGMENTS_X, SEGMENTS_Y);
  geo.translate(RIGHT_X, 0, 0);
  return geo;
}

// The back face: the same vertices (positions, normals and index are shared,
// so bending the front bends it too) with the texture mirrored left to right,
// since it's seen from behind. Mirroring the UVs rather than the texture means
// the back can use the cached leaf texture as it is.
function makeBackGeometry(front) {
  const back = new THREE.BufferGeometry();
  back.setIndex(front.index);
  back.setAttribute("position", front.attributes.position);
  back.setAttribute("normal", front.attributes.normal);
  const uv = front.attributes.uv.clone();
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  back.setAttribute("uv", uv);
  return back;
}

// Bends the geometry for progress t (0..1) in direction dir (+1 forward).
function bend(geo, t, dir) {
  const p = ease(t);
  const theta0 = Math.PI * (dir > 0 ? p : 1 - p);
  const wave = Math.sin(Math.PI * p) * dir;
  const pos = geo.attributes.position;
  const cols = SEGMENTS_X + 1;
  const ds = PAGE_WIDTH / SEGMENTS_X;
  const z0 = LEAF_Z + 0.002 + LIFT * Math.sin(Math.PI * p);

  for (let row = 0; row <= SEGMENTS_Y; row++) {
    const i0 = row * cols;
    const y = pos.getY(i0);
    const yn = y / PAGE_HEIGHT + 0.5; // 0 at the bottom edge, 1 at the top
    const angle = (s) => {
      const u = s / PAGE_WIDTH;
      const a = theta0 + wave * (-BEND * u * u + CORNER * u * (0.5 - yn));
      return Math.min(Math.PI, Math.max(0, a));
    };
    // From the spine out to the leaf's inner edge, then segment by segment.
    let a = angle(HINGE_GAP / 2);
    let x = HINGE_GAP * Math.cos(a);
    let z = HINGE_GAP * Math.sin(a);
    pos.setXYZ(i0, x, y, z0 + z);
    for (let col = 1; col < cols; col++) {
      a = angle(HINGE_GAP + (col - 0.5) * ds);
      x += ds * Math.cos(a);
      z += ds * Math.sin(a);
      pos.setXYZ(i0 + col, x, y, z0 + z);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

// `front` is the face up while the sheet lies on the right (the outgoing right
// page when turning forward); `back` is the face up once it lies on the left.
// `turnId` restarts the animation; onDone fires when the sheet lands.
export function TurningSheet({ turnId, dir, front, back, fontsReady, onDone }) {
  const geometry = useMemo(makeGeometry, []);
  const backGeometry = useMemo(() => makeBackGeometry(geometry), [geometry]);
  useEffect(
    () => () => {
      geometry.dispose();
      backGeometry.dispose();
    },
    [geometry, backGeometry],
  );

  const frontTex = useLeafTexture(front.key, front.content, fontsReady);
  const backTex = useLeafTexture(back.key, back.content, fontsReady);

  const start = useRef({ id: null, time: 0 });
  const done = useRef(false);

  useFrame(({ clock }) => {
    if (start.current.id !== turnId) {
      start.current = { id: turnId, time: clock.elapsedTime };
      done.current = false;
    }
    if (done.current) return;
    const t = Math.min(1, (clock.elapsedTime - start.current.time) / DURATION);
    bend(geometry, t, dir);
    if (t >= 1) {
      done.current = true;
      onDone?.(turnId);
    }
  });

  // Never culled: the bounding sphere is computed once from the flat layout,
  // while the sheet sweeps across the whole spread.
  return (
    <group>
      <mesh geometry={geometry} frustumCulled={false}>
        <meshStandardMaterial {...paperMaterial(frontTex, { side: THREE.FrontSide, emissiveIntensity: 0.6 })} />
      </mesh>
      <mesh geometry={backGeometry} frustumCulled={false}>
        <meshStandardMaterial {...paperMaterial(backTex, { side: THREE.BackSide, emissiveIntensity: 0.6 })} />
      </mesh>
    </group>
  );
}
