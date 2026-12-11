const { loadBuilds, listBuilds, buildDetails } = require('../../src/core/builds');
const { loadGameData } = require('../../src/core/gamedata');
const gd = loadGameData();
const data = loadBuilds();

describe('build guides', () => {
  it('cover all 8 classes with 2–3 builds each', () => {
    for (const c of data.classes) {
      const n = data.builds.filter((b) => b.class === c).length;
      expect(n, c).toBeGreaterThanOrEqual(2);
      expect(n, c).toBeLessThanOrEqual(3);
    }
    expect(data.classes).toContain('Warlock');
  });
  it('every build has skills, leveling, stats, both gear phases and a merc in both languages', () => {
    for (const b of data.builds) {
      expect(b.final.length, b.id).toBeGreaterThan(3);
      expect(b.leveling.length, b.id).toBeGreaterThan(2);
      expect(b.stats.vit && b.stats.en, b.id).toBeTruthy();
      expect(b.gear.early.length && b.gear.end.length, b.id).toBeTruthy();
      expect(b.summary.vi && b.summary.en && b.merc.vi && b.merc.en, b.id).toBeTruthy();
    }
  });
  it('ids are unique', () => {
    expect(new Set(data.builds.map((b) => b.id)).size).toBe(data.builds.length);
  });
  it('lists builds by class', () => {
    expect(listBuilds(data, 'Warlock').map((b) => b.id)).toEqual(['fire-warlock', 'magic-warlock', 'echo-warlock']);
    expect(listBuilds(data).length).toBe(data.builds.length);
  });
  it('links gear to game data: runes for runewords, base for uniques', () => {
    const d = buildDetails(data, 'blizzard-sorc', gd);
    const all = [...d.gear.early, ...d.gear.end].flatMap(([, items]) => items);
    expect(all.find((i) => i.name === 'Spirit')).toMatchObject({ kind: 'runeword', runes: ['Tal', 'Thul', 'Ort', 'Amn'] });
    expect(all.find((i) => i.name === 'Harlequin Crest')).toMatchObject({ kind: 'unique', base: 'Shako', icon: 'uap' });
    expect(all.find((i) => i.name === 'Cold skiller Grand Charm')).toMatchObject({ kind: 'text' });
  });
  it('most named gear is found in game data (catches typos)', () => {
    const all = data.builds.flatMap((b) => buildDetails(data, b.id, gd)).flatMap((d) => [...d.gear.early, ...d.gear.end].flatMap(([, i]) => i));
    const named = all.filter((i) => !/skiller|Sunder|hiếm|\+/.test(i.name));
    const unknown = named.filter((i) => i.kind === 'text').map((i) => i.name);
    expect([...new Set(unknown)]).toEqual(['Hellwarden\'s Will']);
  });
});
