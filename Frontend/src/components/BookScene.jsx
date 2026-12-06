import { useRef } from "react";
import { useSpring } from "@react-spring/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BookOverlay } from "./bookOverlay";
import { Spine } from "./parts/spine";
import { FrontCover } from "./parts/frontCover";
import { ClosedPage } from "./parts/pageClosed";
import { BackCover } from "./parts/backCover";
import { PagePool } from "./parts/pagePool";

// How strongly the book follows the pointer. Reading needs a nearly still book,
// otherwise the HTML page drifts away from the cursor you're clicking with.
const TILT_CLOSED = 0.35; // a gentle sway; at 1 the book turned edge-on near the screen edges
const TILT_OPEN = 0.12;

export function BookScene({ status, channels, page, pageIndex, loading, actions }) {
  const bookRef = useRef();
  const { pointer } = useThree();
  const isClosed = status === "closed";

  const { coverRotation } = useSpring({
    coverRotation: isClosed ? 0 : -Math.PI * 0.85,
    config: { tension: 120, friction: 20 },
  });

  useFrame(() => {
    if (!bookRef.current) return;
    const strength = isClosed ? TILT_CLOSED : TILT_OPEN;
    const dist = Math.min(1, Math.hypot(pointer.x, pointer.y) * 3);
    const targetY = pointer.x * 1.5 * dist * strength;
    const targetX = -pointer.y * 0.9 * dist * strength;

    const rot = bookRef.current.rotation;
    rot.y = THREE.MathUtils.lerp(rot.y, targetY, 0.08);
    rot.x = THREE.MathUtils.lerp(rot.x, targetX, 0.08);
  });

  return (
    <group ref={bookRef} position={[-1, 0, 0]}>
      <FrontCover
        title="The Seven"
        author="Himmothy"
        rotation={coverRotation}
        onClick={isClosed ? actions.openToc : actions.close}
      />
      {isClosed && <ClosedPage />}
      <Spine />
      <BackCover />
      <PagePool visible={!isClosed} />
      <BookOverlay
        status={status}
        channels={channels}
        page={page}
        pageIndex={pageIndex}
        loading={loading}
        onSelectChannel={actions.goChannel}
      />
    </group>
  );
}
