const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadSettings, saveSettings, DEFAULTS } = require('../../src/app/settings');

const tmp = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'set-')), 'settings.json');

describe('settings', () => {
  it('missing file → defaults', () => {
    expect(loadSettings(tmp())).toEqual(DEFAULTS);
    expect(DEFAULTS).toEqual({ hotkey: 'F8', corner: 'top-right', opacity: 0.92, autoHideSec: 8, language: 'en', mode: 'offline' });
  });
  it('broken file → defaults', () => {
    const f = tmp(); fs.writeFileSync(f, '{oops');
    expect(loadSettings(f)).toEqual(DEFAULTS);
  });
  it('saves and reloads a new hotkey', () => {
    const f = tmp();
    saveSettings({ ...DEFAULTS, hotkey: 'Ctrl+Shift+D' }, f);
    expect(loadSettings(f).hotkey).toBe('Ctrl+Shift+D');
  });
  it('invalid values fall back per field', () => {
    const f = tmp();
    const s = saveSettings({ hotkey: '', corner: 'middle', opacity: 7, autoHideSec: -1 }, f);
    expect(s).toEqual({ hotkey: 'F8', corner: 'top-right', opacity: 1, autoHideSec: 8, language: 'en', mode: 'offline' });
  });
});
