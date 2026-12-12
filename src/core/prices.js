'use strict';
// Trade value estimates from a hand-kept price table (src/data/prices.json, or the user's copy).
// Values are in Ist. Each entry: { kind, name, eth?, sockets?, nl?: {typ, top?}, l?: {typ, top?} }.
const { normalize } = require('./fuzzy');
const { t } = require('../i18n');
const { fixOcr } = require('./stat-lines');

const KINDS = ['rune', 'unique', 'set', 'base', 'pattern'];
const ITEM_KINDS = ['rune', 'unique', 'set', 'base'];
const STALE_DAYS = 45;
const num = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);

function cleanVal(v) {
  if (!v || num(v.typ) === null) return undefined;
  const top = num(v.top);
  return top !== null && top > v.typ ? { typ: v.typ, top } : { typ: v.typ };
}

function cleanCond(c) {
  if (!c || num(c.min) === null) return null;
  const out = { min: c.min };
  if (typeof c.text === 'string' && c.text.trim()) out.text = c.text.trim().toLowerCase();
  else if (typeof c.re === 'string' && c.re.trim()) {
    try { new RegExp(c.re, 'i'); } catch { return null; }
    out.re = c.re;
  } else return null;
  if (Number.isInteger(c.n) && c.n >= 1 && c.n <= 3) out.n = c.n;
  return out;
}

/** Does one OCR line satisfy a condition? The n-th number on the line (default 1st) must be ≥ min. */
function lineMeets(line, c) {
  const l = line.toLowerCase();
  const hit = c.text ? l.includes(c.text) : new RegExp(c.re, 'i').test(line);
  if (!hit) return false;
  const nums = (line.match(/\d+/g) || []).map(Number);
  const v = nums[(c.n || 1) - 1];
  return typeof v === 'number' && v >= c.min;
}

/** Best (highest typical value for the mode) affix pattern matching a magic/rare charm or jewel. */
function matchPattern(prices, baseName, lines, col) {
  const fixed = (lines || []).map((l) => fixOcr(l));
  const n = normalize(baseName || '');
  let best = null;
  for (const e of prices.entries) {
    if (e.kind !== 'pattern' || !e[col] || !e.base.some((b) => normalize(b) === n)) continue;
    if (!e.conds.every((c) => fixed.some((l) => lineMeets(l, c)))) continue;
    if (!best || e[col].typ > best[col].typ) best = e;
  }
  return best;
}

/** Normalise a price table from disk or from the editor; invalid rows are dropped. */
function sanitizePrices(o) {
  const src = o && typeof o === 'object' ? o : {};
  const entries = (Array.isArray(src.entries) ? src.entries : []).map((e) => {
    if (!e || !KINDS.includes(e.kind) || typeof e.name !== 'string' || !e.name.trim()) return null;
    const out = { kind: e.kind, name: e.name.trim() };
    if (e.kind === 'pattern') {
      const base = (Array.isArray(e.base) ? e.base : [e.base]).filter((b) => typeof b === 'string' && b.trim()).map((b) => b.trim());
      const conds = (Array.isArray(e.conds) ? e.conds : []).map(cleanCond).filter(Boolean);
      if (!base.length || !conds.length) return null;
      out.base = base;
      out.conds = conds;
    }
    if (e.eth === true) out.eth = true;
    if (Number.isInteger(e.sockets) && e.sockets > 0 && e.sockets <= 6) out.sockets = e.sockets;
    const nl = cleanVal(e.nl); const l = cleanVal(e.l);
    if (nl) out.nl = nl;
    if (l) out.l = l;
    return nl || l ? out : null;
  }).filter(Boolean);
  const updated = /^\d{4}-\d{2}-\d{2}$/.test(src.updated) ? src.updated : null;
  const rev = Number.isInteger(src.rev) ? src.rev : 0;
  const basedOnRev = Number.isInteger(src.basedOnRev) ? src.basedOnRev : 0;
  return { rev, basedOnRev, updated, unit: 'Ist', realm: typeof src.realm === 'string' ? src.realm : 'PC Softcore', note: typeof src.note === 'string' ? src.note : '', entries };
}

const key = (kind, name) => {
  const n = normalize(name || '');
  return kind === 'rune' ? n.replace(/\s*rune$/, '') : n;
};

function findEntry(prices, kind, name, eth, sockets) {
  const n = key(kind, name);
  const cands = prices.entries.filter((e) => e.kind === kind && key(kind, e.name) === n);
  const score = (e) => (e.eth ? (eth ? 2 : -9) : 0) + (e.sockets ? (e.sockets === sockets ? 1 : -9) : 0);
  const best = cands.reduce((a, b) => (a && score(a) >= score(b) ? a : b), null);
  return best && score(best) >= 0 ? best : null;
}

