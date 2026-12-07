import { Html } from "@react-three/drei";
import {
  HTML_DISTANCE_FACTOR,
  LEAF_Z,
  LEFT_X,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  RIGHT_X,
} from "./pages/leafGeometry.js";

// Small controls printed in the corners of the open spread:
//   ‹ bottom-left of the left page, › bottom-right of the right page,
//   ✕ top-right of the right page.
// They're DOM (for focus and keyboard), anchored in 3D so they move with the
// book. Their events must not bubble into react-three-fiber, which would
// raycast the click against the pages underneath.
const stop = (e) => e.stopPropagation();
const INSET = 0.14;
const Z = LEAF_Z + 0.01;

function Corner({ position, label, className, onClick, children }) {
  return (
    <Html transform position={position} distanceFactor={HTML_DISTANCE_FACTOR} zIndexRange={[5, 0]}>
      <button
        type="button"
        className={`leaf-btn ${className}`}
        aria-label={label}
        title={label}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerDown={stop}
        onPointerUp={stop}
        onDoubleClick={stop}
      >
        {children}
      </button>
    </Html>
  );
}

export function BookControls({ status, hasPrev, hasNext, onPrev, onNext, onClose, hidden }) {
  if (status === "closed" || hidden) return null;
  const bottom = -PAGE_HEIGHT / 2 + INSET;
  const left = LEFT_X - PAGE_WIDTH / 2 + INSET;
  const right = RIGHT_X + PAGE_WIDTH / 2 - INSET;

  return (
    <>
      {hasPrev && (
        <Corner position={[left, bottom, Z]} label="Previous pages" className="leaf-btn--arrow" onClick={onPrev}>
          ‹
        </Corner>
      )}
      {hasNext && (
        <Corner position={[right, bottom, Z]} label="Next pages" className="leaf-btn--arrow" onClick={onNext}>
          ›
        </Corner>
      )}
      <Corner
        position={[RIGHT_X + PAGE_WIDTH / 2 - 0.11, PAGE_HEIGHT / 2 - 0.11, Z]}
        label="Close the book"
        className="leaf-btn--close"
        onClick={onClose}
      >
        ✕
      </Corner>
    </>
  );
}
