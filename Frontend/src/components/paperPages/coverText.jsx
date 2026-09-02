export function CoverText({ title }) {
  return (
    <div
      style={{
        width: 260,
        height: 380,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "2rem",
        pointerEvents: "none",
        userSelect: "none",
      }}
    >
      <h1
        style={{
          fontFamily: "'Fraunces', serif",
          fontSize: "1.6rem",
          fontWeight: 600,
          color: "#f5e9d9",
          letterSpacing: "0.02em",
          textShadow: "0 1px 3px rgba(0,0,0,0.4)",
          margin: 0,
        }}
      >
        {title ?? "Untitled Chronicle"}
      </h1>
    </div>
  );
}