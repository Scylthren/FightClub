export function TocList({ channels, onSelect }) {
  return (
    <div
      style={{
        width: 260,
        height: 380,
        overflowY: "auto",
        padding: "1.5rem 1rem",
        fontFamily: "'Crimson Pro', serif",
        color: "#3a2f22",
      }}
    >
      <h2
        style={{
          fontFamily: "'Fraunces', serif",
          fontSize: "1.1rem",
          margin: "0 0 1rem",
          borderBottom: "1px solid #c9b99d",
          paddingBottom: "0.5rem",
        }}
      >
        Table of Contents
      </h2>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {channels.map((channel) => (
          <li key={channel.id} style={{ marginBottom: "0.5rem" }}>
            <button
              onClick={() => onSelect(channel.id)}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
                width: "100%",
                padding: "0.4rem 0.5rem",
                fontFamily: "inherit",
                fontSize: "1rem",
                color: "#5b3a29",
                borderRadius: 4,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#b5792e")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "#5b3a29")}
            >
              {channel.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}