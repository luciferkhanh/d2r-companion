'use strict';
// Draws synthetic 2560x1440 "screenshots" with a D2R-like tooltip, so the vision code can be
// tested before real screenshots exist. Real screenshots go next to these with their own
// entries in expected.json.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const OUT = path.join(__dirname, '../../tests/fixtures/screens');
const COL = { unique: '#C7B377', set: '#00FF00', rare: '#FFFF64', magic: '#6969FF', crafted: '#FFA800', normal: '#FFFFFF', grey: '#696969', blue: '#6969FF', red: '#FF4D4D' };
const LINE_H = 34;

function rand(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

function background(seed, dark) {
  const r = rand(seed);
  const shapes = [];
  for (let i = 0; i < 60; i++) {
    const g = Math.floor((dark ? 30 : 60) + r() * (dark ? 40 : 120));
    shapes.push(`<rect x="${Math.floor(r() * 2560)}" y="${Math.floor(r() * 1440)}" width="${Math.floor(80 + r() * 500)}" height="${Math.floor(60 + r() * 400)}" fill="rgb(${g},${Math.floor(g * 0.8)},${Math.floor(g * 0.6)})"/>`);
  }
  const base = dark ? 'rgb(45,38,30)' : 'rgb(90,80,60)';
  return `<rect width="2560" height="1440" fill="${base}"/>${shapes.join('')}`;
}

/** lines: [{text, color}] → svg + box */
function tooltip(lines, cx, bottomY, flip) {
  const w = Math.max(...lines.map((l) => l.text.length)) * 15 + 40;
  const h = lines.length * LINE_H + 24;
  let x = Math.round(cx - w / 2);
  let y = flip ? bottomY : bottomY - h;
  x = Math.max(0, Math.min(2560 - w, x));
  y = Math.max(0, Math.min(1440 - h, y));
  const text = lines.map((l, i) => `<text x="${x + w / 2}" y="${y + 12 + LINE_H * (i + 1) - 9}" fill="${COL[l.color] || l.color}" font-family="DejaVu Serif" font-size="25" text-anchor="middle">${l.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`).join('');
  return { svg: `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgb(0,0,0)" fill-opacity="0.88"/>${text}`, box: [x, y, w, h] };
}

const items = [
  { file: 'synthetic-unique-harlequin-crest.png', quality: 'unique', name: 'Harlequin Crest', verdict: 'keep', cursor: [1900, 900], lines: [['Harlequin Crest', 'unique'], ['Shako', 'unique'], ['Defense: 141', 'normal'], ['Durability: 12 of 12', 'normal'], ['Required Level: 62', 'normal'], ['+2 to All Skills', 'blue'], ['+1 to Life (Based on Character Level)', 'blue'], ['+1 to Mana (Based on Character Level)', 'blue'], ['Damage Reduced by 10%', 'blue'], ['50% Better Chance of Getting Magic Items', 'blue'], ['+2 to Strength', 'blue'], ['+2 to Dexterity', 'blue'], ['+2 to Vitality', 'blue'], ['+2 to Energy', 'blue']] },
  { file: 'synthetic-unique-arachnid-mesh.png', quality: 'unique', name: 'Arachnid Mesh', verdict: 'keep', cursor: [1700, 1200], dark: true, lines: [['Arachnid Mesh', 'unique'], ['Spiderweb Sash', 'unique'], ['Defense: 119', 'normal'], ['+120% Enhanced Defense', 'blue'], ['+20% Faster Cast Rate', 'blue'], ['+1 to All Skills', 'blue']] },
  { file: 'synthetic-set-tal-helm.png', quality: 'set', name: "Tal Rasha's Horadric Crest", verdict: 'consider', cursor: [2450, 700], lines: [["Tal Rasha's Horadric Crest", 'set'], ['Death Mask', 'set'], ['Defense: 99', 'normal'], ['+60 to Mana', 'blue']] },
  { file: 'synthetic-rune-ber.png', quality: 'crafted', name: 'Ber Rune', verdict: 'keep', cursor: [1800, 300], flip: true, lines: [['Ber Rune', 'crafted'], ['Can be Inserted into Socketed Items', 'normal'], ['Required Level: 63', 'normal']] },
  { file: 'synthetic-base-monarch.png', quality: 'normal', name: 'Monarch', verdict: 'keep', cursor: [1650, 1000], lines: [['Monarch', 'grey'], ['Defense: 148', 'normal'], ['Chance to Block: 47%', 'normal'], ['Socketed (4)', 'normal']] },
  { file: 'synthetic-runeword-spirit.png', quality: 'unique', name: 'Spirit', verdict: 'keep', cursor: [2000, 1100], lines: [['Spirit', 'unique'], ['Monarch', 'grey'], ["'TalThulOrtAmn'", 'unique'], ['+2 to All Skills', 'blue']] },
  { file: 'synthetic-rare-crown.png', quality: 'rare', name: 'Grand Crown', verdict: 'consider', cursor: [1600, 800], lines: [['Doom Visage', 'rare'], ['Grand Crown', 'rare'], ['Defense: 120', 'normal'], ['+20% Faster Cast Rate', 'blue'], ['All Resistances +15', 'blue']] },
  { file: 'synthetic-unid-shako.png', quality: 'unique', name: 'Shako', verdict: 'consider', cursor: [1750, 950], lines: [['Shako', 'unique'], ['Defense: 120', 'normal'], ['Unidentified', 'red']] },
];

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const expectedPath = path.join(OUT, 'expected.json');
  const expected = fs.existsSync(expectedPath) ? JSON.parse(fs.readFileSync(expectedPath, 'utf8')) : {};
  let seed = 7;
  for (const it of items) {
    const t = tooltip(it.lines.map(([text, color]) => ({ text, color })), it.cursor[0], it.flip ? it.cursor[1] + 40 : it.cursor[1] - 40, it.flip);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2560" height="1440">${background(seed++, it.dark)}${t.svg}</svg>`;
    await sharp(Buffer.from(svg)).png().toFile(path.join(OUT, it.file));
    expected[it.file] = { cursor: it.cursor, box: t.box, quality: it.quality, name: it.name, verdict: it.verdict, synthetic: true };
  }
  const empty = `<svg xmlns="http://www.w3.org/2000/svg" width="2560" height="1440">${background(99, false)}</svg>`;
  await sharp(Buffer.from(empty)).png().toFile(path.join(OUT, 'synthetic-empty.png'));
  expected['synthetic-empty.png'] = { cursor: [1280, 720], box: null, quality: null, name: null, verdict: null, synthetic: true };
  const darkEmpty = `<svg xmlns="http://www.w3.org/2000/svg" width="2560" height="1440"><rect width="2560" height="1440" fill="rgb(7,6,5)"/></svg>`;
  await sharp(Buffer.from(darkEmpty)).png().toFile(path.join(OUT, 'synthetic-empty-dark.png'));
  expected['synthetic-empty-dark.png'] = { cursor: [1280, 900], box: null, quality: null, name: null, verdict: null, synthetic: true };
  fs.writeFileSync(expectedPath, JSON.stringify(expected, null, 1));
  console.log('wrote', Object.keys(expected).length, 'fixtures');
}
main();
