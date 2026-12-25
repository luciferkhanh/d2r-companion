const { parseTooltip } = require('../../src/core/tooltip-parse');

describe('parseTooltip', () => {
  it('unique: name then base', () => {
    const p = parseTooltip(['Harlequin Crest', 'Shako', 'Defense: 141', '+2 To All Skills'], 'unique');
    expect(p).toMatchObject({ quality: 'unique', nameLine: 'Harlequin Crest', baseLine: 'Shako', ethereal: false, sockets: null, unidentified: false });
    expect(p.lines).toEqual(['Defense: 141', '+2 To All Skills']);
  });
  it('plain base with sockets', () => {
    const p = parseTooltip(['Monarch', 'Defense: 148', 'Socketed (4)'], 'normal');
    expect(p).toMatchObject({ nameLine: 'Monarch', baseLine: 'Monarch', sockets: 4 });
  });
  it('strips quality words from superior and low quality bases', () => {
    expect(parseTooltip(['Superior Monarch', 'Defense: 160'], 'superior').baseLine).toBe('Monarch');
    expect(parseTooltip(['Cracked Monarch', 'Defense: 60'], 'low').baseLine).toBe('Monarch');
  });
  it('ethereal and sockets on one line', () => {
    const p = parseTooltip(['Thresher', 'Ethereal (Cannot be Repaired), Socketed (4)'], 'low');
    expect(p).toMatchObject({ ethereal: true, sockets: 4 });
    expect(parseTooltip(['Thresher', 'Ethereal, Socketed (3)'], 'normal')).toMatchObject({ ethereal: true, sockets: 3 });
  });
  it('rare: name then base', () => {
    expect(parseTooltip(['Doom Visage', 'Grand Crown', '+20 to Life'], 'rare')).toMatchObject({ nameLine: 'Doom Visage', baseLine: 'Grand Crown' });
  });
  it('magic: one line holds prefix, base and suffix', () => {
    const p = parseTooltip(['Jagged Grand Charm of Vita', '+20 to Life'], 'magic');
    expect(p).toMatchObject({ nameLine: 'Jagged Grand Charm of Vita', baseLine: null });
  });
  it('unidentified unique shows only its base', () => {
    const p = parseTooltip(['Shako', 'Defense: 120', 'Unidentified'], 'unique');
    expect(p).toMatchObject({ unidentified: true, nameLine: 'Shako', baseLine: 'Shako' });
  });
  it('runeword detected from the quoted rune line', () => {
    const p = parseTooltip(['Spirit', 'Monarch', "'TalThulOrtAmn'", '+2 to All Skills'], 'unique');
    expect(p).toMatchObject({ quality: 'runeword', nameLine: 'Spirit', baseLine: 'Monarch' });
  });
  it('rune detected from the name', () => {
    expect(parseTooltip(['Ber Rune', 'Can be Inserted into Socketed Items'], 'crafted')).toMatchObject({ quality: 'rune', nameLine: 'Ber Rune', baseLine: null });
  });
  it('ignores blank lines and returns empty item for no lines', () => {
    expect(parseTooltip(['', '  ', 'Monarch'], 'normal').nameLine).toBe('Monarch');
    expect(parseTooltip([], 'unknown')).toMatchObject({ nameLine: '', baseLine: null, lines: [] });
  });
});

describe('parseTooltip on real D2R OCR output', () => {
  it('skips the vendor price line and reads a misspelled Socketed', () => {
    const p = parseTooltip(['CesT: 281', 'SPEAR', 'Twe-HAND DamAGe: 3 To 15', 'SeockeTED (2)', 'RiGHT CLICK TO Buy'], 'normal');
    expect(p).toMatchObject({ nameLine: 'SPEAR', baseLine: 'SPEAR', sockets: 2 });
  });
  it('skips the sell value line', () => {
    expect(parseTooltip(['Sell Value: 1,250', 'Harlequin Crest', 'Shako'], 'unique')).toMatchObject({ nameLine: 'Harlequin Crest', baseLine: 'Shako' });
  });
});

describe('sockets and name lines from real tooltips', () => {
  it('reads "Socketed (I)" as one socket, with a clipped first letter too', () => {
    expect(parseTooltip(['Circlet', 'Defense: 26', 'Socketed (I)'], 'normal').sockets).toBe(1);
    expect(parseTooltip(['Circlet', 'Defense: 26', 'ockeTED (I)'], 'normal').sockets).toBe(1);
    expect(parseTooltip(['Scale Mail', 'BCKETED (2)'], 'normal').sockets).toBe(2);
    expect(parseTooltip(['Crystal Sword', 'Socketed (3)'], 'normal').sockets).toBe(3);
  });
  it('a rune or jewel line "Can be inserted into socketed items" is not a socket count', () => {
    expect(parseTooltip(['Ith Rune', 'Can be inserted into Socketed Items', 'Required Level: 15'], 'normal').sockets).toBeNull();
  });
  it('drops junk lines above a rune name', () => {
    const it = parseTooltip(['rt S| iY Foo', '* co EES TTT Ze', 'ITH RUNE', 'CAN BE INSERTED INTO SOCKETED ITEMS', 'WEAPONS: #9 To Maximum DAMAGE'], 'normal');
    expect(it.nameLine).toBe('ITH RUNE');
    expect(it.quality).toBe('rune');
  });
});

describe('rune line with a misread O (0.8.1)', () => {
  const { parseTooltip } = require('../../src/core/tooltip-parse');
  it('takes a quoted letters-only line as the rune line', () => {
    const it2 = parseTooltip(['Lore', 'Full Helm', "'ORrRTSOL'", 'Defense: 26', 'Socketed (2)'], 'unique');
    expect(it2.quality).toBe('runeword');
    expect(it2.baseLine).toBe('Full Helm');
    expect(it2.lines).not.toContain("'ORrRTSOL'");
  });
});

describe('garbled socket line (0.8.8)', () => {
  const { parseTooltip } = require('../../src/core/tooltip-parse');
  it('reads "SeckeTeED (3)" as 3 sockets', () => {
    const it3 = parseTooltip(['SUPERIeR BREAST PLATE', 'DEFENSE: 73', '+6% ENHANCED DEFENSE', 'SeckeTeED (3)'], 'superior');
    expect(it3.sockets).toBe(3);
  });
  it('does not take other "(n)" lines as sockets', () => {
    expect(parseTooltip(['Lore', 'Full Helm', 'Level 3 (2)'], 'normal').sockets).toBe(null);
  });
});
