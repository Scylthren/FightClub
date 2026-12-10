import { Link } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader.jsx";
import { useChannelIndex } from "../data/useChronicleData.js";

// Every channel, as a page of a notebook: name on the line, page count in the
// right margin.
export default function ChannelList() {
  const index = useChannelIndex();

  return (
    <>
      <SiteHeader section="Channels" />
      <div className="reader">
        <div className="paper paper--list">
          <h2 className="paper-title">Channels</h2>
          {!index ? (
            <p className="paper-note">Finding the channels…</p>
          ) : (
            <ul className="channel-list">
              {index.map((c) => (
                <li key={c.id}>
                  <Link to={`/channels/${c.id}`}>{c.name}</Link>
                  <span className="channel-pages">
                    {c.pageCount} {c.pageCount === 1 ? "page" : "pages"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
