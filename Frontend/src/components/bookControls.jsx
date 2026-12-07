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

// Buttons stay mounted while a page turns (or at the last spread) and are
// marked aria-disabled instead, so keyboard focus isn't lost: a real
// `disabled` attribute or unmounting would drop focus back to the page.
// An arrow with nowhere to go (`end`) is also taken out of the Tab order; if it
// already had focus it keeps it.
function Corner({ position, label, className, onClick, inactive, end, children }) {
  return (
    <Html transform position={position} distanceFactor={HTML_DISTANCE_FACTOR} zIndexRange={[5, 0]}>
      <button
        type="button"
        className={`leaf-btn ${className}`}
        aria-label={label}
        aria-disabled={inactive || undefined}
        tabIndex={end ? -1 : undefined}
        title={label}
        onClick={(e) => {
          e.stopPropagation();
          if (!inactive) onClick();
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

// `busy` while a page is turning.
export function BookControls({ status, hasPrev, hasNext, onPrev, onNext, onClose, busy }) {
  if (status === "closed") return null;
  const bottom = -PAGE_HEIGHT / 2 + INSET;
  const left = LEFT_X - PAGE_WIDTH / 2 + INSET;
  const right = RIGHT_X + PAGE_WIDTH / 2 - INSET;
  const reading = status === "page";

  return (
    <>
      {reading && (
        <Corner
          position={[left, bottom, Z]}
          label="Previous pages"
          className={`leaf-btn--arrow${hasPrev ? "" : " leaf-btn--end"}`}
          inactive={busy || !hasPrev}
          end={!hasPrev}
          onClick={onPrev}
        >
          ‹
        </Corner>
      )}
      {reading && (
        <Corner
          position={[right, bottom, Z]}
          label="Next pages"
          className={`leaf-btn--arrow${hasNext ? "" : " leaf-btn--end"}`}
          inactive={busy || !hasNext}
          end={!hasNext}
          onClick={onNext}
        >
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
