const { sanitizePrices, priceFor, applyPrice, formatPrice, mergePrices } = require('../../src/core/prices');
const bundled = require('../../src/data/prices.json');

const table = sanitizePrices({
  updated: '2026-12-12',
  entries: [
    { kind: 'unique', name: "Griffon's Eye", nl: { typ: 12, top: 80 }, l: { typ: 7, top: 12 } },
    { kind: 'unique', name: 'Crown of Ages', nl: { typ: 12 } },
    { kind: 'rune', name: 'Ber', nl: { typ: 8.5 }, l: { typ: 24 } },
    { kind: 'rune', name: 'Um', nl: { typ: 0.3 } },
    { kind: 'base', name: 'Mage Plate', sockets: 3, nl: { typ: 1 } },
    { kind: 'base', name: 'Thresher', eth: true, sockets: 4, nl: { typ: 3 } },
    { kind: 'weird', name: 'x', nl: { typ: 1 } },
    { kind: 'rune', name: 'NoValue' },
    { kind: 'rune', name: 'Neg', nl: { typ: -1 } },
  ],
});
const NOW = Date.parse('2026-12-20T00:00:00Z');
const res = (kind, name, o = {}) => ({
  match: { kind, name, confident: true, score: 1 }, item: { ethereal: false, sockets: null, ...(o.item || {}) },
  ranges: o.ranges || [], def: o.def || null, verdict: o.verdict || { verdict: 'drop', reason: 'x' },
});

