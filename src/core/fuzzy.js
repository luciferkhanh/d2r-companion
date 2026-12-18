'use strict';

/** Lowercase, drop quotes, collapse spaces, fix digit-for-letter OCR slips inside words. */
function normalize(s) {
  let t = String(s || '').toLowerCase().replace(/[’'`"]/g, '').replace(/\s+/g, ' ').trim();
  // a digit touching a letter on either side is almost always a misread letter
  t = t.replace(/(?<=[a-z])0|0(?=[a-z])/g, 'o').replace(/(?<=[a-z])1|1(?=[a-z])/g, 'l');
  return t;
}

// the game font draws O as ⊕, which the OCR returns as one of these
const O_LIKE = new Set(['e', 'c', 'q', 'd', '8', '@', '0']);
const subCost = (x, y) => (x === y ? 0 : (x === 'o' && O_LIKE.has(y)) || (y === 'o' && O_LIKE.has(x)) ? 0.35 : 1);

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + subCost(a[i - 1], b[j - 1]));
    }
    prev = cur;
  }
  return prev[b.length];
}

function similarity(a, b) {
  const x = normalize(a);
  const y = normalize(b);
  const max = Math.max(x.length, y.length);
  if (!max) return 1;
  return 1 - levenshtein(x, y) / max;
}

function bestMatch(text, candidates) {
  let best = { id: null, name: null, score: 0 };
  let second = 0;
  for (const c of candidates || []) {
    const s = similarity(text, c.name);
    if (s > best.score) { second = best.score; best = { id: c.id, name: c.name, score: s }; }
    else if (s > second) second = s;
  }
  return { ...best, secondScore: second };
}

module.exports = { normalize, similarity, bestMatch, levenshtein };
