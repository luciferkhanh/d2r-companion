'use strict';
const { normalize, similarity } = require('./fuzzy');
const { formatProp, sumProps } = require('./prop-text');
const { runeUpgrade } = require('./rune-recipes');

function entries(gd, kind) {
  const all = [];
  if (!kind || kind === 'runeword') for (const r of gd.runewords) all.push({ kind: 'runeword', id: r.id, name: r.name, runes: r.runes });
  if (!kind || kind === 'unique') for (const u of gd.uniques) all.push({ kind: 'unique', id: u.id, name: u.name, icon: u.baseCode });
  if (!kind || kind === 'set') for (const s of gd.sets) all.push({ kind: 'set', id: s.id, name: s.name, icon: s.baseCode });
  if (!kind || kind === 'rune') for (const r of gd.runes) all.push({ kind: 'rune', id: r.code, name: r.fullName, icon: r.code });
  return all;
}

/** Library search: name prefix/contains/typo-tolerant, plus "rune name → runewords using it". */
function searchLibrary(query, gd, kind) {
  const q = normalize(query);
  const list = entries(gd, kind);
  if (!q) return list.sort((a, b) => a.name.localeCompare(b.name)).map(({ runes, ...e }) => ({ ...e, score: 1 }));
  const rune = gd.runes.find((r) => normalize(r.name) === q || normalize(r.fullName) === q);
  const scored = list.map((e) => {
    const n = normalize(e.name);
    let score = similarity(q, e.name);
    if (n.startsWith(q)) score = Math.max(score, 0.97 - n.length / 1000);
    else if (n.includes(q)) score = Math.max(score, 0.9 - n.length / 1000);
    if (rune && e.runes && e.runes.includes(rune.name)) score = Math.max(score, 0.88);
    return { kind: e.kind, id: e.id, name: e.name, icon: e.icon || null, score };
  });
  return scored.filter((e) => e.score >= 0.6).sort((a, b) => b.score - a.score).slice(0, 60);
}

function propLines(props, gd) {
  return props.map((p) => formatProp(p, gd.statTemplates));
}

const slotOf = (b) => (b.typeChain.includes('weap') ? 'weapon' : b.typeChain.includes('shld') ? 'shield' : 'armor');

/** Rune bonuses of a runeword for each item slot it can go in (weapon / helm & armor / shield). */
function runeBonus(rw, gd) {
  const slots = new Set(gd.bases.filter((b) => b.kind !== 'misc' && b.maxSockets >= rw.sockets)
    .filter((b) => rw.itemTypes.some((t) => b.typeChain.includes(t)) && !rw.excludeTypes.some((t) => b.typeChain.includes(t)))
    .map(slotOf));
  return ['weapon', 'armor', 'shield'].filter((s) => slots.has(s)).map((slot) => ({
    slot,
    lines: propLines(sumProps(rw.runes.flatMap((n) => {
      const r = gd.runes.find((x) => x.name === n);
      return (r && r.mods && r.mods[slot]) || [];
    })), gd),
  }));
}

const TIER_ORDER = { normal: 0, exceptional: 1, elite: 2 };

/** Bases that can carry a runeword, weakest first (tier, then level requirement, then strength). */
function basesFor(rw, gd) {
  return gd.bases
    .filter((b) => b.kind !== 'misc' && b.maxSockets >= rw.sockets)
    .filter((b) => rw.itemTypes.some((t) => b.typeChain.includes(t)) && !rw.excludeTypes.some((t) => b.typeChain.includes(t)))
    .map((b) => ({ code: b.code, name: b.name, tier: b.tier, type: b.type, levelReq: b.levelReq, reqStr: b.reqStr, reqDex: b.reqDex, maxSockets: b.maxSockets }))
    .sort((a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier] || a.levelReq - b.levelReq || a.reqStr - b.reqStr || a.name.localeCompare(b.name));
}

/** Everything the library panel shows for one entry, or null. */
function details(kind, id, gd) {
  if (kind === 'runeword') {
    const r = gd.runewords.find((x) => x.id === id);
    return r ? { kind, ...r, bases: basesFor(r, gd), lines: propLines(r.props || [], gd), runeBonus: runeBonus(r, gd) } : null;
  }
  if (kind === 'rune') {
    const r = gd.runes.find((x) => x.code === id);
    if (!r) return null;
    return { kind, ...r, upgradeInfo: runeUpgrade(gd, r.name), usedIn: gd.runewords.filter((w) => w.runes.includes(r.name)).map((w) => w.name).sort() };
  }
  if (kind === 'unique' || kind === 'set') {
    const list = kind === 'unique' ? gd.uniques : gd.sets;
    const u = list.find((x) => x.id === id);
    if (!u) return null;
    const base = gd.baseByCode(u.baseCode);
    return { kind, ...u, baseName: base ? base.name : u.baseCode, lines: propLines(u.props, gd) };
  }
  return null;
}

module.exports = { searchLibrary, details, basesFor };
