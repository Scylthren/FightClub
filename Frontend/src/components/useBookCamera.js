import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { LEFT_X, RIGHT_X } from "./pages/leafGeometry.js";

// Closed: the original framing (pulled back if a very narrow screen would
// crop the cover). Open: move the camera in until the whole spread (both
// covers, plus the bookmark tail above the top edge) just fits in the part of
// the canvas the header doesn't cover, centred on the spine. One page at a
// time (portrait screens): frame just that page and pan between the two.
const CLOSED = { x: 0, y: 0, z: 6 };
const COVER_WIDTH = 1.8;
const CLOSED_WIDTH_SHARE = 0.85; // of the screen's width, at most
const SPREAD_REGION = { x0: -2.12, x1: 2.12, y0: -1.58, y1: 1.88 };
const PAGE_HALF = 0.98; // half a page plus a sliver of the spine or edge
const MARGIN_PX = 20;
const MARGIN_ONE_PAGE_PX = 8;
const EASE_RATE = 4; // per second; settles in about a second, with the cover swing

function headerHeight() {
  return document.querySelector(".chronicle-header")?.offsetHeight ?? 68;
}

function pageRegion(side) {
  const cx = side === "left" ? LEFT_X : RIGHT_X;
  return { x0: cx - PAGE_HALF, x1: cx + PAGE_HALF, y0: SPREAD_REGION.y0, y1: SPREAD_REGION.y1 };
}

export function fitOpenCamera({ width, height, fovDeg, headerPx, region = SPREAD_REGION, marginPx = MARGIN_PX }) {
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2);
  const regionW = region.x1 - region.x0;
  const regionH = region.y1 - region.y0;
  // Pixels per world unit at the book's plane that make the region fit.
  const ppu = Math.min((width - 2 * marginPx) / regionW, (height - headerPx - 2 * marginPx) / regionH);
  const z = height / (2 * tanHalf * ppu);
  // Centre the region in the visible area (below the header): moving the
  // camera up by headerPx/2 (in world units) moves the book down by as much.
  const x = (region.x0 + region.x1) / 2;
  const y = (region.y0 + region.y1) / 2 + headerPx / 2 / ppu;
  return { x, y, z };
}

function fitClosedCamera({ width, height, fovDeg }) {
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2);
  const visibleWidthPerZ = 2 * tanHalf * (width / height);
  return { ...CLOSED, z: Math.max(CLOSED.z, COVER_WIDTH / CLOSED_WIDTH_SHARE / visibleWidthPerZ) };
}

// `side` is null to frame the whole spread, or "left" / "right" for one page.
export function useBookCamera(isOpen, side = null) {
  const { camera, size } = useThree();
  const target = useMemo(() => {
    const view = { width: size.width, height: size.height, fovDeg: camera.fov };
    if (!isOpen) return fitClosedCamera(view);
    return side
      ? fitOpenCamera({ ...view, headerPx: headerHeight(), region: pageRegion(side), marginPx: MARGIN_ONE_PAGE_PX })
      : fitOpenCamera({ ...view, headerPx: headerHeight() });
  }, [isOpen, side, size.width, size.height, camera.fov]);

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-EASE_RATE * Math.min(dt, 0.1));
    camera.position.x += (target.x - camera.position.x) * k;
    camera.position.y += (target.y - camera.position.y) * k;
    camera.position.z += (target.z - camera.position.z) * k;
  });
}
