// Draws one page leaf onto a canvas as a composition-notebook page: pale blue
// ruled lines, a red margin line, and the text written on the lines in a neat
// blue pen hand, with each speaker's name in the margin beside their first
// line. Laid out from leafLayout.json, the same numbers prepare_data.py
// paginates with (one wrapped line of text per rule).
//
// Page text lives in WebGL textures rather than DOM so a turning page can pass
// over it with correct depth.
//
// Content kinds:
//   { kind: "entries", entries: [{ who, text }], pageNumber }
//   { kind: "toc", channels: [{ id, name, pageCount }] }   (hover is an overlay)
//   { kind: "title", title, author }
//   { kind: "loading" } | { kind: "error" } | { kind: "blank" }
import layout from "./leafLayout.json";
import { LEAF_PX_H, LEAF_PX_W } from "./leafGeometry.js";
import { COVER_FONT } from "../textures/fonts.js";

export const TEX_W = 1024;
const SCALE = TEX_W / LEAF_PX_W;
export const TEX_H = Math.round(LEAF_PX_H * SCALE);

const PAPER = "#fbfaf4";
const RULE = "rgba(96, 150, 200, 0.55)";
const MARGIN_RULE = "rgba(214, 72, 72, 0.7)";
const INK = "#1e3366";
const INK_NAME = "#4d5f86";
const INK_SOFT = "#6f7b96";

const HAND = '"Patrick Hand", "Comic Sans MS", cursive';
const INK_FONT = `${layout.inkFontPx}px ${HAND}`;
const NAME_FONT = `${layout.nameFontPx}px ${HAND}`;
const TITLE_FONT = `${layout.inkFontPx + 5}px ${HAND}`;
const SMALL_FONT = `${layout.nameFontPx}px ${HAND}`;

// Every font drawn below, for useFontReady.
export const LEAF_FONTS = [INK_FONT, NAME_FONT, TITLE_FONT, `44px ${COVER_FONT}`];

const MARGIN_X = layout.marginLinePx;
const COL_X = MARGIN_X + layout.columnInsetPx;
const COLUMN = LEAF_PX_W - COL_X - layout.columnRightPx;
const LINES = layout.linesPerPage;
// Pagination fills LINES; a spare rule takes the occasional line it underestimates.
const MAX_LINES = layout.linesPerPage + layout.spareLines;
// Baseline of ruled line k (0-based); the text sits just above the rule.
const ruleY = (k) => layout.firstRulePx + k * layout.rulePx;
const baseline = (k) => ruleY(k) - 4;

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

// Off-white paper with a faint grain, the ruled lines and the red margin.
// Seeded by the page key so a page redraws identically.
function paintPaper(ctx, seedKey, { margin = true } = {}) {
  const rand = seededRandom(hash(seedKey));
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, LEAF_PX_W, LEAF_PX_H);

  ctx.lineWidth = 1 / SCALE;
  for (let i = 0; i < 260; i++) {
    ctx.strokeStyle = rand() > 0.5 ? "#e6e3d8" : "#dcdad0";
    ctx.globalAlpha = 0.15 + rand() * 0.2;
    const x = rand() * LEAF_PX_W;
    const y = rand() * LEAF_PX_H;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 2 + rand() * 6, y + (rand() - 0.5) * 1.5);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Pale blue rules across the whole page, under the top band.
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 0.8;
  for (let y = ruleY(0); y < LEAF_PX_H - 12; y += layout.rulePx) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(LEAF_PX_W, y);
    ctx.stroke();
  }
  if (margin) {
    ctx.strokeStyle = MARGIN_RULE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, 0);
    ctx.lineTo(MARGIN_X, LEAF_PX_H);
    ctx.stroke();
  }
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

// A name in the margin, right-aligned against the red line, shrunk to fit.
function drawMarginName(ctx, name, y, scale = 1) {
  ctx.font = scale < 1 ? `${layout.nameFontPx * scale}px ${HAND}` : NAME_FONT;
  const room = MARGIN_X - 8;
  const w = ctx.measureText(name).width;
  ctx.save();
  ctx.translate(MARGIN_X - 4, y);
  if (w > room) ctx.scale(room / w, 1);
  ctx.textAlign = "right";
  ctx.fillStyle = INK_NAME;
  ctx.fillText(name, 0, 0);
  ctx.restore();
}

