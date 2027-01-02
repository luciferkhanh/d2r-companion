'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const sharp = require('sharp');
const { createWorker, PSM } = require('tesseract.js');

const LANG_DIR = path.dirname(require.resolve('@tesseract.js-data/eng/package.json'));

const PAD = 20;
const MIN_LINE_CONF = 30;
const QUOTED = /^['‘’`´"]\s*[A-Za-z][A-Za-z ]{2,28}\s*['‘’`´".,]+$/;

/** Black text on white with a margin. At 1440p the tooltip font is already ~25 px tall, so no upscaling. */
async function prepare(img, box) {
  const w = box.width;
  const h = box.height;
  const out = Buffer.alloc(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = ((box.y + y) * img.width + box.x + x) * 4;
      const bright = Math.max(img.data[i], img.data[i + 1], img.data[i + 2]);
      out[y * w + x] = bright > 80 ? 0 : 255;
    }
  }
  return sharp(out, { raw: { width: w, height: h, channels: 1 } })
    .extend({ top: PAD, bottom: PAD, left: PAD, right: PAD, background: { r: 255, g: 255, b: 255 } })
    .png()
    .toBuffer();
}

/**
 * Tesseract reads the model from its cache folder. Inside Electron its own loader treats a
 * local langPath as a URL and fails, so we unpack the bundled model into the cache ourselves.
 */
function ensureModel(langPath, cacheDir) {
  const target = path.join(cacheDir, 'eng.traineddata');
  if (!fs.existsSync(target)) {
    fs.mkdirSync(cacheDir, { recursive: true });
    const gz = path.join(langPath, 'eng.traineddata.gz');
    const raw = fs.existsSync(gz) ? zlib.gunzipSync(fs.readFileSync(gz)) : fs.readFileSync(path.join(langPath, 'eng.traineddata'));
    fs.writeFileSync(`${target}.tmp`, raw);
    fs.renameSync(`${target}.tmp`, target);
  }
  return cacheDir;
}

/**
 * The D2R font draws O as a circle with a cross (⊕); Tesseract reads it as ®, ©, Ø or Θ.
 * Map those back to O, and tidy spacing.
 */
function cleanLine(line) {
  return String(line).replace(/[®©⊕ØøΘθ¤]/g, 'O')
    .replace(/@(?=[A-Za-z])|(?<=[A-Za-z])@/g, 'O') // ⊕ beside letters: "@RTSOL" → "ORTSOL"
    .replace(/\[(?=[A-Za-z]{2})/g, 'J') // the game font's J reads as "[": "[EWEL" → "JEWEL"
    .replace(/\s+/g, ' ').trim();
}

async function createOcr({ langPath = path.join(LANG_DIR, '4.0.0'), cacheDir = path.join(os.tmpdir(), 'd2r-companion-tessdata') } = {}) {
  const cachePath = ensureModel(langPath, cacheDir);
  const worker = await createWorker('eng', 1, { cachePath, cacheMethod: 'readOnly' });
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK, preserve_interword_spaces: '1', user_defined_dpi: '96' });
  // the first recognize is slow (model load); pay it at start-up, not on the first F8
  const warm = await sharp({ create: { width: 64, height: 32, channels: 3, background: { r: 255, g: 255, b: 255 } } }).png().toBuffer();
  await worker.recognize(warm);
  return {
    /**
     * Lines with their position in the screenshot. Lines Tesseract is not at all sure of
     * (bits of inventory art caught at the box edge) are dropped.
     */
    async readLinesDetailed(img, box) {
      const png = await prepare(img, box);
      const { data } = await worker.recognize(png, {}, { blocks: true, text: true });
      const raw = (data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines));
      if (!raw.length) return data.text.split('\n').map(cleanLine).filter(Boolean).map((text) => ({ text, rect: null }));
      return raw
        // a runeword's quoted rune line ('⊕rtS⊕l') often comes back with low confidence: keep it
        .filter((l, i) => l.confidence >= MIN_LINE_CONF || QUOTED.test(cleanLine(l.text))
          // the top line is the name; grey names (socketed / ethereal items) come back with low confidence
          || (i === 0 && /^[A-Za-z' \-]{3,40}$/.test(cleanLine(l.text).trim())))
        .map((l) => ({
          text: cleanLine(l.text),
          rect: { x: box.x + l.bbox.x0 - PAD, y: box.y + l.bbox.y0 - PAD, width: l.bbox.x1 - l.bbox.x0, height: l.bbox.y1 - l.bbox.y0 },
        }))
        .filter((l) => l.text);
    },
    async readLines(img, box) {
      return (await this.readLinesDetailed(img, box)).map((l) => l.text);
    },
    close: () => worker.terminate(),
  };
}

module.exports = { createOcr, prepare, cleanLine };
