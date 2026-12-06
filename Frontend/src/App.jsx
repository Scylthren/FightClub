import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import Chronicle from "./pages/Chronicle.jsx";

export default function App() {
  return (
    <HashRouter>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Chronicle />} />
          <Route path="/contents" element={<Chronicle />} />
          <Route path="/book/:channelId/:pageIndex?" element={<Chronicle />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </HashRouter>
  );
}
