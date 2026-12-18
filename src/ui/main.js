/* global i18n */
'use strict';
const $ = (s) => document.querySelector(s);
let mode = 'offline';
const rwLadderNote = () => tr(mode === 'offline' ? 'm.rwLadderOff' : mode === 'ladder' ? 'm.rwLadderOn' : 'm.rwLadderNo');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const TIER_NAME = { normal: 'Normal', exceptional: 'Exceptional', elite: 'Elite' };
const CLASS_ONLY = { ashd: 'Paladin', head: 'Necromancer', phlm: 'Barbarian', pelt: 'Druid', orb: 'Sorceress', abow: 'Amazon', aspe: 'Amazon', ajav: 'Amazon', h2h: 'Assassin', h2h2: 'Assassin' };
let lang = 'en';
let kind = '';
let timer = null;
let lastDetail = null;
const tr = (k, p) => i18n.t(lang, k, p);
let haveIcons = new Set();
const icon = (code, cls = 'mini') => (code && haveIcons.has(code) ? `<img class="${cls}" src="d2r-icon://icon/${esc(code)}.png" alt="">` : '');

/** Static labels carry data-i18n (text) or data-i18n-ph (placeholder). */
function applyLanguage() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = tr(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = tr(el.dataset.i18nPh); });
}

function basesTable(bases) {
  if (!bases.length) return `<p class="empty">${tr('m.noBases')}</p>`;
  const groups = ['normal', 'exceptional', 'elite'].map((t) => [t, bases.filter((b) => b.tier === t)]).filter(([, l]) => l.length);
  return `<h3>${tr('m.bases', { n: bases.length })}</h3>`
    + groups.map(([t, list]) => `<h4 class="tier-${t}">${TIER_NAME[t]} · ${list.length}</h4>`
      + `<table class="bases"><thead><tr><th>${tr('m.colBase')}</th><th>${tr('m.colSockets')}</th><th>Level</th><th>Str</th><th>Dex</th><th></th></tr></thead><tbody>`
      + list.map((b) => `<tr><td>${icon(b.code)}${esc(b.name)}</td><td>${b.maxSockets}</td><td>${b.levelReq || '–'}</td><td>${b.reqStr || '–'}</td><td>${b.reqDex || '–'}</td>`
        + `<td>${CLASS_ONLY[b.type] ? `<span class="chip">${tr('m.onlyClass', { cls: CLASS_ONLY[b.type] })}</span>` : ''}</td></tr>`).join('')
      + '</tbody></table>').join('');
}

function switchTab(tab) {
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.id === tab));
}

async function runSearch() {
  const list = await window.d2r.search($('#q').value, kind || undefined);
  $('#results').innerHTML = list.map((r) => `<li data-kind="${esc(r.kind)}" data-id="${esc(r.id)}">`
    + `<span class="nm n-${esc(r.kind)}">${icon(r.icon)}${esc(r.name)}</span><span class="k">${tr(`m.kind.${r.kind}`)}</span></li>`).join('')
    || `<li class="empty">${tr('m.none')}</li>`;
}

async function showDetail(k, id) {
  lastDetail = [k, id];
  const d = await window.d2r.details(k, id);
  if (!d) { $('#detail').innerHTML = `<p class="empty">${tr('m.noData')}</p>`; return; }
  if (k === 'runeword') {
    const types = d.itemTypes.map((t) => tr(`ty.${t}`)).map((s) => (s.startsWith('ty.') ? s.slice(3) : s));
    $('#detail').innerHTML = `<h2 class="n-runeword">${esc(d.name)}</h2>`
      + `<p class="meta">${tr('m.rwMeta', { n: d.sockets, lvl: d.levelReq })}${d.ladderOnly ? esc(rwLadderNote()) : ''}</p>`
      + `<p class="runes">${esc(d.runes.join(' + '))}</p>`
      + `<div class="chips">${types.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>`
      + rwStats(d)
      + `<p class="empty">${tr('m.rwHow', { n: d.sockets })}</p>`
      + basesTable(d.bases);
  } else if (k === 'rune') {
    $('#detail').innerHTML = `<div class="detail-head">${icon(d.code, 'big-icon')}<div><h2 class="n-rune">${esc(d.fullName)}</h2><p class="meta">${tr('m.runeMeta', { rank: d.rank, lvl: d.levelReq })}</p></div></div>`
      + priceLine(d)
      + runeUpgradeHtml(d)
      + `<h3>${tr('m.usedIn', { n: d.usedIn.length })}</h3><div class="chips">${d.usedIn.map((n) => `<span class="chip">${esc(n)}</span>`).join('')}</div>`;
  } else {
    $('#detail').innerHTML = `<div class="detail-head">${icon(d.baseCode, 'big-icon')}<div><h2 class="n-${k}">${esc(d.name)}</h2>`
      + `<p class="meta">${esc(d.baseName)}${d.setName ? ` · ${esc(tr('m.set', { name: d.setName }))}` : ''} · ${tr('m.lvl', { lvl: d.levelReq })}</p></div></div>`
      + priceLine(d)
      + `<ul>${d.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`;
  }
}

