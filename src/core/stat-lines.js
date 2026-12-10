'use strict';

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
    const src = e.template
      .replace(/[.*+?^${}()|\\]/g, '\\$&')
      .replace(/\\\[[^\]]*\]|\[[^\]]*\]/g, '.+?')
      .replace(/#/g, '(\\d+)');
    return { re: new RegExp(`^${src}$`, 'i'), stat: e.aliases[0], aliases: e.aliases };
  });
  cache.set(templates, compiled);
  return compiled;
}

/** Match one tooltip line against the stat templates → StatValue or null. */
function parseStatLine(line, templates) {
  const text = String(line || '').trim().replace(/\s+/g, ' ');
  if (!text) return null;
  for (const c of compile(templates)) {
    const m = text.match(c.re);
    if (m) return { stat: c.stat, aliases: c.aliases, value: Number(m[1] !== undefined ? m[1] : 0), raw: text };
  }
  return null;
}

module.exports = { parseStatLine };
