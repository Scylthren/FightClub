import { useCallback, useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

// The URL is the single source of truth for what the book shows:
//   #/                      -> closed
//   #/contents              -> open on the table of contents
//   #/book/:channelId/:page -> reading that page
// `channels` is the index ([{ id, name, pageCount }]) or null while loading.
export function useBookState(channels) {
  const { channelId, pageIndex: rawPage } = useParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const channel = channelId ? channels?.find((c) => c.id === channelId) ?? null : null;
  const pageCount = channel?.pageCount ?? 0;
  const parsedPage = Number.parseInt(rawPage ?? "0", 10);
  const pageIndex = Number.isFinite(parsedPage) ? parsedPage : 0;

  // Validate the URL once data is available: unknown channel -> contents,
  // out-of-range page -> clamp.
  useEffect(() => {
    if (!channelId || !channels) return;
    if (!channel) {
      navigate("/contents", { replace: true });
      return;
    }
    const clamped = Math.min(Math.max(pageIndex, 0), Math.max(pageCount - 1, 0));
    if (clamped !== pageIndex || String(clamped) !== rawPage) {
      navigate(`/book/${channelId}/${clamped}`, { replace: true });
    }
  }, [channelId, channels, channel, pageCount, pageIndex, rawPage, navigate]);

  // While an unknown channel is being redirected, show the contents rather
  // than flashing the closed book.
  const unknownChannel = Boolean(channelId && channels && !channel);
  const status = channel ? "page" : pathname === "/contents" || unknownChannel ? "toc" : "closed";

  const openToc = useCallback(() => navigate("/contents"), [navigate]);
  const close = useCallback(() => navigate("/"), [navigate]);

  const goChannel = useCallback((id) => navigate(`/book/${id}/0`), [navigate]);

  const turnPage = useCallback(
    (dir) => {
      if (!channel) return;
      const next = pageIndex + dir;
      if (next < 0 || next >= pageCount) return;
      navigate(`/book/${channel.id}/${next}`);
    },
    [channel, pageCount, pageIndex, navigate]
  );

  return {
    status,
    channel,
    pageIndex,
    actions: { openToc, close, goChannel, turnPage },
  };
}