const recipeText = (s) => `${s.qty} ${s.from}${s.gem ? ` + ${s.gem}` : ''} → ${s.to}`;

function runeUpgradeHtml(d) {
  const u = d.upgradeInfo;
  if (!u || (!u.madeFrom && !u.makes)) return '';
  const gems = (g) => Object.entries(g).map(([n, c]) => ` + ${c} ${n}`).join('');
  return `<h3>${tr('m.cube')}</h3><table class="gear">`
    + (u.madeFrom ? `<tr><th>${tr('m.cubeFrom')}</th><td>${esc(recipeText(u.madeFrom))}</td></tr>` : `<tr><th>${tr('m.cubeFrom')}</th><td class="muted">${tr('m.cubeLowest')}</td></tr>`)
    + (u.makes ? `<tr><th>${tr('m.cubeTo')}</th><td>${esc(recipeText(u.makes))}</td></tr>` : '')
    + (u.cost.length > 1 ? `<tr><th>${tr('m.cubeCost')}</th><td>${u.cost.map((c) => `<div>${c.count} ${esc(c.rune)}${esc(gems(c.gems))}</div>`).join('')}</td></tr>` : '')
    + `</table><p class="meta">${tr('m.cubeNote')}</p>`;
}

function rwStats(d) {
  if (!d.lines || !d.lines.length) return '';
  const ranged = d.lines.some((l) => /\d–\d/.test(l));
  const bonus = (d.runeBonus || []).filter((b) => b.lines.length);
  return `<h3>${tr('m.rwStats')}</h3><ul class="rw-stats">${d.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`
    + (ranged ? `<p class="meta">${tr('m.rwRangeNote')}</p>` : '')
    + (bonus.length ? `<h3>${tr('m.rwRuneBonus')}</h3><div class="rw-bonus">${bonus.map((b) => `<div><h4>${tr(`m.slot.${b.slot}`)}</h4>`
      + `<ul class="rw-stats">${b.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>`).join('')}</div>` : '')
    + `<p class="meta src">${tr('m.rwSrc')}</p>`;
}

function priceLine(d) {
  if (!d.price) return '';
  if (d.price.missing) return `<p class="meta">${esc(tr('o.price'))}: ${esc(tr('o.priceMissing'))}</p>`;
  return `<p class="price-line">${esc(tr('o.price'))}: <b>${esc(d.priceLabel)}</b> <span class="meta">${d.price.mode === 'ladder' ? 'Ladder' : 'Non-ladder'} · ${esc(d.price.updated || '')}</span></p>`;
}

// ---- Trade price editor ----
let priceData = null;
const KINDS = ['rune', 'unique', 'set', 'base'];
const numOrEmpty = (v) => (v === undefined || v === null ? '' : String(v));

function priceRowHtml(e, i) {
  const v = (m, f) => numOrEmpty(e[m] && e[m][f]);
  const n = (m, f) => `<input class="pn" type="number" min="0" step="0.01" data-i="${i}" data-f="${m}.${f}" value="${esc(v(m, f))}">`;
  if (e.kind === 'pattern') {
    const conds = (e.conds || []).map((c) => `${c.text || c.re} ≥ ${c.min}`).join(' · ');
    return `<tr data-i="${i}" class="pattern">`
      + `<td><span class="ptag">${esc(tr('p.pattern'))}</span></td>`
      + `<td><input class="pname" data-i="${i}" data-f="name" value="${esc(e.name)}"></td>`
      + `<td colspan="2" class="conds" title="${esc(tr('p.condsHelp'))}">${esc((e.base || []).join(', '))}: ${esc(conds)}</td>`
      + `<td>${n('nl', 'typ')}</td><td>${n('nl', 'top')}</td><td>${n('l', 'typ')}</td><td>${n('l', 'top')}</td>`
      + `<td><button class="del" data-del="${i}" title="${esc(tr('p.del'))}">×</button></td></tr>`;
  }
  return `<tr data-i="${i}">`
    + `<td><select data-i="${i}" data-f="kind">${KINDS.map((k) => `<option value="${k}"${e.kind === k ? ' selected' : ''}>${k}</option>`).join('')}</select></td>`
    + `<td><input class="pname" data-i="${i}" data-f="name" value="${esc(e.name)}"></td>`
    + `<td><input type="checkbox" data-i="${i}" data-f="eth"${e.eth ? ' checked' : ''}></td>`
    + `<td><input class="pn" type="number" min="0" max="6" step="1" data-i="${i}" data-f="sockets" value="${esc(numOrEmpty(e.sockets))}"></td>`
    + `<td>${n('nl', 'typ')}</td><td>${n('nl', 'top')}</td><td>${n('l', 'typ')}</td><td>${n('l', 'top')}</td>`
    + `<td><button class="del" data-del="${i}" title="${esc(tr('p.del'))}">×</button></td></tr>`;
}

function renderPrices(r) {
  priceData = r.data;
  $('#pOffline').hidden = r.mode !== 'offline';
  $('#pMeta').textContent = `${tr('p.updated')}: ${r.data.updated || '—'} · ${r.data.realm} · ${tr(r.source === 'user' ? 'p.srcUser' : 'p.srcBundled')}`;
  $('#pNote').textContent = r.data.note || '';
  drawPriceRows();
}

function drawPriceRows() {
  const q = $('#pq').value.trim().toLowerCase();
  $('#priceRows').innerHTML = priceData.entries.map((e, i) => (!q || `${e.name} ${(e.base || []).join(' ')}`.toLowerCase().includes(q) ? priceRowHtml(e, i) : '')).join('');
}

$('#priceRows').addEventListener('input', (e) => {
  const el = e.target; const i = Number(el.dataset.i); const f = el.dataset.f;
  if (!f || Number.isNaN(i)) return;
  const row = priceData.entries[i];
  if (f === 'kind' || f === 'name') row[f] = el.value;
  else if (f === 'eth') row.eth = el.checked;
  else if (f === 'sockets') row.sockets = el.value === '' ? undefined : Number(el.value);
  else {
    const [m, k] = f.split('.');
    row[m] = row[m] || {};
    row[m][k] = el.value === '' ? undefined : Number(el.value);
  }
});
$('#priceRows').addEventListener('click', (e) => {
  const b = e.target.closest('[data-del]');
  if (!b) return;
  priceData.entries.splice(Number(b.dataset.del), 1);
  drawPriceRows();
});
$('#pq').addEventListener('input', drawPriceRows);
$('#pAdd').addEventListener('click', () => {
  $('#pq').value = '';
  priceData.entries.unshift({ kind: 'unique', name: '' });
  drawPriceRows();
  const first = document.querySelector('#priceRows input.pname');
  if (first) first.focus();
});
$('#pSave').addEventListener('click', async () => {
  const r = await window.d2r.pricesSave(priceData);
  renderPrices(r);
  $('#pMsg').textContent = tr('p.saved', { n: r.data.entries.length });
});
$('#pReset').addEventListener('click', async () => {
  if (!confirm(tr('p.resetAsk'))) return;
  renderPrices(await window.d2r.pricesReset());
  $('#pMsg').textContent = tr('p.resetDone');
});
async function loadPrices() { renderPrices(await window.d2r.pricesGet()); }

async function loadSettingsForm() {
  const s = await window.d2r.getSettings();
  lang = s.language || 'vi';
  applyLanguage();
  $('#hotkey').value = s.hotkey;
  $('#hotkeyHint').textContent = s.hotkey;
  $('#hint').classList.toggle('bad', s.hotkeyActive === false);
  if (s.hotkeyActive === false) $('#hint').innerHTML = esc(tr('m.hotkeyTaken', { key: s.hotkey }));
  else $('#hint').innerHTML = `<span data-i18n="m.hint">${esc(tr('m.hint'))}</span> <kbd id="hotkeyHint">${esc(s.hotkey)}</kbd>`;
  $('#corner').value = s.corner;
  $('#opacity').value = s.opacity;
  $('#opacityOut').textContent = `${Math.round(s.opacity * 100)}%`;
  $('#autoHideSec').value = s.autoHideSec;
  $('#language').value = lang;
  mode = s.mode || 'offline';
  $('#mode').value = mode;
  $('#modeWarn').hidden = mode === 'offline';
}

async function iconsStatus() {
  const { count, codes } = await window.d2r.iconsStatus();
  haveIcons = new Set(codes || []);
  $('#iconsMsg').className = '';
  $('#iconsMsg').textContent = count ? tr('m.iconsHave', { n: count }) : tr('m.iconsNone');
  document.body.classList.toggle('no-icons', !count);
}

// ---- Builds tab ----
let buildClass = '';
let lastBuild = null;
let buildPatch = '3.4';
const loc = (o) => (o && typeof o === 'object' ? (o[lang] || o.vi) : o);

function itemHtml(i) {
  let extra = '';
  if (i.kind === 'runeword') extra = ` <span class="runes">${esc(i.runes.join(' '))}</span>${i.ladderOnly && mode === 'nonladder' ? ` <span class="ladder">${esc(tr('b.ladderTag'))}</span>` : ''}`;
  else if ((i.kind === 'unique' || i.kind === 'set') && i.base) extra = ` <span class="muted">${esc(tr('b.base', { b: i.base }))}</span>`;
  return `<span class="gi k-${esc(i.kind)}">${i.icon ? icon(i.icon) : ''}<span class="nm-${esc(i.kind)}">${esc(i.name)}</span>${extra}</span>`;
}

function gearTable(list) {
  return `<table class="gear">${list.map(([slot, items]) => `<tr><th>${esc(tr(`b.slot.${slot}`))}</th><td>${items.map(itemHtml).join('<span class="or"> / </span>')}</td></tr>`).join('')}</table>`;
}

async function loadBuildList() {
  const r = await window.d2r.buildsList(buildClass || undefined);
  buildPatch = r.patch || buildPatch;
  $('#classChips').innerHTML = [`<button class="kind${buildClass ? '' : ' active'}" data-cls="">${esc(tr('m.allClasses'))}</button>`]
    .concat(r.classes.map((c) => `<button class="kind${buildClass === c ? ' active' : ''}" data-cls="${esc(c)}">${esc(c)}</button>`)).join('');
  $('#buildList').innerHTML = r.list.map((b) => `<li data-build="${esc(b.id)}"${lastBuild === b.id ? ' class="sel"' : ''}><span class="nm">${esc(b.name)}</span><span class="k">${esc(b.class)} · ${esc(b.tier)}</span></li>`).join('');
}

async function showBuild(id) {
  lastBuild = id;
  const b = await window.d2r.buildDetails(id);
  if (!b) return;
  const st = b.stats;
  $('#buildDetail').innerHTML = `<h2 class="n-runeword">${esc(b.name)}</h2>`
    + `<p class="meta">${esc(b.class)} · ${esc(tr('b.tier', { t: b.tier }))} · ${esc(tr('b.diff'))}: ${esc(tr(`b.diff${b.difficulty}`))}${b.breakpoint ? ` · ${esc(tr('b.breakpoint'))}: ${esc(b.breakpoint)}` : ''}</p>`
    + `<p>${esc(loc(b.summary))}</p>`
    + `<h3>${esc(tr('b.final'))}</h3><table class="gear">${b.final.map(([sk, pts]) => `<tr><th>${esc(sk)}</th><td class="mono">${esc(pts)}</td></tr>`).join('')}</table>`
    + `<h3>${esc(tr('b.leveling'))}</h3><table class="gear"><tr><th>${esc(tr('b.colLevel'))}</th><td class="muted">${esc(tr('b.colSkill'))}</td></tr>${b.leveling.map(([lv, sk]) => `<tr><th class="mono">${esc(lv)}</th><td>${esc(sk)}</td></tr>`).join('')}</table>`
    + `<h3>${esc(tr('b.stats'))}</h3>`
    + (lang === 'vi'
      ? `<table class="gear"><tr><th>Strength</th><td>${esc(st.str)}</td></tr><tr><th>Dexterity</th><td>${esc(st.dex)}</td></tr><tr><th>Vitality</th><td>${esc(st.vit)}</td></tr><tr><th>Energy</th><td>${esc(st.energy)}</td></tr></table>`
      : `<p>${esc(st.en)}</p>`)
    + `<h3>${esc(tr('b.gearEarly'))}</h3>${gearTable(b.gear.early)}`
    + `<h3>${esc(tr('b.gearEnd'))}</h3>${gearTable(b.gear.end)}`
    + `<h3>${esc(tr('b.merc'))}</h3><p>${esc(loc(b.merc))}</p><p>${b.merc.gear.map(itemHtml).join('<span class="or"> · </span>')}</p>`
    + (b.source ? `<h3>${esc(tr('b.source'))}</h3><p><a href="#" data-link="${esc(b.source)}">${esc(b.source)}</a></p>` : '')
    + `<p class="legal">${esc(tr('b.note', { p: buildPatch }))}</p>`;
}

$('#classChips').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cls]');
  if (!b) return;
  buildClass = b.dataset.cls;
  loadBuildList();
});
$('#buildList').addEventListener('click', (e) => {
  const li = e.target.closest('li[data-build]');
  if (!li) return;
  document.querySelectorAll('#buildList li').forEach((x) => x.classList.toggle('sel', x === li));
  showBuild(li.dataset.build);
});
$('#buildDetail').addEventListener('click', (e) => {
  const a = e.target.closest('[data-link]');
  if (a) { e.preventDefault(); window.d2r.openLink(a.dataset.link); }
});

