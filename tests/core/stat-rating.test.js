const { rateStats } = require('../../src/core/stat-rating');
const { parseStatLine } = require('../../src/core/stat-lines');
const { loadGameData } = require('../../src/core/gamedata');
const rules = require('../../rules/rules.json');
const builds = require('../../src/data/builds.json').builds;
const gd = loadGameData();
const base = (name) => gd.bases.find((b) => b.name === name);
const rate = (lines, baseName) => rateStats(lines.map((l) => parseStatLine(l, gd.statTemplates)).filter(Boolean), base(baseName), rules, builds, gd.affixMax, gd.skillNames);

describe('rateStats', () => {
  it('Hellwarden\'s Will lines read with Ø as Q/@ (bug 01/01) rate as a keep', () => {
    const r = rate(['+1 To ALL SKILLS', '+2@% INCREASED ATTACK SPEED', '+2QO% FASTER CAST RATE', '-8% To ENEMY MAGIC RESISTANCE', '-8% To ENEMY FIRE RESISTANCE', '+4 to MANA AFTER £ACH KiLL'], 'Death Mask');
    expect(r.verdict).toBe('keep');
    expect(r.lines.find((l) => /MANA AFTER/i.test(l.raw)).grade).toBe('other');
  });
  it('+3 Cold Skills amulet (bug report 24/12) is a keep for the Blizzard Sorceress', () => {
    const r = rate(['Required Level: 45', '+3 To CoLD SkiLLs (SORCERESS ONLY)', '*15 Te ENERGY'], 'Amulet');
    expect(r.verdict).toBe('keep');
    expect(r.fit.classes).toEqual(['Sorceress']);
    expect(r.fit.builds[0].id).toBe('blizzard-sorc');
  });
  it('Grand Charm all res 13 (cap 15) is a keep, also when "13" reads "I3"', () => {
    const r = rate(['Required Level: 27', 'All Resistances +I3'], 'Grand Charm');
    expect(r.lines.find((l) => /Resist/i.test(l.raw)).grade).toBe('great');
    expect(r.verdict).toBe('keep');
    expect(r.fit.universal).toBe(true);
  });
  it('small charm 3 all res (cap 5) is not worth a slot', () => {
    expect(rate(['All Resistances +3'], 'Small Charm').verdict).toBe('drop');
  });
  it('a weak rare ring (Stone Finger from the bug report) is a drop', () => {
    const r = rate(['8% Chance to cast level 5 Chain Lightning on attack', '+15 to Mana', 'Cold Resist +23%', 'Fire Resist +8%', 'Magic Damage Reduced by 1', 'Poison Length Reduced by 25%'], 'Ring');
    expect(r.verdict).toBe('drop');
    expect(r.lines.find((l) => /Cold/.test(l.raw)).grade).toBe('weak');
  });
  it('a caster ring is a keep and suits casters', () => {
    const r = rate(['+10% Faster Cast Rate', '+12 to Strength', 'All Resistances +12', '+70 to Mana'], 'Ring');
    expect(r.verdict).toBe('keep');
    expect(r.fit.roles[0]).toBe('caster');
    expect(r.fit.builds.length).toBeGreaterThan(0);
    expect(r.fit.builds.every((b) => !['ww-barb', 'frenzy-barb', 'smiter', 'bowazon'].includes(b.id))).toBe(true);
  });
  it('class skills point to that class only', () => {
    const r = rate(['+2 to Sorceress Skill Levels', '+10% Faster Cast Rate', '+40 to Life'], 'Amulet');
    expect(r.verdict).toBe('keep');
    expect(r.fit.classes).toEqual(['Sorceress']);
    expect(r.fit.builds.every((b) => b.class === 'Sorceress')).toBe(true);
  });
  it('a single skill points to the builds that use it', () => {
    const r = rate(['+3 to Blizzard (Sorceress only)'], 'Amulet');
    expect(r.fit.builds[0].id).toBe('blizzard-sorc');
  });
  it('melee gloves suit physical attackers', () => {
    const r = rate(['+20% Increased Attack Speed', '+8% Life stolen per hit', '+15 to Dexterity'], 'Gauntlets');
    expect(r.verdict).toBe('keep');
    expect(r.fit.builds.some((b) => b.id === 'ww-barb')).toBe(true);
    expect(r.fit.builds.some((b) => b.id === 'blizzard-sorc')).toBe(false);
  });
});
