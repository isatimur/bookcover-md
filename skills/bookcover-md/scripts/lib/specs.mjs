// Print specs and cover geometry. All lengths are in inches.
//
// Sources (Amazon KDP help, checked 2026-12):
//   Paperback cover: spine = page count x paper thickness per page
//     white 0.002252 in, cream 0.0025 in; bleed 0.125 in on top, bottom and outside
//     edges; text at least 0.125 in inside the trim; spine text only on books with
//     more than 79 pages, with 0.0625 in clear on each side of it.
//   Hardcover cover: 0.51 in wrap past every board edge, 0.4 in hinge beside the
//     spine, text 0.635 in from the book edge, barcode 0.76 in from the bottom
//     and 0.25 in from the hinge. KDP does not publish a hardcover spine formula,
//     so a hardcover needs spine_in from the KDP cover template.
//   Barcode area: 2 x 1.2 in, lower corner of the back cover next to the spine.
//   Page ranges: "Print options" table (black ink).
// See references/print-specs.md for the full list and worked examples.

export const TRIMS = {
  '5x8': { w: 5, h: 8, label: '5 × 8 in', pages: { white: [24, 828], cream: [24, 776] } },
  '5.5x8.5': { w: 5.5, h: 8.5, label: '5.5 × 8.5 in', pages: { white: [24, 828], cream: [24, 776] }, hardcover: true },
  '6x9': { w: 6, h: 9, label: '6 × 9 in', pages: { white: [24, 828], cream: [24, 776] }, hardcover: true },
  '8.5x11': { w: 8.5, h: 11, label: '8.5 × 11 in', pages: { white: [24, 590], cream: [24, 550] } },
  '8.25x8.25': { w: 8.25, h: 8.25, label: '8.25 × 8.25 in (square)', pages: { white: [24, 800], cream: [24, 750] } },
};
export const TRIM_IDS = Object.keys(TRIMS);

/** Paper thickness per page (one leaf side counts as one page), inches. KDP paperback values. */
export const PAPER = { white: 0.002252, cream: 0.0025 };
export const PAPER_IDS = Object.keys(PAPER);
export const BINDINGS = ['paperback', 'hardcover'];
export const HARDCOVER_PAGES = [75, 550];

export const BLEED = 0.125;
export const SAFE = 0.125;
export const SPINE_TEXT_MIN_PAGES = 80; // "more than 79 pages"
export const SPINE_TEXT_CLEARANCE = 0.0625;
export const HC_WRAP = 0.51;
export const HC_HINGE = 0.4;
export const HC_SAFE = 0.635 - 0.51; // 0.635 in from the board edge = 0.125 in inside the trim
export const BARCODE = { w: 2, h: 1.2, fromSpine: 0.25, fromBottom: 0.25 };
export const EBOOK = { w: 1600, h: 2560 };

/** Round to 4 decimals for output; keeps the arithmetic honest in tests. */
export const r4 = (n) => Math.round(n * 10000) / 10000;

/** Spine width in inches for a paperback, from KDP's per-page values. */
export function spineWidth(pages, paper = 'white') {
  const t = PAPER[paper];
  if (!t) throw new Error(`unknown paper "${paper}"; use one of: ${PAPER_IDS.join(', ')}`);
  return r4(pages * t);
}

/**
 * Every measurement of one full-wrap cover.
 * Panels are listed left to right as printed. Left-to-right books read back | spine | front;
 * right-to-left books (Arabic, Hebrew) bind on the right, so the wrap is front | spine | back.
 */
export function geometry({ trim, pages, paper = 'white', binding = 'paperback', spine_in, rtl = false }) {
  const t = TRIMS[trim];
  if (!t) throw new Error(`unknown trim "${trim}"; use one of: ${TRIM_IDS.join(', ')}`);
  const hard = binding === 'hardcover';
  const bleed = hard ? HC_WRAP : BLEED;
  const spine = hard ? r4(Number(spine_in)) : spineWidth(pages, paper);
  const hinge = hard ? HC_HINGE : 0;
  const width = r4(bleed * 2 + t.w * 2 + spine);
  const height = r4(bleed * 2 + t.h);
  const leftX = bleed;
  const spineX = r4(bleed + t.w);
  const rightX = r4(bleed + t.w + spine);
  const back = { x: rtl ? rightX : leftX, y: bleed, w: t.w, h: t.h, side: rtl ? 'right' : 'left' };
  const front = { x: rtl ? leftX : rightX, y: bleed, w: t.w, h: t.h, side: rtl ? 'left' : 'right' };
  const safe = hard ? HC_SAFE : SAFE;
  // Safe area inside each panel: `safe` from the trim, plus the hinge on the spine side.
  const safeOf = (p) => {
    const spineSide = p.side === 'left' ? 'right' : 'left';
    const l = safe + (spineSide === 'left' ? hinge : 0);
    const r = safe + (spineSide === 'right' ? hinge : 0);
    return { x: r4(p.x + l), y: r4(p.y + safe), w: r4(p.w - l - r), h: r4(p.h - 2 * safe) };
  };
  const bx = back.side === 'left'
    ? r4(back.x + back.w - hinge - BARCODE.fromSpine - BARCODE.w)
    : r4(back.x + hinge + BARCODE.fromSpine);
  const barcode = { x: bx, y: r4(back.y + back.h - BARCODE.fromBottom - BARCODE.h), w: BARCODE.w, h: BARCODE.h };
  const spineText = pages >= SPINE_TEXT_MIN_PAGES;
  return {
    trim, trimW: t.w, trimH: t.h, pages, paper, binding, rtl,
    bleed, spine, hinge, safe, width, height,
    spineX, spineBox: { x: spineX, y: bleed, w: spine, h: t.h },
    back, front, backSafe: safeOf(back), frontSafe: safeOf(front),
    barcode, spineText,
    spineTextWidth: r4(Math.max(0, spine - 2 * SPINE_TEXT_CLEARANCE)),
  };
}

/** One line that explains the spine width, for the info bar and the specs command. */
export function spineFormula(g) {
  if (g.binding === 'hardcover') return `spine ${g.spine} in (hardcover, from the KDP template)`;
  return `spine ${g.spine} in = ${g.pages} pages × ${PAPER[g.paper]} in (${g.paper} paper)`;
}
