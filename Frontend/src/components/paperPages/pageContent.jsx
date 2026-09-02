export function PageContent({ page, onNext, onPrev }) {
  if (!page) {
    return (
      <div style={{ width: 260, height: 380, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ fontFamily: "'Crimson Pro', serif", color: "#7a6a52" }}>
          End of chronicle.
        </p>
      </div>
    );
  }

  return (
    <div
      style={{
        width: 260,
        height: 380,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "1.5rem 1rem",
        fontFamily: "'Crimson Pro', serif",
        color: "#3a2f22",
      }}
    >
      <div style={{ overflowY: "auto" }}>
        <p
          style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: "0.75rem",
            color: "#8a6d3b",
            marginBottom: "0.4rem",
          }}
        >
          {page.who}
        </p>
        <p style={{ fontSize: "1rem", lineHeight: 1.6, margin: 0 }}>
          {page.text}
        </p>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1rem" }}>
        <button onClick={onPrev} style={{ fontFamily: "'IBM Plex Mono', monospace", background: "none", border: "1px solid #c9b99d", borderRadius: 4, padding: "0.3rem 0.6rem", cursor: "pointer" }}>
          ‹ prev
        </button>
        <button onClick={onNext} style={{ fontFamily: "'IBM Plex Mono', monospace", background: "none", border: "1px solid #c9b99d", borderRadius: 4, padding: "0.3rem 0.6rem", cursor: "pointer" }}>
          next ›
        </button>
      </div>
    </div>
  );
}