const path = require('path');
const { findRunewords } = require('../../src/core/runewords');
const { loadGameData } = require('../../src/core/gamedata');
const gd = loadGameData(path.join(__dirname, '../../data/build'));
const names = (hits) => hits.map((h) => h.name);

describe('findRunewords', () => {
  const monarch = gd.baseByName('Monarch');
  it('4-socket Monarch makes Spirit', () => {
    expect(names(findRunewords(monarch, 4, gd, {}))).toContain('Spirit');
  });
  it('unsocketed base uses its max sockets', () => {
    expect(names(findRunewords(monarch, null, gd, {}))).toContain('Spirit');
  });
  it('sword vs polearm types', () => {
    const cs = names(findRunewords(gd.baseByName('Crystal Sword'), 4, gd, {}));
    expect(cs).toContain('Spirit');
    expect(cs).not.toContain('Insight');
    expect(names(findRunewords(gd.baseByName('Thresher'), 4, gd, {}))).toContain('Insight');
  });
  it('socket count must match exactly when known', () => {
    const hits = findRunewords(monarch, 2, gd, {});
    expect(hits.every((h) => h.sockets === 2)).toBe(true);
    expect(names(hits)).not.toContain('Spirit');
  });
  it('respects excluded types', () => {
    const fake = { runewords: [{ name: 'X', runes: ['El', 'El'], itemTypes: ['shld'], excludeTypes: ['shie'], sockets: 2, ladderOnly: false, levelReq: 1 }] };
    expect(findRunewords(monarch, 2, fake, {})).toEqual([]);
  });
  it('sorts by tier then level and defaults tier to C', () => {
    const hits = findRunewords(monarch, 4, gd, { Spirit: 'S' });
    expect(hits[0]).toMatchObject({ name: 'Spirit', tier: 'S', runes: ['Tal', 'Thul', 'Ort', 'Amn'], sockets: 4 });
    expect(hits.slice(1).every((h) => h.tier === 'C')).toBe(true);
  });
  it('non-socketable base returns nothing', () => {
    expect(findRunewords(gd.baseByName('Spiderweb Sash'), null, gd, {})).toEqual([]);
  });
});
