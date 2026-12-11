const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { decodeSprite } = require('../../src/core/sprite');
const { importIcons, iconCodeFor } = require('../../src/core/icons');

/** A tiny SpA1 sprite (same layout as D2R's: 40-byte header, then RGBA). */
function makeSprite(w, h, rgba) {
  const head = Buffer.alloc(40);
  head.write('SpA1', 0, 'latin1');
  head.writeUInt16LE(31, 4); head.writeUInt16LE(w, 6);
  head.writeUInt32LE(w, 8); head.writeUInt32LE(h, 12); head.writeUInt32LE(1, 20);
  head.writeUInt32LE(w * h * 4, 32); head.writeUInt32LE(4, 36);
  const px = Buffer.alloc(w * h * 4);
  for (let i = 0; i < px.length; i += 4) rgba.forEach((v, k) => { px[i + k] = v; });
  return Buffer.concat([head, px]);
}

describe('decodeSprite', () => {
  it('reads size and RGBA pixels', () => {
    const s = decodeSprite(makeSprite(3, 2, [200, 100, 50, 255]));
    expect(s).toMatchObject({ width: 3, height: 2 });
    expect([...s.data.subarray(0, 4)]).toEqual([200, 100, 50, 255]);
  });
  it('rejects files that are not sprites or are cut short', () => {
    expect(() => decodeSprite(Buffer.from('nope'))).toThrow();
    expect(() => decodeSprite(makeSprite(4, 4, [1, 2, 3, 4]).subarray(0, 60))).toThrow();
  });
});

describe('importIcons', () => {
  it('turns items.json + sprites from CascView into code.png files', async () => {
    const src = fs.mkdtempSync(path.join(os.tmpdir(), 'casc-'));
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'icons-'));
    fs.mkdirSync(path.join(src, 'data/hd/items'), { recursive: true });
    fs.writeFileSync(path.join(src, 'data/hd/items/items.json'), JSON.stringify([{ r30: { asset: 'rune/ber_rune' } }, { hax: { asset: 'axe/hand_axe' } }, { zzz: { asset: 'nope/missing' } }]));
    for (const [p, c] of [['rune/ber_rune', [9, 9, 9, 255]], ['axe/hand_axe', [1, 2, 3, 255]], ['axe/hand_axe.lowend', [7, 7, 7, 255]]]) {
      const f = path.join(src, 'data/hd/global/ui/items', `${p}.sprite`);
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, makeSprite(4, 6, c));
    }
    const r = await importIcons(src, out);
    expect(r).toMatchObject({ written: 2, missing: 1 });
    const meta = await sharp(path.join(out, 'hax.png')).metadata();
    expect([meta.width, meta.height]).toEqual([4, 6]);
    const { data } = await sharp(path.join(out, 'hax.png')).raw().toBuffer({ resolveWithObject: true });
    expect([...data.subarray(0, 3)]).toEqual([1, 2, 3]); // HD sprite, not the .lowend one
  });
  it('fails clearly when items.json is missing', async () => {
    await expect(importIcons(fs.mkdtempSync(path.join(os.tmpdir(), 'e-')), fs.mkdtempSync(path.join(os.tmpdir(), 'o-')))).rejects.toThrow(/noItemsJson/);
  });
});

describe('iconCodeFor', () => {
  it('picks the picture for each kind of lookup', () => {
    expect(iconCodeFor({ match: { kind: 'rune' }, def: { code: 'r30' } })).toBe('r30');
    expect(iconCodeFor({ match: { kind: 'base' }, def: { code: 'uit' } })).toBe('uit');
    expect(iconCodeFor({ match: { kind: 'unique' }, def: { baseCode: 'uap' } })).toBe('uap');
    expect(iconCodeFor({ match: { kind: 'runeword' }, base: { code: 'uit' } })).toBe('uit');
    expect(iconCodeFor({ match: { kind: 'none' } })).toBe(null);
  });
});
