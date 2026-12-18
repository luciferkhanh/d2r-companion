'use strict';
// Turns a property row from the game tables ({stat, param, min, max}) into a tooltip-like line,
// using the "*Tooltip" templates from Properties.txt.

const CAST = /^(hit|gethit|kill|att|death|levelup)-skill$/; // min = chance, max = skill level
const TABS = [
  ['Bow and Crossbow', 'Amazon'], ['Passive and Magic', 'Amazon'], ['Javelin and Spear', 'Amazon'],
  ['Fire', 'Sorceress'], ['Lightning', 'Sorceress'], ['Cold', 'Sorceress'],
  ['Curses', 'Necromancer'], ['Poison and Bone', 'Necromancer'], ['Summoning', 'Necromancer'],
  ['Combat', 'Paladin'], ['Offensive Auras', 'Paladin'], ['Defensive Auras', 'Paladin'],
  ['Combat', 'Barbarian'], ['Masteries', 'Barbarian'], ['Warcries', 'Barbarian'],
  ['Summoning', 'Druid'], ['Shape Shifting', 'Druid'], ['Elemental', 'Druid'],
  ['Traps', 'Assassin'], ['Shadow Disciplines', 'Assassin'], ['Martial Arts', 'Assassin'],
];
const MONSTER = { 1: 'Returned' };

const range = (a, b) => (a === b ? String(a) : `${a}–${b}`);
const eighths = (v) => String(Math.round((v / 8) * 1000) / 1000);

function formatProp(p, templates) {
  const t = templates.find((x) => x.stat === p.stat);
  const val = range(p.min, p.max);
  if (!t) return `${p.stat}${p.param ? ` (${p.param})` : ''}: ${val}`;
  let s = t.template.replace(/\s+/g, ' ');
  const nums = (list) => { let i = 0; s = s.replace(/#/g, () => String(list[Math.min(i++, list.length - 1)])); };

  if (p.stat === 'skilltab') {
    const tab = TABS[Number(p.param)];
    s = s.replace(/\[[^\]]*\]/, tab ? tab[0] : `skill tab ${p.param}`);
    nums([val]);
    return tab ? `${s} (${tab[1]} only)` : s;
  }
  if (p.stat === 'dmg-pois') {
    const sec = p.param ? Math.round(Number(p.param) / 25) : null;
    return `+${range(p.min, p.max)} Poison Damage${sec ? ` over ${sec} seconds` : ''}`;
  }
  if (p.stat === 'reanimate') return s.replace(/\[[^\]]*\]/, MONSTER[p.param] || p.param);

  s = s.replace(/ \(\[Class\] only\)/, '').replace(/\[[^\]]*\]/g, p.param || '…');
  if (CAST.test(p.stat)) nums([p.min, p.max]);
  else if (p.stat === 'charged') nums([p.max, p.min, p.min]);
  else if (/^Adds #-#/.test(t.template)) { if (p.min === p.max) s = s.replace('#-#', '#'); nums([p.min, p.max]); }
  else if (p.stat.endsWith('/lvl')) {
    const per = p.param !== '' ? eighths(Number(p.param)) : range(eighths(p.min), eighths(p.max));
    s = s.replace('#', `${per} per level`);
    nums(['?']);
  } else nums([val]);
  return s.replace(/-(?:-|–)(\d)/, '-$1').replace(/^\+-/, '-').trim();
}

/** Merge rows of the same stat (two Sol runes → Damage Reduced by 14). */
function sumProps(list) {
  const out = [];
  for (const p of list) {
    const same = out.find((q) => q.stat === p.stat && q.param === p.param);
    if (same && !CAST.test(p.stat) && p.stat !== 'charged' && p.stat !== 'aura') { same.min += p.min; same.max += p.max; }
    else out.push({ ...p });
  }
  return out;
}

module.exports = { formatProp, sumProps };
