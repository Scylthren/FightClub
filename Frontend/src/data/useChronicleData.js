import { useEffect, useState } from "react";
import { getAssetPath } from "../components/paths.js";
import { SAMPLE_CHANNELS, SAMPLE_INDEX } from "./sample.js";

// Data layout produced by Production/prepare_data.py:
//   public/data/index.json      -> [{ id, name, pageCount }]
//   public/data/<id>.json       -> { id, name, pages: [[{ who, text }, ...], ...] }
// Channels are fetched lazily so the whole archive is never loaded at once.

const channelCache = new Map();
let usingSample = false;

async function fetchJson(path) {
  const res = await fetch(getAssetPath(path));
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

export function useChannelIndex() {
  const [index, setIndex] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchJson("data/index.json")
      .catch((err) => {
        console.warn("Falling back to sample chronicle data:", err.message);
        usingSample = true;
        return SAMPLE_INDEX;
      })
      .then((data) => !cancelled && setIndex(data));
    return () => { cancelled = true; };
  }, []);

  return index;
}

// Returns { data, error } for channel `id`. Results are tagged with the id they
// belong to and ignored if they don't match, so switching straight from one
// channel to another never shows the old channel's pages under the new id.
export function useChannel(id) {
  const [result, setResult] = useState(() =>
    id && channelCache.has(id) ? { id, data: channelCache.get(id), error: null } : null
  );

  useEffect(() => {
    if (!id) return setResult(null);
    if (channelCache.has(id)) return setResult({ id, data: channelCache.get(id), error: null });

    let cancelled = false;
    setResult(null);
    const load = usingSample
      ? Promise.resolve(SAMPLE_CHANNELS[id] ?? Promise.reject(new Error(`no sample data for ${id}`)))
      : fetchJson(`data/${id}.json`);
    load
      .then((data) => {
        channelCache.set(id, data);
        if (!cancelled) setResult({ id, data, error: null });
      })
      .catch((err) => {
        console.warn(`Couldn't load channel ${id}:`, err.message);
        if (!cancelled) setResult({ id, data: null, error: err.message });
      });
    return () => { cancelled = true; };
  }, [id]);

  if (!id) return { data: null, error: null };
  if (result?.id !== id) {
    // The effect hasn't caught up with a new id yet: use the cache if we can,
    // so revisiting a channel doesn't flash "loading" for a frame.
    return { data: channelCache.get(id) ?? null, error: null };
  }
  return { data: result.data, error: result.error };
}
