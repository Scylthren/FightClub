import { HashRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Beginning from "./pages/Beginning.jsx";


export default function App() {
  return (
    <HashRouter>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Beginning />} />
        </Routes>
      </main>
    </HashRouter>
  );
}
