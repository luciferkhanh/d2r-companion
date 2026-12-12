const { renderOverlay } = require('../../src/ui/overlay-render');

const base = {
  item: { quality: 'unique', nameLine: 'Harlequin Crest', baseLine: 'Shako', lines: [], ethereal: false, sockets: null, unidentified: false },
  match: { kind: 'unique', id: 'Harlequin Crest', name: 'Harlequin Crest', score: 1, confident: true },
  stats: [{ stat: 'allskills', aliases: ['allskills'], value: 2, raw: '+2 to All Skills' }],
  ranges: [{ stat: 'allskills', value: 2, min: 2, max: 2, pct: null }],
  runewords: [],
  verdict: { verdict: 'keep', reason: 'Hàng hiếm hạng S – giữ ngay' },
  timingsMs: { capture: 20, ocr: 200, total: 240 },
};

describe('renderOverlay', () => {
  it('unique → gold name and GIỮ badge', () => {
    const html = renderOverlay(base);
    expect(html).toContain('q-unique');
    expect(html).toContain('Harlequin Crest');
    expect(html).toContain('GIỮ');
    expect(html).toContain('+2 to All Skills');
  });
  it('variable stat draws a range bar with its pct', () => {
    const html = renderOverlay({ ...base, ranges: [{ stat: 'ac%', value: 105, min: 90, max: 120, pct: 50 }], stats: [{ stat: 'ac%', aliases: ['ac%'], value: 105, raw: '+105% Enhanced Defense' }] });
    expect(html).toContain('width:50%');
    expect(html).toContain('90–120');
  });
  it('base lists runewords with a ladder tag when ladder-only', () => {
    const html = renderOverlay({
      ...base,
      item: { ...base.item, quality: 'normal', nameLine: 'Monarch', baseLine: 'Monarch', sockets: 4 },
      match: { kind: 'base', id: 'uit', name: 'Monarch', score: 1, confident: true },
      ranges: [], stats: [],
      runewords: [{ name: 'Spirit', runes: ['Tal', 'Thul', 'Ort', 'Amn'], sockets: 4, ladderOnly: false, levelReq: 25, tier: 'S' },
        { name: 'Eternity', runes: ['Amn', 'Ber', 'Ist', 'Sol', 'Sur'], sockets: 5, ladderOnly: true, levelReq: 63, tier: 'C' }],
      verdict: { verdict: 'keep', reason: 'Base tốt cho Spirit – giữ' },
    });
    expect(html).toContain('Spirit');
    expect(html).toContain('Tal Thul Ort Amn');
    expect(html).toMatch(/Eternity[\s\S]*ladder/);
    expect(html).not.toMatch(/Spirit[^<]*<[^>]*>[^<]*ladder/);
  });
  it('unsure → KHÔNG CHẮC with a manual search button carrying the read text', () => {
    const html = renderOverlay({ ...base, match: { ...base.match, confident: false }, verdict: { verdict: 'unsure', reason: 'Không chắc – kiểm tra bằng ô tìm tay' } });
    expect(html).toContain('KHÔNG CHẮC');
    expect(html).toContain('data-search="Harlequin Crest"');
    expect(html).toContain('Tìm tay');
  });
  it('empty and error states', () => {
    expect(renderOverlay({ empty: true })).toContain('Không thấy item dưới con trỏ');
    expect(renderOverlay({ error: 'boom <x>' })).toContain('boom &lt;x&gt;');
  });
  it('escapes OCR text', () => {
    const html = renderOverlay({ ...base, item: { ...base.item, nameLine: '<img src=x onerror=1>' }, match: { ...base.match, name: '<b>' } });
    expect(html).not.toContain('<img src=x');
  });
});

describe('renderOverlay price line', () => {
  it('shows the price with mode, date and roll', () => {
    const html = renderOverlay({ ...base, price: { lo: 7, hi: 12, mode: 'ladder', updated: '2026-12-12', roll: 80, stale: false }, priceLabel: '7–12 Ist' }, 'vi');
    expect(html).toMatch(/Giá trade: <b>7–12 Ist<\/b>/);
    expect(html).toMatch(/Ladder · 2026-12-12 · roll 80%/);
  });
  it('shows missing and stale states, nothing without a price', () => {
    expect(renderOverlay({ ...base, price: { missing: true } }, 'en')).toMatch(/No price in the table yet/);
    expect(renderOverlay({ ...base, price: { lo: 1, hi: 1, mode: 'nonladder', updated: '2026-01-01', stale: true }, priceLabel: '≈ 1 Ist' }, 'vi')).toMatch(/giá đã cũ/);
    expect(renderOverlay(base, 'vi')).not.toMatch(/Giá trade/);
  });
});
