// A page is a list of entries ({ who, text }) already sized to fit one leaf
// by Production/prepare_data.py.
export function PageContent({ page, pageIndex, loading }) {
  if (!page) {
    return (
      <div className="leaf-html page page-empty">
        <p>{loading ? "Turning to the page…" : "This page is blank."}</p>
      </div>
    );
  }

  return (
    <div className="leaf-html page">
      <div className="entries">
        {page.map((entry, i) => (
          <div className="entry" key={i}>
            <p className="who">{entry.who}</p>
            <p className="body">{entry.text}</p>
          </div>
        ))}
      </div>
      <p className="page-num">{pageIndex + 1}</p>
    </div>
  );
}
