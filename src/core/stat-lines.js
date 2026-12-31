'use strict';
const { similarity } = require('./fuzzy');

const cache = new WeakMap();

function compile(templates) {
  if (cache.has(templates)) return cache.get(templates);
  const byText = new Map();
  for (const t of templates) {
    const key = t.template.toLowerCase();
    if (!byText.has(key)) byText.set(key, { template: t.template, aliases: [] });
    byText.get(key).aliases.push(t.stat);
  }
  const compiled = [...byText.values()].map((e) => {
    const order = [];
    const src = e.template
      .replace(/[.*+?^${}()|\\]/g, '\\$&')
      .replace(/\\\[[^\]]*\]|\[[^\]]*\]|#/g, (tok) => {
        if (tok === '#') { order.push('n'); return '(\\d+)'; }
        order.push('p');
        return '(.+?)';
      });
    const literal = e.template.replace(/\[[^\]]*\]|#/g, '').length;
    const params = (e.template.match(/\[[^\]]*\]/g) || []).length;
    // plain text form for the fuzzy fallback (only templates without [..] slots)
    const plain = params ? null : e.template.toLowerCase().replace(/#/g, '#');
    return { re: new RegExp(`^${src}$`, 'i'), order, literal, plain, stat: e.aliases[0], aliases: e.aliases };
  });
  // most specific first: "+# to Sorceress Skill Levels" before "+# to [Skill]"
  compiled.sort((a, b) => b.literal - a.literal);
  cache.set(templates, compiled);
  return compiled;
}

/** Undo the OCR slips the D2R font causes: + read as * or #, 1 read as ] [ | l I, "to" as Te/Toe. */
// the game's slashed zero Ø comes back as Q, @ or O, often as two or three of them for one zero
// ("+2Q%" = 20, "+2QO@%" = 200): each such run becomes k zeros, k = half its length by default
const ZERO_RUN = /(?<=\d)[QO@Øo0]*[Q@Ø][QO@Øo0]*(?=[%\s:(]|$)/g;
function zeroVariants(text, pick) {
  return text.replace(ZERO_RUN, (m) => '0'.repeat(pick(m.length)));
}

function fixOcr(line, pick = (n) => Math.ceil(n / 2)) {
  const t = String(line || '').trim().replace(/\s+/g, ' ')
    .replace(/^[‘“'"`]+\s*/, '')
    .replace(/^~(?=\d)/, '-').replace(/^~?%(?=\d)/, '+');
  return zeroVariants(t, pick)
    .replace(/^[*#✱•¥]\s*/, '+')
    .replace(/£/g, 'E')
    .replace(/(?<=\d)[Oo](?=[\d%\s:]|$)/g, '0')
    .replace(/#(?=\d)/g, '+')
    .replace(/(^|[\s+\-])[\][|lI](?=[\s\-%0-9]|$)/g, '$11')
    .replace(/(?<=[0-9])[\][|](?=[0-9%\s]|$)/g, '1')
    .replace(/\b(Te|Toe|T0|Tø)\b/gi, 'to')
    .replace(/damace/gi, 'Damage');
}

function result(c, m, text) {
  const nums = [];
  const params = [];
  c.order.forEach((k, i) => (k === 'n' ? nums : params).push(m[i + 1]));
  const out = { stat: c.stat, aliases: c.aliases, value: Number(nums.length ? nums[0] : 0), raw: text };
  if (nums.length > 1) out.values = nums.map(Number);
  if (params.length) out.param = params[0].trim();
  return out;
}

/** Match one tooltip line against the stat templates → StatValue or null. */
function parseStatLine(line, templates) {
  const text = fixOcr(line);
  if (!text) return null;
  const compiled = compile(templates);
  for (const c of compiled) {
    const m = text.match(c.re);
    if (m) {
      const out = result(c, m, text);
      // other readings of a garbled zero run, for checking against a known stat range
      const runs = (String(line).match(ZERO_RUN) || []).filter((r) => /[^0]/.test(r));
      if (runs.length === 1 && runs[0].length > 1) {
        const alts = [];
        for (let k = 1; k <= runs[0].length; k++) {
          const tk = fixOcr(line, () => k);
          const mk = tk.match(c.re);
          if (mk) alts.push(result(c, mk, tk).value);
        }
        out.alts = [...new Set(alts)];
      }
      return out;
    }
  }
  // fuzzy fallback for letters the OCR garbles (the ⊕-shaped O: "Pe1seN LENGTH REDUCED BY 25%")
  const lower = text.toLowerCase().replace(/(?<=[a-z])[10](?=[a-z])/g, 'o');
  const nums = lower.match(/\d+/g);
  if (!nums) return null;
  const shape = lower.replace(/\d+/g, '#');
  let best = null;
  for (const c of compiled) {
    if (!c.plain || (c.plain.match(/#/g) || []).length !== nums.length) continue;
    const s = similarity(shape, c.plain);
    if (!best || s > best.s) best = { c, s };
  }
  if (!best || best.s < 0.85) return null;
  return { stat: best.c.stat, aliases: best.c.aliases, value: Number(nums[0]), ...(nums.length > 1 ? { values: nums.map(Number) } : {}), raw: text, fuzzy: true };
}

module.exports = { parseStatLine, fixOcr };
