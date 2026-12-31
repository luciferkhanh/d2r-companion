'use strict';
// Rates an item by the stat lines read off its tooltip, with no need to know its name,
// and says which classes and builds the stats suit.

const CLASS_OF = {
  ama: 'Amazon', sor: 'Sorceress', nec: 'Necromancer', pal: 'Paladin', bar: 'Barbarian', dru: 'Druid', ass: 'Assassin', war: 'Warlock',
};
const CLASSES = Object.values(CLASS_OF);
// skill-tab names as tooltips print them → class
const TAB_CLASS = {
  'bow and crossbow': 'Amazon', 'passive and magic': 'Amazon', 'javelin and spear': 'Amazon',
  fire: 'Sorceress', lightning: 'Sorceress', cold: 'Sorceress',
  curses: 'Necromancer', 'poison and bone': 'Necromancer', summoning: null,
  combat: null, 'offensive auras': 'Paladin', 'defensive auras': 'Paladin',
  masteries: 'Barbarian', warcries: 'Barbarian',
  'shape shifting': 'Druid', elemental: 'Druid',
  traps: 'Assassin', 'shadow disciplines': 'Assassin', 'martial arts': 'Assassin',
};

const SLOT_TYPES = [
  ['ring', ['ring']], ['amul', ['amul']], ['jewl', ['jewl']], ['scha', ['scha']], ['mcha', ['mcha']], ['lcha', ['lcha']],
  ['glov', ['glov']], ['boot', ['boot']], ['belt', ['belt']], ['helm', ['helm', 'circ']], ['shld', ['shld']], ['tors', ['tors']], ['weap', ['weap']],
];
function slotOf(def) {
  const chain = (def && def.typeChain) || [];
  const hit = SLOT_TYPES.find(([, types]) => types.some((t) => chain.includes(t)));
  return hit ? hit[0] : null;
}

const lc = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Which class a skill / skill-tab line belongs to, and which builds use that skill. */
function skillOwner(param, builds) {
  const p = lc(param).replace(/ skills?$/, '').replace(/ \((\w+) only\)$/, '');
  const only = /\((\w+) only\)/i.exec(param || '');
  if (only) {
    const c = CLASSES.find((x) => lc(x) === lc(only[1]));
    if (c) return { cls: c, builds: builds.filter((b) => b.class === c && b.final.some((f) => lc(f[0]).includes(p))).map((b) => b.id) };
  }
  if (TAB_CLASS[p] !== undefined) return { cls: TAB_CLASS[p], builds: [], element: ['fire', 'cold', 'lightning'].includes(p) ? p : null };
  const users = builds.filter((b) => b.final.some((f) => lc(f[0]).split(/ \/ |, /).some((n) => n === p || n.startsWith(`${p} `))));
  const cls = users.length ? users[0].class : null;
  return { cls, builds: users.map((b) => b.id) };
}

/**
 * Rate stats.
 * → { lines: [{ raw, grade: 'great'|'good'|'weak'|'other', tags, cls?, builds? }], points, verdict, fit: { roles, classes, builds } }
 */
