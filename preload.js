// preload.js
// This runs in a special sandboxed context, BEFORE the UI (renderer) loads.
// It's the ONLY safe way for renderer.js (the UI code, which vibecoding
// tools will touch a lot) to talk to main.js (the OS-level window control).
// Without this file, contextIsolation would block the UI from doing
// anything to the actual window (like toggling click-through).

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lumi', {
  setIgnoreMouseEvents: (ignore, options) => {
    ipcRenderer.send('set-ignore-mouse-events', ignore, options);
  },
  windowDrag: (dx, dy) => {
    ipcRenderer.send('window-drag', { dx, dy });
  },
  windowResize: (width, height) => {
    ipcRenderer.send('window-resize', { width, height });
  },
  getConfig: () => ipcRenderer.invoke('get-config'),
  saveConfig: (config) => ipcRenderer.send('save-config', config),
  onGlobalMouseMove: (callback) => ipcRenderer.on('global-mouse-move', (event, data) => callback(data)),
  executeCommand: (cmd) => ipcRenderer.invoke('execute-command', cmd),
  getEnvKey: () => ipcRenderer.invoke('get-env-key')
});
