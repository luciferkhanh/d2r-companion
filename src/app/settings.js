'use strict';
const fs = require('fs');
const path = require('path');
const { isValidAccelerator } = require('../ui/accelerator');

const DEFAULTS = Object.freeze({ hotkey: 'F8', corner: 'top-right', opacity: 0.92, autoHideSec: 8, language: 'en', mode: 'offline' });
const MODES = ['offline', 'ladder', 'nonladder'];
const LANGUAGES = ['vi', 'en'];
const CORNERS = ['top-right', 'top-left', 'bottom-right', 'bottom-left'];

function sanitize(s) {
  const o = s && typeof s === 'object' ? s : {};
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : NaN);
  const op = num(o.opacity);
  const hide = num(o.autoHideSec);
  return {
    hotkey: typeof o.hotkey === 'string' && isValidAccelerator(o.hotkey.trim()) ? o.hotkey.trim() : DEFAULTS.hotkey,
    corner: CORNERS.includes(o.corner) ? o.corner : DEFAULTS.corner,
    opacity: Number.isNaN(op) ? DEFAULTS.opacity : Math.min(1, Math.max(0.4, op)),
    autoHideSec: Number.isNaN(hide) || hide <= 0 ? DEFAULTS.autoHideSec : Math.min(60, Math.round(hide)),
    language: LANGUAGES.includes(o.language) ? o.language : DEFAULTS.language,
    mode: MODES.includes(o.mode) ? o.mode : DEFAULTS.mode,
  };
}

function loadSettings(file) {
  try {
    return sanitize(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    return { ...DEFAULTS };
  }
}

function saveSettings(s, file) {
  const clean = sanitize(s);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(clean, null, 2));
  return clean;
}

module.exports = { MODES, DEFAULTS, loadSettings, saveSettings, sanitize };
