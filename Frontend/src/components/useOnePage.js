import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";

// On a screen taller than it's wide (a phone held upright, a narrow window),
// a whole two-page spread is too small to read, so the book is read one page
// at a time: the camera frames one page of the open spread, and stepping
// either pans to the other page or turns the sheet.
const PORTRAIT = "(orientation: portrait)";

export function useOnePage() {
  const [onePage, setOnePage] = useState(() => window.matchMedia(PORTRAIT).matches);
  useEffect(() => {
    const mq = window.matchMedia(PORTRAIT);
    const onChange = () => setOnePage(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return onePage;
}

// Which page of the spread is in view ("left" | "right"), and stepping one
// page at a time. The side is remembered for the last spread it was chosen
// on: coming back to that spread (say, contents and then browser Back) returns
// to the same page, and any other spread starts on its left page. The contents
// always show the contents page, on the right; a spread without a right page
// (the end of an odd-length channel) always shows its left. Kept out of the
// URL: the URL still names the spread, and an odd page in a link opens on
// that spread's right page.
export function usePageSide(book) {
  const { status, channel, pageIndex, actions } = book;
  const { pageIndex: rawPage } = useParams();
  const pageCount = channel?.pageCount ?? 0;
  const where = status === "page" ? `${channel.id}:${pageIndex}` : status;

  const hasRight = status === "page" && pageIndex + 1 < pageCount;
  const [chosen, setChosen] = useState(null); // { where, side }
  const side = status === "toc" ? "right" : chosen?.where === where && hasRight ? chosen.side : "left";

  // An odd page in a link (before the book rounds it down to its spread).
  const channelId = channel?.id;
  useEffect(() => {
    const n = Number.parseInt(rawPage ?? "", 10);
    if (channelId && Number.isFinite(n) && n % 2 === 1) setChosen({ where: `${channelId}:${n - 1}`, side: "right" });
  }, [channelId, rawPage]);

  const hasNext = side === "left" ? hasRight : book.hasNext;
  const hasPrev = status === "page";

  const next = useCallback(() => {
    if (status !== "page") return;
    if (side === "left") {
      if (hasRight) setChosen({ where, side: "right" });
    } else if (book.hasNext) {
      setChosen({ where: `${channel.id}:${pageIndex + 2}`, side: "left" });
      actions.turnPage(1);
    }
  }, [status, side, hasRight, where, book.hasNext, channel, pageIndex, actions]);

  const prev = useCallback(() => {
    if (status !== "page") return;
    if (side === "right") setChosen({ where, side: "left" });
    else {
      if (pageIndex > 0) setChosen({ where: `${channel.id}:${pageIndex - 2}`, side: "right" });
      actions.turnPage(-1); // from the first page, back to the contents
    }
  }, [status, side, where, channel, pageIndex, actions]);

  // The page in view, 0-based (null on the contents or closed).
  const page = status === "page" ? pageIndex + (side === "right" ? 1 : 0) : null;
  return { side, page, hasNext, hasPrev, next, prev };
}
