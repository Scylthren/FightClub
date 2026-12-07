import { useMemo, useState } from "react";
import * as THREE from "three";
import { animated, useSpring } from "@react-spring/three";
import { useDisposable } from "../useDisposable.js";
import { LEAF_Z, PAGE_HEIGHT } from "../pages/leafGeometry.js";

// A red cloth ribbon tucked between the pages near the spine. While reading
// it slides up so its notched tail sticks out above the book; clicking it
// opens the table of contents. It sits just under the right leaf, so only the
// part above the page's top edge is ever visible.
const RIBBON_W = 0.16;
const RIBBON_LEN = 0.9;
const NOTCH = 0.07;
const TAIL_SHOWN = 0.34; // how far the tail sticks out above the page
const X = 0.32; // distance from the spine, on the right page
const TOP = PAGE_HEIGHT / 2;

function ribbonShape() {
  const w = RIBBON_W / 2;
  const s = new THREE.Shape();
  s.moveTo(-w, 0);
  s.lineTo(w, 0);
  s.lineTo(w, RIBBON_LEN);
  s.lineTo(0, RIBBON_LEN - NOTCH); // V-notched tail
  s.lineTo(-w, RIBBON_LEN);
  s.closePath();
  return s;
}

// `z` (a react-spring value) follows the top of the right-hand pages, so the
// ribbon stays tucked under the paper while the book opens.
export function Bookmark({ visible, onClick, z = LEAF_Z - 0.0005 }) {
  const [hovered, setHovered] = useState(false);
  const geometry = useDisposable(useMemo(() => new THREE.ShapeGeometry(ribbonShape()), []));
  const material = useDisposable(useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#a3192b", roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide }),
    []
  ));

  // y of the ribbon's base: tail hidden under the page, shown, or lifted on hover.
  const hiddenY = TOP - RIBBON_LEN - 0.02;
  const shownY = TOP - RIBBON_LEN + TAIL_SHOWN + (hovered ? 0.05 : 0);
  const { y } = useSpring({ y: visible ? shownY : hiddenY, config: { tension: 170, friction: 22 } });

  return (
    <animated.mesh
      position-x={X}
      position-y={y}
      position-z={z}
      geometry={geometry}
      material={material}
      onClick={(e) => {
        e.stopPropagation();
        if (visible) onClick?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (!visible) return;
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "";
      }}
    />
  );
}
