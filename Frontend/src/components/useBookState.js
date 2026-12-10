import { useCallback, useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

// The URL is the single source of truth for what the book shows:
//   #/book                  -> closed
//   #/contents              -> open on the table of contents
//   #/book/:channelId/:page -> reading the two-page spread whose left page is
//                              :page (always even; odd links normalize down)
// `channels` is the index ([{ id, name, pageCount }]) or null while loading.
export function useBookState(channels) {
  const { channelId, pageIndex: rawPage } = useParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const channel = channelId ? channels?.find((c) => c.id === channelId) ?? null : null;
  const pageCount = channel?.pageCount ?? 0;
  const parsedPage = Number.parseInt(rawPage ?? "0", 10);
  const pageIndex = Number.isFinite(parsedPage) ? parsedPage : 0;
  // Left page of the last spread.
  const lastSpread = Math.max(pageCount - 1, 0) - (Math.max(pageCount - 1, 0) % 2);

  // Validate the URL once data is available: unknown channel -> contents,
  // out-of-range page -> clamp, odd page -> the spread it's on.
  useEffect(() => {
    if (!channelId || !channels) return;
    if (!channel) {
      navigate("/contents", { replace: true });
      return;
    }
    const clamped = Math.min(Math.max(pageIndex, 0), lastSpread);
    const spread = clamped - (clamped % 2);
    if (spread !== pageIndex || String(spread) !== rawPage) {
      navigate(`/book/${channelId}/${spread}`, { replace: true });
    }
  }, [channelId, channels, channel, lastSpread, pageIndex, rawPage, navigate]);

  // While an unknown channel is being redirected, show the contents rather
  // than flashing the closed book.
  const unknownChannel = Boolean(channelId && channels && !channel);
  const status = channel ? "page" : pathname === "/contents" || unknownChannel ? "toc" : "closed";

  const openToc = useCallback(() => navigate("/contents"), [navigate]);
  const close = useCallback(() => navigate("/book"), [navigate]);

  const goChannel = useCallback((id) => navigate(`/book/${id}/0`), [navigate]);

  // Turns a whole spread. Going back from the first spread returns to the
  // contents, like turning back to the front of a real book.
  const turnPage = useCallback(
    (dir) => {
      if (!channel) return;
      if (dir < 0 && pageIndex === 0) return navigate("/contents");
      const next = pageIndex + 2 * dir;
      if (next < 0 || next > lastSpread) return;
      navigate(`/book/${channel.id}/${next}`);
    },
    [channel, lastSpread, pageIndex, navigate]
  );

  return {
    status,
    channel,
    pageIndex,
    hasPrev: status === "page",
    hasNext: status === "page" && pageIndex < lastSpread,
    actions: { openToc, close, goChannel, turnPage },
  };
}
