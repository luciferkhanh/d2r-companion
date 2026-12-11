'use strict';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const KIND_VI = { runeword: 'Runeword', unique: 'Unique', set: 'Set', rune: 'Rune' };
const TYPE_VI = {
  tors: 'Giáp thân', helm: 'Mũ', shld: 'Khiên', shie: 'Khiên', pala: 'Khiên Paladin', head: 'Đầu Necro', circ: 'Vương miện',
  swor: 'Kiếm', axe: 'Rìu', mace: 'Chùy', hamm: 'Búa', club: 'Gậy', scep: 'Quyền trượng', staf: 'Gậy phép', wand: 'Đũa',
  pole: 'Polearm', spea: 'Giáo', bow: 'Cung', xbow: 'Nỏ', knif: 'Dao găm', h2h: 'Móng vuốt', orb: 'Orb', jave: 'Lao',
  weap: 'Mọi vũ khí', mele: 'Vũ khí cận chiến', miss: 'Vũ khí tầm xa', blun: 'Vũ khí cùn', abow: 'Cung Amazon', aspe: 'Giáo Amazon',
};
const TIER_VI = { normal: 'Normal', exceptional: 'Exceptional', elite: 'Elite' };
const CLASS_ONLY = { ashd: 'Paladin', head: 'Necromancer', phlm: 'Barbarian', pelt: 'Druid', orb: 'Sorceress', abow: 'Amazon', aspe: 'Amazon', ajav: 'Amazon', h2h: 'Assassin', h2h2: 'Assassin' };
let kind = '';
const icon = (code, cls = 'mini') => (code ? `<img class="${cls}" src="d2r-icon://icon/${esc(code)}.png" alt="">` : '');

function basesTable(bases) {
  if (!bases.length) return '<p class="empty">Không có phôi nào đủ lỗ cho runeword này.</p>';
  const groups = ['normal', 'exceptional', 'elite'].map((t) => [t, bases.filter((b) => b.tier === t)]).filter(([, l]) => l.length);
  return `<h3>Phôi ép được (${bases.length}) – từ kém đến tốt</h3>`
    + groups.map(([t, list]) => `<h4 class="tier-${t}">${TIER_VI[t]} · ${list.length}</h4>`
      + '<table class="bases"><thead><tr><th>Phôi</th><th>Lỗ tối đa</th><th>Level</th><th>Str</th><th>Dex</th><th></th></tr></thead><tbody>'
      + list.map((b) => `<tr><td>${icon(b.code)}${esc(b.name)}</td><td>${b.maxSockets}</td><td>${b.levelReq || '–'}</td><td>${b.reqStr || '–'}</td><td>${b.reqDex || '–'}</td>`
        + `<td>${CLASS_ONLY[b.type] ? `<span class="chip">Chỉ ${CLASS_ONLY[b.type]}</span>` : ''}</td></tr>`).join('')
      + '</tbody></table>').join('');
}
let timer = null;

function switchTab(tab) {
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.id === tab));
}

async function runSearch() {
  const list = await window.d2r.search($('#q').value, kind || undefined);
  $('#results').innerHTML = list.map((r) => `<li data-kind="${esc(r.kind)}" data-id="${esc(r.id)}">`
    + `<span class="nm n-${esc(r.kind)}">${icon(r.icon)}${esc(r.name)}</span><span class="k">${KIND_VI[r.kind]}</span></li>`).join('')
    || '<li class="empty">Không tìm thấy.</li>';
}

