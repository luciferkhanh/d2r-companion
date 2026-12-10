'use strict';

const QUALITY_WORDS = /^(superior|cracked|damaged|crude|low quality)\s+/i;
const TWO_LINE = new Set(['unique', 'set', 'rare', 'crafted', 'runeword']);
const RUNES = 'El Eld Tir Nef Eth Ith Tal Ral Ort Thul Amn Sol Shael Dol Hel Io Lum Ko Fal Lem Pul Um Mal Ist Gul Vex Ohm Lo Sur Ber Jah Cham Zod'.split(' ');
// longest names first so "Eld" wins over "El"
const RUNE_SEQ = new RegExp(`^(${[...RUNES].sort((a, b) => b.length - a.length).join('|')}){2,6}$`, 'i');

/** A runeword's rune line, e.g. 'TalThulOrtAmn' — OCR may bend the quotes, add spaces or a dot. */
function isRuneLine(line) {
  const core = line.replace(/^[\s'‘’"`´]+|[\s'‘’"`´.,]+$/g, '').replace(/\s+/g, '');
  return core.length >= 4 && RUNE_SEQ.test(core);
}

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
  } else if (all.slice(1, 4).some(isRuneLine)) {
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
  item.lines = all.slice(header).filter((l) => !isRuneLine(l));
  return item;
}

module.exports = { parseTooltip, isRuneLine };
