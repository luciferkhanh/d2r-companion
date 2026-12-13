'use strict';
// 0.7.0 renamed the app from "D2R Dong hanh" to "D2R Companion", which moves Electron's userData folder.
// Copy the user's settings, edited price table and imported icons across once, so nothing is lost.
const fs = require('fs');
const path = require('path');

const ITEMS = ['settings.json', 'prices.json', 'icons'];

/** Copy ITEMS from oldDir to newDir when newDir has none of them yet. Returns what was copied. */
function migrateUserData(oldDir, newDir) {
  try {
    if (!oldDir || !fs.existsSync(oldDir) || path.resolve(oldDir) === path.resolve(newDir)) return [];
    if (ITEMS.some((i) => fs.existsSync(path.join(newDir, i)))) return [];
    fs.mkdirSync(newDir, { recursive: true });
    const copied = [];
    for (const i of ITEMS) {
      const src = path.join(oldDir, i);
      if (!fs.existsSync(src)) continue;
      fs.cpSync(src, path.join(newDir, i), { recursive: true });
      copied.push(i);
    }
    return copied;
  } catch {
    return [];
  }
}

module.exports = { migrateUserData };
