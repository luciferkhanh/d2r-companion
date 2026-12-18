const { createOcr } = require('../../src/vision/ocr');
const { createPipeline } = require('../../src/core/pipeline');
const { loadGameData } = require('../../src/core/gamedata');
const rules = require('../../rules/rules.json');
const { expected, load } = require('../vision/helpers');

let ocr; let pipeline;
beforeAll(async () => {
  ocr = await createOcr();
  pipeline = createPipeline(loadGameData(), rules, ocr);
}, 60000);
afterAll(async () => { if (ocr) await ocr.close(); });

describe('lookup on screenshots', () => {
  const results = {};
  for (const [file, exp] of Object.entries(expected)) {
    it(file, async () => {
      const img = await load(file);
      const r = await pipeline.lookup(img, { x: exp.cursor[0], y: exp.cursor[1] });
      results[file] = r;
      if (!exp.box) { expect(r).toEqual({ empty: true }); return; }
      if (exp.mustName) expect(r.match.confident && r.match.name).toBe(exp.name);
      // never confidently wrong
      if (r.match.confident) expect(r.match.name).toBe(exp.name);
      else expect(r.verdict.verdict === 'unsure' || r.item.unidentified).toBe(true);
      if (r.match.confident && exp.verdict) expect(r.verdict.verdict).toBe(exp.verdict);
      if (r.match.confident && exp.quality && r.match.kind !== 'rune' && r.match.kind !== 'runeword') expect(r.item.quality).toBe(exp.quality);
      expect(r.timingsMs.total).toBeLessThanOrEqual(1000);
    });
  }
  it('averages 700 ms or less per lookup', () => {
    const t = Object.values(results).filter((r) => r.timingsMs).map((r) => r.timingsMs.total);
    expect(t.reduce((a, b) => a + b, 0) / t.length).toBeLessThanOrEqual(700);
  });
  it('names at least 85% of tooltips correctly and confidently', () => {
    const withBox = Object.entries(expected).filter(([, e]) => e.box);
    const good = withBox.filter(([f, e]) => results[f] && results[f].match && results[f].match.confident && results[f].match.name === e.name);
    expect(good.length / withBox.length).toBeGreaterThanOrEqual(0.85);
  });
});
