const { runeRecipes, runeUpgrade } = require('../../src/core/rune-recipes');
const { loadGameData } = require('../../src/core/gamedata');
const gd = loadGameData();

describe('rune upgrades', () => {
  it('has the 32 steps from El to Zod', () => {
    const r = runeRecipes(gd);
    expect(r).toHaveLength(32);
    expect(r[0]).toEqual({ from: 'El', qty: 3, gem: null, to: 'Eld' });
    expect(r.find((s) => s.to === 'Amn')).toEqual({ from: 'Thul', qty: 3, gem: 'Chipped Topaz', to: 'Amn' });
    expect(r.find((s) => s.to === 'Um')).toEqual({ from: 'Pul', qty: 2, gem: 'Flawed Diamond', to: 'Um' });
    expect(r[31]).toEqual({ from: 'Cham', qty: 2, gem: 'Flawless Emerald', to: 'Zod' });
  });
  it('costs a Ber in lower runes and gems', () => {
    const u = runeUpgrade(gd, 'Ber', 2);
    expect(u.madeFrom).toEqual({ from: 'Sur', qty: 2, gem: 'Flawless Amethyst', to: 'Ber' });
    expect(u.makes.to).toBe('Jah');
    expect(u.cost).toEqual([
      { rune: 'Sur', count: 2, gems: { 'Flawless Amethyst': 1 } },
      { rune: 'Lo', count: 4, gems: { 'Flawless Amethyst': 1, 'Flawless Topaz': 2 } },
    ]);
  });
  it('El is not made, Zod makes nothing', () => {
    expect(runeUpgrade(gd, 'El').madeFrom).toBeNull();
    expect(runeUpgrade(gd, 'Zod').makes).toBeNull();
  });
});