describe('prices', () => {
  it('sanitize keeps valid rows only', () => {
    expect(table.entries.map((e) => e.name)).toEqual(["Griffon's Eye", 'Crown of Ages', 'Ber', 'Um', 'Mage Plate', 'Thresher']);
    expect(sanitizePrices({ entries: [{ kind: 'rune', name: 'A', nl: { typ: 2, top: 1 } }] }).entries[0].nl).toEqual({ typ: 2 });
    expect(sanitizePrices(null).entries).toEqual([]);
  });

  it('bundled table is valid and dated', () => {
    const b = sanitizePrices(bundled);
    expect(b.entries.length).toBe(bundled.entries.length);
    expect(b.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('no price offline, for unsure matches, or without a table', () => {
    expect(priceFor(res('rune', 'Ber'), table, 'offline', NOW)).toBeNull();
    expect(priceFor({ ...res('rune', 'Ber'), match: { kind: 'rune', name: 'Ber', confident: false } }, table, 'ladder', NOW)).toBeNull();
    expect(priceFor(res('rune', 'Ber'), null, 'ladder', NOW)).toBeNull();
  });

  it('picks the column for the mode and flags missing ones', () => {
    expect(priceFor(res('rune', 'Ber'), table, 'ladder', NOW)).toMatchObject({ lo: 24, hi: 24 });
    expect(priceFor(res('rune', 'Ber'), table, 'nonladder', NOW)).toMatchObject({ lo: 8.5, hi: 8.5 });
    expect(priceFor(res('rune', 'Ber Rune'), table, 'ladder', NOW)).toMatchObject({ lo: 24, hi: 24 });
    expect(priceFor(res('unique', 'Crown of Ages'), table, 'ladder', NOW)).toMatchObject({ missing: true });
    expect(priceFor(res('unique', 'Shako'), table, 'ladder', NOW)).toMatchObject({ missing: true });
  });

  it('roll narrows the range between typical and top', () => {
    const p = (pct) => priceFor(res('unique', "Griffon's Eye", { ranges: [{ pct }, { pct: null }] }), table, 'nonladder', NOW);
    expect(p(20)).toMatchObject({ lo: 12 * 0.7, hi: 12, roll: 20 });
    expect(p(80)).toMatchObject({ lo: 12, hi: 46 });
    expect(p(100)).toMatchObject({ lo: 46, hi: 80 });
    expect(priceFor(res('unique', "Griffon's Eye"), table, 'nonladder', NOW)).toMatchObject({ lo: 12, hi: 80, roll: null });
  });

  it('bases match sockets and ethereal exactly', () => {
    const mp = (s) => priceFor(res('base', 'Mage Plate', { item: { sockets: s }, def: { name: 'Mage Plate' } }), table, 'nonladder', NOW);
    expect(mp(3)).toMatchObject({ lo: 1 });
    expect(mp(2)).toBeNull(); // bases not in the table show no price line
    const th = (eth) => priceFor(res('base', 'Thresher', { item: { sockets: 4, ethereal: eth }, def: { name: 'Thresher' } }), table, 'nonladder', NOW);
    expect(th(true)).toMatchObject({ lo: 3 });
    expect(th(false)).toBeNull();
  });

  it('flags old tables', () => {
    expect(priceFor(res('rune', 'Ber'), table, 'ladder', NOW).stale).toBe(false);
    expect(priceFor(res('rune', 'Ber'), table, 'ladder', Date.parse('2027-03-01T00:00:00Z')).stale).toBe(true);
  });

  it('formats Ist ranges and small runes', () => {
    expect(formatPrice({ lo: 7, hi: 12 })).toBe('7–12 Ist');
    expect(formatPrice({ lo: 8.5, hi: 8.5 })).toBe('≈ 8.5 Ist');
    expect(formatPrice({ lo: 0.3, hi: 0.3 })).toBe('≈ Um');
    expect(formatPrice({ lo: 0.01, hi: 0.01 })).toBe('< Lem');
    expect(formatPrice({ missing: true })).toBe('');
  });

  it('online, a priced item is lifted from drop to consider; offline untouched', () => {
    const r = applyPrice(res('unique', "Griffon's Eye"), table, 'ladder', 'vi', NOW);
    expect(r.verdict.verdict).toBe('consider');
    expect(r.verdict.reason).toMatch(/7–12 Ist/);
    const cheap = applyPrice(res('rune', 'Um'), table, 'nonladder', 'vi', NOW);
    expect(cheap.verdict.verdict).toBe('drop');
    const off = applyPrice(res('unique', "Griffon's Eye"), table, 'offline', 'vi', NOW);
    expect(off.price).toBeNull();
    expect(off.verdict.verdict).toBe('drop');
    const keep = applyPrice(res('rune', 'Ber', { verdict: { verdict: 'keep', reason: 'k' } }), table, 'ladder', 'en', NOW);
    expect(keep.verdict.verdict).toBe('keep');
    expect(applyPrice({ empty: true }, table, 'ladder')).toEqual({ empty: true });
  });
});

describe('charm and jewel patterns', () => {
  const pt = sanitizePrices({
    updated: '2026-12-12',
    entries: [
      { kind: 'pattern', name: 'SC 3/20/20', base: ['Small Charm'], conds: [{ text: 'maximum damage', min: 3 }, { text: 'attack rating', min: 20 }, { text: 'to life', min: 20 }], nl: { typ: 380 } },
      { kind: 'pattern', name: 'GC skiller', base: 'Grand Charm', conds: [{ re: "to [a-z ,'-]+ skills", min: 1 }], nl: { typ: 0.15 } },
      { kind: 'pattern', name: 'Jewel 40/15', base: ['Jewel'], conds: [{ text: 'enhanced damage', min: 40 }, { text: 'increased attack speed', min: 15 }], nl: { typ: 75 }, l: { typ: 30 } },
      { kind: 'pattern', name: 'Jewel 40 ED', base: ['Jewel'], conds: [{ text: 'enhanced damage', min: 40 }], nl: { typ: 0.4 } },
      { kind: 'pattern', name: 'bad regex', base: ['Jewel'], conds: [{ re: '([', min: 1 }], nl: { typ: 1 } },
      { kind: 'pattern', name: 'no base', conds: [{ text: 'x', min: 1 }], nl: { typ: 1 } },
    ],
  });
  const magic = (base, lines, quality = 'magic') => ({
    match: { kind: 'base', name: base, confident: true, score: 1 }, def: { name: base },
    item: { quality, lines, ethereal: false, sockets: null }, ranges: [], verdict: { verdict: 'drop', reason: 'x' },
  });

  it('drops invalid patterns', () => {
    expect(pt.entries.map((e) => e.name)).toEqual(['SC 3/20/20', 'GC skiller', 'Jewel 40/15', 'Jewel 40 ED']);
  });

  it('needs every condition at its minimum', () => {
    const sc = (d, ar, life) => priceFor(magic('Small Charm', ['Small Charm', `+${d} to Maximum Damage`, `+${ar} to Attack Rating`, `+${life} to Life`]), pt, 'nonladder', NOW);
    expect(sc(3, 20, 20)).toMatchObject({ lo: 380, pattern: 'SC 3/20/20' });
    expect(sc(3, 20, 19)).toBeNull();
    expect(sc(2, 20, 20)).toBeNull();
  });

  it('reads OCR-slipped lines and regex conditions', () => {
    expect(priceFor(magic('Grand Charm', ['Grand Charm', '*1 to Cold Skills (Sorceress Only)']), pt, 'nonladder', NOW)).toMatchObject({ pattern: 'GC skiller' });
    expect(priceFor(magic('Grand Charm', ['Grand Charm', '+12 to Life']), pt, 'nonladder', NOW)).toBeNull();
  });

  it('picks the most valuable matching pattern for the mode, rare jewels too', () => {
    const j = magic('Jewel', ['Jewel', '+40% Enhanced Damage', '15% Increased Attack Speed']);
    expect(priceFor(j, pt, 'nonladder', NOW)).toMatchObject({ lo: 75, pattern: 'Jewel 40/15' });
    expect(priceFor(j, pt, 'ladder', NOW)).toMatchObject({ lo: 30 });
    const r = magic('Jewel', ['Jewel', '+40% Enhanced Damage', '+5 to Strength'], 'rare');
    expect(priceFor(r, pt, 'nonladder', NOW)).toMatchObject({ pattern: 'Jewel 40 ED' });
    expect(priceFor(r, pt, 'ladder', NOW)).toBeNull();
  });

  it('a valuable charm is lifted to consider and named in the reason', () => {
    const r = applyPrice(magic('Small Charm', ['Small Charm', '+3 to Maximum Damage', '+20 to Attack Rating', '+20 to Life']), pt, 'nonladder', 'vi', NOW);
    expect(r.verdict.verdict).toBe('consider');
    expect(r.price.pattern).toBe('SC 3/20/20');
  });

  it('every bundled pattern is valid', () => {
    const b = sanitizePrices(bundled);
    expect(b.entries.filter((e) => e.kind === 'pattern').length).toBe(bundled.entries.filter((e) => e.kind === 'pattern').length);
  });
});

describe('mergePrices', () => {
  const b = sanitizePrices({ rev: 3, entries: [
    { kind: 'rune', name: 'Ber', nl: { typ: 8 } }, { kind: 'rune', name: 'Jah', nl: { typ: 9 } }, { kind: 'unique', name: 'New One', nl: { typ: 2 } },
  ] });
  it('no user table → built-in', () => {
    expect(mergePrices(b, null).entries).toHaveLength(3);
  });
  it('user edits win and new built-in rows are added', () => {
    const u = sanitizePrices({ basedOnRev: 2, entries: [{ kind: 'rune', name: 'Ber', nl: { typ: 20 } }] });
    const m = mergePrices(b, u);
    expect(m.entries.map((e) => [e.name, e.nl.typ])).toEqual([['Ber', 20], ['Jah', 9], ['New One', 2]]);
    expect(m.mergedRows).toBe(2);
  });
  it('rows the user deleted after the last built-in update stay deleted', () => {
    const u = sanitizePrices({ basedOnRev: 3, entries: [{ kind: 'rune', name: 'Ber', nl: { typ: 20 } }] });
    expect(mergePrices(b, u).entries).toHaveLength(1);
  });
  it('tables saved by 0.5.0 (no basedOnRev) get the new rows', () => {
    const u = sanitizePrices({ entries: [{ kind: 'rune', name: 'Ber', nl: { typ: 20 } }] });
    expect(mergePrices(b, u).entries).toHaveLength(3);
  });
});
