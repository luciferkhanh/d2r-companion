'use strict';

const REGION_W = 1100;
const REGION_H = 1300;
// luma below the threshold counts as tooltip background; strict first so a dark scene
// behind the tooltip does not merge with it, looser for tooltips over bright ground
const DARK_STEPS = [12, 20, 28];
const BLOCK = 4;          // px per analysis block
const BLOCK_DARK = 0.9;   // share of dark pixels for a block to count as dark (high, so
                          // thin border/grid lines split the tooltip from inventory cells)
const MIN_FILL = 0.3;     // dark blocks / bbox: big text lines leave many holes
const MIN_CLEAN = 0.86;   // share of pixels that are tooltip-black or text-bright (scene/panel art is mid-grey)
const MAX_DIST = 160;     // tooltip must touch or sit near the cursor (px)
const MAX_DIST_ABOVE = 340; // …or sit straight above/below it: a 4-cell item puts the cursor far from its tooltip
const MAX_W = 900;        // biggest real tooltip at 1440p is ~650 x 950 px
const MAX_H = 1150;

const luma = (d, i) => (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000;

/** Screen area to grab around the cursor (tooltips sit above, or below when flipped). */
function captureRegion(cursor, screen) {
  const width = Math.min(REGION_W, screen.width);
  const height = Math.min(REGION_H, screen.height);
  const x = Math.max(0, Math.min(screen.width - width, Math.round(cursor.x - width / 2)));
  const y = Math.max(0, Math.min(screen.height - height, Math.round(cursor.y - height * 0.7)));
  return { x, y, width, height };
}

/** Copy a rectangle out of an RGBA image. */
function crop(img, r) {
  const out = Buffer.alloc(r.width * r.height * 4);
  for (let row = 0; row < r.height; row++) {
    const src = ((r.y + row) * img.width + r.x) * 4;
    img.data.copy(out, row * r.width * 4, src, src + r.width * 4);
  }
  return { data: out, width: r.width, height: r.height };
}

function darkBlocks(img, DARK) {
  const bw = Math.floor(img.width / BLOCK);
  const bh = Math.floor(img.height / BLOCK);
  const grid = new Uint8Array(bw * bh);
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      let dark = 0;
      for (let y = by * BLOCK; y < (by + 1) * BLOCK; y++) {
        for (let x = bx * BLOCK; x < (bx + 1) * BLOCK; x++) if (luma(img.data, (y * img.width + x) * 4) < DARK) dark++;
      }
      grid[by * bw + bx] = dark / (BLOCK * BLOCK) >= BLOCK_DARK ? 1 : 0;
    }
  }
  return { grid, bw, bh };
}

function components({ grid, bw, bh }) {
  const label = new Int32Array(bw * bh).fill(-1);
  const comps = [];
  const stack = [];
  for (let i = 0; i < grid.length; i++) {
    if (!grid[i] || label[i] !== -1) continue;
    const c = { x0: bw, y0: bh, x1: 0, y1: 0, count: 0 };
    label[i] = comps.length;
    stack.push(i);
    while (stack.length) {
      const j = stack.pop();
      const x = j % bw;
      const y = (j - x) / bw;
      c.count++;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x;
      if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      for (const n of [j - 1, j + 1, j - bw, j + bw]) {
        if (n < 0 || n >= grid.length) continue;
        if ((n === j - 1 && x === 0) || (n === j + 1 && x === bw - 1)) continue;
        if (grid[n] && label[n] === -1) { label[n] = comps.length; stack.push(n); }
      }
    }
    comps.push(c);
  }
  return comps;
}

function darkRatioCol(img, DARK, x, y0, y1) {
  let d = 0;
  for (let y = y0; y < y1; y++) if (luma(img.data, (y * img.width + x) * 4) < DARK) d++;
  return d / Math.max(1, y1 - y0);
}
function darkRatioRow(img, DARK, y, x0, x1) {
  let d = 0;
  for (let x = x0; x < x1; x++) if (luma(img.data, (y * img.width + x) * 4) < DARK) d++;
  return d / Math.max(1, x1 - x0);
}

