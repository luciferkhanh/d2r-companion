'use strict';

const QUALITY_WORDS = /^(superior|cracked|damaged|crude|low quality)\s+/i;
const TWO_LINE = new Set(['unique', 'set', 'rare', 'crafted', 'runeword']);

/** Turn OCR'd tooltip lines into a ParsedItem. `quality` comes from the name colour. */
function parseTooltip(rawLines, quality) {
  const all = (rawLines || []).map((l) => String(l).trim()).filter(Boolean);
  const item = { quality, nameLine: all[0] || '', baseLine: null, lines: [], ethereal: false, sockets: null, unidentified: false };
  if (!all.length) return item;

  for (const l of all) {
    if (/^unidentified$/i.test(l)) item.unidentified = true;
    if (/\bethereal\b/i.test(l)) item.ethereal = true;
    const s = l.match(/socketed\s*\((\d)\)/i);
    if (s) item.sockets = Number(s[1]);
  }

  let header = 1;
  if (/\brune$/i.test(all[0])) {
    item.quality = 'rune';
  } else if (all.some((l) => /^'[A-Za-z ]+'$/.test(l))) {
    item.quality = 'runeword';
    item.baseLine = all[1] || null;
    header = 2;
  } else if (item.unidentified) {
    item.baseLine = all[0].replace(QUALITY_WORDS, '');
  } else if (TWO_LINE.has(quality)) {
    item.baseLine = all[1] || null;
    header = 2;
  } else if (quality !== 'magic') {
    item.baseLine = all[0].replace(QUALITY_WORDS, '');
  }
  item.lines = all.slice(header).filter((l) => !/^'[A-Za-z ]+'$/.test(l));
  return item;
}

module.exports = { parseTooltip };
