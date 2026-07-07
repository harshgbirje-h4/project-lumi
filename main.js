// main.js
// This is the ELECTRON MAIN PROCESS.
// Think of this as the "OS-level" part of your app — it controls the actual
// window (size, transparency, always-on-top), not what's drawn inside it.
// Only ONE main process exists per app.

const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const { loadState, saveState, getState } = require('./persistence');

let mainWindow;

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  
  const state = loadState();
  let initialBounds = state.bounds || {
    width: 320,
    height: 420,
    x: width - 340,   // bottom-right corner by default
    y: height - 440
  };

  // Ensure window is on-screen
  const display = screen.getDisplayNearestPoint({ x: initialBounds.x, y: initialBounds.y });
  if (
    initialBounds.x < display.bounds.x || 
    initialBounds.x > display.bounds.x + display.bounds.width - 100 ||
    initialBounds.y < display.bounds.y || 
    initialBounds.y > display.bounds.y + display.bounds.height - 100
  ) {
    initialBounds.x = width - 340;
    initialBounds.y = height - 440;
  }

  mainWindow = new BrowserWindow({
    width: initialBounds.width,
    height: initialBounds.height,
    x: initialBounds.x,
    y: initialBounds.y,
    transparent: true,   // <-- lets the desktop show through
    frame: false,          // <-- no title bar / borders
    alwaysOnTop: true,      // <-- floats above other apps
    resizable: false,
    skipTaskbar: false,      // set true later if you don't want it in taskbar
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,   // security: keep renderer sandboxed
      nodeIntegration: false     // security: don't expose Node.js to the UI directly
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  // Uncomment while debugging to see console errors from the UI:
  // mainWindow.webContents.openDevTools({ mode: 'detach' });

  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log(`[Renderer] ${message} (${sourceId}:${line})`);
  });
}

// ---- CLICK-THROUGH TOGGLE ----
ipcMain.on('set-ignore-mouse-events', (event, ignore, options) => {
  if (mainWindow) {
    mainWindow.setIgnoreMouseEvents(ignore, options);
  }
});

// ---- WINDOW DRAG & SNAP ZONES ----
ipcMain.on('window-drag', (event, { dx, dy }) => {
  if (!mainWindow) return;
  const pos = mainWindow.getPosition();
  const size = mainWindow.getSize();
  
  let newX = pos[0] + dx;
  let newY = pos[1] + dy;

  // Apply position without snapping to prevent the window from getting stuck
  mainWindow.setPosition(Math.round(newX), Math.round(newY));
  
  saveState({ bounds: mainWindow.getBounds() });
});

// ---- DYNAMIC RESIZE ----
ipcMain.on('window-resize', (event, { width, height }) => {
  if (!mainWindow) return;
  mainWindow.setResizable(true);
  mainWindow.setSize(Math.round(width), Math.round(height));
  mainWindow.setResizable(false);
  saveState({ bounds: mainWindow.getBounds() });
});

// ---- PERSISTENCE API ----
ipcMain.handle('get-config', () => getState());
ipcMain.on('save-config', (event, newConfig) => saveState(newConfig));

// ---- DESKTOP SKILL IPC ----
const { exec } = require('child_process');
ipcMain.handle('execute-command', async (event, command) => {
  return new Promise((resolve) => {
    exec(command, (error, stdout, stderr) => {
      if (error) {
        resolve({ success: false, error: error.message });
      } else {
        resolve({ success: true, output: stdout });
      }
    });
  });
});

// ---- ENV VAR IPC ----
require('dotenv').config(); // Load .env if present
ipcMain.handle('get-env-key', () => {
  return process.env.GEMINI_API_KEY || '';
});

// ---- GLOBAL MOUSE TRACKING FOR EYES ----
setInterval(() => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    const point = screen.getCursorScreenPoint();
    const bounds = mainWindow.getBounds();
    mainWindow.webContents.send('global-mouse-move', { 
      x: point.x, 
      y: point.y,
      winX: bounds.x,
      winY: bounds.y,
      winWidth: bounds.width,
      winHeight: bounds.height
    });
  }
}, 33); // ~30 FPS

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
