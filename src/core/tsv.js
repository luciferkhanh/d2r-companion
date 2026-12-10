'use strict';
const fs = require('fs');

/** Parse a D2 tab-separated table into row objects keyed by header. */
function parseTsv(text) {
  const lines = String(text).replace(/^﻿/, '').split(/\r?\n/);
  if (!lines.length) return [];
  const header = lines[0].split('\t');
  const rows = [];
  for (const line of lines.slice(1)) {
    if (!line.trim()) continue;
    const cells = line.split('\t');
    if (cells[0] === 'Expansion' && cells.slice(1).every((c) => !c)) continue;
    const row = {};
    header.forEach((h, i) => { row[h] = cells[i] !== undefined ? cells[i] : ''; });
    rows.push(row);
  }
  return rows;
}

function readTsv(path) {
  return parseTsv(fs.readFileSync(path, 'utf8'));
}

module.exports = { parseTsv, readTsv };
