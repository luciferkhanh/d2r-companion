'use strict';
// Electron shell: hotkey → screenshot → pipeline → overlay. Never touches the game process.
const path = require('path');
const fs = require('fs');
const { app, BrowserWindow, Tray, Menu, globalShortcut, screen, desktopCapturer, ipcMain, nativeImage, dialog, shell, protocol, net, clipboard } = require('electron');
const { pathToFileURL } = require('url');
const { importIcons } = require('../core/icons');
const { t } = require('../i18n');
const L = (k, p) => t((settings && settings.language) || 'vi', k, p);

protocol.registerSchemesAsPrivileged([{ scheme: 'd2r-icon', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
const { loadGameData } = require('../core/gamedata');
const { createPipeline } = require('../core/pipeline');
const { createOcr } = require('../vision/ocr');
const settingsStore = require('./settings');
const { searchLibrary, details } = require('../core/search');
const { loadBuilds, listBuilds, buildDetails } = require('../core/builds');
const { loadGuides, listGuides, guideDetails } = require('../core/guides');
const { runeRecipes } = require('../core/rune-recipes');
const ABOUT = require('../data/about.json');

const ROOT = path.join(__dirname, '../..');
const res = (p) => (app.isPackaged ? path.join(process.resourcesPath, p) : path.join(ROOT, p));
const OVERLAY_W = 460;
const LOOKUP_TIMEOUT_MS = 6000;

const iconsDir = () => path.join(app.getPath('userData'), 'icons');
const logFile = () => path.join(app.getPath('userData'), 'd2r-companion.log');
/** Plain-text log next to settings.json, so a silent failure can be diagnosed on the user's PC. */
function log(...parts) {
  const line = `${new Date().toISOString()} ${parts.map((p) => (typeof p === 'string' ? p : JSON.stringify(p))).join(' ')}\n`;
  try { fs.appendFileSync(logFile(), line); } catch { /* logging must never break the app */ }
}
const { migrateUserData } = require('./migrate');
const { isAllowedLink } = require('./links');
process.on('uncaughtException', (e) => log('uncaughtException', e && e.stack ? e.stack : String(e)));
process.on('unhandledRejection', (e) => log('unhandledRejection', e && e.stack ? e.stack : String(e)));

let overlay = null;
let mainWin = null;
let tray = null;
let pipeline = null;
let gd = null;
let ocr = null;
let settings = null;
let prices = null;
const { sanitizePrices, mergePrices, applyPrice, formatPrice, priceFor } = require('../core/prices');
const BUNDLED_PRICES = path.join(__dirname, '../data/prices.json');
const userPricesFile = () => path.join(app.getPath('userData'), 'prices.json');
function loadPrices() {
  const fs = require('fs');
  const bundled = sanitizePrices(JSON.parse(fs.readFileSync(BUNDLED_PRICES, 'utf8')));
  try {
    if (fs.existsSync(userPricesFile())) {
      const data = mergePrices(bundled, sanitizePrices(JSON.parse(fs.readFileSync(userPricesFile(), 'utf8'))));
      if (data.mergedRows) log('prices: added new built-in rows to the user table', { rows: data.mergedRows });
      return { data, source: 'user' };
    }
  } catch (e) { log('user prices unreadable, using built-in', String(e)); }
  return { data: bundled, source: 'bundled' };
}
function withPrice(r) {
  applyPrice(r, prices && prices.data, settings.mode, settings.language);
  if (r && r.price) r.priceLabel = formatPrice(r.price);
  return r;
}
let busy = false;
let hideTimer = null;

function placeOverlay(height) {
  const area = screen.getPrimaryDisplay().workArea;
  const h = Math.min(Math.max(120, height || 200), area.height - 40);
  const m = 20;
  const x = settings.corner.endsWith('left') ? area.x + m : area.x + area.width - OVERLAY_W - m;
  const y = settings.corner.startsWith('top') ? area.y + m : area.y + area.height - h - m;
  overlay.setBounds({ x, y, width: OVERLAY_W, height: h });
}

function createOverlay() {
  overlay = new BrowserWindow({
    width: OVERLAY_W, height: 200, show: false, frame: false, transparent: true, resizable: false,
    skipTaskbar: true, focusable: false, alwaysOnTop: true, hasShadow: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false },
  });
  overlay.setAlwaysOnTop(true, 'screen-saver');
  overlay.setIgnoreMouseEvents(true, { forward: true });
  overlay.setOpacity(settings.opacity);
  overlay.loadFile(path.join(__dirname, '../ui/overlay.html'));
}

function createMainWindow(prefill) {
  if (mainWin && !mainWin.isDestroyed()) {
    mainWin.show();
    mainWin.focus();
    if (prefill !== undefined) mainWin.webContents.send('prefill-search', prefill);
    return;
  }
  mainWin = new BrowserWindow({
    width: 980, height: 720, minWidth: 760, minHeight: 520, backgroundColor: '#0e0c0a', title: 'D2R Companion',
    icon: res('assets/icon.png'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
  });
  mainWin.loadFile(path.join(__dirname, '../ui/main.html'));
  if (prefill !== undefined) mainWin.webContents.once('did-finish-load', () => mainWin.webContents.send('prefill-search', prefill));
}

let pendingShow = false;
let lastGrab = null;

/** Save the last screenshot so a failed lookup can be sent as a bug report. The cursor position is in the
 * file name; no mark is drawn, because a mark over the tooltip changes what the OCR reads when replayed. */
async function saveLastGrab() {
  if (!lastGrab) return;
  const sharp = require('sharp');
  const { img, cursor } = lastGrab;
  const dir = path.join(app.getPath('userData'), 'bug-reports');
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(dir, `tra-${stamp}_x${cursor.x}_y${cursor.y}.png`);
  await sharp(Buffer.from(img.data), { raw: { width: img.width, height: img.height, channels: 4 } }).png().toFile(file);
  log('saved bug image', file);
  shell.showItemInFolder(file);
}

function hideOverlay() {
  clearTimeout(hideTimer);
  pendingShow = false;
  if (overlay) {
    overlay.setIgnoreMouseEvents(true, { forward: true }); // never leave the corner swallowing game clicks
    if (overlay.isVisible()) overlay.hide();
  }
  globalShortcut.unregister('Escape');
}

/** The renderer answers with the card height; the window is placed and shown then (see overlay-resize). */
function showResult(result) {
  // no picture imported for this item → no empty frame on the card
  if (result && result.iconCode && !fs.existsSync(path.join(iconsDir(), `${result.iconCode}.png`))) result.iconCode = null;
  overlay.setIgnoreMouseEvents(true, { forward: true });
  pendingShow = true;
  overlay.webContents.send('lookup-result', result, settings.language);
  // safety net: show even if the renderer never reports its height
  setTimeout(() => { if (pendingShow) { log('overlay height missing, showing anyway'); onOverlayHeight(lastHeight); } }, 400);
  clearTimeout(hideTimer);
  hideTimer = setTimeout(hideOverlay, settings.autoHideSec * 1000);
}

let lastHeight = 300;
function onOverlayHeight(h) {
  if (h > 0) lastHeight = h;
  placeOverlay(lastHeight + 12);
  if (!pendingShow) return;
  pendingShow = false;
  overlay.showInactive();
  if (!globalShortcut.isRegistered('Escape')) globalShortcut.register('Escape', hideOverlay);
}

/** Grab the display under the cursor as RGBA, in physical pixels. */
async function grabScreen(point) {
  const display = screen.getDisplayNearestPoint(point);
  const scale = display.scaleFactor;
  const size = { width: Math.round(display.size.width * scale), height: Math.round(display.size.height * scale) };
  const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: size });
  const src = sources.find((s) => s.display_id === String(display.id)) || sources[0];
  const bmp = src.thumbnail.toBitmap(); // BGRA
  for (let i = 0; i < bmp.length; i += 4) { const b = bmp[i]; bmp[i] = bmp[i + 2]; bmp[i + 2] = b; }
  const { width, height } = src.thumbnail.getSize();
  const cursor = {
    x: Math.round((point.x - display.bounds.x) * (width / display.bounds.width)),
    y: Math.round((point.y - display.bounds.y) * (height / display.bounds.height)),
  };
  return { img: { data: bmp, width, height }, cursor };
}

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(L('e.slow'))), ms))]);

