const { loadGuides, listGuides, guideDetails } = require('../../src/core/guides');

const data = loadGuides();

describe('guides', () => {
  it('has quests for all five acts and both languages everywhere', () => {
    const acts = new Set(data.sections.find((s) => s.id === 'quests').items.map((q) => q.act));
    expect([...acts].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(data.sections.find((s) => s.id === 'quests').items).toHaveLength(27);
    for (const s of data.sections) for (const it of s.items) {
      expect(it.vi, it.id).toBeTruthy();
      expect(it.en, it.id).toBeTruthy();
    }
  });

  it('ids are unique', () => {
    const ids = data.sections.flatMap((s) => s.items.map((i) => i.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('filters by section and by search text in either language', () => {
    expect(listGuides(data, 'bosses').every((g) => g.section === 'bosses')).toBe(true);
    expect(listGuides(data, '', 'anya').map((g) => g.id)).toContain('a5q3');
    expect(listGuides(data, '', 'giải cứu').map((g) => g.id)).toContain('a1q3');
    expect(listGuides(data, '', 'zzzz')).toEqual([]);
  });

  it('details pick the requested language', () => {
    const vi = guideDetails(data, 'a3q4', 'vi');
    const en = guideDetails(data, 'a3q4', 'en');
    expect(vi.reward).toMatch(/\+20 máu/);
    expect(en.reward).toMatch(/\+20 permanent life/);
    expect(guideDetails(data, 'mephisto', 'en').danger).toMatch(/Lightning/);
    expect(guideDetails(data, 'nope')).toBeNull();
  });
});
