const { detectQuality, nearestQuality } = require('../../src/vision/name-color');
const { findTooltip, captureRegion, crop } = require('../../src/vision/find-tooltip');
const { expected, load } = require('./helpers');

describe('nearestQuality', () => {
  it('maps the D2R name colours', () => {
    expect(nearestQuality([199, 179, 119])).toBe('unique');
    expect(nearestQuality([10, 240, 10])).toBe('set');
    expect(nearestQuality([255, 255, 100])).toBe('rare');
    expect(nearestQuality([105, 105, 255])).toBe('magic');
    expect(nearestQuality([255, 168, 0])).toBe('crafted');
    expect(nearestQuality([250, 250, 250])).toBe('normal');
    expect(nearestQuality([105, 105, 105])).toBe('normal');
    expect(nearestQuality([255, 0, 255])).toBe('unknown');
  });
});

describe('detectQuality on screenshots', () => {
  for (const [file, exp] of Object.entries(expected)) {
    if (!exp.box || exp.junkAboveName || exp.shortName) continue; // those are covered by the pipeline test (colour from the OCR'd name line)
    it(file, async () => {
      const full = await load(file);
      const region = captureRegion({ x: exp.cursor[0], y: exp.cursor[1] }, full);
      const img = crop(full, region);
      const box = findTooltip(img, { x: exp.cursor[0] - region.x, y: exp.cursor[1] - region.y });
      expect(detectQuality(img, box)).toBe(exp.quality);
    });
  }
});
