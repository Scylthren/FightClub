export function TocList({ channels, onSelect }) {
  return (
    <div className="leaf-html toc">
      <h2>Table of Contents</h2>
      <ul>
        {channels.map((channel) => (
          <li key={channel.id}>
            <button onClick={() => onSelect(channel.id)}>
              <span>{channel.name}</span>
              {channel.pageCount != null && <span className="count">{channel.pageCount}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
