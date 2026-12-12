'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('d2r', {
  onResult: (cb) => ipcRenderer.on('lookup-result', (_e, r, lang) => cb(r, lang)),
  onLanguage: (cb) => ipcRenderer.on('language', (_e, lang) => cb(lang)),
  resize: (height) => ipcRenderer.send('overlay-resize', height),
  captureMouse: (on) => ipcRenderer.send('overlay-mouse', on),
  openSearch: (q) => ipcRenderer.send('open-search', q),
  // main window
  search: (q, kind) => ipcRenderer.invoke('library-search', q, kind),
  details: (kind, id) => ipcRenderer.invoke('library-details', kind, id),
  getSettings: () => ipcRenderer.invoke('settings-get'),
  saveSettings: (s) => ipcRenderer.invoke('settings-save', s),
  buildsList: (cls) => ipcRenderer.invoke('builds-list', cls),
  buildDetails: (id) => ipcRenderer.invoke('build-details', id),
  pricesGet: () => ipcRenderer.invoke('prices-get'),
  pricesSave: (d) => ipcRenderer.invoke('prices-save', d),
  pricesReset: () => ipcRenderer.invoke('prices-reset'),
  guidesList: (section, query) => ipcRenderer.invoke('guides-list', section, query),
  guideDetails: (id) => ipcRenderer.invoke('guide-details', id),
  appInfo: () => ipcRenderer.invoke('app-info'),
  openMail: () => ipcRenderer.send('open-mail'),
  openLink: (url) => ipcRenderer.send('open-link', url),
  copyText: (t) => ipcRenderer.send('copy-text', t),
  iconsStatus: () => ipcRenderer.invoke('icons-status'),
  importIcons: () => ipcRenderer.invoke('icons-import'),
  onIconsProgress: (cb) => ipcRenderer.on('icons-progress', (_e, i, n) => cb(i, n)),
  onSearch: (cb) => ipcRenderer.on('prefill-search', (_e, q) => cb(q)),
});
