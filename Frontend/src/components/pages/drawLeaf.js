// Draws one page leaf onto a canvas, laid out from leafLayout.json (the same
// numbers prepare_data.py paginates with). Page text lives in WebGL textures
// rather than DOM so a turning sheet can pass over it with correct depth.
//
// Content kinds:
//   { kind: "entries", entries: [{ who, text }], pageNumber }
//   { kind: "toc", channels: [{ id, name, pageCount }], hover }
//   { kind: "title", title, author }
//   { kind: "loading" } | { kind: "blank" }
import layout from "./leafLayout.json";
import { LEAF_PX_H, LEAF_PX_W } from "./leafGeometry.js";
import { COVER_FONT } from "../textures/fonts.js";

export const TEX_W = 1024;
const SCALE = TEX_W / LEAF_PX_W;
export const TEX_H = Math.round(LEAF_PX_H * SCALE);

const INK = "#3a2f22";
const INK_SOFT = "#7a6a52";
const LABEL = "#8a6535";
const LINK = "#5b3a29";
const LINK_HOVER = "#b5792e";
const RULE = "#c9b99d";

const BODY_FONT = `${layout.bodyFontPx}px "Crimson Pro", serif`;
const WHO_FONT = `${layout.whoFontPx}px "IBM Plex Mono", monospace`;
const SMALL_MONO = `10px "IBM Plex Mono", monospace`;
const COUNT_FONT = `11px "IBM Plex Mono", monospace`;
const TOC_TITLE_FONT = `600 18px "Fraunces", serif`;
const TOC_ROW_FONT = `15px "Crimson Pro", serif`;
const ITALIC_FONT = `italic ${layout.bodyFontPx}px "Crimson Pro", serif`;

// Every font drawn below, for useFontReady.
export const LEAF_FONTS = [BODY_FONT, WHO_FONT, COUNT_FONT, TOC_TITLE_FONT, TOC_ROW_FONT, ITALIC_FONT, `40px ${COVER_FONT}`];

const PAD_X = layout.paddingX;
const PAD_TOP = layout.paddingTop;
const PAD_BOTTOM = layout.paddingBottom;
const COLUMN = LEAF_PX_W - 2 * PAD_X;
const BODY_LINE = layout.bodyFontPx * layout.bodyLineHeight;
const TEXT_BOTTOM = LEAF_PX_H - PAD_BOTTOM - layout.pageNumberPx;

// ---------- paper ----------

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRandom(seed) {
  let s = seed || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Same look as textures/usePageTexture.js, but seeded so a leaf redraws the
// same every time it's rebuilt.
function paintPaper(ctx, seedKey) {
  const rand = seededRandom(hash(seedKey));
  ctx.fillStyle = "#fbf8f0";
  ctx.fillRect(0, 0, LEAF_PX_W, LEAF_PX_H);
  ctx.lineWidth = 1 / SCALE;
  for (let x = 0; x < LEAF_PX_W; x += 1.2) {
    ctx.strokeStyle = rand() > 0.5 ? "#dfe1dc" : "#cfd3ce";
    ctx.globalAlpha = 0.04 + rand() * 0.07;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, LEAF_PX_H);
    ctx.stroke();
  }
  for (let y = 0; y < LEAF_PX_H; y += 3) {
    ctx.strokeStyle = rand() > 0.5 ? "#e1e3de" : "#d2d5d0";
    ctx.globalAlpha = 0.05 + rand() * 0.09;
    const jitter = rand() * 0.6;
    ctx.beginPath();
    ctx.moveTo(0, y + jitter);
    ctx.lineTo(LEAF_PX_W, y + jitter);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// ---------- text ----------

function breakWord(ctx, word, maxWidth) {
  const parts = [];
  let current = "";
  for (const ch of word) {
    if (current && ctx.measureText(current + ch).width > maxWidth) {
      parts.push(current);
      current = ch;
    } else {
      current += ch;
    }
  }
  if (current) parts.push(current);
  return parts;
}

export function wrapText(ctx, text, maxWidth) {
  const lines = [];
  for (const segment of String(text).split("\n")) {
    let line = "";
    for (const raw of segment.split(/\s+/).filter(Boolean)) {
      const words = ctx.measureText(raw).width > maxWidth ? breakWord(ctx, raw, maxWidth) : [raw];
      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(candidate).width > maxWidth) {
          lines.push(line);
          line = word;
        } else {
          line = candidate;
        }
      }
    }
    lines.push(line);
  }
  return lines;
}