function drawPageNumber(ctx, n) {
  if (n == null) return;
  ctx.font = SMALL_FONT;
  ctx.fillStyle = INK_SOFT;
  ctx.textAlign = "center";
  ctx.fillText(String(n), LEAF_PX_W / 2, layout.pageNumberYPx);
  ctx.textAlign = "left";
}

// Pagination (prepare_data.py) estimates line breaks from character counts,
// and a spare rule absorbs the odd extra line. If a page still has more lines
// than rules (a run of unusually wide glyphs), the whole page is written a
// little smaller and tighter, off the rules, rather than losing its last lines.
function drawEntries(ctx, { entries, pageNumber }) {
  ctx.textBaseline = "alphabetic";
  ctx.font = INK_FONT;
  const blocks = entries.map((entry) => ({ who: entry.who, lines: wrapText(ctx, entry.text, COLUMN) }));
  const total = blocks.reduce((n, b) => n + b.lines.length, 0);

  let lineY = baseline;
  let squeezed = 1;
  if (total > MAX_LINES) {
    squeezed = MAX_LINES / total;
    const step = layout.rulePx * squeezed;
    lineY = (k) => layout.firstRulePx + k * step - 4 * squeezed;
    if (import.meta.env.DEV) console.warn(`[leaf] page ${pageNumber}: ${total} lines on ${MAX_LINES} rules, squeezed`);
  }

  let k = 0;
  for (const { who, lines } of blocks) {
    drawMarginName(ctx, who, lineY(k), squeezed);
    ctx.font = squeezed < 1 ? `${layout.inkFontPx * squeezed}px ${HAND}` : INK_FONT;
    ctx.fillStyle = INK;
    for (const line of lines) {
      // The narrower font leaves room; measured at full size, a line fits.
      ctx.fillText(line, COL_X, lineY(k));
      k++;
    }
  }
  drawPageNumber(ctx, pageNumber);
  return { linesUsed: total, squeezed: squeezed < 1 };
}

function drawToc(ctx, { channels }) {
  ctx.textBaseline = "alphabetic";
  ctx.font = TITLE_FONT;
  ctx.fillStyle = INK;
  ctx.fillText("Contents", COL_X, ruleY(0) - 12);

  // One channel per ruled line from line 1; if there are more channels than
  // lines, the rows get tighter (off the rules) rather than spilling over.
  const first = 1;
  const avail = LINES - first;
  const step = channels.length > avail ? (avail * layout.rulePx) / channels.length : layout.rulePx;
  const rows = channels.map((c, i) => {
    const base = ruleY(first) - 4 + i * step;
    const y0 = base - step + 4;
    ctx.font = INK_FONT;
    ctx.fillStyle = INK;
    ctx.fillText(c.name, COL_X, base);
    if (c.pageCount != null) {
      ctx.font = SMALL_FONT;
      ctx.fillStyle = INK_SOFT;
      ctx.textAlign = "right";
      ctx.fillText(String(c.pageCount), LEAF_PX_W - layout.columnRightPx, base);
      ctx.textAlign = "left";
    }
    return { id: c.id, y0, y1: y0 + step };
  });
  return { rows };
}

function drawTitle(ctx, { title, author }) {
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.font = `44px ${COVER_FONT}`;
  ctx.fillText(title, LEAF_PX_W / 2, baseline(6));
  ctx.font = INK_FONT;
  ctx.fillStyle = INK_SOFT;
  ctx.fillText(author, LEAF_PX_W / 2, baseline(8));
  ctx.textAlign = "left";
}

function drawCentred(ctx, text) {
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";
  ctx.font = INK_FONT;
  ctx.fillStyle = INK_SOFT;
  ctx.fillText(text, LEAF_PX_W / 2, baseline(7));
  ctx.textAlign = "left";
}

// Returns { canvas, meta }. meta.rows holds the contents rows' y ranges in
// layout px, for hit-testing clicks and placing the hover highlight;
// meta.squeezed is true if an entries page had more lines than rules.
export function renderLeaf(key, content) {
  const canvas = document.createElement("canvas");
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext("2d");
  ctx.scale(SCALE, SCALE);
  paintPaper(ctx, key.split("|")[0], { margin: content?.kind !== "title" });

  let meta = {};
  switch (content?.kind) {
    case "entries":
      meta = drawEntries(ctx, content);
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
    case "error":
      drawCentred(ctx, "This channel couldn't be loaded.");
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
