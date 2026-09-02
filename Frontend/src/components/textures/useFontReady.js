import { useState, useEffect } from "react";

export function useFontReady(specs) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all(specs.map((spec) => document.fonts.load(spec))).then(() => {
      if (!cancelled) setReady(true);
    });
    return () => { cancelled = true; };
  }, [specs.join("|")]);

  return ready;
}
