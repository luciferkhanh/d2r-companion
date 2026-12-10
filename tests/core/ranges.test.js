const path = require('path');
const { checkRanges } = require('../../src/core/ranges');
const { loadGameData } = require('../../src/core/gamedata');
const gd = loadGameData(path.join(__dirname, '../../data/build'));
const mesh = gd.byId('unique', 'Arachnid Mesh');
const st = (stat, value, aliases = [stat]) => ({ stat, value, aliases, raw: '' });

describe('checkRanges', () => {
  it('scores a variable stat against its range (Arachnid Mesh ED 90–120)', () => {
    expect(checkRanges(mesh, [st('ac%', 120)])).toContainEqual({ stat: 'ac%', value: 120, min: 90, max: 120, pct: 100 });
    expect(checkRanges(mesh, [st('ac%', 105)]).find((r) => r.stat === 'ac%').pct).toBe(50);
  });
  it('fixed stats get pct null and match through aliases', () => {
    const r = checkRanges(mesh, [st('cast1', 20, ['cast1', 'cast2', 'cast3'])]);
    expect(r).toContainEqual({ stat: 'cast2', value: 20, min: 20, max: 20, pct: null });
  });
  it('clamps out-of-range OCR values to 0..100', () => {
    expect(checkRanges(mesh, [st('ac%', 140)])[0].pct).toBe(100);
  });
  it('skips props whose stat line was not read', () => {
    expect(checkRanges(mesh, [])).toEqual([]);
  });
});
