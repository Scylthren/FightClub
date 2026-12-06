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

export function useChannel(id) {
  const [channel, setChannel] = useState(() => (id ? channelCache.get(id) ?? null : null));

  useEffect(() => {
    if (!id) return setChannel(null);
    if (channelCache.has(id)) return setChannel(channelCache.get(id));

    let cancelled = false;
    setChannel(null);
    const load = usingSample
      ? Promise.resolve(SAMPLE_CHANNELS[id] ?? null)
      : fetchJson(`data/${id}.json`).catch(() => null);
    load.then((data) => {
      if (data) channelCache.set(id, data);
      if (!cancelled) setChannel(data);
    });
    return () => { cancelled = true; };
  }, [id]);

  return channel;
}
