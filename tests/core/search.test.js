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
