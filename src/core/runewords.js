'use strict';

const TIER_ORDER = { S: 0, A: 1, B: 2, C: 3 };

/** Runewords a base can hold. `sockets` = current sockets, or null when unsocketed (uses max). */
/** `mode`: 'offline' | 'ladder' | 'nonladder'. Ladder-only runewords are flagged `blocked` on non-ladder. */
function findRunewords(base, sockets, gd, tiers = {}, mode = 'offline') {
  if (!base || !base.maxSockets) return [];
  const chain = base.typeChain || [];
  return gd.runewords
    .filter((rw) => (sockets ? rw.sockets === sockets : rw.sockets <= base.maxSockets))
    .filter((rw) => rw.itemTypes.some((t) => chain.includes(t)) && !rw.excludeTypes.some((t) => chain.includes(t)))
    .map((rw) => ({ name: rw.name, runes: rw.runes, sockets: rw.sockets, ladderOnly: rw.ladderOnly, blocked: mode === 'nonladder' && !!rw.ladderOnly, levelReq: rw.levelReq, tier: (tiers && tiers[rw.name]) || 'C' }))
    .sort((a, b) => a.blocked - b.blocked || TIER_ORDER[a.tier] - TIER_ORDER[b.tier] || a.levelReq - b.levelReq);
}

module.exports = { findRunewords };
