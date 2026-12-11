const { searchLibrary, details } = require('../../src/core/search');
const { loadGameData } = require('../../src/core/gamedata');
const gd = loadGameData();

describe('searchLibrary', () => {
  it('finds a runeword by name first', () => {
    expect(searchLibrary('spirit', gd)[0]).toMatchObject({ kind: 'runeword', name: 'Spirit' });
  });
  it('a rune name returns the runewords that use it', () => {
    const names = searchLibrary('ber', gd, 'runeword').map((r) => r.name);
    expect(names).toEqual(expect.arrayContaining(['Enigma', 'Chains of Honor']));
    expect(names).not.toContain('Spirit');
  });
  it('prefix search finds uniques', () => {
    expect(searchLibrary('harle', gd)[0]).toMatchObject({ kind: 'unique', name: 'Harlequin Crest' });
  });
  it('filters by kind and tolerates typos', () => {
    expect(searchLibrary('Shak0', gd, 'unique').every((r) => r.kind === 'unique')).toBe(true);
    expect(searchLibrary('Enigrna', gd)[0].name).toBe('Enigma');
  });
  it('empty query lists the kind alphabetically', () => {
    const r = searchLibrary('', gd, 'rune');
    expect(r).toHaveLength(33);
  });
});

describe('details', () => {
  it('runeword details', () => {
    const id = gd.runewords.find((r) => r.name === 'Spirit').id;
    expect(details('runeword', id, gd)).toMatchObject({ name: 'Spirit', runes: ['Tal', 'Thul', 'Ort', 'Amn'], sockets: 4 });
  });
  it('unique details render stat lines with ranges', () => {
    const d = details('unique', 'Arachnid Mesh', gd);
    expect(d.baseName).toBe('Spiderweb Sash');
    expect(d.lines).toContain('+90–120% Enhanced Defense');
  });
  it('unknown id → null', () => {
    expect(details('unique', 'nope', gd)).toBe(null);
  });
});

describe('runeword bases', () => {
  const rw = (name) => details('runeword', gd.runewords.find((r) => r.name === name).id, gd);
  it('lists the bases that can hold it, weakest first', () => {
    const b = rw('Spirit').bases.map((x) => x.name);
    expect(b).toEqual(expect.arrayContaining(['Crystal Sword', 'Monarch', 'Broad Sword']));
    const tiers = rw('Spirit').bases.map((x) => x.tier);
    const order = { normal: 0, exceptional: 1, elite: 2 };
    expect(tiers.every((t, i) => i === 0 || order[tiers[i - 1]] <= order[t])).toBe(true);
  });
  it('respects socket count and item type', () => {
    const insight = rw('Insight').bases.map((x) => x.name);
    expect(insight).toContain('Thresher');
    expect(insight).not.toContain('Crystal Sword');
    expect(rw('Enigma').bases.map((x) => x.name)).toContain('Archon Plate');
    expect(rw('Spirit').bases.every((x) => x.maxSockets >= 4)).toBe(true);
  });
  it('each base carries what the player needs to pick one', () => {
    expect(rw('Spirit').bases[0]).toEqual(expect.objectContaining({ name: expect.any(String), tier: expect.any(String), levelReq: expect.any(Number), reqStr: expect.any(Number), maxSockets: expect.any(Number) }));
  });
});
