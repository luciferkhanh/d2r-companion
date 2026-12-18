const { cleanLine } = require('../../src/vision/ocr');
describe('cleanLine', () => {
  it('reads @ next to letters as O', () => expect(cleanLine('‘@RTSOL’')).toBe('‘ORTSOL’'));
  it('leaves @ between digits alone', () => expect(cleanLine('13 of 3@')).toBe('13 of 3@'));
});
