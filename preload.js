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
  getEnvKey: () => ipcRenderer.invoke('get-env-key'),
  blurWindow: () => ipcRenderer.invoke('blur-window'),
  closeApp: (appName) => ipcRenderer.invoke('close-app', appName),
  focusWindowByApp: (appName) => ipcRenderer.invoke('focus-window-by-app', appName),
  automation: {
    keyboard: {
      type: (text) => ipcRenderer.invoke('automation-keyboard-type', text),
      press: (key) => ipcRenderer.invoke('automation-keyboard-press', key),
      pressKey: (key) => ipcRenderer.invoke('automation-keyboard-press-key', key),
      shortcut: (keys) => ipcRenderer.invoke('automation-keyboard-shortcut', keys),
      delay: (ms) => ipcRenderer.invoke('automation-keyboard-delay', ms),
      paste: (text) => ipcRenderer.invoke('automation-keyboard-paste', text)
    },
    mouse: {
      move: (x, y) => ipcRenderer.invoke('automation-mouse-move', x, y),
      click: (x, y, button) => ipcRenderer.invoke('automation-mouse-click', x, y, button),
      doubleClick: (x, y) => ipcRenderer.invoke('automation-mouse-double-click', x, y),
      rightClick: (x, y) => ipcRenderer.invoke('automation-mouse-click', x, y, 'right'),
      scroll: (direction, amount) => ipcRenderer.invoke('automation-mouse-scroll', direction, amount),
      getPosition: () => ipcRenderer.invoke('automation-mouse-position'),
      drag: (fromX, fromY, toX, toY) => ipcRenderer.invoke('automation-mouse-drag', fromX, fromY, toX, toY),
    },
    clipboard: {
      readText: () => ipcRenderer.invoke('automation-clipboard-read'),
      writeText: (text) => ipcRenderer.invoke('automation-clipboard-write', text)
    },
    browser: {
      openUrl: (url, browser) => ipcRenderer.invoke('automation-browser-open', url, browser)
    },
    context: {
      getFocusedApplication: () => ipcRenderer.invoke('automation-context-focused-app'),
      getFocusedWindow: () => ipcRenderer.invoke('automation-context-focused-window'),
      hasEditableField: () => ipcRenderer.invoke('automation-context-has-editable-field'),
      getRunningApps: () => ipcRenderer.invoke('automation-context-running-apps'),
      getScreenshot: () => ipcRenderer.invoke('automation-screen-capture'),
      getBrowserUrl: () => ipcRenderer.invoke('automation-context-browser-url')
    }
  }
});

