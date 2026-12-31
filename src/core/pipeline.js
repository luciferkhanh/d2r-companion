'use strict';
const { captureRegion, crop, findTooltip } = require('../vision/find-tooltip');
const { detectQuality } = require('../vision/name-color');
const { parseTooltip } = require('./tooltip-parse');
const { parseStatLine } = require('./stat-lines');
const { bestMatch, normalize } = require('./fuzzy');
const { rateStats } = require('./stat-rating');
const { repairRareName } = require('./rare-name');
const { checkRanges } = require('./ranges');
const { socketInfo } = require('./sockets');
const { findRunewords } = require('./runewords');
const { evaluate } = require('./evaluate');
const { iconCodeFor } = require('./icons');

const CONF_SCORE = 0.85;
const CONF_GAP = 0.1;

function uniqueByName(list, nameOf = (x) => x.name) {
  const seen = new Map();
  for (const x of list) if (!seen.has(normalize(nameOf(x)))) seen.set(normalize(nameOf(x)), x);
  return [...seen.values()];
}

function toMatch(kind, m) {
  if (!m.name) return { kind: 'none', id: null, name: null, score: 0, confident: false };
  return { kind, id: m.id, name: m.name, score: m.score, confident: m.score >= CONF_SCORE && m.score - m.secondScore >= CONF_GAP };
}