function rateStats(stats, def, rules, builds = [], affixMax = {}, skillNames = null) {
  const known = skillNames ? new Set(skillNames.map(lc)) : null;
  const cfg = rules.statRating || { list: [] };
  const slot = slotOf(def);
  let points = 0;
  let keepAlone = false;
  const lines = [];
  for (const s of stats || []) {
    const al = s.aliases || [s.stat];
    let r = cfg.list.find((x) => x.stats.some((id) => al.includes(id)));
    // "+4 to Mana after each Kill" can fit the "+# to [Skill]" pattern: only real skills or skill tabs count
    if (r && r.tags.includes('skill') && known) {
      const p = lc(s.param).replace(/ \(\w+ only\)$/, '').replace(/ skills?$/, '');
      if (!known.has(p) && TAB_CLASS[p] === undefined) r = null;
    }
    if (!r) { if (!/^(levelreq|ac|dur|req|sock)/.test(s.stat) && !/\(\s*[1-6Il|!]\s*\)\s*$/.test(s.raw || '')) lines.push({ raw: s.raw, grade: 'other', tags: [] }); continue; }
    let [good, great] = (r.slot && slot && r.slot[slot]) || [r.good, r.great];
    // on jewellery, charms and jewels grade against the highest roll the game allows there
    const cap = slot && affixMax[slot] ? Math.max(0, ...al.map((a) => affixMax[slot][a] || 0)) : 0;
    if (cap && good > 0) { great = Math.max(1, Math.ceil(cap * 0.8)); good = Math.max(1, Math.ceil(cap * 0.5)); }
    const flag = good === 0;
    const grade = flag ? 'great' : s.value >= great ? 'great' : s.value >= good ? 'good' : 'weak';
    const line = { raw: s.raw, grade, tags: r.tags.slice() };
    if (r.tags.includes('class')) {
      const id = al.find((a) => CLASS_OF[a]);
      line.cls = id ? CLASS_OF[id] : (skillOwner(s.param, builds).cls || null);
    } else if (r.tags.includes('skill')) {
      const o = skillOwner(s.param, builds);
      line.cls = o.cls;
      line.builds = o.builds;
      if (o.element) line.tags.push(o.element); // "+3 to Cold Skills" → cold builds first
    }
    points += grade === 'great' ? 2 : grade === 'good' ? 1 : 0;
    if (r.keepAlone && grade === 'great') keepAlone = true;
    lines.push(line);
  }
  // a charm or jewel has one or two lines, so one top roll is already worth keeping
  const small = ['scha', 'mcha', 'lcha', 'jewl'].includes(slot);
  const keepAt = small ? 2 : (cfg.keepPoints || 4);
  const considerAt = small ? 2 : (cfg.considerPoints || 2);
  const verdict = points >= keepAt || keepAlone ? 'keep' : points >= considerAt ? 'consider' : 'drop';
  return { lines, points, verdict, fit: buildFit(lines, builds) };
}

/** Score each build against the rated lines; roles = caster / melee / … that the stats lean to. */
function buildFit(lines, builds) {
  const useful = lines.filter((l) => l.grade === 'great' || l.grade === 'good');
  const roles = {};
  for (const l of useful) for (const t of l.tags) if (!['all', 'class', 'skill'].includes(t)) roles[t] = (roles[t] || 0) + (l.grade === 'great' ? 2 : 1);
  const classes = [...new Set(useful.map((l) => l.cls).filter(Boolean))];
  const scored = builds.map((b) => {
    let score = 0;
    for (const l of useful) {
      const w = l.grade === 'great' ? 2 : 1;
      if (l.cls) {
        score += l.cls === b.class ? 3 * w : -10;
        if (l.builds && l.builds.includes(b.id)) score += 3;
        if (l.tags.some((t) => ['fire', 'cold', 'lightning'].includes(t) && (b.tags || []).includes(t))) score += 3;
        continue;
      }
      if (l.tags.includes('all')) continue;
      if (l.tags.some((t) => (b.tags || []).includes(t))) score += w;
      else if (l.tags.includes('caster') && (b.tags || []).includes('melee')) score -= w;
      else if ((l.tags.includes('melee') || l.tags.includes('physical')) && !(b.tags || []).some((t) => ['melee', 'ranged', 'physical'].includes(t))) score -= w;
    }
    return { id: b.id, name: b.name, class: b.class, score };
  }).filter((x) => x.score >= 2).sort((a, b) => b.score - a.score);
  const roleList = Object.entries(roles).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  return { roles: roleList, classes, builds: scored.slice(0, 8), universal: useful.length > 0 && roleList.length === 0 && !classes.length };
}

module.exports = { rateStats, buildFit, slotOf, skillOwner };
