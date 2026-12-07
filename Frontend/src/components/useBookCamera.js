import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

// Closed: the original framing. Open: move the camera in until the whole
// spread (both covers, plus the bookmark tail above the top edge) just fits in
// the part of the canvas the header doesn't cover, centred on the spine.
const CLOSED = { y: 0, z: 6 };
const OPEN_REGION = { x0: -2.12, x1: 2.12, y0: -1.58, y1: 1.88 };
const MARGIN_PX = 20;
const EASE_RATE = 4; // per second; settles in about a second, with the cover swing

function headerHeight() {
  return document.querySelector(".chronicle-header")?.offsetHeight ?? 68;
}

export function fitOpenCamera({ width, height, fovDeg, headerPx }) {
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2);
  const regionW = OPEN_REGION.x1 - OPEN_REGION.x0;
  const regionH = OPEN_REGION.y1 - OPEN_REGION.y0;
  // Pixels per world unit at the book's plane that make the region fit.
  const ppu = Math.min(
    (width - 2 * MARGIN_PX) / regionW,
    (height - headerPx - 2 * MARGIN_PX) / regionH
  );
  const z = height / (2 * tanHalf * ppu);
  // Centre the region in the visible area (below the header): moving the
  // camera up by headerPx/2 (in world units) moves the book down by as much.
  const yCentre = (OPEN_REGION.y0 + OPEN_REGION.y1) / 2;
  const y = yCentre + headerPx / 2 / ppu;
  return { y, z };
}

export function useBookCamera(isOpen) {
  const { camera, size } = useThree();
  const target = useMemo(
    () =>
      isOpen
        ? fitOpenCamera({ width: size.width, height: size.height, fovDeg: camera.fov, headerPx: headerHeight() })
        : CLOSED,
    [isOpen, size.width, size.height, camera.fov]
  );

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-EASE_RATE * Math.min(dt, 0.1));
    camera.position.y += (target.y - camera.position.y) * k;
    camera.position.z += (target.z - camera.position.z) * k;
  });
}