// ---- Guides tab ----
let guideSection = '';
let lastGuide = null;
let guidePatch = '3.4';

async function loadGuideList() {
  const r = await window.d2r.guidesList(guideSection || undefined, $('#gq').value.trim() || undefined);
  guidePatch = r.patch || guidePatch;
  $('#guideChips').innerHTML = [`<button class="kind${guideSection ? '' : ' active'}" data-sec="">${esc(tr('g.all'))}</button>`]
    .concat(r.sections.map((s) => `<button class="kind${guideSection === s.id ? ' active' : ''}" data-sec="${esc(s.id)}">${esc(loc(s.title))}</button>`)).join('');
  let head = '';
  const rows = [];
  for (const g of r.list) {
    const h = g.act ? tr('g.act', { n: g.act }) : (r.sections.find((s) => s.id === g.section) || {}).title;
    const hs = loc(h);
    if (hs !== head) { head = hs; rows.push(`<li class="act">${esc(hs)}</li>`); }
    rows.push(`<li data-guide="${esc(g.id)}"${lastGuide === g.id ? ' class="sel"' : ''}><span class="nm">${esc(g.name)}</span>${g.where ? `<span class="k">${esc(g.where)}</span>` : ''}</li>`);
  }
  $('#guideList').innerHTML = rows.join('') || `<li class="act">${esc(tr('g.none'))}</li>`;
}

