'use strict';

// D2R item-name colours (sRGB). Grey = socketed/ethereal plain items.
const PALETTE = [
  ['unique', [199, 179, 119]],
  ['set', [0, 255, 0]],
  ['rare', [255, 255, 100]],
  ['magic', [105, 105, 255]],
  ['crafted', [255, 168, 0]],
  ['normal', [255, 255, 255]],
  ['normal', [105, 105, 105]],
];
const TOL = 60;

function nearestQuality(rgb) {
  let best = 'unknown';
  let bestD = Infinity;
  for (const [q, c] of PALETTE) {
    const maxDiff = Math.max(...c.map((v, i) => Math.abs(v - rgb[i])));
    if (maxDiff <= TOL && maxDiff < bestD) { best = q; bestD = maxDiff; }
  }
  return best;
}

/** Read the colour of the first text line inside the tooltip box. */
function detectQuality(img, box) {
  if (!box) return 'unknown';
  const y1 = box.y + Math.max(20, Math.round(box.height / 8));
  // the name is the first row band that contains bright pixels
  let sum = [0, 0, 0];
  let n = 0;
  for (let y = box.y; y < Math.min(y1, box.y + box.height); y++) {
    for (let x = box.x; x < box.x + box.width; x++) {
      const i = (y * img.width + x) * 4;
      const r = img.data[i]; const g = img.data[i + 1]; const b = img.data[i + 2];
      if (Math.max(r, g, b) < 90) continue;
      sum[0] += r; sum[1] += g; sum[2] += b; n++;
    }
  }
  if (!n) return 'unknown';
  return nearestQuality(sum.map((s) => s / n));
}

module.exports = { detectQuality, nearestQuality, PALETTE };
