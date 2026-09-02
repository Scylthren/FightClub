import { useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { useParams, useNavigate } from "react-router-dom";
import { BookScene } from "../components/BookScene.jsx";
import { useBookState } from "../components/useBookState.js";

// stand-in for the real per-channel JSON emitted by scripts/prepare-data.py
const CHANNELS = [
  { id: "kharis-arrival", name: "Kharis' Arrival", pages: [
    { who: "DM", text: "The gates of Veshtomar close behind you before the last cart has even cleared the threshold." },
    { who: "Kharis", text: "I keep my hood up and my hand near the hilt." },
  ]},
  { id: "war-room", name: "The War Room", pages: [
    { who: "Reyna", text: "We move at dusk. If the garrison rotates on schedule, we have eleven minutes." },
  ]},
];

export default function Chronicle() {
  const [state, dispatch] = useBookState();
  const { channelId, pageIndex } = useParams();
  const navigate = useNavigate();

  // hydrate from URL on load/refresh
  useEffect(() => {
    if (channelId) {
      dispatch({ type: "RESTORE", channelId, pageIndex: Number(pageIndex ?? 0) });
    }
  }, [channelId, pageIndex, dispatch]);

  // reflect state changes back to the URL so links/back-forward stay in sync
  function goToChannel(id) {
    dispatch({ type: "GO_CHANNEL", channelId: id });
    navigate(`/book/${id}/0`);
  }

  function turnPage(dir) {
    const chan = CHANNELS.find((c) => c.id === state.channelId);
    const next = state.pageIndex + dir;
    if (!chan || next < 0 || next >= chan.pages.length) return;
    dispatch({ type: "TURN_PAGE", dir });
    navigate(`/book/${state.channelId}/${next}`);
  }

  return (
    <>
      <header style={{ position: "absolute", top: 0, left: 0, right: 0, zIndex: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1rem", background: "#14110d", color: "#f6eeee" }}>
          <h1 style={{ fontFamily: "'Crimson Pro', serif", fontSize: "1.5rem", margin: 0 }}>Chronicle</h1>
        </div>
      </header>

      <div className="chronicle-page" style={{ position: "relative", background: "#d7ab71" }}>
        <Canvas camera={{ position: [0, 0, 6], fov: 45 }}>
          <ambientLight intensity={1.2} color="#f6eeee" />
          <pointLight position={[3, 3, 3]} color="#0db768" intensity={1.2} />
          <BookScene
            state={state}
            channels={CHANNELS}
            dispatch={(action) =>
              action.type === "GO_CHANNEL" ? goToChannel(action.channelId) : dispatch(action)
            }
          />
        </Canvas>
        {state.status === "page" && (
          <div style={{ position: "absolute", bottom: 24, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 16 }}>
            <button onClick={() => turnPage(-1)}>‹ prev</button>
            <button onClick={() => dispatch({ type: "CLOSE" })}>close</button>
            <button onClick={() => turnPage(1)}>next ›</button>
          </div>
        )}
      </div>
    </>
  );
}
