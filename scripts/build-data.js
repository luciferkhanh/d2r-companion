'use strict';
// Builds the app's game data (data/build/*.json) from the D2R tables.
// Accepts either CascView output (*.txt tables + strings/*.json arrays)
// or the d2data JSON dump (*.json row maps + localestrings-eng.json).
const fs = require('fs');
const path = require('path');
const { readTsv } = require('../src/core/tsv');

function listFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listFiles(p));
    else out.push(p);
  }
  return out;
}

function makeSource(rawDir) {
  // shallowest first, so a top-level table wins over copies in subfolders
  const files = listFiles(rawDir).sort((a, b) => a.split(path.sep).length - b.split(path.sep).length);
  const find = (name) => {
    const lower = name.toLowerCase();
    return files.find((f) => path.basename(f).toLowerCase() === `${lower}.txt`)
      || files.find((f) => path.basename(f).toLowerCase() === `${lower}.json`);
  };
  const table = (name) => {
    const f = find(name);
    if (!f) return [];
    if (f.endsWith('.txt')) return readTsv(f);
    const data = JSON.parse(fs.readFileSync(f, 'utf8'));
    return Array.isArray(data) ? data : Object.values(data);
  };
  const strings = {};
  for (const f of files) {
    const base = path.basename(f).toLowerCase();
    if (base === 'localestrings-eng.json') Object.assign(strings, JSON.parse(fs.readFileSync(f, 'utf8')));
    else if (/^item-.*\.json$/.test(base)) {
      const arr = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
      if (Array.isArray(arr)) for (const s of arr) if (s && s.Key) strings[s.Key] = s.enUS;
    }
  }
  return { table, str: (key) => (key && strings[key]) || null };
}

// D2R ladder season at the time of the bundled data (Dec 2026). Bump when a new season starts.
const CURRENT_LADDER_SEASON = 16;
const num = (v) => (v === undefined || v === null || v === '' ? 0 : Number(v));
const has = (v) => v !== undefined && v !== null && v !== '';
const clean = (s) => String(s).replace(/ÿc./g, '').trim();

function props(row, max, keys) {
  const out = [];
  for (let i = 1; i <= max; i++) {
    const stat = row[keys.prop(i)];
    if (!has(stat)) continue;
    out.push({
      stat: String(stat),
      param: has(row[keys.par(i)]) ? String(row[keys.par(i)]) : '',
      min: num(row[keys.min(i)]),
      max: num(row[keys.max(i)]),
    });
  }
  return out;
}
const PROP = { prop: (i) => `prop${i}`, par: (i) => `par${i}`, min: (i) => `min${i}`, max: (i) => `max${i}` };