async function showDetail(k, id) {
  const d = await window.d2r.details(k, id);
  if (!d) { $('#detail').innerHTML = '<p class="empty">Không có dữ liệu.</p>'; return; }
  if (k === 'runeword') {
    const types = d.itemTypes.map((t) => TYPE_VI[t] || t);
    $('#detail').innerHTML = `<h2 class="n-runeword">${esc(d.name)}</h2>`
      + `<p class="meta">${d.sockets} lỗ · Yêu cầu level ${d.levelReq}${d.ladderOnly ? ' · chỉ có ở Ladder mùa này (offline vẫn ép được)' : ''}</p>`
      + `<p class="runes">${esc(d.runes.join(' + '))}</p>`
      + `<div class="chips">${types.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>`
      + `<p class="empty">Đúng thứ tự rune từ trái sang phải, phôi phải có đúng ${d.sockets} lỗ (đục bằng Larzuk hoặc công thức cube nếu chưa có).</p>`
      + basesTable(d.bases);
  } else if (k === 'rune') {
    $('#detail').innerHTML = `<div class="detail-head">${icon(d.code, 'big-icon')}<div><h2 class="n-rune">${esc(d.fullName)}</h2><p class="meta">Rune #${d.rank} · Yêu cầu level ${d.levelReq}</p></div></div>`
      + `<h3>Dùng trong ${d.usedIn.length} runeword</h3><div class="chips">${d.usedIn.map((n) => `<span class="chip">${esc(n)}</span>`).join('')}</div>`;
  } else {
    $('#detail').innerHTML = `<div class="detail-head">${icon(d.baseCode, 'big-icon')}<div><h2 class="n-${k}">${esc(d.name)}</h2>`
      + `<p class="meta">${esc(d.baseName)}${d.setName ? ` · Bộ ${esc(d.setName)}` : ''} · Yêu cầu level ${d.levelReq}</p></div></div>`
      + `<ul>${d.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`;
  }
}

async function loadSettingsForm() {
  const s = await window.d2r.getSettings();
  $('#hotkey').value = s.hotkey;
  $('#hotkeyHint').textContent = s.hotkey;
  $('#hint').classList.toggle('bad', s.hotkeyActive === false);
  if (s.hotkeyActive === false) $('#hint').innerHTML = `Phím <kbd>${esc(s.hotkey)}</kbd> đang bị chương trình khác giữ – đổi phím trong Cài đặt`;
  $('#corner').value = s.corner;
  $('#opacity').value = s.opacity;
  $('#opacityOut').textContent = `${Math.round(s.opacity * 100)}%`;
  $('#autoHideSec').value = s.autoHideSec;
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
  else if (!['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) $('#saveMsg').textContent = `Không dùng được phím “${e.key}”, chọn phím khác (vd: F8).`;
});
$('#opacity').addEventListener('input', () => { $('#opacityOut').textContent = `${Math.round($('#opacity').value * 100)}%`; });
$('#settingsForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const r = await window.d2r.saveSettings({
    hotkey: $('#hotkey').value, corner: $('#corner').value,
    opacity: Number($('#opacity').value), autoHideSec: Number($('#autoHideSec').value),
  });
  $('#saveMsg').className = r.ok ? '' : 'err';
  $('#saveMsg').textContent = r.ok ? 'Đã lưu.' : 'Phím tắt này đang bị chương trình khác dùng – giữ phím cũ.';
  loadSettingsForm();
});
async function iconsStatus() {
  const { count } = await window.d2r.iconsStatus();
  $('#iconsMsg').className = '';
  $('#iconsMsg').textContent = count ? `Đã có ${count} hình.` : 'Chưa có hình nào.';
}
$('#importIcons').addEventListener('click', async () => {
  $('#iconsMsg').className = '';
  $('#iconsMsg').textContent = 'Đang nạp…';
  const r = await window.d2r.importIcons();
  if (r.canceled) return iconsStatus();
  if (r.error) { $('#iconsMsg').className = 'err'; $('#iconsMsg').textContent = r.error; return; }
  $('#iconsMsg').textContent = `Đã nạp ${r.written} hình (${r.missing} món không có hình trong thư mục). Tổng: ${r.count}.`;
  runSearch();
});
window.d2r.onIconsProgress((i, n) => { $('#iconsMsg').textContent = `Đang nạp… ${i}/${n}`; });
window.d2r.onSearch((q) => { switchTab('library'); $('#q').value = q || ''; runSearch(); $('#q').focus(); });

loadSettingsForm();
iconsStatus();
runSearch();
