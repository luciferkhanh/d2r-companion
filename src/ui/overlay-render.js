// Pure HTML renderer for the overlay. Works in Node (tests) and in the renderer (window.renderOverlay).
(function (root) {
  'use strict';

  const i18n = typeof module !== 'undefined' && module.exports ? require('../i18n') : root.i18n;
  let L = 'vi';
  const tr = (k, p) => i18n.t(L, k, p);
  const KIND = { unique: 'Unique', set: 'Set', runeword: 'Runeword', rune: 'Rune', base: 'Base', none: '' };
  const QUAL = { magic: 'Magic', rare: 'Rare', crafted: 'Crafted' };
  const TIER_VI = { normal: 'Normal', exceptional: 'Exceptional', elite: 'Elite' };

  const esc = (s) => String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function qualityClass(r) {
    if (r.match && r.match.kind === 'runeword') return 'q-unique';
    if (r.match && r.match.kind === 'rune') return 'q-crafted';
    return `q-${(r.item && r.item.quality) || 'normal'}`;
  }

  function subtitle(r) {
    const parts = [];
    const affixed = r.match.kind === 'base' && ['magic', 'rare', 'crafted'].includes(r.item.quality);
    const kind = affixed ? QUAL[r.item.quality] : KIND[r.match.kind] || '';
    if (kind) parts.push(kind);
    if (r.match.kind === 'base' && /^sup\w*r\b/i.test(r.item.nameLine || '')) parts.push('Superior');
    if (affixed && r.match.confident) parts.push(r.match.name);
    if (r.match.kind === 'unique' || r.match.kind === 'set' || r.match.kind === 'runeword') {
      const baseName = (r.base && r.base.name) || r.item.baseLine;
      if (baseName) parts.push(baseName);
    }
    if (r.match.kind === 'base' && r.def && r.def.tier && r.def.kind !== 'misc' && !affixed) parts.push(TIER_VI[r.def.tier]);
    if (r.item.sockets) parts.push(tr('o.sockets', { n: r.item.sockets }));
    if (r.item.ethereal) parts.push('Ethereal');
    if (r.item.unidentified) parts.push(tr('o.unid'));
    return parts.map(esc).join(' · ');
  }

  function rangeRows(r) {
    if (!r.ranges || !r.ranges.length) {
      if (r.rating && r.rating.lines.length) {
        const mark = { great: '★', good: '✓', weak: '·', other: '' };
        return `<h3>${tr('o.statsHead')}</h3><ul class="stats graded">${r.rating.lines.map((l) => `<li class="g-${l.grade}"><span class="mk">${mark[l.grade]}</span>`
          + `<span class="lbl">${esc(l.raw)}</span>${l.grade !== 'other' ? `<span class="gr">${tr(`o.g.${l.grade}`)}</span>` : ''}</li>`).join('')}</ul>`;
      }
      if (!r.stats || !r.stats.length) return '';
      return `<ul class="stats">${r.stats.map((s) => `<li>${esc(s.raw)}</li>`).join('')}</ul>`;
    }
    const rows = r.ranges.map((g) => {
      const st = (r.stats || []).find((s) => (s.aliases || [s.stat]).includes(g.stat));
      const label = esc(st ? st.raw : g.stat);
      if (g.pct === null) return `<li><span class="lbl">${label}</span><span class="fixed">${tr('o.fixed')}</span></li>`;
      return `<li><span class="lbl">${label}</span><span class="bar"><i style="width:${g.pct}%"></i></span>`
        + `<span class="num">${g.min}–${g.max}</span><span class="pct">${g.pct}%</span></li>`;
    });
    return `<ul class="ranges">${rows.join('')}</ul>`;
  }

  function fitRows(r) {
    const f = r.rating && r.rating.fit;
    const used = f && f.usedBy && f.usedBy.length ? `<p class="fit-builds used">${tr('o.usedBy')}: ${f.usedBy.map((b) => esc(b.name)).join(' · ')}</p>` : '';
    if (!f || r.match.kind === 'rune' || !r.rating.lines.some((l) => l.grade === 'great' || l.grade === 'good')) return used ? `<h3>${tr('o.fit')}</h3>${used}` : '';
    const roles = f.roles.slice(0, 3).map((x) => tr(`o.role.${x}`));
    const parts = [];
    if (f.classes.length) parts.push(f.classes.join(', '));
    if (roles.length) parts.push(roles.join(' · '));
    let body = parts.length ? `<p class="fit-main">${esc(parts.join(' — '))}</p>` : `<p class="fit-main muted">${tr(f.universal ? 'o.fitAll' : 'o.fitNone')}</p>`;
    if (f.builds.length && f.builds.length <= 5) body += `<p class="fit-builds">${f.builds.map((b) => esc(b.name)).join(' · ')}</p>`;
    return `<h3>${tr('o.fit')}</h3>${used}${body}`;
  }

  function socketRows(r) {
    const s = r.sockets;
    if (!s) return '';
    const fill = s.filler ? `<p class="sock-note">${tr(`o.fill.${s.filler}`)}</p>` : '';
    if (s.state === 'fixed') {
      const none = r.match.kind === 'base' && !(r.runewords || []).length ? `<p class="sock-note">${tr('o.sockNone', { n: s.n })}</p>` : '';
      return `<h3>${tr('o.sockFixed', { n: s.n })}</h3><p class="sock-note muted">${tr('o.sockFixedNote')}</p>${none}${fill}`;
    }
    return `<h3>${tr('o.sockOpen', { max: s.max })}</h3><p class="sock-note muted">${tr('o.sockOpenNote')}</p>`;
  }

  function runewordRows(r) {
    if (!r.runewords || !r.runewords.length) return '';
    const items = r.runewords.slice(0, 6).map((w) => `<li${w.blocked ? ' class="blocked"' : ''}><span class="tier t-${esc(w.tier)}">${esc(w.tier)}</span>`
      + `<span class="rw">${esc(w.name)}</span><span class="runes">${esc(w.runes.join(' '))}</span>`
      + `${w.blocked ? `<span class="ladder">${tr('o.ladderOnly')}</span>` : w.ladderOnly ? '<span class="ladder">ladder</span>' : ''}</li>`);
    const more = r.runewords.length > 6 ? `<li class="more">${tr('o.more', { n: r.runewords.length - 6 })}</li>` : '';
    const head = r.sockets && r.sockets.state === 'fixed' ? tr('o.sockRw', { n: r.sockets.n }) : tr('o.canMake');
    return `<h3>${esc(head)}</h3><ul class="runewords">${items.join('')}${more}</ul>`;
  }

  function priceRow(r) {
    const p = r.price;
    if (!p) return '';
    if (p.missing) return `<p class="price muted">${tr('o.price')}: ${tr('o.priceMissing')}</p>`;
    const meta = [p.pattern || '', p.mode === 'ladder' ? 'Ladder' : 'Non-ladder', p.updated || ''].filter(Boolean);
    if (typeof p.roll === 'number') meta.push(tr('o.priceRoll', { n: p.roll }));
    return `<p class="price">${tr('o.price')}: <b>${esc(r.priceLabel || '')}</b> <span class="pm">${esc(meta.join(' · '))}${p.stale ? ` · <span class="stale">${tr('o.priceStale')}</span>` : ''}</span></p>`;
  }

  function renderOverlay(r, lang = 'vi') {
    L = lang;
    if (!r) return '';
    if (r.error) return `<div class="card state"><p class="title">${tr('o.error')}</p><p class="hint">${esc(r.error)}</p></div>`;
    if (r.empty) {
      return `<div class="card state"><p class="title">${tr('o.empty')}</p><p class="hint">${tr('o.emptyHint')}</p></div>`;
    }
    const vk = ['keep', 'consider', 'drop', 'unsure'].includes(r.verdict.verdict) ? r.verdict.verdict : 'unsure';
    const label = tr(`o.${vk}`);
    const cls = `v-${vk}`;
    const affixedName = r.match.kind === 'base' && ['magic', 'rare', 'crafted'].includes(r.item.quality) && r.item.nameLine;
    const name = affixedName ? (r.item.displayName || r.item.nameLine) : r.match.confident ? r.match.name : r.item.nameLine;
    const search = r.verdict.verdict === 'unsure'
      ? `<button class="search" data-search="${esc(r.item.nameLine)}">${tr('o.search')}</button>` : '';
    return `<div class="card">`
      + `<div class="head"><span class="badge ${cls}">${label}</span>${search}</div>`
      + `<div class="title">${r.iconCode ? `<img class="icon" src="d2r-icon://icon/${esc(r.iconCode)}.png" alt="">` : ''}<div>`
      + `<p class="name ${qualityClass(r)}">${esc(name)}</p>`
      + `<p class="sub">${subtitle(r)}</p></div></div>`
      + `<p class="reason">${esc(r.verdict.reason)}</p>`
      + priceRow(r)
      + rangeRows(r)
      + fitRows(r)
      + socketRows(r)
      + runewordRows(r)
      + (r.timingsMs ? `<p class="foot">${r.timingsMs.total} ms</p>` : '')
      + `</div>`;
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { renderOverlay, esc };
  else root.renderOverlay = renderOverlay;
}(typeof window !== 'undefined' ? window : globalThis));
