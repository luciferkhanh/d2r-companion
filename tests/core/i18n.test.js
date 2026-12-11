const { t, STRINGS } = require('../../src/i18n');
const { evaluate } = require('../../src/core/evaluate');
const { renderOverlay } = require('../../src/ui/overlay-render');
const { sanitize } = require('../../src/app/settings');
const rules = require('../../rules/rules.json');

describe('i18n', () => {
  it('English has every Vietnamese string', () => {
    expect(Object.keys(STRINGS.vi).filter((k) => !(k in STRINGS.en))).toEqual([]);
  });
  it('fills params and falls back to Vietnamese for unknown languages', () => {
    expect(t('en', 'o.sockets', { n: 4 })).toBe('4 sockets');
    expect(t('xx', 'o.keep')).toBe('GIỮ');
  });
  it('verdict reasons follow the language', () => {
    const input = { item: { quality: 'unique', unidentified: false }, match: { kind: 'unique', name: 'Harlequin Crest', confident: true }, ranges: [] };
    expect(evaluate(input, rules, 'en').reason).toMatch(/S-tier/);
    expect(evaluate(input, rules).reason).toMatch(/hạng S/);
  });
  it('overlay labels follow the language', () => {
    expect(renderOverlay({ empty: true }, 'en')).toContain('No item under the cursor');
    const r = { item: { quality: 'normal', nameLine: 'Monarch', baseLine: 'Monarch', sockets: 4 }, match: { kind: 'base', name: 'Monarch', confident: true }, stats: [], ranges: [], runewords: [], verdict: { verdict: 'keep', reason: 'x' } };
    const html = renderOverlay(r, 'en');
    expect(html).toContain('KEEP');
    expect(html).toContain('4 sockets');
  });
  it('settings keep a valid language, default Vietnamese', () => {
    expect(sanitize({}).language).toBe('vi');
    expect(sanitize({ language: 'en' }).language).toBe('en');
    expect(sanitize({ language: 'fr' }).language).toBe('vi');
  });
});
