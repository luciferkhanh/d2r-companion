const path = require('path');
const { evaluate } = require('../../src/core/evaluate');
const rules = require('../../rules/rules.json');
const { loadGameData } = require('../../src/core/gamedata');
const gd = loadGameData(path.join(__dirname, '../../data/build'));

const item = (o = {}) => ({ quality: 'unique', nameLine: '', baseLine: null, lines: [], ethereal: false, sockets: null, unidentified: false, ...o });
const sure = (kind, name) => ({ kind, id: name, name, score: 1, confident: true });
const st = (aliases) => ({ stat: aliases[0], aliases, value: 1, raw: '' });
const VI = /[\u00C0-\u1EF9]/;

function check(v) {
  expect(v.reason.length).toBeLessThanOrEqual(80);
  expect(v.reason).toMatch(VI);
  return v;
}

describe('evaluate – uniques and sets', () => {
  it('S/A tier → keep', () => {
    expect(check(evaluate({ item: item(), match: sure('unique', 'Harlequin Crest'), ranges: [] }, rules)).verdict).toBe('keep');
    expect(check(evaluate({ item: item({ quality: 'set' }), match: sure('set', "Tal Rasha's Guardianship"), ranges: [] }, rules)).verdict).toBe('keep');
  });
  it('D tier → drop', () => {
    expect(check(evaluate({ item: item(), match: sure('unique', 'Bladebone'), ranges: [] }, rules)).verdict).toBe('drop');
  });
  it('B tier depends on roll quality', () => {
    const hi = [{ stat: 'x', value: 9, min: 0, max: 10, pct: 90 }];
    const lo = [{ stat: 'x', value: 2, min: 0, max: 10, pct: 20 }];
    expect(check(evaluate({ item: item(), match: sure('unique', 'Arreat\'s Face'), ranges: hi }, rules)).verdict).toBe('keep');
    expect(check(evaluate({ item: item(), match: sure('unique', 'Arreat\'s Face'), ranges: lo }, rules)).verdict).toBe('consider');
  });
  it('unrated unique → consider', () => {
    expect(check(evaluate({ item: item(), match: sure('unique', 'Some Unrated Thing'), ranges: [] }, rules)).verdict).toBe('consider');
  });
});

describe('evaluate – runes and runewords', () => {
  it('high rune → keep, low rune → consider', () => {
    expect(check(evaluate({ item: item({ quality: 'rune' }), match: sure('rune', 'Ber Rune'), def: { rank: 30, name: 'Ber' } }, rules)).verdict).toBe('keep');
    expect(check(evaluate({ item: item({ quality: 'rune' }), match: sure('rune', 'El Rune'), def: { rank: 1, name: 'El' } }, rules)).verdict).toBe('consider');
  });
  it('finished S-tier runeword → keep', () => {
    expect(check(evaluate({ item: item({ quality: 'runeword' }), match: sure('runeword', 'Enigma') }, rules)).verdict).toBe('keep');
  });
});

describe('evaluate – bases', () => {
  const monarch = gd.baseByName('Monarch');
  it('good base with right sockets or none → keep, names the runeword', () => {
    const v = check(evaluate({ item: item({ quality: 'normal', sockets: 4 }), match: sure('base', 'Monarch'), def: monarch, runewords: [] }, rules));
    expect(v.verdict).toBe('keep');
    expect(v.reason).toMatch(/Spirit/);
    expect(evaluate({ item: item({ quality: 'normal' }), match: sure('base', 'Monarch'), def: monarch, runewords: [] }, rules).verdict).toBe('keep');
  });
  it('ethereal good base mentions ethereal', () => {
    const v = check(evaluate({ item: item({ quality: 'normal', ethereal: true, sockets: 4 }), match: sure('base', 'Thresher'), def: gd.baseByName('Thresher'), runewords: [] }, rules));
    expect(v.verdict).toBe('keep');
    expect(v.reason.toLowerCase()).toMatch(/ethereal/);
  });
  it('good base with a fixed wrong socket count and nothing else to make → drop, saying why', () => {
    const r = check(evaluate({ item: item({ quality: 'normal', sockets: 2 }), match: sure('base', 'Monarch'), def: monarch, runewords: [] }, rules));
    expect(r.verdict).toBe('drop');
    expect(r.reason).toMatch(/2 lỗ cố định/);
  });
  it('good base with a fixed wrong socket count that still fits a strong runeword → consider', () => {
    const rw = [{ name: 'Rhyme', runes: ['Shael', 'Eth'], sockets: 2, tier: 'A' }];
    const r = check(evaluate({ item: item({ quality: 'normal', sockets: 2 }), match: sure('base', 'Monarch'), def: monarch, runewords: rw }, rules));
    expect(r.verdict).toBe('consider');
    expect(r.reason).toMatch(/Rhyme/);
  });
  it('socketed plain base names its weak runewords or says none fit', () => {
    const b = gd.baseByName('Double Axe');
    const weak = [{ name: 'Steel', runes: ['Tir', 'El'], sockets: 2, tier: 'C' }];
    expect(check(evaluate({ item: item({ quality: 'normal', sockets: 2 }), match: sure('base', 'Double Axe'), def: b, runewords: weak }, rules)).reason).toMatch(/Steel/);
    const c = gd.baseByName('Circlet');
    expect(check(evaluate({ item: item({ quality: 'normal', sockets: 1 }), match: sure('base', 'Circlet'), def: c, runewords: [] }, rules)).reason).toMatch(/đúng 1 lỗ/);
  });
  it('plain base → drop', () => {
    const b = gd.baseByName('Buckler');
    expect(check(evaluate({ item: item({ quality: 'normal' }), match: sure('base', 'Buckler'), def: b, runewords: [] }, rules)).verdict).toBe('drop');
  });
});

describe('evaluate – magic, rare, jewels, charms', () => {
  it('two valuable affixes → consider, none → drop', () => {
    const def = gd.baseByName('Grand Crown');
    expect(check(evaluate({ item: item({ quality: 'rare' }), match: sure('base', 'Grand Crown'), def, stats: [st(['cast2']), st(['res-all'])] }, rules)).verdict).toBe('consider');
    expect(check(evaluate({ item: item({ quality: 'rare' }), match: sure('base', 'Grand Crown'), def, stats: [st(['light'])] }, rules)).verdict).toBe('drop');
  });
  it('a skiller grand charm is worth a look', () => {
    const def = gd.baseByName('Grand Charm');
    expect(check(evaluate({ item: item({ quality: 'magic' }), match: sure('base', 'Grand Charm'), def, stats: [st(['skilltab'])] }, rules)).verdict).toBe('consider');
  });
});

describe('evaluate – uncertainty', () => {
  it('unidentified → consider, go identify', () => {
    const v = check(evaluate({ item: item({ unidentified: true }), match: sure('base', 'Shako'), def: gd.baseByName('Shako') }, rules));
    expect(v).toMatchObject({ verdict: 'consider' });
    expect(v.reason).toMatch(/identify/i);
  });
  it('weak match → unsure', () => {
    const v = check(evaluate({ item: item(), match: { kind: 'unique', id: 'x', name: 'x', score: 0.6, confident: false }, ranges: [] }, rules));
    expect(v.verdict).toBe('unsure');
    expect(v.reason).toMatch(/Không chắc/);
  });
});