function rollPct(ranges) {
  const p = (ranges || []).map((g) => g.pct).filter((x) => typeof x === 'number');
  return p.length ? Math.round(p.reduce((a, b) => a + b, 0) / p.length) : null;
}

/** Estimate from an entry's value for the mode and the item's roll (0–100 or null). */
function estimate(v, roll) {
  if (!v.top || roll === null) return { lo: v.typ, hi: v.top || v.typ };
  if (roll >= 95) return { lo: (v.typ + v.top) / 2, hi: v.top };
  if (roll >= 70) return { lo: v.typ, hi: (v.typ + v.top) / 2 };
  return { lo: v.typ * 0.7, hi: v.typ };
}

function daysOld(updated, today) {
  if (!updated) return Infinity;
  return Math.floor((today - Date.parse(`${updated}T00:00:00Z`)) / 86400000);
}

/** Price for a lookup result, or null when it doesn't apply (offline, unsure match, no table). */
function priceFor(r, prices, mode, today = Date.now()) {
  if (!r || r.empty || r.error || mode === 'offline' || !prices) return null;
  const m = r.match;
  if (!m || !m.confident || !ITEM_KINDS.includes(m.kind)) return null;
  const name = m.kind === 'base' ? (r.def && r.def.name) || m.name : m.name;
  const col = mode === 'ladder' ? 'l' : 'nl';
  const quality = r.item && r.item.quality;
  if (m.kind === 'base' && (quality === 'magic' || quality === 'rare')) {
    // Charms and jewels: priced by affix patterns only; anything else magic/rare has no price yet.
    const pat = matchPattern(prices, name, r.item.lines, col);
    if (!pat) return null;
    return { mode, updated: prices.updated, stale: daysOld(prices.updated, today) > STALE_DAYS, ...estimate(pat[col], null), roll: null, pattern: pat.name };
  }
  const eth = !!(r.item && r.item.ethereal);
  const sockets = r.item && r.item.sockets;
  const e = findEntry(prices, m.kind, name, eth, sockets);
  const base = { mode, updated: prices.updated, stale: daysOld(prices.updated, today) > STALE_DAYS };
  const v = e && e[col];
  if (!v) return m.kind === 'base' ? null : { ...base, missing: true };
  const roll = m.kind === 'unique' || m.kind === 'set' ? rollPct(r.ranges) : null;
  return { ...base, ...estimate(v, roll), roll };
}

const SMALL = [['Mal', 0.5], ['Um', 0.3], ['Pul', 0.17], ['Lem', 0.08]];
function fmtIst(v) {
  if (v >= 1) return `${Math.round(v * 10) / 10}`.replace(/\.0$/, '');
  return null;
}
/** "7–12 Ist", "≈ Um", "< Lem" */
function formatPrice(p) {
  if (!p || p.missing) return '';
  if (p.hi < 1) {
    if (p.hi < SMALL[SMALL.length - 1][1]) return '< Lem';
    const near = SMALL.reduce((a, b) => (Math.abs(b[1] - p.hi) < Math.abs(a[1] - p.hi) ? b : a));
    return `≈ ${near[0]}`;
  }
  const lo = fmtIst(Math.max(1, p.lo)); const hi = fmtIst(p.hi);
  return lo === hi ? `≈ ${hi} Ist` : `${lo}–${hi} Ist`;
}

/** Attach r.price and, online, lift a "drop" verdict when the item has trade value (≥ 1 Ist). */
function applyPrice(r, prices, mode, lang = 'vi', today = Date.now()) {
  const p = priceFor(r, prices, mode, today);
  if (!r || r.empty || r.error) return r;
  r.price = p;
  if (p && !p.missing && p.hi >= 1 && r.verdict && r.verdict.verdict === 'drop') {
    r.verdict = { verdict: 'consider', reason: t(lang, 'r.tradeValue', { v: formatPrice(p) }) };
  }
  return r;
}

const rowKey = (e) => [e.kind, normalize(e.name), e.eth ? 'eth' : '', e.sockets || ''].join('|');

/**
 * The user's edited table wins row by row. Rows added to the built-in table since the user last
 * saved (bundled.rev > user.basedOnRev) are appended; older built-in rows the user deleted stay deleted.
 */
function mergePrices(bundled, user) {
  if (!user) return { ...bundled };
  if (bundled.rev <= user.basedOnRev) return { ...user };
  const have = new Set(user.entries.map(rowKey));
  const added = bundled.entries.filter((e) => !have.has(rowKey(e)));
  return { ...user, entries: [...user.entries, ...added], note: bundled.note, mergedRows: added.length };
}

module.exports = { mergePrices, matchPattern, lineMeets, sanitizePrices, findEntry, priceFor, applyPrice, formatPrice, rollPct, STALE_DAYS };
