const { findTooltip, captureRegion, crop } = require('../../src/vision/find-tooltip');
const { expected, load } = require('./helpers');

describe('captureRegion', () => {
  it('stays inside the screen near the edges', () => {
    const r = captureRegion({ x: 2550, y: 10 }, { width: 2560, height: 1440 });
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.y).toBeGreaterThanOrEqual(0);
    expect(r.x + r.width).toBeLessThanOrEqual(2560);
    expect(r.y + r.height).toBeLessThanOrEqual(1440);
    expect(r.width).toBe(1100);
  });
  it('is clipped on small screens', () => {
    const r = captureRegion({ x: 100, y: 100 }, { width: 800, height: 600 });
    expect(r).toEqual({ x: 0, y: 0, width: 800, height: 600 });
  });
});

describe('findTooltip', () => {
  for (const [file, exp] of Object.entries(expected)) {
    it(`${file}`, async () => {
      const full = await load(file);
      const region = captureRegion({ x: exp.cursor[0], y: exp.cursor[1] }, full);
      const img = crop(full, region);
      const box = findTooltip(img, { x: exp.cursor[0] - region.x, y: exp.cursor[1] - region.y });
      if (!exp.box) { expect(box).toBe(null); return; }
      expect(box).not.toBe(null);
      const got = [box.x + region.x, box.y + region.y, box.width, box.height];
      const [ex, ey, ew, eh] = exp.box;
      expect(Math.abs(got[0] - ex)).toBeLessThanOrEqual(8);
      expect(Math.abs(got[1] - ey)).toBeLessThanOrEqual(8);
      expect(Math.abs(got[0] + got[2] - (ex + ew))).toBeLessThanOrEqual(8);
      expect(Math.abs(got[1] + got[3] - (ey + eh))).toBeLessThanOrEqual(8);
    });
  }
});

describe('tall items (charms, polearms): cursor far below the tooltip', () => {
  it('finds the tooltip when the cursor sits at the bottom of a 3–4 cell item', async () => {
    const full = await load('real-superior-javelin.png');
    const cursor = { x: 1435, y: 850 }; // bottom of the javelin stack, ~180 px under the tooltip
    const region = captureRegion(cursor, full);
    const box = findTooltip(crop(full, region), { x: cursor.x - region.x, y: cursor.y - region.y });
    expect(box).not.toBe(null);
    expect(Math.abs(box.x + region.x - 1209)).toBeLessThanOrEqual(8);
  });
});