/** Pixel-accurate edges: walk each edge outwards while the line is still mostly dark. */
function refine(img, DARK, b) {
  let { x0, y0, x1, y1 } = b;
  const ok = 0.6;
  const inY0 = y0 + 4; const inY1 = y1 - 4; const inX0 = x0 + 4; const inX1 = x1 - 4;
  while (x0 > 0 && darkRatioCol(img, DARK, x0 - 1, inY0, inY1) >= ok) x0--;
  while (x0 < x1 && darkRatioCol(img, DARK, x0, inY0, inY1) < ok) x0++;
  while (x1 < img.width - 1 && darkRatioCol(img, DARK, x1 + 1, inY0, inY1) >= ok) x1++;
  while (x1 > x0 && darkRatioCol(img, DARK, x1, inY0, inY1) < ok) x1--;
  while (y0 > 0 && darkRatioRow(img, DARK, y0 - 1, inX0, inX1) >= ok) y0--;
  while (y0 < y1 && darkRatioRow(img, DARK, y0, inX0, inX1) < ok) y0++;
  while (y1 < img.height - 1 && darkRatioRow(img, DARK, y1 + 1, inX0, inX1) >= ok) y1++;
  while (y1 > y0 && darkRatioRow(img, DARK, y1, inX0, inX1) < ok) y1--;
  return { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

// D2R draws every tooltip inside a 1-px frame of flat grey (68,68,68), the same grey as its
// separator lines. It stays exact over bright scenes and inventory art, where the dark-background
// test fails because the tooltip background is slightly see-through.
const FRAME_MIN = 64;
const FRAME_MAX = 72;
const MIN_RUN = 100;      // px: shortest frame edge we trust (narrowest tooltips are ~200 px)
const isFrame = (d, i) => d[i] >= FRAME_MIN && d[i] <= FRAME_MAX && Math.abs(d[i] - d[i + 1]) <= 3 && Math.abs(d[i + 1] - d[i + 2]) <= 3;

function frameRatioCol(img, x, y0, y1) {
  let n = 0;
  for (let y = y0; y <= y1; y++) if (isFrame(img.data, (y * img.width + x) * 4)) n++;
  return n / Math.max(1, y1 - y0 + 1);
}

/** Rectangles drawn with the tooltip frame grey; returns their insides, nearest the cursor first. */
function findFramed(img, cursor) {
  const runs = new Map(); // "x0:x1" -> [y...]
  for (let y = 0; y < img.height; y++) {
    let start = -1;
    for (let x = 0; x <= img.width; x++) {
      const on = x < img.width && isFrame(img.data, (y * img.width + x) * 4);
      if (on && start < 0) start = x;
      if (!on && start >= 0) {
        if (x - start >= MIN_RUN) {
          const key = `${start}:${x - 1}`;
          if (!runs.has(key)) runs.set(key, []);
          runs.get(key).push(y);
        }
        start = -1;
      }
    }
  }
  // the bottom edge and separators can start or end a pixel off the top edge: group runs within 2 px
  const groups = [];
  for (const [key, ys] of runs) {
    const [a, b] = key.split(':').map(Number);
    const g = groups.find((q) => Math.abs(q.x0 - a) <= 2 && Math.abs(q.x1 - b) <= 2);
    if (g) { g.ys.push(...ys); g.x0 = Math.min(g.x0, a); g.x1 = Math.max(g.x1, b); } else groups.push({ x0: a, x1: b, ys: [...ys] });
  }
  const cands = [];
  for (const g of groups) {
    const ys = g.ys.sort((p, q) => p - q);
    if (ys.length < 2) continue;
    const { x0, x1 } = g;
    const y0 = ys[0]; const y1 = ys[ys.length - 1];
    if (y1 - y0 < 40 || x1 - x0 > MAX_W || y1 - y0 > MAX_H) continue;
    // the left and right edges must be frame grey along most of the height
    // a tooltip pushed past the screen's (or game window's) edge has that side cut off: accept the other three
    const leftCut = x0 === 0;
    const rightCut = x1 === img.width - 1;
    if (leftCut && rightCut) continue;
    if ((!leftCut && frameRatioCol(img, x0, y0, y1) < 0.8) || (!rightCut && frameRatioCol(img, x1, y0, y1) < 0.8)) continue;
    const dx = Math.max(x0 - cursor.x, 0, cursor.x - x1);
    const dy = Math.max(y0 - cursor.y, 0, cursor.y - y1);
    const dist = Math.hypot(dx, dy);
    if (dist > (dx === 0 ? MAX_DIST_ABOVE : MAX_DIST)) continue;
    const bx = leftCut ? 0 : x0 + 1;
    cands.push({ dist, area: (x1 - x0) * (y1 - y0), box: { x: bx, y: y0 + 1, width: (rightCut ? x1 + 1 : x1) - bx, height: y1 - y0 - 1 } });
  }
  cands.sort((a, b) => a.dist - b.dist || b.area - a.area);
  return cands.length ? cands[0].box : null;
}

/** Find the tooltip rectangle near the cursor in an RGBA image, or null. */
function findTooltip(img, cursor) {
  const framed = findFramed(img, cursor);
  if (framed) return framed;
  // a too-strict threshold finds only part of a tooltip over bright ground, a too-loose one
  // merges it with a dark scene (rejected by the fill test) — so take the biggest clean box
  let best = null;
  for (const dark of DARK_STEPS) {
    const box = findWith(img, cursor, dark);
    if (box && (!best || box.width * box.height > best.width * best.height)) best = box;
  }
  return best;
}

/**
 * D2R draws thin grey separator lines inside a tooltip (stats | "Shift + Left Click…"), which cut
 * it into stacked dark sections. Stack sections with the same left/right edges back together.
 */
function mergeSections(comps) {
  const tol = 2; // blocks
  const list = comps.map((c) => ({ ...c }));
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < list.length && !merged; i++) {
      for (let j = 0; j < list.length && !merged; j++) {
        if (i === j) continue;
        const a = list[i]; const b = list[j];
        const gap = b.y0 - a.y1 - 1;
        if (gap < 0 || gap > 3) continue;
        // dense text can cut a section's corner off, so overlap is enough (edges are re-found by refine)
        const overlap = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) + 1;
        const narrow = Math.min(a.x1 - a.x0, b.x1 - b.x0) + 1;
        if (overlap < 0.6 * narrow && (Math.abs(a.x0 - b.x0) > tol || Math.abs(a.x1 - b.x1) > tol)) continue;
        list[i] = { x0: Math.min(a.x0, b.x0), y0: a.y0, x1: Math.max(a.x1, b.x1), y1: b.y1, count: a.count + b.count + gap * (a.x1 - a.x0 + 1) };
        list.splice(j, 1);
        merged = true;
      }
    }
  }
  return list;
}

