'use strict';
const { normalize } = require('./fuzzy');
const { t } = require('../i18n');

const CHARMS = ['scha', 'mcha', 'lcha'];
const lookupCache = new WeakMap();

function tierOf(table, name) {
  if (!lookupCache.has(table)) {
    lookupCache.set(table, new Map(Object.entries(table || {}).map(([k, v]) => [normalize(k), v])));
  }
  return lookupCache.get(table).get(normalize(name)) || null;
}

const cut = (s) => (s.length > 80 ? `${s.slice(0, 79)}…` : s);
let LANG = 'vi';
const v = (verdict, key, params) => ({ verdict, reason: cut(t(LANG, key, params)) });

function rateUnique(input, rules) {
  const name = input.match.name;
  const tier = tierOf(rules.uniqueTiers, name) || 'C';
  const varying = (input.ranges || []).filter((r) => r.pct !== null);
  const avg = varying.length ? Math.round(varying.reduce((s, r) => s + r.pct, 0) / varying.length) : null;
  const roll = avg !== null ? t(LANG, 'r.roll', { avg }) : '';
  if (tier === 'S') return v('keep', 'r.uniqueS', { roll });
  if (tier === 'A') return v('keep', 'r.uniqueA', { roll });
  if (tier === 'B') {
    return avg !== null && avg >= 80
      ? v('keep', 'r.uniqueBgood', { avg })
      : v('consider', 'r.uniqueB', { roll });
  }
  if (tier === 'D') return v('drop', 'r.uniqueD');
  return v('consider', 'r.uniqueC', { roll });
}

function rateBase(input, rules) {
  const { item, def } = input;
  const name = (def && def.name) || input.match.name;
  const good = (rules.goodBases || []).find((b) => normalize(b.name) === normalize(name));
  const eth = item.ethereal ? t(LANG, 'r.eth') : '';
  if (good && (!item.sockets || good.sockets.includes(item.sockets))) {
    return v('keep', 'r.baseGood', { eth, note: good.note });
  }
  const usable = (input.runewords || []).filter((r) => !r.blocked);
  const top = usable.find((r) => r.tier === 'S' || r.tier === 'A');
  if (good) {
    // sockets are fixed: say plainly that the wanted runewords are out, and what still fits
    return top
      ? v('consider', 'r.baseFixedRw', { n: item.sockets, note: good.note, rw: top.name, runes: top.runes.join(' ') })
      : v('drop', 'r.baseFixed', { n: item.sockets, need: good.sockets.join('/'), note: good.note });
  }
  if (top) return v('consider', 'r.baseRw', { rw: top.name, runes: top.runes.join(' ') });
  if (item.sockets && usable.length) return v('drop', 'r.baseLowRw', { n: item.sockets, list: usable.slice(0, 3).map((r) => r.name).join(', ') });
  if (item.sockets) return v('drop', 'r.baseNoRw', { n: item.sockets });
  return v('drop', 'r.basePlain');
}

const goodCount = (rating) => rating.lines.filter((l) => l.grade === 'great' || l.grade === 'good').length;
const rated = (rating) => rating.lines.filter((l) => l.grade !== 'other').length;

/** Verdict from the stat lines alone (rare / magic / crafted, or when the name could not be read). */
function rateByStats(rating) {
  const n = goodCount(rating);
  if (rating.verdict === 'keep') return v('keep', 'r.statsKeep', { n });
  if (rating.verdict === 'consider') return v('consider', 'r.statsConsider', { n });
  return v('drop', 'r.statsDrop');
}

function rateAffixes(input, rules) {
  const chain = (input.def && input.def.typeChain) || [];
  const cat = chain.includes('jewl') ? 'jewel'
    : chain.some((t) => CHARMS.includes(t)) ? 'charm'
      : input.item.quality === 'magic' ? 'magic' : 'rare';
  const wanted = (rules.valuableAffixes && rules.valuableAffixes[cat]) || [];
  if (input.rating && input.rating.lines.some((l) => l.grade !== 'other')) return rateByStats(input.rating);
  const hits = (input.stats || []).filter((s) => (s.aliases || [s.stat]).some((a) => wanted.includes(a)));
  if (hits.length >= 2) return v('consider', 'r.affixMany', { n: hits.length });
  if (hits.length === 1 && (cat === 'charm' || cat === 'jewel' || cat === 'magic')) {
    return v('consider', 'r.affixOne', { line: hits[0].raw || hits[0].stat });
  }
  return v('drop', 'r.affixNone');
}

/** Decide keep / consider / drop / unsure for one looked-up item. */
function evaluate(input, rules, lang = 'vi') {
  LANG = lang;
  const { item, match } = input;
  if (item.unidentified) return v('consider', 'r.unid');
  if (!match || match.kind === 'none' || !match.confident) {
    // name not read: still rate what the stat lines say, and say the name is unsure
    if (input.rating && rated(input.rating) >= 2) {
      const r = rateByStats(input.rating);
      return { ...r, nameUnsure: true, reason: cut(`${t(LANG, 'r.nameUnsure')} ${r.reason}`) };
    }
    return v('unsure', 'r.unsure');
  }
  switch (match.kind) {
    case 'unique':
    case 'set': {
      const r = rateUnique(input, rules);
      // a unique the Builds tab recommends is worth keeping even when its tier is unknown
      const used = input.rating && input.rating.fit && input.rating.fit.usedBy;
      if (r.verdict === 'consider' && used && used.length) return v('keep', 'r.usedByBuild', { b: used.slice(0, 2).map((b) => b.name).join(', ') });
      return r;
    }
    case 'runeword': {
      const tier = tierOf(rules.runewordTiers, match.name) || 'C';
      return tier === 'S' || tier === 'A'
        ? v('keep', 'r.rwGood', { tier })
        : v('consider', 'r.rwMid');
    }
    case 'rune': {
      const rank = (input.def && input.def.rank) || 0;
      const name = (input.def && input.def.name) || match.name;
      return rank >= rules.runeMinKeepRank
        ? v('keep', 'r.runeHigh', { name, rank })
        : v('consider', 'r.runeLow', { name, rank });
    }
    default:
      if (['magic', 'rare', 'crafted'].includes(item.quality)) return rateAffixes(input, rules);
      return rateBase(input, rules);
  }
}

module.exports = { evaluate };
