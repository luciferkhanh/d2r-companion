const { parseTooltip } = require('../../src/core/tooltip-parse');
const { createPipeline } = require('../../src/core/pipeline');
const { loadGameData } = require('../../src/core/gamedata');
const rules = require('../../rules/rules.json');
const { findTooltip } = require('../../src/vision/find-tooltip');
const { sanitize } = require('../../src/app/settings');
const { acceleratorFrom, isValidAccelerator } = require('../../src/ui/accelerator');

const gd = loadGameData();
const pipe = createPipeline(gd, rules, { readLines: async () => [] });

describe('review fix 1: duplicate unique names', () => {
  it('Rainbow Facet is matched confidently', () => {
    const item = parseTooltip(['Rainbow Facet', 'Jewel', '+5% to Lightning Skill Damage'], 'unique');
    const { match } = pipe.identify(item);
    expect(match).toMatchObject({ kind: 'unique', name: 'Rainbow Facet', confident: true });
  });
});

describe('review fix 2: rune line with OCR quotes', () => {
  for (const line of ['‘ShaelUmTir’', "'ShaelUmTir'", 'ShaelUmTir.', '"Tal Thul Ort Amn"', '`TalThulOrtAmn']) {
    it(`detects runeword from ${line}`, () => {
      expect(parseTooltip(['Crescent Moon', 'Phase Blade', line, '+10% Chance to cast'], 'unique').quality).toBe('runeword');
    });
  }
  it('does not treat ordinary lines as rune lines', () => {
    expect(parseTooltip(['Harlequin Crest', 'Shako', 'Defense: 141', 'Required Level: 62'], 'unique').quality).toBe('unique');
    expect(parseTooltip(['Ber Rune', 'Can be Inserted into Socketed Items'], 'crafted').quality).toBe('rune');
  });
  it('Crescent Moon runeword is matched as a runeword', () => {
    const item = parseTooltip(['Crescent Moon', 'Phase Blade', '‘ShaelUmTir’'], 'unique');
    expect(pipe.identify(item).match).toMatchObject({ kind: 'runeword', name: 'Crescent Moon' });
  });
});

describe('review fix 3: dark scene without tooltip', () => {
  it('a near-black region is not a tooltip', () => {
    const w = 1100; const h = 1300;
    const data = Buffer.alloc(w * h * 4);
    for (let i = 0; i < data.length; i += 4) { data[i] = 8; data[i + 1] = 7; data[i + 2] = 6; data[i + 3] = 255; }
    expect(findTooltip({ data, width: w, height: h }, { x: 550, y: 900 })).toBe(null);
  });
  it('lookup with no readable name is empty', async () => {
    const w = 400; const h = 300;
    const data = Buffer.alloc(w * h * 4, 255);
    // a dark box with nothing readable in it
    for (let y = 50; y < 200; y++) for (let x = 100; x < 300; x++) { const i = (y * w + x) * 4; data[i] = 5; data[i + 1] = 5; data[i + 2] = 5; }
    const r = await pipe.lookup({ data, width: w, height: h }, { x: 200, y: 210 });
    expect(r).toEqual({ empty: true });
  });
});

describe('review fix 7: hotkey validation', () => {
  it('maps keys to Electron accelerators', () => {
    expect(acceleratorFrom({ key: 'F8' })).toBe('F8');
    expect(acceleratorFrom({ key: 'd', ctrlKey: true, shiftKey: true })).toBe('Ctrl+Shift+D');
    expect(acceleratorFrom({ key: 'ArrowUp', altKey: true })).toBe('Alt+Up');
    expect(acceleratorFrom({ key: ' ' })).toBe('Space');
  });
  it('rejects keys Electron cannot register', () => {
    for (const key of ['Process', 'Dead', 'Unidentified', 'Control', 'Escape']) expect(acceleratorFrom({ key })).toBe(null);
    expect(isValidAccelerator('Ctrl+Process')).toBe(false);
    expect(isValidAccelerator('Escape')).toBe(false);
    expect(isValidAccelerator('Ctrl+Shift+F10')).toBe(true);
  });
  it('settings fall back to F8 for an invalid saved hotkey', () => {
    expect(sanitize({ hotkey: 'Process' }).hotkey).toBe('F8');
  });
});

describe('real screenshot fixes', () => {
  const { cleanLine } = require('../../src/vision/ocr');
  it('maps the D2R crossed-O glyph back to O', () => {
    expect(cleanLine('SUPERI®R  JAVELIN')).toBe('SUPERIOR JAVELIN');
    expect(cleanLine('⊕NE-HAND')).toBe('ONE-HAND');
  });
});

describe('magic names with OCR slips', () => {
  it('finds the base inside a misread magic name', () => {
    const item = parseTooltip(['RUGGED LARGE CHARI OF STRENGTH', 'Keep in Inventory to Gain Bonus', '+3 to Strength'], 'magic');
    expect(pipe.identify(item).match).toMatchObject({ kind: 'base', name: 'Large Charm', confident: true });
  });
  it('still prefers the longest exact base name', () => {
    const item = parseTooltip(['Jagged Grand Charm of Vita'], 'magic');
    expect(pipe.identify(item).match.name).toBe('Grand Charm');
  });
});
