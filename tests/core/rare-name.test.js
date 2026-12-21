const { repairRareName } = require('../../src/core/rare-name');
const { loadGameData } = require('../../src/core/gamedata');
const gd = loadGameData();
describe('repairRareName', () => {
  it('fixes O misreads from the bug reports', () => {
    expect(repairRareName('Deem TALISMAN', gd.rareNames)).toBe('Doom Talisman');
    expect(repairRareName('STeME FINGER', gd.rareNames)).toBe('Stone Finger');
    expect(repairRareName('EAGLE GNASH', gd.rareNames)).toBe('Eagle Gnash');
  });
  it('gives up on text that is not a rare name', () => {
    expect(repairRareName('Required Level', gd.rareNames)).toBeNull();
  });
});