function findWith(img, cursor, DARK) {
  const blocks = darkBlocks(img, DARK);
  const sections = components(blocks).filter((c) => (c.x1 - c.x0 + 1) * BLOCK >= 120 && (c.y1 - c.y0 + 1) * BLOCK >= 12);
  let best = null;
  for (const c of mergeSections(sections)) {
    const w = c.x1 - c.x0 + 1;
    const h = c.y1 - c.y0 + 1;
    if (w * BLOCK < 120 || h * BLOCK < 60) continue;
    if (w * BLOCK > MAX_W || h * BLOCK > MAX_H) continue; // a dark scene, not a tooltip
    const edges = (c.x0 === 0) + (c.y0 === 0) + (c.x1 >= blocks.bw - 1) + (c.y1 >= blocks.bh - 1);
    if (edges >= 3) continue;
    if (c.count / (w * h) < MIN_FILL) continue;
    const bx0 = c.x0 * BLOCK; const by0 = c.y0 * BLOCK;
    const bx1 = (c.x1 + 1) * BLOCK - 1; const by1 = (c.y1 + 1) * BLOCK - 1;
    const dx = Math.max(bx0 - cursor.x, 0, cursor.x - bx1);
    const dy = Math.max(by0 - cursor.y, 0, cursor.y - by1);
    const dist = Math.hypot(dx, dy);
    const inColumn = dx === 0;
    if (dist > (inColumn ? MAX_DIST_ABOVE : MAX_DIST)) continue;
    if (!best || dist < best.dist || (dist === best.dist && c.count > best.c.count)) best = { c, dist, b: { x0: bx0, y0: by0, x1: bx1, y1: by1 } };
  }
  if (!best) return null;
  const box = refine(img, DARK, best.b);
  return cleanliness(img, box) >= MIN_CLEAN ? box : null;
}

/** A real tooltip holds only near-black background and bright text; inventory art or a scene doesn't. */
function cleanliness(img, b) {
  let ok = 0;
  let n = 0;
  for (let y = b.y; y < b.y + b.height; y += 2) {
    for (let x = b.x; x < b.x + b.width; x += 2) {
      const i = (y * img.width + x) * 4;
      n++;
      if (luma(img.data, i) < 28 || Math.max(img.data[i], img.data[i + 1], img.data[i + 2]) > 90) ok++;
    }
  }
  return n ? ok / n : 0;
}

module.exports = { captureRegion, crop, findTooltip, findFramed, luma };
