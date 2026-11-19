// Bridge for the video screen window
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('out', {
  platform: process.platform,
  onCmd: (cb) => ipcRenderer.on('cmd', (_e, c) => cb(c)),
  event: (ev) => ipcRenderer.send('outwin:event', ev),
  frame: (url) => ipcRenderer.send('outwin:frame', url),
  key: (k) => ipcRenderer.send('outwin:key', k),
  ctl: (action) => ipcRenderer.send('outwin:ctl', action),
});
