'use strict';
// Quest / secret / boss guides (src/data/guides.json). Bilingual text; names stay in English.
const path = require('path');
const fs = require('fs');
const { normalize } = require('./fuzzy');

function loadGuides(file = path.join(__dirname, '../data/guides.json')) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

const pick = (o, lang) => (o && typeof o === 'object' ? (o[lang] || o.vi) : o);

/** Entries of one section (or all), optionally filtered by text in either language. */
function listGuides(data, section, query, lang = 'vi') {
  const q = normalize(query || '');
  const out = [];
  for (const s of data.sections) {
    if (section && s.id !== section) continue;
    for (const it of s.items) {
      if (q) {
        const hay = normalize([it.name, it.where, pick(it.giver, 'vi'), pick(it.giver, 'en'), it.vi, it.en].filter(Boolean).join(' '));
        if (!hay.includes(q)) continue;
      }
      out.push({ id: it.id, section: s.id, name: it.name, act: it.act || null, where: it.where || null });
    }
  }
  return out;
}

function guideDetails(data, id, lang = 'vi') {
  for (const s of data.sections) {
    const it = s.items.find((x) => x.id === id);
    if (it) {
      return {
        id: it.id, section: s.id, sectionTitle: pick(s.title, lang), name: it.name,
        act: it.act || null, where: it.where || null,
        giver: pick(it.giver, lang) || null, danger: pick(it.danger, lang) || null,
        text: it[lang] || it.vi, reward: pick(it.reward, lang) || null,
      };
    }
  }
  return null;
}

module.exports = { loadGuides, listGuides, guideDetails };
