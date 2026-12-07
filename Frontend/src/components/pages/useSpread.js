import { useMemo } from "react";

// What each side of the open book shows, as { key, content } for drawLeaf.
// Keys must change whenever the drawing would, since textures are cached by key.
//   contents -> title page | table of contents
//   reading  -> page N     | page N + 1   (blank past the end; an error page if
//               the channel couldn't be loaded)
// The contents texture doesn't depend on which row is hovered: BookScene draws
// the hover highlight as a separate overlay, so hovering never redraws a page.
export function useSpread({ status, channels, channelId, pages, pageIndex, loading, error, title, author }) {
  return useMemo(() => {
    if (status === "toc") {
      return {
        left: { key: `title:${title}:${author}`, content: { kind: "title", title, author } },
        right: {
          key: `toc:${channels.map((c) => `${c.id}=${c.pageCount}`).join(",")}`,
          content: { kind: "toc", channels },
        },
      };
    }
    if (status === "page") {
      const side = (i) => {
        if (error) {
          return i % 2
            ? { key: `blank:error:${channelId}`, content: { kind: "blank" } }
            : { key: `error:${channelId}`, content: { kind: "error" } };
        }
        if (loading) return { key: `loading:${i % 2}`, content: { kind: "loading" } };
        const page = pages?.[i];
        if (!page) return { key: `blank:${channelId}:${i}`, content: { kind: "blank" } };
        return { key: `${channelId}:${i}`, content: { kind: "entries", entries: page, pageNumber: i + 1 } };
      };
      return { left: side(pageIndex), right: side(pageIndex + 1) };
    }
    return null;
  }, [status, channels, channelId, pages, pageIndex, loading, error, title, author]);
}
