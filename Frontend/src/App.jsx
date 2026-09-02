import { HashRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Chronicle from "./pages/Chronicle.jsx";


export default function App() {
  return (
    <HashRouter>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Chronicle />} />
        </Routes>
      </main>
    </HashRouter>
  );
}
