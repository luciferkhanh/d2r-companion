'use strict';
// Build guides (src/data/builds.json) linked to game data: runes for runewords, base and
// picture for uniques/sets. Item names stay in English, as in the game.
const path = require('path');
const fs = require('fs');
const { normalize } = require('./fuzzy');

function loadBuilds(file = path.join(__dirname, '../data/builds.json')) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function listBuilds(data, cls) {
  return data.builds
    .filter((b) => !cls || b.class === cls)
    .map((b) => ({ id: b.id, class: b.class, name: b.name, tier: b.tier, difficulty: b.difficulty }));
}

function itemInfo(name, gd) {
  const key = normalize(String(name).replace(/\s*\(.*\)$/, ''));
  const rw = gd.runewords.find((r) => normalize(r.name) === key);
  if (rw) return { name, kind: 'runeword', runes: rw.runes, sockets: rw.sockets, ladderOnly: !!rw.ladderOnly };
  const u = gd.uniques.find((x) => normalize(x.name) === key) || gd.sets.find((x) => normalize(x.name) === key);
  if (u) {
    const base = gd.baseByCode(u.baseCode);
    return { name, kind: gd.uniques.includes(u) ? 'unique' : 'set', base: base ? base.name : null, icon: u.baseCode, levelReq: u.levelReq };
  }
  return { name, kind: 'text' };
}

function buildDetails(data, id, gd) {
  const b = data.builds.find((x) => x.id === id);
  if (!b) return null;
  const phase = (list) => list.map(([slot, items]) => [slot, items.map((n) => itemInfo(n, gd))]);
  return {
    ...b,
    gear: { early: phase(b.gear.early), end: phase(b.gear.end) },
    merc: { ...b.merc, gear: b.merc.gear.map((n) => itemInfo(n, gd)) },
  };
}

module.exports = { loadBuilds, listBuilds, buildDetails, itemInfo };
