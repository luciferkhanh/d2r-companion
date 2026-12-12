const { sanitizePrices, priceFor, applyPrice, formatPrice } = require('../../src/core/prices');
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
    expect(mp(2)).toMatchObject({ missing: true });
    const th = (eth) => priceFor(res('base', 'Thresher', { item: { sockets: 4, ethereal: eth }, def: { name: 'Thresher' } }), table, 'nonladder', NOW);
    expect(th(true)).toMatchObject({ lo: 3 });
    expect(th(false)).toMatchObject({ missing: true });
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