async function onHotkey() {
  log('hotkey pressed', { busy, ready: !!pipeline });
  if (busy || !pipeline) return;
  busy = true;
  try {
    // our own card must not end up in the screenshot on top of the next tooltip
    if (overlay.isVisible()) { hideOverlay(); await new Promise((r) => setTimeout(r, 50)); }
    const t0 = Date.now();
    const { img, cursor } = await grabScreen(screen.getCursorScreenPoint());
    const grabMs = Date.now() - t0;
    log('screen grabbed', { w: img.width, h: img.height, cursor, grabMs });
    lastGrab = { img, cursor };
    const result = withPrice(await withTimeout(pipeline.lookup(img, cursor), LOOKUP_TIMEOUT_MS));
    if (result.timingsMs) result.timingsMs.total += grabMs;
    log('lookup', result.empty ? 'empty' : { name: result.match && result.match.name, verdict: result.verdict && result.verdict.verdict, lines: result.item && [result.item.nameLine, result.item.baseLine], ms: result.timingsMs });
    showResult(result);
  } catch (err) {
    log('lookup error', err && err.stack ? err.stack : String(err));
    showResult({ error: err && err.message ? err.message : String(err) });
  } finally {
    busy = false;
  }
}

let currentHotkey = null;

/** Register the hotkey from settings; false (old one kept) when Electron refuses or throws. */
function registerHotkey() {
  const prev = currentHotkey;
  if (prev) globalShortcut.unregister(prev);
  let ok = false;
  try { ok = globalShortcut.register(settings.hotkey, onHotkey); } catch { ok = false; }
  if (ok) { currentHotkey = settings.hotkey; log('hotkey registered', settings.hotkey); return true; }
  log('hotkey unavailable', settings.hotkey);
  if (prev) { try { globalShortcut.register(prev, onHotkey); } catch { /* nothing left to do */ } }
  currentHotkey = prev;
  return false;
}