async function showGuide(id) {
  lastGuide = id;
  const g = await window.d2r.guideDetails(id);
  if (!g) return;
  const meta = [g.act ? tr('g.act', { n: g.act }) : g.sectionTitle, g.giver ? `${tr('g.giver')}: ${g.giver}` : '', g.where ? `${tr('g.where')}: ${g.where}` : ''].filter(Boolean);
  $('#guideDetail').innerHTML = `<h2 class="n-unique">${esc(g.name)}</h2>`
    + `<p class="meta">${meta.map(esc).join(' · ')}</p>`
    + (g.online ? `<p class="meta"><span class="ladder">${esc(tr('g.online'))}</span></p>` : '')
    + (g.danger ? `<div class="box warn"><b>${esc(tr('g.danger'))}:</b> ${esc(g.danger)}</div>` : '')
    + `<h3>${esc(tr(g.section === 'bosses' ? 'g.tips' : 'g.how'))}</h3><p>${esc(g.text)}</p>`
    + (g.runeTable ? `<table class="gear rune-table"><tr><th>${esc(tr('g.rtIn'))}</th><td class="muted">${esc(tr('g.rtOut'))}</td></tr>`
      + g.runeTable.map((s) => `<tr><th>${s.qty} ${esc(s.from)}${s.gem ? ` + ${esc(s.gem)}` : ''}</th><td>${esc(s.to)}</td></tr>`).join('') + '</table>' : '')
    + (g.reward ? `<h3>${esc(tr('g.reward'))}</h3><div class="box">${esc(g.reward)}</div>` : '')
    + `<p class="legal">${esc(tr('g.note', { p: guidePatch }))}</p>`;
}

