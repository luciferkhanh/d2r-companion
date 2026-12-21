'use strict';
// Rare and crafted names are always "<prefix> <suffix>" from RarePrefix/RareSuffix.txt,
// so a garbled read ("STeME FINGER", "Deem TALISMAN") can be put right word by word.
const { bestMatch } = require('./fuzzy');

const titleCase = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

function repairRareName(nameLine, rareNames) {
  if (!nameLine || !rareNames || !rareNames.prefixes) return null;
  const words = String(nameLine).trim().split(/\s+/);
  if (words.length < 2) return null;
  const pick = (word, list) => {
    const m = bestMatch(word, list.map((n) => ({ id: n, name: n })));
    return m.score >= 0.6 && m.score - (m.secondScore || 0) >= 0.1 ? m.name : null;
  };
  const pre = pick(words[0], rareNames.prefixes);
  const suf = pick(words.slice(1).join(' '), rareNames.suffixes);
  if (!pre || !suf) return null;
  return `${titleCase(pre)} ${titleCase(suf)}`;
}

module.exports = { repairRareName };