function buildTrayMenu() {
  tray.setToolTip(L('t.tip', { key: settings.hotkey }));
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: L('t.open'), click: () => createMainWindow() },
    { label: L('t.test'), click: () => setTimeout(onHotkey, 1500) },
    { label: L('t.log'), click: () => shell.openPath(logFile()) },
    { label: L('t.snap'), click: () => saveLastGrab().catch((e) => log('save image failed', String(e))) },
    { type: 'separator' },
    { label: L('t.quit'), click: () => app.quit() },
  ]));
}

function createTray() {
  tray = new Tray(nativeImage.createFromPath(res('assets/icon.png')).resize({ width: 16, height: 16 }));
  buildTrayMenu();
  tray.on('click', () => createMainWindow());
}

function wireIpc() {
  ipcMain.on('overlay-resize', (_e, h) => onOverlayHeight(h));
  ipcMain.on('overlay-mouse', (_e, on) => overlay.setIgnoreMouseEvents(!on, { forward: true }));
  ipcMain.on('open-search', (_e, q) => { hideOverlay(); createMainWindow(q); });
  ipcMain.handle('library-search', (_e, q, kind) => searchLibrary(q, gd, kind));
  ipcMain.handle('library-details', (_e, kind, id) => {
    const d = details(kind, id, gd);
    if (d && ['rune', 'unique', 'set'].includes(kind)) {
      const p = priceFor({ match: { kind, name: d.name, confident: true }, item: {}, ranges: [] }, prices && prices.data, settings.mode);
      if (p) { d.price = p; d.priceLabel = formatPrice(p); }
    }
    return d;
  });
  ipcMain.handle('prices-get', () => ({ ...prices, mode: settings.mode }));
  ipcMain.handle('prices-save', (_e, data) => {
    const fs = require('fs');
    const bundledRev = sanitizePrices(JSON.parse(fs.readFileSync(BUNDLED_PRICES, 'utf8'))).rev;
    const clean = sanitizePrices({ ...data, updated: new Date().toISOString().slice(0, 10), basedOnRev: bundledRev });
    fs.writeFileSync(userPricesFile(), JSON.stringify(clean, null, 2));
    prices = { data: clean, source: 'user' };
    log('prices saved', { rows: clean.entries.length });
    return { ...prices, mode: settings.mode };
  });
  ipcMain.handle('prices-reset', () => {
    const fs = require('fs');
    try { fs.unlinkSync(userPricesFile()); } catch { /* none */ }
    prices = loadPrices();
    return { ...prices, mode: settings.mode };
  });
  const builds = loadBuilds();
  ipcMain.handle('builds-list', (_e, cls) => ({ classes: builds.classes, patch: builds.patch, list: listBuilds(builds, cls) }));
  ipcMain.handle('build-details', (_e, id) => buildDetails(builds, id, gd));
  const guides = loadGuides();
  ipcMain.handle('guides-list', (_e, section, query) => ({
    patch: guides.patch,
    sections: guides.sections.map((s) => ({ id: s.id, title: s.title })),
    list: listGuides(guides, section, query, settings.language, settings.mode),
  }));
  ipcMain.handle('guide-details', (_e, id) => {
    const g = guideDetails(guides, id, settings.language, settings.mode);
    if (g && g.id === 'runes') g.runeTable = runeRecipes(gd);
    return g;
  });
  ipcMain.handle('app-info', () => ({ version: app.getVersion(), ...ABOUT }));
  ipcMain.on('open-mail', () => shell.openExternal(`mailto:${ABOUT.email}?subject=${encodeURIComponent('D2R Companion ' + app.getVersion())}`));
  ipcMain.on('open-link', (_e, url) => { if (isAllowedLink(url)) shell.openExternal(url); });
  ipcMain.on('copy-text', (_e, text) => clipboard.writeText(String(text).slice(0, 200)));
  ipcMain.handle('icons-status', () => {
    let codes = [];
    try { codes = fs.readdirSync(iconsDir()).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)); } catch { /* none yet */ }
    return { count: codes.length, codes };
  });
  ipcMain.handle('icons-import', async () => {
    const pick = await dialog.showOpenDialog(mainWin, {
      title: L('d.pickFolder'), properties: ['openDirectory'],
    });
    if (pick.canceled || !pick.filePaths[0]) return { canceled: true };
    try {
      const r = await importIcons(pick.filePaths[0], iconsDir(), (i, n) => mainWin.webContents.send('icons-progress', i, n));
      log('icons imported', r);
      return { ...r, count: iconCount() };
    } catch (e) {
      log('icons import failed', e && e.stack ? e.stack : String(e));
      return { error: /^e\./.test(e.message) ? L(e.message) : e.message };
    }
  });
  ipcMain.handle('settings-get', () => ({ ...settings, hotkeyActive: currentHotkey === settings.hotkey }));
  ipcMain.handle('settings-save', (_e, s) => {
    const prev = settings;
    settings = settingsStore.sanitize(s);
    const ok = registerHotkey();
    if (!ok) settings = { ...settings, hotkey: prev.hotkey };
    settings = settingsStore.saveSettings(settings, settingsFile());
    overlay.setOpacity(settings.opacity);
    buildTrayMenu();
    pipeline.setLang(settings.language);
    if (pipeline.setMode) pipeline.setMode(settings.mode);
    mainWin.webContents.send('language', settings.language);
    return { ok, settings };
  });
}

