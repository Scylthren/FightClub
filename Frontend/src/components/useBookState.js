import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

// The URL is the single source of truth for which channel/page is open:
//   #/                      -> closed (or table of contents, see `tocOpen`)
//   #/book/:channelId/:page -> reading that page
// The only local state is whether the cover is open on the table of contents,
// which isn't worth a URL of its own.
// `channels` is the index ([{ id, name, pageCount }]) or null while loading.
export function useBookState(channels) {
  const { channelId, pageIndex: rawPage } = useParams();
  const navigate = useNavigate();
  const [tocOpen, setTocOpen] = useState(false);

  const channel = channelId ? channels?.find((c) => c.id === channelId) ?? null : null;
  const pageCount = channel?.pageCount ?? 0;
  const parsedPage = Number.parseInt(rawPage ?? "0", 10);
  const pageIndex = Number.isFinite(parsedPage) ? parsedPage : 0;

  // Validate the URL once data is available: unknown channel -> contents,
  // out-of-range page -> clamp.
  useEffect(() => {
    if (!channelId || !channels) return;
    if (!channel) {
      setTocOpen(true);
      navigate("/", { replace: true });
      return;
    }
    const clamped = Math.min(Math.max(pageIndex, 0), Math.max(pageCount - 1, 0));
    if (clamped !== pageIndex || String(clamped) !== rawPage) {
      navigate(`/book/${channelId}/${clamped}`, { replace: true });
    }
  }, [channelId, channels, channel, pageCount, pageIndex, rawPage, navigate]);

  const status = channel ? "page" : tocOpen ? "toc" : "closed";

  const openToc = useCallback(() => {
    setTocOpen(true);
    if (channelId) navigate("/");
  }, [channelId, navigate]);

  const close = useCallback(() => {
    setTocOpen(false);
    if (channelId) navigate("/");
  }, [channelId, navigate]);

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
