'use strict';
// Builds item pictures from the user's own game files (extracted with CascView).
// Nothing from the game is bundled with the app; pictures stay on the user's PC.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { decodeSprite } = require('./sprite');

const MAX_H = 128;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

/** code → asset ("axe/hand_axe") from data/hd/items/items.json (array of { code: { asset } }). */
function readAssetMap(file) {
  const list = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
  const map = {};
  for (const entry of list) for (const [code, v] of Object.entries(entry)) if (v && v.asset) map[code] = v.asset.toLowerCase();
  return map;
}

/**
 * Convert every sprite that items.json names into <outDir>/<code>.png.
 * @returns {{written:number, missing:number, total:number}}
 */
async function importIcons(srcDir, outDir, onProgress = () => {}) {
  const files = walk(srcDir);
  const itemsJson = files.find((f) => path.basename(f).toLowerCase() === 'items.json');
  if (!itemsJson) throw new Error('Không thấy items.json trong thư mục đã chọn (cần file data/hd/items/items.json)');
  const assets = readAssetMap(itemsJson);
  // "…/items/axe/hand_axe.sprite" → key "axe/hand_axe"; the HD file wins over ".lowend"
  const sprites = new Map();
  for (const f of files) {
    if (!f.toLowerCase().endsWith('.sprite')) continue;
    const rel = f.split(path.sep).join('/').toLowerCase();
    const low = rel.endsWith('.lowend.sprite');
    const parts = rel.replace(/(\.lowend)?\.sprite$/, '').split('/');
    const key = parts.slice(-2).join('/');
    if (!sprites.has(key) || (!low && sprites.get(key).low)) sprites.set(key, { file: f, low });
  }
  fs.mkdirSync(outDir, { recursive: true });
  const codes = Object.keys(assets);
  let written = 0;
  let missing = 0;
  for (const [i, code] of codes.entries()) {
    const hit = sprites.get(assets[code].split('/').slice(-2).join('/'));
    if (!hit) { missing++; continue; }
    try {
      const s = decodeSprite(fs.readFileSync(hit.file));
      let img = sharp(s.data, { raw: { width: s.width, height: s.height, channels: 4 } });
      if (s.height > MAX_H) img = img.resize({ height: MAX_H });
      await img.png().toFile(path.join(outDir, `${code}.png`));
      written++;
    } catch { missing++; }
    if (i % 25 === 0) onProgress(i + 1, codes.length);
  }
  return { written, missing, total: codes.length };
}

/** Which picture a lookup result should show: rune, base, the unique's/set's base, the runeword's base. */
function iconCodeFor(r) {
  const kind = r && r.match && r.match.kind;
  if (kind === 'rune' || kind === 'base') return (r.def && r.def.code) || null;
  if (kind === 'unique' || kind === 'set') return (r.def && r.def.baseCode) || null;
  if (kind === 'runeword') return (r.base && r.base.code) || null;
  return null;
}

module.exports = { importIcons, iconCodeFor, readAssetMap };