/** Dev check: look up a saved screenshot, then save PNGs of both windows (D2R_SMOKE=outDir). */
async function runSmoke(outDir) {
  const fs = require('fs');
  const sharp = require('sharp');
  const [file, cx, cy] = (process.env.D2R_SMOKE_SCREEN || '').split(',');
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const result = withPrice(await pipeline.lookup({ data, width: info.width, height: info.height }, { x: Number(cx), y: Number(cy) }));
  showResult(result);
  await new Promise((r) => setTimeout(r, 700));
  hideOverlay(); // hidden window, then a new lookup: must show again (0.1.1 bug)
  await new Promise((r) => setTimeout(r, 700));
  showResult(result);
  await new Promise((r) => setTimeout(r, 700));
  console.log('SMOKE second show visible:', overlay.isVisible());
  showResult(result); // same card twice: the window must keep its full height
  mainWin.webContents.send('prefill-search', process.env.D2R_SMOKE_QUERY || 'spirit');
  await new Promise((r) => setTimeout(r, 2500));
  await mainWin.webContents.executeJavaScript("document.querySelector('#results li[data-id]') && document.querySelector('#results li[data-id]').click(); 1");
  await new Promise((r) => setTimeout(r, 800));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'overlay.png'), (await overlay.webContents.capturePage()).toPNG());
  fs.writeFileSync(path.join(outDir, 'main.png'), (await mainWin.webContents.capturePage()).toPNG());
  const shot = async (js, name) => { await mainWin.webContents.executeJavaScript(js); await new Promise((r) => setTimeout(r, 900)); fs.writeFileSync(path.join(outDir, name), (await mainWin.webContents.capturePage()).toPNG()); };
  await shot(`document.querySelector('[data-tab=builds]').click(); setTimeout(() => document.querySelector('#buildList li[data-build="${process.env.D2R_SMOKE_BUILD || 'fire-warlock'}"]').click(), 300); 1`, 'builds.png');
  await shot("document.querySelector('#buildDetail').scrollTop = 900; 1", 'builds2.png');
  await shot(`document.querySelector('[data-tab=guides]').click(); setTimeout(() => document.querySelector('#guideList li[data-guide="${process.env.D2R_SMOKE_GUIDE || 'uber-trist'}"]').click(), 300); 1`, 'guides.png');
  await shot("document.querySelector('#guideList li[data-guide=\"dclone\"]').click(); 1", 'guides-mode.png');
  await shot("document.querySelector('[data-tab=prices]').click(); 1", 'prices.png');
  await shot("const q = document.querySelector('#pq'); q.value = 'charm'; q.dispatchEvent(new Event('input')); 1", 'prices-charm.png');
  await shot("const q2 = document.querySelector('#pq'); q2.value = ''; q2.dispatchEvent(new Event('input')); 1", 'prices-clear.png');
  await shot("document.querySelector('[data-tab=settings]').click(); 1", 'settings.png');
  await shot("document.querySelector('[data-tab=about]').click(); 1", 'about.png');
  console.log('SMOKE', JSON.stringify({ verdict: result.verdict, match: result.match && result.match.name, ms: result.timingsMs }));
  app.quit();
}

