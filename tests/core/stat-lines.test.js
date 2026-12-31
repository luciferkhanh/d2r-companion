const path = require('path');
const { parseStatLine } = require('../../src/core/stat-lines');
const { loadGameData } = require('../../src/core/gamedata');
const t = loadGameData(path.join(__dirname, '../../data/build')).statTemplates;

describe('parseStatLine', () => {
  it('reads common stat lines', () => {
    expect(parseStatLine('+2 to All Skills', t)).toMatchObject({ stat: 'allskills', value: 2 });
    expect(parseStatLine('+141% Enhanced Defense', t)).toMatchObject({ stat: 'ac%', value: 141 });
    expect(parseStatLine('All Resistances +30', t)).toMatchObject({ stat: 'res-all', value: 30 });
    expect(parseStatLine('+20% faster cast rate', t)).toMatchObject({ value: 20, raw: '+20% faster cast rate' });
  });
  it('lists every stat code sharing the template', () => {
    expect(parseStatLine('+20% Faster Cast Rate', t).aliases).toEqual(expect.arrayContaining(['cast1', 'cast2', 'cast3']));
  });
  it('returns null for unknown lines', () => {
    expect(parseStatLine('Defense: 141', t)).toBe(null);
    expect(parseStatLine('', t)).toBe(null);
  });
});

describe('parseStatLine on real D2R OCR output', () => {
  it('reads lines with OCR slips from the D2R font', () => {
    expect(parseStatLine('*18% ENHANCED DAMAGE', t)).toMatchObject({ value: 18 });
    expect(parseStatLine('#] To Maximum DAMAGE', t)).toMatchObject({ value: 1 });
    expect(parseStatLine('#45 Te ATTACK RATING AGAINST UNDEAD', t)).toMatchObject({ value: 45 });
    expect(parseStatLine('ADDS [-3 LIGHTNING DAMAGE', t)).toMatchObject({ value: 1 });
  });
});

describe('slashed zero read as Q/@/O (0.8.9)', () => {
  const { loadGameData } = require('../../src/core/gamedata');
  const tt = loadGameData().statTemplates;
  it('reads the Hellwarden lines', () => {
    expect(parseStatLine('~%2Q% INCREASED ATTACK SPEED', tt)).toMatchObject({ value: 20 });
    expect(parseStatLine('‘ “2Q% FASTER CAST RATE', tt)).toMatchObject({ value: 20 });
    expect(parseStatLine('~8% To ENEMY FIRE RESISTANCE', tt)).toMatchObject({ value: 8 });
    expect(parseStatLine('#4 Te MANA AFTER £ACH KILL', tt)).toMatchObject({ value: 4 });
  });
  it('keeps the other readings of a long zero run', () => {
    const s = parseStatLine('*2QO@% ENHANCED DEFENSE', tt);
    expect(s.value).toBe(200);
    expect(s.alts).toEqual([20, 200, 2000]);
  });
});

