const { formatProp, sumProps } = require('../../src/core/prop-text');
const templates = require('../../data/build/stat-templates.json');
const f = (stat, min, max, param = '') => formatProp({ stat, param, min, max }, templates);

describe('formatProp', () => {
  it('plain value and range', () => {
    expect(f('enr', 10, 10)).toBe('+10 to Energy');
    expect(f('cast3', 25, 35)).toBe('+25–35% Faster Cast Rate');
  });
  it('chance-to-cast: min = chance, max = level', () => {
    expect(f('hit-skill', 15, 10, 'Bone Spear')).toBe('15% Chance to cast level 10 Bone Spear on striking');
  });
  it('charges: min = charges, max = level', () => {
    expect(f('charged', 12, 4, 'Corpse Explosion')).toBe('Level 4 Corpse Explosion (12/12 Charges)');
  });
  it('adds min-max damage', () => {
    expect(f('dmg-elem', 50, 200)).toBe('Adds 50-200 Fire/Lightning/Cold Damage');
  });
  it('poison over seconds and single-value adds', () => {
    expect(f('dmg-pois', 154, 154, '125')).toBe('+154 Poison Damage over 5 seconds');
    expect(f('dmg-fire', 120, 120)).toBe('Adds 120 Fire Damage');
  });
  it('class-only skill drops the class bracket', () => {
    expect(f('skill', 5, 5, 'Frenzy')).toBe('+5 to Frenzy');
  });
  it('per-level stats use eighths of the param', () => {
    expect(f('str/lvl', 0, 0, '6')).toBe('+0.75 per level to Strength (Based on Character Level)');
    expect(f('hp/lvl', 8, 12)).toBe('+1–1.5 per level to Life (Based on Character Level)');
  });
  it('skill tab by index', () => {
    expect(f('skilltab', 2, 2, '10')).toBe('+2 to Offensive Auras Skills (Paladin only)');
  });
  it('no doubled minus', () => {
    expect(f('dmg-ac', -100, -100)).toBe('-100 to Monster Defense Per Hit');
  });
  it('flags with no number', () => {
    expect(f('nofreeze', 1, 1)).toBe('Cannot Be Frozen');
  });
});

describe('sumProps', () => {
  it('adds the same stat from two runes', () => {
    expect(sumProps([{ stat: 'red-dmg', param: '', min: 7, max: 7 }, { stat: 'red-dmg', param: '', min: 7, max: 7 }]))
      .toEqual([{ stat: 'red-dmg', param: '', min: 14, max: 14 }]);
  });
});
