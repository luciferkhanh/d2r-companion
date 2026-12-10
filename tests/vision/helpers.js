const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const DIR = path.join(__dirname, '../fixtures/screens');
const expected = JSON.parse(fs.readFileSync(path.join(DIR, 'expected.json'), 'utf8'));
async function load(file) {
  const { data, info } = await sharp(path.join(DIR, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}
module.exports = { DIR, expected, load };
