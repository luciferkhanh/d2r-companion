const fs = require('fs');
const os = require('os');
const path = require('path');
const { migrateUserData } = require('../../src/app/migrate');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'mig-'));

describe('migrateUserData', () => {
  it('copies settings, prices and icons from the old folder once', () => {
    const old = tmp(); const neu = path.join(tmp(), 'D2R Companion');
    fs.writeFileSync(path.join(old, 'settings.json'), '{"language":"vi"}');
    fs.writeFileSync(path.join(old, 'prices.json'), '{"entries":[]}');
    fs.mkdirSync(path.join(old, 'icons'));
    fs.writeFileSync(path.join(old, 'icons', 'r01.png'), 'x');
    fs.writeFileSync(path.join(old, 'nhat-ky.log'), 'old log');
    expect(migrateUserData(old, neu)).toEqual(['settings.json', 'prices.json', 'icons']);
    expect(fs.readFileSync(path.join(neu, 'settings.json'), 'utf8')).toBe('{"language":"vi"}');
    expect(fs.existsSync(path.join(neu, 'icons', 'r01.png'))).toBe(true);
    expect(fs.existsSync(path.join(neu, 'nhat-ky.log'))).toBe(false);
    fs.writeFileSync(path.join(old, 'settings.json'), '{"language":"en"}');
    expect(migrateUserData(old, neu)).toEqual([]);
    expect(fs.readFileSync(path.join(neu, 'settings.json'), 'utf8')).toBe('{"language":"vi"}');
  });

  it('does nothing without an old folder or when it is the same folder', () => {
    const neu = tmp();
    expect(migrateUserData(path.join(neu, 'missing'), neu)).toEqual([]);
    expect(migrateUserData(neu, neu)).toEqual([]);
  });
});