$('#guideChips').addEventListener('click', (e) => {
  const b = e.target.closest('[data-sec]');
  if (!b) return;
  guideSection = b.dataset.sec;
  loadGuideList();
});
$('#gq').addEventListener('input', () => loadGuideList());
$('#guideList').addEventListener('click', (e) => {
  const li = e.target.closest('li[data-guide]');
  if (!li) return;
  document.querySelectorAll('#guideList li').forEach((x) => x.classList.toggle('sel', x === li));
  showGuide(li.dataset.guide);
});

// ---- About tab ----
let appInfo = null;
async function loadAbout() {
  appInfo = appInfo || await window.d2r.appInfo();
  $('#appVersion').textContent = tr('a.version', { v: appInfo.version });
  $('#mailLink').textContent = appInfo.email;
  $('#dBank').textContent = appInfo.donate.bank;
  $('#dAccount').textContent = appInfo.donate.account;
  $('#dHolder').textContent = appInfo.donate.holder;
}
$('#mailLink').addEventListener('click', (e) => { e.preventDefault(); window.d2r.openMail(); });
$('#kofiLink').addEventListener('click', (e) => { e.preventDefault(); if (appInfo && appInfo.kofi) window.d2r.openLink(appInfo.kofi); });
document.querySelector('.donate').addEventListener('click', (e) => {
  const b = e.target.closest('[data-copy]');
  if (!b) return;
  window.d2r.copyText(appInfo.donate.account);
  b.textContent = tr('a.copied');
  setTimeout(() => { b.textContent = tr('a.copy'); }, 1500);
});

