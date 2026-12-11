import { Link } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader.jsx";

// Start page: choose how to read. Two drawn icons, each a link: the composition
// notebook reads the channels page by page in 3D (and will hold the novel once
// it's written); the manila folder is a fast, scrolling view of every channel
// exactly as written. Hover/focus tilts the icon slightly and lights it up.

function NotebookIcon() {
  return (
    <svg viewBox="0 0 180 230" width="180" height="230" aria-hidden="true" focusable="false">
      <defs>
        {/* Composition-book marble: thresholded noise, black with white veins and blots. */}
        <filter id="nb-marble" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.055" numOctaves="4" seed="11" />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="discrete" tableValues="0.04 0.04 0.04 0.04 0.04 0.04 0.04 0.9 0.55 0.04 0.75 0.04 0.04 0.04 0.04 0.04" />
            <feFuncG type="discrete" tableValues="0.04 0.04 0.04 0.04 0.04 0.04 0.04 0.9 0.55 0.04 0.75 0.04 0.04 0.04 0.04 0.04" />
            <feFuncB type="discrete" tableValues="0.04 0.04 0.04 0.04 0.04 0.04 0.04 0.9 0.55 0.04 0.75 0.04 0.04 0.04 0.04 0.04" />
            <feFuncA type="table" tableValues="1 1" />
          </feComponentTransfer>
        </filter>
        <clipPath id="nb-cover-clip">
          <rect x="6" y="4" width="160" height="216" rx="4" />
        </clipPath>
      </defs>
      <rect x="12" y="8" width="160" height="216" rx="3" fill="#f3ead2" stroke="#cdbf9b" />
      <g className="nb-cover">
        <rect x="6" y="4" width="160" height="216" fill="#fff" filter="url(#nb-marble)" clipPath="url(#nb-cover-clip)" />
        <rect x="6" y="4" width="160" height="216" rx="4" fill="none" stroke="#000" />
        <rect x="6" y="4" width="25" height="216" rx="4" fill="#0a0a0a" />
        <rect x="52" y="48" width="96" height="70" fill="#fff" stroke="#000" strokeWidth="1.5" />
        <g stroke="#9bb3d6" strokeWidth="1">
          <line x1="60" y1="68" x2="140" y2="68" />
          <line x1="60" y1="82" x2="140" y2="82" />
          <line x1="60" y1="96" x2="140" y2="96" />
          <line x1="60" y1="108" x2="112" y2="108" />
        </g>
      </g>
    </svg>
  );
}

function FolderIcon() {
  return (
    <svg viewBox="0 0 220 170" width="220" height="170" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="fd-rules" width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="#fff" />
          <line x1="0" y1="9.5" x2="10" y2="9.5" stroke="#a9c6e8" strokeWidth="1" />
        </pattern>
        <linearGradient id="fd-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".18" />
        </linearGradient>
      </defs>
      <path
        d="M8 22a6 6 0 0 1 6-6h58l10 12h124a6 6 0 0 1 6 6v118a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z"
        fill="#d9b56c"
        stroke="#a98a45"
      />
      <g className="fd-sheets">
        <g transform="rotate(-2 110 60)">
          <rect x="22" y="22" width="170" height="90" fill="url(#fd-rules)" stroke="#c9cdd6" />
          <line x1="42" y1="22" x2="42" y2="112" stroke="#d64848" strokeWidth="1" />
        </g>
        <g transform="rotate(1.5 110 60)">
          <rect x="28" y="30" width="170" height="90" fill="url(#fd-rules)" stroke="#c9cdd6" />
          <line x1="48" y1="30" x2="48" y2="120" stroke="#d64848" strokeWidth="1" />
        </g>
      </g>
      <path
        d="M8 62a6 6 0 0 1 6-6h192a6 6 0 0 1 6 6v94a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z"
        fill="#e4c47e"
        stroke="#a98a45"
      />
      <path d="M8 120h204v36a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" fill="url(#fd-shade)" />
    </svg>
  );
}

export default function Landing() {
  return (
    <>
      <SiteHeader />
      <div className="landing">
        <p className="landing-intro">The Seven — how would you like to read?</p>
        <div className="landing-choices">
          <Link to="/book" className="landing-choice landing-choice--notebook">
            <span className="landing-icon">
              <NotebookIcon />
            </span>
            <span className="landing-name">The Notebook</span>
            <span className="landing-text">Open it and turn through page by page.</span>
          </Link>
          <Link to="/channels" className="landing-choice landing-choice--folder">
            <span className="landing-icon">
              <FolderIcon />
            </span>
            <span className="landing-name">Channels</span>
            <span className="landing-text">
              Scroll every channel as it was written, and jump to any page.
            </span>
          </Link>
        </div>
      </div>
    </>
  );
}
