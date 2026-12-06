// Fallback used when public/data/ hasn't been generated yet
// (run Production/prepare_data.py to produce the real thing).
export const SAMPLE_INDEX = [
  { id: "kharis-arrival", name: "Kharis' Arrival", pageCount: 1 },
  { id: "war-room", name: "The War Room", pageCount: 1 },
];

export const SAMPLE_CHANNELS = {
  "kharis-arrival": {
    id: "kharis-arrival",
    name: "Kharis' Arrival",
    pages: [
      [
        { who: "DM", text: "The gates of Veshtomar close behind you before the last cart has even cleared the threshold." },
        { who: "Kharis", text: "I keep my hood up and my hand near the hilt." },
      ],
    ],
  },
  "war-room": {
    id: "war-room",
    name: "The War Room",
    pages: [
      [{ who: "Reyna", text: "We move at dusk. If the garrison rotates on schedule, we have eleven minutes." }],
    ],
  },
};
