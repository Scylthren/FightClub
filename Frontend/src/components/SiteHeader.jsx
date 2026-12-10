import { Link } from "react-router-dom";

// The dark bar across the top of every page. The title always leads back to
// the landing page, where you choose between the notebook and the channels.
// (useBookCamera measures .chronicle-header to keep the open book below it.)
export function SiteHeader({ section }) {
  return (
    <header className="chronicle-header">
      <h1>
        <Link to="/" className="site-title">
          Chronicle
        </Link>
      </h1>
      {section && <span className="site-section">{section}</span>}
    </header>
  );
}
