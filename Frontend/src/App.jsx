import { lazy, Suspense } from "react";
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing.jsx";
import ChannelList from "./pages/ChannelList.jsx";
import ChannelReader from "./pages/ChannelReader.jsx";

// The 3D notebook (three.js and friends) is loaded only when it's opened, so
// the landing page and the channel reader stay light.
const Chronicle = lazy(() => import("./pages/Chronicle.jsx"));

function Notebook() {
  return (
    <Suspense fallback={<p className="loading-note">Opening the notebook…</p>}>
      <Chronicle />
    </Suspense>
  );
}

export default function App() {
  return (
    <HashRouter>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Landing />} />
          {/* The notebook: closed, contents, and reading a spread. All three
              render the same component so the book animates between them. */}
          <Route path="/book" element={<Notebook />} />
          <Route path="/contents" element={<Notebook />} />
          <Route path="/book/:channelId/:pageIndex?" element={<Notebook />} />
          <Route path="/channels" element={<ChannelList />} />
          <Route path="/channels/:channelId" element={<ChannelReader />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </HashRouter>
  );
}
