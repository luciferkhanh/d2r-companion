'use strict';

/** Compare read stat values with the unique/set definition → RangeCheck[]. */
function checkRanges(itemDef, stats) {
  const out = [];
  for (const p of (itemDef && itemDef.props) || []) {
    const s = (stats || []).find((x) => (x.aliases || [x.stat]).includes(p.stat));
    if (!s) continue;
    const variable = p.min < p.max;
    const pct = variable ? Math.round(Math.min(100, Math.max(0, ((s.value - p.min) / (p.max - p.min)) * 100))) : null;
    out.push({ stat: p.stat, value: s.value, min: p.min, max: p.max, pct });
  }
  return out;
}

module.exports = { checkRanges };
