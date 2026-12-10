// The controls for reading one page at a time (portrait screens): a bar under
// the book with big thumb targets that stay put while the page moves.
// Buttons are marked aria-disabled rather than removed, so keyboard focus
// isn't dropped at the first or last page (as in bookControls.jsx).
export function BookBar({ status, page, pageCount, hasPrev, hasNext, onPrev, onNext, onClose, onContents }) {
  const reading = status === "page";
  const label = !reading ? "Contents" : pageCount ? `page ${page + 1} / ${pageCount}` : "";
  const button = (text, aria, enabled, onClick, className = "") => (
    <button
      type="button"
      className={`book-bar-btn ${className}`}
      aria-label={aria}
      aria-disabled={!enabled || undefined}
      onClick={() => enabled && onClick()}
    >
      {text}
    </button>
  );
  return (
    <nav className="book-bar" aria-label="Pages">
      {button("‹", "Previous page", hasPrev, onPrev)}
      <span className="book-bar-label">{label}</span>
      {button("›", "Next page", hasNext, onNext)}
      {button("☰", "Back to the contents", reading, onContents, "book-bar-btn--toc")}
      {button("✕", "Close the book", true, onClose, "book-bar-btn--close")}
    </nav>
  );
}
