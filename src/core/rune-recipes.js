'use strict';
// Horadric Cube rune upgrades (CubeMain.txt): 3 El → Eld … 2 Cham + Flawless Emerald → Zod.
// The game data has no ladder flag on these; since D2R 2.4 they work in every mode.

/** Every upgrade step, lowest first: { from, qty, gem, to }. */
function runeRecipes(gd) {
  const byCode = Object.fromEntries(gd.runes.map((r) => [r.code, r]));
  return gd.runes.filter((r) => r.upgrade && byCode[r.upgrade.to])
    .sort((a, b) => a.rank - b.rank)
    .map((r) => ({ from: r.name, qty: r.upgrade.qty, gem: r.upgrade.gem, to: byCode[r.upgrade.to].name }));
}

/**
 * How one rune is made and what it makes, plus the cost of one in lower runes, up to `depth` steps down.
 * cost: [{ rune: 'Sur', count: 2, gems: { 'Flawless Amethyst': 1 } }, { rune: 'Lo', count: 4, gems: {...} }, …]
 */
function runeUpgrade(gd, name, depth = 4) {
  const steps = runeRecipes(gd);
  const madeFrom = steps.find((s) => s.to === name) || null;
  const makes = steps.find((s) => s.from === name) || null;
  const cost = [];
  let count = 1;
  const gems = {};
  let cur = madeFrom;
  while (cur && cost.length < depth) {
    if (cur.gem) gems[cur.gem] = (gems[cur.gem] || 0) + count;
    count *= cur.qty;
    cost.push({ rune: cur.from, count, gems: { ...gems } });
    const from = cur.from;
    cur = steps.find((s) => s.to === from);
  }
  return { madeFrom, makes, cost };
}

module.exports = { runeRecipes, runeUpgrade };