function createPipeline(gd, rules, ocr, opts = {}) {
  const builds = opts.builds || require('../data/builds.json').builds;
  let lang = opts.lang || 'vi';
  let mode = opts.mode || 'offline';
  const cand = {
    // same-named variants (e.g. four Rainbow Facets) must not tie with themselves
    unique: uniqueByName(gd.uniques).map((u) => ({ id: u.id, name: u.name })),
    set: uniqueByName(gd.sets).map((u) => ({ id: u.id, name: u.name })),
    runeword: uniqueByName(gd.runewords).map((r) => ({ id: r.id, name: r.name })),
    rune: gd.runes.map((r) => ({ id: r.code, name: r.fullName })),
    base: uniqueByName(gd.bases).map((b) => ({ id: b.code, name: b.name })),
  };
  const basesByLength = uniqueByName(gd.bases).sort((a, b) => b.name.length - a.name.length);
  const baseFor = (name) => {
    if (!name) return null;
    const m = bestMatch(name, cand.base);
    return m.score >= CONF_SCORE ? gd.baseByCode(m.id) : null;
  };

  /** Among same-named variants, the one whose props best overlap the stats read. */
  function pickVariant(kind, name, stats) {
    const list = (kind === 'unique' ? gd.uniques : gd.sets).filter((u) => normalize(u.name) === normalize(name));
    if (list.length <= 1) return list[0] || null;
    const overlap = (u) => u.props.filter((p) => (stats || []).some((s) => (s.aliases || [s.stat]).includes(p.stat))).length;
    return list.reduce((a, b) => (overlap(b) > overlap(a) ? b : a));
  }

  function identify(item, stats) {
    switch (item.quality) {
      case 'rune': {
        const match = toMatch('rune', bestMatch(item.nameLine, cand.rune));
        return { match, def: match.id ? gd.byId('rune', match.id) : null };
      }
      case 'runeword': {
        const base = baseFor(item.baseLine);
        let match = toMatch('runeword', bestMatch(item.nameLine, cand.runeword));
        // the name is often mangled by the ⊕-shaped O ("LeRrRE"); the rune line ('OrtSol') names it too
        if (!match.confident && item.runeLine) {
          const fits = (r) => (!item.sockets || r.sockets === item.sockets)
            && (!base || (r.itemTypes.some((t) => base.typeChain.includes(t)) && !r.excludeTypes.some((t) => base.typeChain.includes(t))));
          const seq = item.runeLine.replace(/[^A-Za-z@]/g, '');
          const m = bestMatch(seq, gd.runewords.filter(fits).map((r) => ({ id: r.id, name: r.runes.join('') })));
          // few runewords fit one base and socket count, so a looser score is safe when the runner-up is far behind
          const byRunes = { ...toMatch('runeword', m), confident: m.score >= 0.6 && m.score - m.secondScore >= 0.2 };
          if (byRunes.confident) {
            const rw = gd.runewords.find((r) => r.id === byRunes.id);
            match = { ...byRunes, name: rw.name };
          }
        }
        return { match, def: gd.runewords.find((r) => r.id === match.id) || null, base };
      }
      case 'unique':
      case 'set': {
        if (item.unidentified) {
          const match = toMatch('base', bestMatch(item.baseLine, cand.base));
          return { match, def: match.id ? gd.baseByCode(match.id) : null };
        }
        const match = toMatch(item.quality, bestMatch(item.nameLine, cand[item.quality]));
        const def = match.name ? pickVariant(item.quality, match.name, stats) : null;
        if (def) match.id = def.id;
        return { match, def, base: baseFor(item.baseLine) };
      }
      case 'magic': {
        // prefix + base + suffix on one line: the longest base name contained in it,
        // else the best fuzzy match over 1–3 word windows (OCR slips such as "CHARI")
        const line = normalize(item.nameLine);
        // the only magic item that "can be inserted into socketed items" is a jewel
        if ((item.lines || []).some((l) => /inserted\s+into\s+socketed/i.test(l))) {
          const jw = basesByLength.find((x) => normalize(x.name) === 'jewel');
          if (jw) return { match: { kind: 'base', id: jw.code, name: jw.name, score: 1, confident: true }, def: jw };
        }
        const b = basesByLength.find((x) => line.includes(normalize(x.name)));
        if (b) return { match: { kind: 'base', id: b.code, name: b.name, score: 1, confident: true }, def: b };
        const words = line.split(' ').filter(Boolean);
        let best = { id: null, name: null, score: 0, secondScore: 0 };
        for (let n = 1; n <= 3; n++) {
          for (let i = 0; i + n <= words.length; i++) {
            const m = bestMatch(words.slice(i, i + n).join(' '), cand.base);
            if (m.score > best.score) best = m;
          }
        }
        const match = toMatch('base', best);
        return { match, def: match.id ? gd.baseByCode(match.id) : null };
      }
      default: {
        const match = toMatch('base', bestMatch(item.baseLine || item.nameLine, cand.base));
        return { match, def: match.id ? gd.baseByCode(match.id) : null };
      }
    }
  }

  async function lookup(screen, cursor) {
    const t0 = Date.now();
    const region = captureRegion(cursor, screen);
    const img = crop(screen, region);
    const box = findTooltip(img, { x: cursor.x - region.x, y: cursor.y - region.y });
    if (!box) return { empty: true };
    const t1 = Date.now();
    const read = ocr.readLinesDetailed ? await ocr.readLinesDetailed(img, box) : (await ocr.readLines(img, box)).map((text) => ({ text, rect: null }));
    const t2 = Date.now();
    // the mouse cursor can sit on the tooltip's top edge and read as a stray "Ad" above the name
    let skip = 0;
    while (skip < read.length - 1 && !/[a-z]{3}/i.test(read[skip].text)) skip++;
    const detailed = read.slice(skip);
    const lines = detailed.map((l) => l.text);
    // the name's colour is read from the first line OCR trusted; fall back to the box top
    const nameRect = detailed[0] && detailed[0].rect;
    const quality = detectQuality(img, nameRect && nameRect.width > 0 ? nameRect : box);
    const item = parseTooltip(lines, quality);
    if (!item.nameLine || !/[a-z]{3}/i.test(item.nameLine)) return { empty: true };
    const stats = item.lines.map((l) => parseStatLine(l, gd.statTemplates)).filter(Boolean);
    let { match, def, base } = identify(item, stats);
    // runeword names share the unique gold; if the rune line was lost, the name still tells
    if (item.quality === 'unique' && !match.confident && !item.unidentified) {
      const rw = toMatch('runeword', bestMatch(item.nameLine, cand.runeword));
      if (rw.confident) {
        item.quality = 'runeword';
        ({ match, def, base } = identify(item, stats));
      }
    }
    // a ring/amulet/… whose name colour was misread as white: line 2 is a base, so line 1 is a rare/magic name
    if (!match.confident && (!item.quality || item.quality === 'normal') && !item.baseLine && item.lines && item.lines[0]) {
      const b = bestMatch(item.lines[0], cand.base);
      if (b.score >= CONF_SCORE) {
        item.quality = 'rare';
        item.qualityGuessed = true;
        item.baseLine = item.lines[0];
        item.lines = item.lines.slice(1);
        ({ match, def, base } = identify(item, stats));
      }
    }
    if (['rare', 'crafted'].includes(item.quality)) item.displayName = repairRareName(item.nameLine, gd.rareNames);
    const rating = rateStats(stats, def && match.kind === 'base' ? def : base || (def && def.typeChain ? def : null), rules, builds, gd.affixMax, gd.skillNames);
    // a known unique/set/runeword that the Builds tab recommends: name those builds
    if (match.confident && ['unique', 'set', 'runeword'].includes(match.kind) && rating) {
      const used = builds.filter((b) => JSON.stringify(b.gear || b).includes(`"${match.name}"`));
      rating.fit.usedBy = used.map((b) => ({ id: b.id, name: b.name, class: b.class }));
    }
    const ranges = (match.kind === 'unique' || match.kind === 'set') && match.confident ? checkRanges(def, stats) : [];
    const runewords = match.kind === 'base' && match.confident && def && !['magic', 'rare', 'crafted'].includes(item.quality) && !item.unidentified
      ? findRunewords(def, item.sockets, gd, rules.runewordTiers, mode) : [];
    const verdict = evaluate({ item, match, def, ranges, runewords, stats, rating }, rules, lang);
    const out = {
      item, match, def: def || null, base: base || null, stats, ranges, runewords, verdict, rating,
      sockets: socketInfo(item, def, match),
      box: { x: box.x + region.x, y: box.y + region.y, width: box.width, height: box.height },
      timingsMs: { capture: t1 - t0, ocr: t2 - t1, total: Date.now() - t0 },
    };
    out.iconCode = match.confident ? iconCodeFor(out) : null;
    return out;
  }

  return { lookup, identify, setLang: (l) => { lang = l; }, setMode: (m) => { mode = m; } };
}

module.exports = { createPipeline };