function drawPageNumber(ctx, n) {
  if (n == null) return;
  ctx.font = SMALL_MONO;
  ctx.fillStyle = INK_SOFT;
  ctx.textAlign = "center";
  ctx.fillText(String(n), LEAF_PX_W / 2, LEAF_PX_H - PAD_BOTTOM - 12);
  ctx.textAlign = "left";
}

function drawEntries(ctx, { entries, pageNumber }) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, LEAF_PX_W, TEXT_BOTTOM);
  ctx.clip();
  let y = PAD_TOP;
  entries.forEach((entry, i) => {
    if (i > 0) y += layout.entryGapPx;
    ctx.font = WHO_FONT;
    ctx.fillStyle = LABEL;
    ctx.fillText(entry.who, PAD_X, y + 1);
    y += layout.whoLinePx;
    ctx.font = BODY_FONT;
    ctx.fillStyle = INK;
    for (const line of wrapText(ctx, entry.text, COLUMN)) {
      ctx.fillText(line, PAD_X, y + (BODY_LINE - layout.bodyFontPx) / 2 - 1);
      y += BODY_LINE;
    }
  });
  ctx.restore();
  drawPageNumber(ctx, pageNumber);
}

function drawToc(ctx, { channels, hover }) {
  ctx.font = TOC_TITLE_FONT;
  ctx.fillStyle = INK;
  ctx.fillText("Table of Contents", PAD_X, PAD_TOP);
  const ruleY = PAD_TOP + 30;
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD_X, ruleY);
  ctx.lineTo(LEAF_PX_W - PAD_X, ruleY);
  ctx.stroke();

  const top = ruleY + 10;
  const rowH = Math.min(30, (LEAF_PX_H - PAD_BOTTOM - top) / Math.max(channels.length, 1));
  const rows = channels.map((c, i) => {
    const y0 = top + i * rowH;
    const isHover = c.id === hover;
    if (isHover) {
      ctx.fillStyle = "rgba(181, 121, 46, 0.10)";
      ctx.fillRect(PAD_X - 6, y0 + 1, COLUMN + 12, rowH - 2);
    }
    const mid = y0 + rowH / 2;
    ctx.textBaseline = "middle";
    ctx.font = TOC_ROW_FONT;
    ctx.fillStyle = isHover ? LINK_HOVER : LINK;
    ctx.fillText(c.name, PAD_X, mid);
    if (c.pageCount != null) {
      ctx.font = COUNT_FONT;
      ctx.fillStyle = INK_SOFT;
      ctx.textAlign = "right";
      ctx.fillText(String(c.pageCount), LEAF_PX_W - PAD_X, mid);
      ctx.textAlign = "left";
    }
    ctx.textBaseline = "top";
    return { id: c.id, y0, y1: y0 + rowH };
  });
  return { rows };
}

function drawTitle(ctx, { title, author }) {
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.font = `40px ${COVER_FONT}`;
  ctx.fillText(title, LEAF_PX_W / 2, LEAF_PX_H * 0.34);
  ctx.strokeStyle = RULE;
  ctx.beginPath();
  ctx.moveTo(LEAF_PX_W / 2 - 40, LEAF_PX_H * 0.34 + 58);
  ctx.lineTo(LEAF_PX_W / 2 + 40, LEAF_PX_H * 0.34 + 58);
  ctx.stroke();
  ctx.font = ITALIC_FONT;
  ctx.fillStyle = INK_SOFT;
  ctx.fillText(author, LEAF_PX_W / 2, LEAF_PX_H * 0.34 + 70);
  ctx.textAlign = "left";
}

function drawCentred(ctx, text) {
  ctx.textAlign = "center";
  ctx.font = ITALIC_FONT;
  ctx.fillStyle = INK_SOFT;
  ctx.fillText(text, LEAF_PX_W / 2, LEAF_PX_H * 0.45);
  ctx.textAlign = "left";
}

// Returns { canvas, meta }; meta.rows holds the contents rows' y ranges in
// layout px, for hit-testing clicks on the leaf.
export function renderLeaf(key, content) {
  const canvas = document.createElement("canvas");
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext("2d");
  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = "top";
  paintPaper(ctx, key.split("|")[0]);

  let meta = {};
  switch (content?.kind) {
    case "entries":
      drawEntries(ctx, content);
      break;
    case "toc":
      meta = drawToc(ctx, content);
      break;
    case "title":
      drawTitle(ctx, content);
      break;
    case "loading":
      drawCentred(ctx, "Turning to the page…");
      break;
    default:
      break;
  }
  return { canvas, meta };
}

// uv from a raycast hit (0..1, origin bottom-left) -> layout px from top-left.
export function uvToLeafPx(uv) {
  return { x: uv.x * LEAF_PX_W, y: (1 - uv.y) * LEAF_PX_H };
}
