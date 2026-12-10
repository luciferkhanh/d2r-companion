'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('d2r', {
  onResult: (cb) => ipcRenderer.on('lookup-result', (_e, r) => cb(r)),
  resize: (height) => ipcRenderer.send('overlay-resize', height),
  captureMouse: (on) => ipcRenderer.send('overlay-mouse', on),
  openSearch: (q) => ipcRenderer.send('open-search', q),
  // main window
  search: (q, kind) => ipcRenderer.invoke('library-search', q, kind),
  details: (kind, id) => ipcRenderer.invoke('library-details', kind, id),
  getSettings: () => ipcRenderer.invoke('settings-get'),
  saveSettings: (s) => ipcRenderer.invoke('settings-save', s),
  onSearch: (cb) => ipcRenderer.on('prefill-search', (_e, q) => cb(q)),
});
