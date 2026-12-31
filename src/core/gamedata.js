'use strict';
const fs = require('fs');
const path = require('path');
const { normalize } = require('./fuzzy');

const DEFAULT_DIR = path.join(__dirname, '../../data/build');

function loadGameData(dir = DEFAULT_DIR) {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const gd = {
    bases: read('bases.json'),
    uniques: read('uniques.json'),
    sets: read('sets.json'),
    runewords: read('runewords.json'),
    runes: read('runes.json'),
    statTemplates: read('stat-templates.json'),
    skillNames: fs.existsSync(path.join(dir, 'skill-names.json')) ? read('skill-names.json') : null,
    rareNames: fs.existsSync(path.join(dir, 'rare-names.json')) ? read('rare-names.json') : null,
    affixMax: fs.existsSync(path.join(dir, 'affix-max.json')) ? read('affix-max.json') : {},
  };
  const baseIdx = new Map();
  for (const b of gd.bases) if (!baseIdx.has(normalize(b.name))) baseIdx.set(normalize(b.name), b);
  const baseCodeIdx = new Map(gd.bases.map((b) => [b.code, b]));
  const lists = { unique: gd.uniques, set: gd.sets, runeword: gd.runewords, rune: gd.runes, base: gd.bases };
  gd.baseByName = (name) => baseIdx.get(normalize(name)) || null;
  gd.baseByCode = (code) => baseCodeIdx.get(code) || null;
  gd.byId = (kind, id) => (lists[kind] || []).find((x) => (x.id !== undefined ? x.id : x.code) === id) || null;
  return gd;
}

module.exports = { loadGameData };
