import { useRef } from "react";
import { BookOverlay } from "./bookOverlay";
import { Spine } from "./parts/spine";
import { FrontCover } from "./parts/frontCover";
import { ClosedPage } from "./parts/pageClosed";
import { BackCover } from "./parts/backCover";
import { PagePool } from "./parts/pagePool";
import { useSpring } from "@react-spring/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export function BookScene({ state, dispatch, channels }) {
  const channel = channels.find((c) => c.id === state.channelId);
  const bookRef = useRef();
  const { pointer, camera } = useThree();


  const { coverRotation } = useSpring({
    coverRotation: state.status === "closed" ? 0 : -Math.PI * 0.85,
    config: { tension: 120, friction: 20 },
  });

  useFrame(() => {
    if (!bookRef.current) return;

    const dist = Math.min(1, Math.hypot(pointer.x, pointer.y) * 3); 
    const targetY = pointer.x * 1.5 * dist;
    const targetX = -pointer.y * 0.9 * dist;

  bookRef.current.rotation.y = THREE.MathUtils.lerp(bookRef.current.rotation.y, targetY, 0.08);
  bookRef.current.rotation.x = THREE.MathUtils.lerp(bookRef.current.rotation.x, targetX, 0.08);

    // const targetZ = zoomed ? 3 : 5;
    // camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 0.08);
  });

  return (
    <group ref={bookRef} position={[-1, 0, 0]}>
      <FrontCover 
        title = {"The Seven"}
        author = {"dabestest"}
        rotation={coverRotation}
        onClick={() => dispatch({ type: state.status === "closed" ? "OPEN_TOC" : "CLOSE" })}
      />
      {state.status === "closed" && <ClosedPage />}
      <Spine  />
      <BackCover />
      <PagePool status={state.status} />
      <BookOverlay
        status={state.status}
        channel={channel}
        channels={channels}
        pageIndex={state.pageIndex}
        dispatch={dispatch}
        occludeRef={bookRef}
      />
    </group>
  );
}