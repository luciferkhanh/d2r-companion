const path = require('path');
const { similarity, bestMatch, normalize } = require('../../src/core/fuzzy');
const { loadGameData } = require('../../src/core/gamedata');

const gd = loadGameData(path.join(__dirname, '../../data/build'));
const runeCands = gd.runes.map((r) => ({ id: r.code, name: r.fullName }));

describe('similarity', () => {
  it('tolerates a misread letter', () => {
    expect(similarity('Harlequin Crest', 'Harlequln Crest')).toBeGreaterThanOrEqual(0.9);
  });
  it('ignores case, extra spaces and apostrophes', () => {
    expect(similarity("TAL  RASHA'S  Horadric Crest", "Tal Rasha's Horadric Crest")).toBe(1);
  });
  it('fixes digit-for-letter OCR errors inside words', () => {
    expect(normalize('Shak0')).toBe('shako');
    expect(normalize('E1 Rune')).toBe('el rune');
    expect(normalize('+20 to Life')).toBe('+20 to life');
  });
});

describe('bestMatch', () => {
  it('picks the closest candidate', () => {
    const m = bestMatch('Shak0', [{ id: 1, name: 'Shako' }, { id: 2, name: "Shako's" }]);
    expect(m.id).toBe(1);
    expect(m.score).toBe(1);
  });
  it('matches rune names', () => {
    expect(bestMatch('Tal Rune', runeCands).name).toBe('Tal Rune');
    expect(bestMatch('Ist Rune', runeCands).name).toBe('Ist Rune');
  });
  it('reports a close runner-up so callers can flag uncertainty', () => {
    const m = bestMatch('Shakox', [{ id: 1, name: 'Shako' }, { id: 2, name: 'Shakos' }]);
    expect(m.score - m.secondScore).toBeLessThan(0.1);
  });
  it('handles an empty candidate list', () => {
    expect(bestMatch('x', [])).toEqual({ id: null, name: null, score: 0, secondScore: 0 });
  });
});

describe('loadGameData', () => {
  it('looks up bases by name and items by id', () => {
    expect(gd.baseByName('monarch').code).toBe('uit');
    expect(gd.baseByName('No Such Thing')).toBe(null);
    expect(gd.byId('unique', 'Harlequin Crest').baseCode).toBe('uap');
    expect(gd.statTemplates.length).toBeGreaterThan(100);
  });
});

describe('⊕-shaped O misreads (0.8.2)', () => {
  const { similarity, bestMatch } = require('../../src/core/fuzzy');
  it('an O read as e costs less than a real typo', () => {
    expect(similarity('LeRE', 'Lore')).toBeGreaterThan(similarity('LiRE', 'Lore'));
    expect(similarity('Th®mas', 'Thomas')).toBeGreaterThan(0.8);
  });
  it('picks the O name over a near neighbour', () => {
    expect(bestMatch('Hemunculus', [{ id: 'a', name: 'Homunculus' }, { id: 'b', name: 'Humongous' }]).name).toBe('Homunculus');
  });
});
