const { contextBridge, ipcRenderer } = require('electron');

const listeners = new Set();

contextBridge.exposeInMainWorld('obsidian', {
  isElectron: true,
  platform: process.platform,

  versions: () => ipcRenderer.invoke('versions:list'),
  java: () => ipcRenderer.invoke('java:detect'),
  launch: (opts) => ipcRenderer.invoke('game:launch', opts),
  abort: () => ipcRenderer.invoke('game:abort'),
  window: (action) => ipcRenderer.send('win:action', action),
  openPath: (p) => ipcRenderer.invoke('shell:open-path', p),
  openExternal: (url) => ipcRenderer.invoke('shell:open-external', url),
  appInfo: () => ipcRenderer.invoke('app:info'),
  saveConfig: (cfg) => ipcRenderer.invoke('config:save', cfg),
  loadConfig: () => ipcRenderer.invoke('config:load'),
  onLaunchEvent: (cb) => {
    const handler = (_e, payload) => cb(payload);
    listeners.add(handler);
    ipcRenderer.on('game:event', handler);
    return () => {
      listeners.delete(handler);
      ipcRenderer.removeListener('game:event', handler);
    };
  },
});
