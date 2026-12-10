const path = require('path');
const fs = require('fs');
const os = require('os');
const { buildData } = require('../../scripts/build-data');

const raw = path.join(__dirname, '../fixtures/raw-mini');
let out;
const read = (f) => JSON.parse(fs.readFileSync(path.join(out, f), 'utf8'));

beforeAll(() => {
  out = fs.mkdtempSync(path.join(os.tmpdir(), 'd2b-'));
  buildData(raw, out);
});

describe('buildData', () => {
  it('builds runewords with rune names, types and sockets', () => {
    const spirit = read('runewords.json').find((r) => r.name === 'Spirit');
    expect(spirit.runes).toEqual(['Tal', 'Thul', 'Ort', 'Amn']);
    expect(spirit.sockets).toBe(4);
    expect(spirit.itemTypes).toEqual(expect.arrayContaining(['swor', 'shld']));
  });
  it('falls back to the comment name when no string exists', () => {
    expect(read('runewords.json').map((r) => r.name)).toContain('Insight');
  });
  it('builds uniques with props and display name', () => {
    const hc = read('uniques.json').find((u) => u.name === 'Harlequin Crest');
    expect(hc.baseCode).toBe('uap');
    expect(hc.levelReq).toBe(62);
    expect(hc.props).toContainEqual({ stat: 'allskills', param: '', min: 2, max: 2 });
  });
  it('builds sets with setName', () => {
    const s = read('sets.json').find((u) => u.name === "Tal Rasha's Horadric Crest");
    expect(s.setName).toBe("Tal Rasha's Wrappings");
    expect(s.baseCode).toBe('xsk');
  });
  it('builds bases with sockets, tier and type chain', () => {
    const m = read('bases.json').find((b) => b.name === 'Monarch');
    expect(m.maxSockets).toBe(4);
    expect(m.tier).toBe('elite');
    expect(m.typeChain).toEqual(expect.arrayContaining(['shie', 'shld']));
    expect(read('bases.json').find((b) => b.name === 'Death Mask').tier).toBe('exceptional');
  });
  it('builds runes with rank', () => {
    const ber = read('runes.json').find((r) => r.name === 'Ber');
    expect(ber.rank).toBe(30);
    expect(ber.fullName).toBe('Ber Rune');
  });
  it('builds stat templates from property tooltips', () => {
    expect(read('stat-templates.json')).toContainEqual({ stat: 'allskills', template: '+# to All Skills' });
  });
});

describe('buildData with CascView .txt and strings/*.json', () => {
  it('reads txt tables and array string files', () => {
    const o = fs.mkdtempSync(path.join(os.tmpdir(), 'd2t-'));
    buildData(path.join(__dirname, '../fixtures/raw-mini-txt'), o);
    const runes = JSON.parse(fs.readFileSync(path.join(o, 'runes.json'), 'utf8'));
    expect(runes.map((r) => [r.name, r.rank])).toEqual([['El', 1], ['Ber', 30]]);
  });
});
