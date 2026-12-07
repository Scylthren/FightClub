import layout from "./leafLayout.json";
import { Width } from "../geometry/bookGeometry.js";

// Size of one page leaf in world units, from the layout shared with the data
// pipeline (leafLayout.json), and the same size in layout px.
export const PAGE_WIDTH = layout.leafWidthUnits;
export const PAGE_HEIGHT = layout.leafHeightUnits;
export const LEAF_PX_W = PAGE_WIDTH * layout.pxPerUnit;
export const LEAF_PX_H = PAGE_HEIGHT * layout.pxPerUnit;

// Centres of the left and right leaves of the open spread (spine at x = 0).
export const LEFT_X = -Width / 2;
export const RIGHT_X = Width / 2;

// Height (z) of the paper surface on both sides of the open book. The open
// front cover's endpaper sits at about 0.152, so the left page block is a thin
// layer on top of it and the right block fills down to the back cover.
export const LEAF_Z = 0.16;

// drei <Html transform> renders 1px as distanceFactor / 400 world units; this
// makes 1 layout px on the page controls match 1 layout px on the canvas.
export const HTML_DISTANCE_FACTOR = 400 / layout.pxPerUnit;