// 1x1 transparent PNG for items without a picture
const BLANK_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');

function serveIcons() {
  protocol.handle('d2r-icon', (req) => {
    const name = path.basename(new URL(req.url).pathname).replace(/[^a-z0-9.]/gi, '');
    const file = path.join(iconsDir(), name);
    if (name.endsWith('.png') && fs.existsSync(file)) return net.fetch(pathToFileURL(file).toString());
    return new Response(BLANK_PNG, { headers: { 'content-type': 'image/png' } });
  });
}

const iconCount = () => { try { return fs.readdirSync(iconsDir()).filter((f) => f.endsWith('.png')).length; } catch { return 0; } };

const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => createMainWindow());
  app.whenReady().then(async () => {
    const moved = migrateUserData(path.join(app.getPath('appData'), 'D2R Dong hanh'), app.getPath('userData'));
    if (moved.length) log('migrated from D2R Dong hanh', moved);
    log('start', { version: app.getVersion(), displays: screen.getAllDisplays().map((d) => ({ id: d.id, bounds: d.bounds, scale: d.scaleFactor })) });
    settings = settingsStore.loadSettings(settingsFile());
    prices = loadPrices();
    serveIcons();
    gd = loadGameData(res('data/build'));
    const rules = require(res('rules/rules.json'));
    ocr = await createOcr(app.isPackaged ? { langPath: res('tessdata') } : {});
    pipeline = createPipeline(gd, rules, ocr, { lang: settings.language, mode: settings.mode });
    createOverlay();
    createTray();
    wireIpc();
    const hotkeyOk = registerHotkey();
    createMainWindow();
    if (!hotkeyOk) {
      dialog.showMessageBox(mainWin, {
        type: 'warning', title: 'D2R Companion',
        message: L('d.keyTaken', { key: settings.hotkey }),
        detail: L('d.keyTakenDetail'),
      });
    }
    if (process.env.D2R_SMOKE) runSmoke(process.env.D2R_SMOKE);
  });
  app.on('window-all-closed', (e) => e.preventDefault()); // keep running in the tray
  app.on('will-quit', async () => {
    globalShortcut.unregisterAll();
    if (ocr) await ocr.close();
  });
}
