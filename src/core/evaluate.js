'use strict';
const { normalize } = require('./fuzzy');

const CHARMS = ['scha', 'mcha', 'lcha'];
const lookupCache = new WeakMap();

function tierOf(table, name) {
  if (!lookupCache.has(table)) {
    lookupCache.set(table, new Map(Object.entries(table || {}).map(([k, v]) => [normalize(k), v])));
  }
  return lookupCache.get(table).get(normalize(name)) || null;
}

const cut = (s) => (s.length > 80 ? `${s.slice(0, 79)}…` : s);
const v = (verdict, reason) => ({ verdict, reason: cut(reason) });

function rateUnique(input, rules) {
  const name = input.match.name;
  const tier = tierOf(rules.uniqueTiers, name) || 'C';
  const varying = (input.ranges || []).filter((r) => r.pct !== null);
  const avg = varying.length ? Math.round(varying.reduce((s, r) => s + r.pct, 0) / varying.length) : null;
  const rollNote = avg !== null ? ` (chỉ số ${avg}%)` : '';
  if (tier === 'S') return v('keep', `Hàng hiếm hạng S – giữ ngay${rollNote}`);
  if (tier === 'A') return v('keep', `Đồ hạng A, nhiều build dùng – giữ${rollNote}`);
  if (tier === 'B') {
    return avg !== null && avg >= 80
      ? v('keep', `Hạng B, chỉ số đẹp ${avg}% – giữ`)
      : v('consider', `Hạng B, dùng được cho vài build${rollNote}`);
  }
  if (tier === 'D') return v('drop', 'Đồ yếu, ít ai dùng – bỏ hoặc bán');
  return v('consider', `Đồ tầm trung – giữ nếu hợp build${rollNote}`);
}

function rateBase(input, rules) {
  const { item, def } = input;
  const name = (def && def.name) || input.match.name;
  const good = (rules.goodBases || []).find((b) => normalize(b.name) === normalize(name));
  const eth = item.ethereal ? ' (ethereal)' : '';
  if (good) {
    if (!item.sockets || good.sockets.includes(item.sockets)) {
      return v('keep', `Base tốt${eth} cho ${good.note} – giữ`);
    }
    return v('consider', `${item.sockets} lỗ chưa hợp, cần ${good.sockets.join('/')} lỗ cho ${good.note}`);
  }
  const top = (input.runewords || []).find((r) => r.tier === 'S' || r.tier === 'A');
  if (top) return v('consider', `Ép được ${top.name} (${top.runes.join(' ')}) – cân nhắc`);
  return v('drop', 'Base thường, không đáng giữ – bỏ');
}

function rateAffixes(input, rules) {
  const chain = (input.def && input.def.typeChain) || [];
  const cat = chain.includes('jewl') ? 'jewel'
    : chain.some((t) => CHARMS.includes(t)) ? 'charm'
      : input.item.quality === 'magic' ? 'magic' : 'rare';
  const wanted = (rules.valuableAffixes && rules.valuableAffixes[cat]) || [];
  const hits = (input.stats || []).filter((s) => (s.aliases || [s.stat]).some((a) => wanted.includes(a)));
  if (hits.length >= 2) return v('consider', `Có ${hits.length} dòng chỉ số tốt – xem kỹ số liệu`);
  if (hits.length === 1 && (cat === 'charm' || cat === 'jewel' || cat === 'magic')) {
    return v('consider', `Có 1 dòng đáng chú ý (${hits[0].raw || hits[0].stat}) – xem kỹ`);
  }
  return v('drop', 'Không có dòng chỉ số đáng giá – bỏ');
}

/** Decide keep / consider / drop / unsure for one looked-up item. */
function evaluate(input, rules) {
  const { item, match } = input;
  if (item.unidentified) return v('consider', 'Chưa identify – đem đi identify rồi tra lại');
  if (!match || match.kind === 'none' || !match.confident) {
    return v('unsure', 'Không chắc – kiểm tra bằng ô tìm tay');
  }
  switch (match.kind) {
    case 'unique':
    case 'set':
      return rateUnique(input, rules);
    case 'runeword': {
      const tier = tierOf(rules.runewordTiers, match.name) || 'C';
      return tier === 'S' || tier === 'A'
        ? v('keep', `Runeword hạng ${tier} – giữ`)
        : v('consider', 'Runeword tầm trung – giữ nếu hợp build');
    }
    case 'rune': {
      const rank = (input.def && input.def.rank) || 0;
      const name = (input.def && input.def.name) || match.name;
      return rank >= rules.runeMinKeepRank
        ? v('keep', `Rune cao (${name} #${rank}) – giữ`)
        : v('consider', `Rune thấp (${name} #${rank}) – giữ nếu cần ép runeword`);
    }
    default:
      if (['magic', 'rare', 'crafted'].includes(item.quality)) return rateAffixes(input, rules);
      return rateBase(input, rules);
  }
}

module.exports = { evaluate };