/** Re-render everything that holds translated text. */
async function refreshAll() {
  await loadSettingsForm();
  await iconsStatus();
  await runSearch();
  if (lastDetail) showDetail(...lastDetail);
  await loadBuildList();
  if (lastBuild) showBuild(lastBuild);
  await loadGuideList();
  await loadPrices();
  if (lastGuide) showGuide(lastGuide);
  loadAbout();
}

document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
document.querySelectorAll('.kind').forEach((b) => b.addEventListener('click', () => {
  kind = b.dataset.kind;
  document.querySelectorAll('.kind').forEach((x) => x.classList.toggle('active', x === b));
  runSearch();
}));
$('#q').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(runSearch, 120); });
$('#results').addEventListener('click', (e) => {
  const li = e.target.closest('li[data-id]');
  if (!li) return;
  document.querySelectorAll('#results li').forEach((x) => x.classList.toggle('sel', x === li));
  showDetail(li.dataset.kind, li.dataset.id);
});
$('#hotkey').addEventListener('keydown', (e) => {
  e.preventDefault();
  const acc = window.acceleratorFrom(e);
  if (acc) $('#hotkey').value = acc;
  else if (!['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) $('#saveMsg').textContent = tr('m.badKey', { key: e.key });
});
$('#opacity').addEventListener('input', () => { $('#opacityOut').textContent = `${Math.round($('#opacity').value * 100)}%`; });
$('#settingsForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const r = await window.d2r.saveSettings({
    hotkey: $('#hotkey').value, corner: $('#corner').value, language: $('#language').value, mode: $('#mode').value,
    opacity: Number($('#opacity').value), autoHideSec: Number($('#autoHideSec').value),
  });
  await refreshAll();
  $('#saveMsg').className = r.ok ? '' : 'err';
  $('#saveMsg').textContent = r.ok ? tr('m.saved') : tr('m.keyBusy');
});
$('#importIcons').addEventListener('click', async () => {
  $('#iconsMsg').className = '';
  $('#iconsMsg').textContent = tr('m.iconsBusy', { i: 0, n: '…' });
  const r = await window.d2r.importIcons();
  if (r.canceled) return iconsStatus();
  if (r.error) { $('#iconsMsg').className = 'err'; $('#iconsMsg').textContent = r.error; return; }
  $('#iconsMsg').textContent = tr('m.iconsDone', { w: r.written, m: r.missing, n: r.count });
  document.body.classList.toggle('no-icons', !r.count);
  await iconsStatus();
  $('#iconsMsg').textContent = tr('m.iconsDone', { w: r.written, m: r.missing, n: r.count });
  runSearch();
  if (lastDetail) showDetail(...lastDetail);
});
window.d2r.onIconsProgress((i, n) => { $('#iconsMsg').textContent = tr('m.iconsBusy', { i, n }); });
window.d2r.onSearch((q) => { switchTab('library'); $('#q').value = q || ''; runSearch(); $('#q').focus(); });
window.d2r.onLanguage(() => refreshAll());

refreshAll();
$('#mode').addEventListener('change', () => { $('#modeWarn').hidden = $('#mode').value === 'offline'; });
