const fs = require('fs');
const os = require('os');
const path = require('path');
const { findRunewords } = require('../../src/core/runewords');
const { evaluate } = require('../../src/core/evaluate');
const { loadGuides, listGuides, guideDetails } = require('../../src/core/guides');
const { renderOverlay } = require('../../src/ui/overlay-render');
const { loadSettings, saveSettings, sanitize } = require('../../src/app/settings');
const rules = require('../../rules/rules.json');

const rw = (name, ladderOnly) => ({ name, runes: ['El'], sockets: 3, itemTypes: ['swor'], excludeTypes: [], ladderOnly, levelReq: 10 });
const gd = { runewords: [rw('LadderWord', true), rw('OpenWord', false)] };
const sword = { name: 'Sword', maxSockets: 3, typeChain: ['swor', 'mele', 'weap'] };
const tiers = { LadderWord: 'S', OpenWord: 'A' };

describe('game mode', () => {
  it('settings keep a valid mode and reject junk', () => {
    expect(sanitize({}).mode).toBe('offline');
    expect(sanitize({ mode: 'nonladder' }).mode).toBe('nonladder');
    expect(sanitize({ mode: 'hacked' }).mode).toBe('offline');
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'm-')), 's.json');
    saveSettings({ mode: 'ladder' }, f);
    expect(loadSettings(f).mode).toBe('ladder');
  });

  it('ladder-only runewords are blocked only on Non-ladder and sorted last', () => {
    for (const m of ['offline', 'ladder']) {
      const r = findRunewords(sword, 3, gd, tiers, m);
      expect(r.map((x) => x.name)).toEqual(['LadderWord', 'OpenWord']);
      expect(r.some((x) => x.blocked)).toBe(false);
    }
    const nl = findRunewords(sword, 3, gd, tiers, 'nonladder');
    expect(nl.map((x) => [x.name, x.blocked])).toEqual([['OpenWord', false], ['LadderWord', true]]);
  });

  it('a blocked runeword never drives the verdict', () => {
    const item = { quality: 'normal', nameLine: 'Sword', baseLine: null, lines: [], ethereal: false, sockets: 3, unidentified: false };
    const match = { kind: 'base', id: 'x', name: 'Sword', score: 1, confident: true };
    const only = [{ ...findRunewords(sword, 3, gd, tiers, 'nonladder')[1] }];
    expect(evaluate({ item, match, def: sword, ranges: [], runewords: only, stats: [] }, rules).verdict).toBe('drop');
  });

  it('overlay tags a blocked runeword', () => {
    const html = renderOverlay({
      item: { quality: 'normal', nameLine: 'Sword', lines: [], sockets: 3 }, match: { kind: 'base', name: 'Sword', confident: true, score: 1 },
      stats: [], ranges: [], runewords: findRunewords(sword, 3, gd, tiers, 'nonladder'), verdict: { verdict: 'drop', reason: 'x' }, timingsMs: { total: 1 },
    }, 'vi');
    expect(html).toMatch(/class="blocked"[\s\S]*chỉ Ladder/);
  });

  it('guides switch to online text and show online-only entries', () => {
    const data = loadGuides();
    expect(guideDetails(data, 'dclone', 'vi', 'offline').text).toMatch(/1 viên/);
    const on = guideDetails(data, 'dclone', 'vi', 'ladder');
    expect(on.online).toBe(true);
    expect(on.text).toMatch(/75–125/);
    expect(guideDetails(data, 'tz', 'en', 'nonladder').text).toMatch(/server schedule/);
    expect(listGuides(data, 'secrets', '', 'vi', 'offline').map((g) => g.id)).not.toContain('trade');
    expect(listGuides(data, 'secrets', '', 'vi', 'ladder').map((g) => g.id)).toContain('trade');
    expect(listGuides(data, 'secrets', '', 'vi', 'offline').map((g) => g.id)).toContain('modes');
  });
});