function buildData(rawDir, outDir) {
  const src = makeSource(rawDir);
  fs.mkdirSync(outDir, { recursive: true });
  const write = (f, d) => fs.writeFileSync(path.join(outDir, f), JSON.stringify(d));

  // item types → parent chain
  const types = {};
  for (const t of src.table('itemtypes')) if (has(t.Code)) types[t.Code] = [t.Equiv1, t.Equiv2].filter(has);
  const chain = (code) => {
    const seen = new Set();
    const walk = (c) => { if (!c || seen.has(c)) return; seen.add(c); (types[c] || []).forEach(walk); };
    walk(code);
    return [...seen];
  };

  // bases
  const bases = [];
  for (const [kind, rows] of [['armor', src.table('armor')], ['weapon', src.table('weapons')], ['misc', src.table('misc')]]) {
    for (const r of rows) {
      if (!has(r.code) || !has(r.name)) continue;
      if (kind === 'misc' && !['jewl', 'scha', 'mcha', 'lcha', 'ring', 'amul'].includes(r.type)) continue;
      const tier = r.code === r.ultracode ? 'elite' : r.code === r.ubercode ? 'exceptional' : 'normal';
      bases.push({
        code: r.code, name: clean(src.str(r.code) || r.name), kind, type: r.type, typeChain: chain(r.type),
        maxSockets: ['ring', 'amul'].includes(r.type) ? 0 : num(r.gemsockets), levelReq: num(r.levelreq), reqStr: num(r.reqstr), reqDex: num(r.reqdex), tier,
      });
    }
  }
  write('bases.json', bases);

  // highest value each magic affix can roll on jewellery, charms and jewels (MagicPrefix/MagicSuffix.txt),
  // so a read value can be graded against the real ceiling (Grand Charm all res 13 of 15 is near max)
  const AFFIX_SLOTS = ['ring', 'amul', 'scha', 'mcha', 'lcha', 'jewl'];
  const affixMax = {};
  for (const tbl of ['magicprefix', 'magicsuffix']) {
    for (const a of src.table(tbl)) {
      const types = [1, 2, 3, 4, 5, 6, 7].map((i) => a[`itype${i}`]).filter(has).map(String);
      for (const slot of AFFIX_SLOTS.filter((t) => types.includes(t))) {
        for (const i of [1, 2, 3]) {
          const code = a[`mod${i}code`];
          if (!has(code) || !has(a[`mod${i}max`])) continue;
          const key = String(code);
          affixMax[slot] = affixMax[slot] || {};
          affixMax[slot][key] = Math.max(affixMax[slot][key] || 0, num(a[`mod${i}max`]));
        }
      }
    }
  }
  write('affix-max.json', affixMax);

  // rare item name words (RarePrefix/RareSuffix.txt), to repair names the OCR garbles ("Deem Talisman" → "Doom Talisman")
  const words = (t) => [...new Set(src.table(t).filter((r) => has(r.name)).map((r) => clean(src.str(r.name) || r.name)))].sort();
  write('rare-names.json', { prefixes: words('rareprefix'), suffixes: words('raresuffix') });

  // runes
  // rune bonuses by item slot (Gems.txt), e.g. Ort: weapon lightning damage, helm/armor or shield lightning resist
  const gemMods = {};
  for (const g of src.table('gems')) {
    if (!has(g.code)) continue;
    const slot = (pre) => [1, 2, 3].filter((i) => has(g[`${pre}Mod${i}Code`])).map((i) => ({
      stat: String(g[`${pre}Mod${i}Code`]), param: has(g[`${pre}Mod${i}Param`]) ? String(g[`${pre}Mod${i}Param`]) : '',
      min: num(g[`${pre}Mod${i}Min`]), max: num(g[`${pre}Mod${i}Max`]),
    }));
    gemMods[g.code] = { weapon: slot('weapon'), armor: slot('helm'), shield: slot('shield') };
  }
  // rune upgrades from CubeMain.txt: "r10,qty=3" + gem → r11
  const gemName = {};
  for (const g of src.table('gems')) if (has(g.code) && has(g.name)) gemName[g.code] = String(g.name);
  const upgradeTo = {};
  for (const c of src.table('cubemain')) {
    const m = /^"?(r\d\d),qty=(\d)"?$/.exec(String(c['input 1'] || ''));
    if (!m || !/^r\d\d$/.test(String(c.output || '')) || String(c.enabled) === '0') continue;
    const gem = has(c['input 2']) ? String(c['input 2']).replace(/"/g, '') : null;
    upgradeTo[m[1]] = { qty: Number(m[2]), gem: gem ? gemName[gem] || gem : null, to: String(c.output) };
  }
  const runes = src.table('misc')
    .filter((r) => r.type === 'rune' && /^r\d\d$/.test(r.code))
    .map((r) => {
      const fullName = clean(src.str(r.code) || r.name);
      return {
        code: r.code, name: fullName.replace(/ Rune$/, ''), fullName, rank: Number(r.code.slice(1)), levelReq: num(r.levelreq),
        mods: gemMods[r.code] || { weapon: [], armor: [], shield: [] },
        upgrade: upgradeTo[r.code] || null,
      };
    })
    .sort((a, b) => a.rank - b.rank);
  write('runes.json', runes);
  const runeByCode = Object.fromEntries(runes.map((r) => [r.code, r]));

  // skill ids used as property params (e.g. Fury "skill 147" = Frenzy)
  const skillById = {};
  for (const k of src.table('skills')) if (has(k['*Id']) && has(k.skill)) skillById[String(k['*Id'])] = String(k.skill);
  write('skill-names.json', [...new Set(Object.values(skillById))].sort());
  const skillParam = (p) => (/^\d+$/.test(p.param) && /skill|charged|aura/.test(p.stat) && skillById[p.param] ? { ...p, param: skillById[p.param] } : p);
  const RW_PROP = { prop: (i) => `T1Code${i}`, par: (i) => `T1Param${i}`, min: (i) => `T1Min${i}`, max: (i) => `T1Max${i}` };

  // runewords
  const runewords = src.table('runes')
    .filter((r) => num(r.complete) === 1)
    .map((r) => {
      const rs = [1, 2, 3, 4, 5, 6].map((i) => r[`Rune${i}`]).filter(has);
      return {
        id: r.Name,
        name: clean(src.str(r.Name) || r['*Rune Name'] || r.Name),
        runes: rs.map((c) => (runeByCode[c] ? runeByCode[c].name : c)),
        itemTypes: [1, 2, 3, 4, 5, 6].map((i) => r[`itype${i}`]).filter(has),
        excludeTypes: [1, 2, 3].map((i) => r[`etype${i}`]).filter(has),
        sockets: rs.length,
        // ladder-only while the current season lies in [firstLadderSeason, lastLadderSeason]
        ladderOnly: has(r.firstLadderSeason) && num(r.firstLadderSeason) <= CURRENT_LADDER_SEASON
          && (!has(r.lastLadderSeason) || num(r.lastLadderSeason) >= CURRENT_LADDER_SEASON),
        levelReq: Math.max(0, ...rs.map((c) => (runeByCode[c] ? runeByCode[c].levelReq : 0))),
        props: props(r, 7, RW_PROP).filter((p) => p.stat !== 'eternity-update').map(skillParam),
      };
    });
  write('runewords.json', runewords);

  // uniques and sets
  // a few Reign of the Warlock rows in the d2data dump still carry a placeholder index and no string;
  // their in-game names (checked on d2runewizard.com / d2emu.com, patch 3.x)
  const NAME_FIX = { 'Unique Warlock Helm': "Hellwarden's Will" };
  const uniques = src.table('uniqueitems')
    .filter((r) => has(r.index) && has(r.code))
    .map((r) => ({
      id: r.index, name: NAME_FIX[r.index] || clean(src.str(r.index) || r.index), baseCode: r.code,
      levelReq: num(r['lvl req']), ladderOnly: false, props: props(r, 12, PROP),
    }));
  write('uniques.json', uniques);

  const sets = src.table('setitems')
    .filter((r) => has(r.index) && has(r.item))
    .map((r) => ({
      id: r.index, name: clean(src.str(r.index) || r.index), setName: clean(src.str(r.set) || r.set || ''),
      baseCode: r.item, levelReq: num(r['lvl req']), ladderOnly: false, props: props(r, 9, PROP),
    }));
  write('sets.json', sets);

  // stat line templates (Properties.txt "*Tooltip" column)
  const statTemplates = src.table('properties')
    .filter((p) => has(p.code) && has(p['*Tooltip']))
    .map((p) => ({ stat: p.code, template: String(p['*Tooltip']) }));
  // Properties.txt copies the Fire / Lightning tooltip onto the magic and physical pierce rows
  const TEMPLATE_FIX = { 'pierce-mag': '-#% to Enemy Magic Resistance', 'pierce-dmg': '-#% to Enemy Physical Resistance' };
  for (const t of statTemplates) if (TEMPLATE_FIX[t.stat]) t.template = TEMPLATE_FIX[t.stat];
  write('stat-templates.json', statTemplates);

  return { bases: bases.length, runes: runes.length, runewords: runewords.length, uniques: uniques.length, sets: sets.length, statTemplates: statTemplates.length };
}

module.exports = { buildData };

if (require.main === module) {
  const raw = process.argv[2] || path.join(__dirname, '../data/raw');
  const out = process.argv[3] || path.join(__dirname, '../data/build');
  console.log(buildData(raw, out));
}
