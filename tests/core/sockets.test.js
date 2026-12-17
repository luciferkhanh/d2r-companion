const { socketInfo } = require('../../src/core/sockets');
const { loadGameData } = require('../../src/core/gamedata');
const { renderOverlay } = require('../../src/ui/overlay-render');

const gd = loadGameData();
const sure = (kind, name) => ({ kind, name, confident: true, score: 1 });
const item = (o) => ({ quality: 'normal', nameLine: '', lines: [], sockets: null, ethereal: false, unidentified: false, ...o });

describe('socketInfo', () => {
  it('a socketed base: fixed count and the filler hint for its type', () => {
    expect(socketInfo(item({ sockets: 1 }), gd.baseByName('Circlet'), sure('base', 'Circlet'))).toEqual({ state: 'fixed', n: 1, filler: 'helm' });
    expect(socketInfo(item({ sockets: 3 }), gd.baseByName('Crystal Sword'), sure('base', 'Crystal Sword'))).toEqual({ state: 'fixed', n: 3, filler: 'weapon' });
    expect(socketInfo(item({ sockets: 2 }), gd.baseByName('Scale Mail'), sure('base', 'Scale Mail')).filler).toBe('armor');
    expect(socketInfo(item({ sockets: 4 }), gd.baseByName('Monarch'), sure('base', 'Monarch')).filler).toBe('shield');
  });
  it('an unsocketed normal base: how many it can get', () => {
    expect(socketInfo(item({}), gd.baseByName('War Scythe'), sure('base', 'War Scythe'))).toEqual({ state: 'open', max: gd.baseByName('War Scythe').maxSockets, filler: 'weapon' });
  });
  it('nothing for jewels, unsure matches or an unsocketed rare', () => {
    expect(socketInfo(item({ quality: 'magic' }), gd.baseByName('Jewel'), sure('base', 'Jewel'))).toBeNull();
    expect(socketInfo(item({ sockets: 2 }), gd.baseByName('Scale Mail'), { ...sure('base', 'Scale Mail'), confident: false })).toBeNull();
    expect(socketInfo(item({ quality: 'rare' }), gd.baseByName('Scale Mail'), sure('base', 'Scale Mail'))).toBeNull();
  });
});

describe('overlay socket section', () => {
  const base = (over) => ({
    item: item({}), match: sure('base', 'Circlet'), stats: [], ranges: [], runewords: [],
    verdict: { verdict: 'drop', reason: 'x' }, timingsMs: { total: 1 }, ...over,
  });
  it('fixed sockets with no runeword: says so and suggests what to put in', () => {
    const html = renderOverlay(base({ item: item({ sockets: 1 }), sockets: { state: 'fixed', n: 1, filler: 'helm' } }), 'vi');
    expect(html).toMatch(/1 lỗ – cố định/);
    expect(html).toMatch(/Không có runeword nào dùng đúng 1 lỗ/);
    expect(html).toMatch(/Gắn vào mũ/);
  });
  it('fixed sockets with runewords: the list is titled with the exact count', () => {
    const rw = [{ name: 'Stealth', runes: ['Tal', 'Eth'], sockets: 2, tier: 'B' }];
    const html = renderOverlay(base({ item: item({ sockets: 2 }), runewords: rw, sockets: { state: 'fixed', n: 2, filler: 'armor' } }), 'en');
    expect(html).toMatch(/Runewords for exactly 2 sockets/);
    expect(html).not.toMatch(/No runeword uses/);
  });
  it('an unsocketed base shows how many sockets it can get', () => {
    expect(renderOverlay(base({ sockets: { state: 'open', max: 6, filler: 'weapon' } }), 'en')).toMatch(/up to 6 possible/);
  });
});
