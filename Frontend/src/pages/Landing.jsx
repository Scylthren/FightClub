import { Link } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader.jsx";

// Start page: choose how to read. The notebook reads the channels page by page
// in 3D (and will hold the novel once it's written); Channels is a fast,
// scrolling view of every channel exactly as written.
export default function Landing() {
  return (
    <>
      <SiteHeader />
      <div className="landing">
        <p className="landing-intro">The Seven — how would you like to read?</p>
        <div className="landing-choices">
          <Link to="/book" className="landing-card landing-card--notebook">
            <span className="landing-card-title">The Notebook</span>
            <span className="landing-card-text">
              Open the composition notebook and turn through it page by page.
            </span>
          </Link>
          <Link to="/channels" className="landing-card landing-card--paper">
            <span className="landing-card-title">Channels</span>
            <span className="landing-card-text">
              Scroll through every channel exactly as it was written, and jump to any page.
            </span>
          </Link>
        </div>
      </div>
    </>
  );
}
