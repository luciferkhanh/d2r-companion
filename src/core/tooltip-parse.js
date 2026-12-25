'use strict';
const { similarity } = require('./fuzzy');

const QUALITY_WORDS = /^(superior|cracked|damaged|crude|low quality)\s+/i;
const TWO_LINE = new Set(['unique', 'set', 'rare', 'crafted', 'runeword']);
const RUNES = 'El Eld Tir Nef Eth Ith Tal Ral Ort Thul Amn Sol Shael Dol Hel Io Lum Ko Fal Lem Pul Um Mal Ist Gul Vex Ohm Lo Sur Ber Jah Cham Zod'.split(' ');
// longest names first so "Eld" wins over "El"
const RUNE_SEQ = new RegExp(`^(${[...RUNES].sort((a, b) => b.length - a.length).join('|')}){2,6}$`, 'i');

/** A runeword's rune line, e.g. 'TalThulOrtAmn' — OCR may bend the quotes, add spaces or a dot. */
function isRuneLine(line) {
  const core = line.replace(/^[\s'‘’"`´]+|[\s'‘’"`´.,]+$/g, '').replace(/\s+/g, '');
  if (core.length >= 4 && RUNE_SEQ.test(core)) return true;
  // the ⊕-shaped O often comes back as extra letters ("'ORrRTSOL'"); a quoted run of
  // letters only appears on runewords, so trust the quotes
  return /^['‘’`´"]\s*[A-Za-z][A-Za-z ]{2,28}\s*['‘’`´".,]+$/.test(line.trim());
}

/** Turn OCR'd tooltip lines into a ParsedItem. `quality` comes from the name colour. */
function parseTooltip(rawLines, quality) {
  const all = (rawLines || []).map((l) => String(l).trim()).filter(Boolean);
  // vendor / sell windows put a price line above the name ("Cost: 281", "Sell Value: 1,250")
  while (all.length && /^(c[oe0@]s[t7]|sell\s*value|repair)\b[^:]*:\s*[\d.,]+/i.test(all[0])) all.shift();
  // runes, gems and jewels: the name sits right above "Can be inserted into socketed items"
  const ins = all.findIndex((l) => /inserted\s+into\s+socketed/i.test(l));
  if (ins > 1) all.splice(0, ins - 1);
  const item = { quality, nameLine: all[0] || '', baseLine: null, lines: [], ethereal: false, sockets: null, unidentified: false };
  if (!all.length) return item;

  for (const l of all) {
    if (/^unidentified$/i.test(l)) item.unidentified = true;
    if (/\bethereal\b/i.test(l)) item.ethereal = true;
    // OCR: "SeockeTED (2)", "ockeTED (I)" — the game font draws 1 like a capital I
    // "Socketed (3)", also as the OCR garbles it: "SeckeTeED (3)", "Sock@ted [I]"
    let s = l.match(/\w{0,4}ck\w{0,3}ted\s*[(\[{]\s*([1-6Il|!])\s*[)\]}]/i);
    if (!s) {
      const m = l.trim().match(/^([A-Za-z@0-9]{5,12})\s*[(\[{]\s*([1-6Il|!])\s*[)\]}]$/);
      if (m && similarity(m[1], 'socketed') >= 0.6) s = [m[0], m[2]];
    }
    if (s && !/inserted/i.test(l)) item.sockets = /\d/.test(s[1]) ? Number(s[1]) : 1;
  }

  let header = 1;
  if (/\brune$/i.test(all[0])) {
    item.quality = 'rune';
  } else if (all.slice(1, 4).some(isRuneLine)) {
    item.quality = 'runeword';
    item.runeLine = all.slice(1, 4).find(isRuneLine);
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
