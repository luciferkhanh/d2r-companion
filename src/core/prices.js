'use strict';
// Trade value estimates from a hand-kept price table (src/data/prices.json, or the user's copy).
// Values are in Ist. Each entry: { kind, name, eth?, sockets?, nl?: {typ, top?}, l?: {typ, top?} }.
const { normalize } = require('./fuzzy');
const { t } = require('../i18n');

const KINDS = ['rune', 'unique', 'set', 'base'];
const STALE_DAYS = 45;
const num = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);

function cleanVal(v) {
  if (!v || num(v.typ) === null) return undefined;
  const top = num(v.top);
  return top !== null && top > v.typ ? { typ: v.typ, top } : { typ: v.typ };
}

/** Normalise a price table from disk or from the editor; invalid rows are dropped. */
function sanitizePrices(o) {
  const src = o && typeof o === 'object' ? o : {};
  const entries = (Array.isArray(src.entries) ? src.entries : []).map((e) => {
    if (!e || !KINDS.includes(e.kind) || typeof e.name !== 'string' || !e.name.trim()) return null;
    const out = { kind: e.kind, name: e.name.trim() };
    if (e.eth === true) out.eth = true;
    if (Number.isInteger(e.sockets) && e.sockets > 0 && e.sockets <= 6) out.sockets = e.sockets;
    const nl = cleanVal(e.nl); const l = cleanVal(e.l);
    if (nl) out.nl = nl;
    if (l) out.l = l;
    return nl || l ? out : null;
  }).filter(Boolean);
  const updated = /^\d{4}-\d{2}-\d{2}$/.test(src.updated) ? src.updated : null;
  return { updated, unit: 'Ist', realm: typeof src.realm === 'string' ? src.realm : 'PC Softcore', note: typeof src.note === 'string' ? src.note : '', entries };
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
  if (!m || !m.confident || !KINDS.includes(m.kind)) return null;
  const name = m.kind === 'base' ? (r.def && r.def.name) || m.name : m.name;
  const eth = !!(r.item && r.item.ethereal);
  const sockets = r.item && r.item.sockets;
  const e = findEntry(prices, m.kind, name, eth, sockets);
  const base = { mode, updated: prices.updated, stale: daysOld(prices.updated, today) > STALE_DAYS };
  const v = e && (mode === 'ladder' ? e.l : e.nl);
  if (!v) return { ...base, missing: true };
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

module.exports = { sanitizePrices, findEntry, priceFor, applyPrice, formatPrice, rollPct, STALE_DAYS };
