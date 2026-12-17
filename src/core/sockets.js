'use strict';
// What a player can do with an item's sockets. Sockets on a dropped item are fixed: Larzuk and the
// Cube socket recipes only work on items without sockets, so a socketed base keeps its count.

/** Which socket-filler hint applies to a base type chain. */
function fillerKind(chain = []) {
  if (chain.includes('weap')) return 'weapon';
  if (chain.includes('shld')) return 'shield';
  if (chain.includes('helm')) return 'helm';
  if (chain.includes('tors')) return 'armor';
  return null;
}

/**
 * Socket summary for a lookup result:
 *  { state: 'fixed', n, filler }   item already has n sockets (cannot be changed)
 *  { state: 'open', max, filler }  plain base without sockets that Larzuk/Cube can socket (up to max, by item level)
 *  null                            nothing to say (runes, jewels, charms, socketless types, unsure matches)
 */
function socketInfo(item, def, match) {
  if (!item || !def || !match || !match.confident || item.unidentified) return null;
  const filler = fillerKind(def.typeChain);
  if (!filler) return null;
  if (item.sockets) return { state: 'fixed', n: item.sockets, filler };
  if (match.kind === 'base' && !['magic', 'rare', 'crafted'].includes(item.quality) && def.maxSockets > 0) {
    return { state: 'open', max: def.maxSockets, filler };
  }
  return null;
}

module.exports = { socketInfo, fillerKind };
