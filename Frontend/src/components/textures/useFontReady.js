import { useState, useEffect } from "react";

// Resolves true once every font spec (e.g. "64px 'Zeyada'") is loaded, so
// canvas text isn't drawn with a fallback font. Also resolves on failure so a
// blocked font CDN doesn't leave the cover blank forever.
export function useFontReady(specs) {
  const [ready, setReady] = useState(false);
  const key = specs.join("|");

  useEffect(() => {
    let cancelled = false;
    Promise.all(key.split("|").map((spec) => document.fonts.load(spec)))
      .catch((err) => console.warn("Cover font failed to load:", err))
      .then(() => {
        if (!cancelled) setReady(true);
      });
    return () => { cancelled = true; };
  }, [key]);

  return ready;
}
