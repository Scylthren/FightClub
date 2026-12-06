import { useEffect } from "react";

// Frees GPU memory for three.js objects (textures, materials, geometries)
// created in useMemo, when they're replaced or the component unmounts.
// Accepts a single object or an array. Safe under StrictMode: three.js
// re-uploads a disposed resource the next time it's rendered.
export function useDisposable(objects) {
  useEffect(
    () => () => {
      for (const obj of [].concat(objects ?? [])) obj?.dispose?.();
    },
    [objects]
  );
  return objects;
}
