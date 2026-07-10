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

// ---- FOCUS HAND-OFF: blur Lumi window before typing ----
ipcMain.handle('blur-window', async () => {
  if (mainWindow) {
    mainWindow.blur(); // Release focus so nut-js types into the real target app
  }
  return { success: true };
});

// ---- CLOSE APP via taskkill ----
ipcMain.handle('close-app', async (event, appName) => {
  return new Promise((resolve) => {
    // Map friendly names to executable names
    const exeMap = {
      notepad: 'notepad.exe',
      chrome: 'chrome.exe',
      edge: 'msedge.exe',
      msedge: 'msedge.exe',
      firefox: 'firefox.exe',
      calculator: 'calculator.exe',
      calc: 'calculator.exe',
      explorer: 'explorer.exe',
      spotify: 'spotify.exe',
      word: 'winword.exe',
      excel: 'excel.exe',
      antigravity: 'electron.exe',
      lumi: 'electron.exe'
    };
    const lowerName = appName.toLowerCase();
    const exe = exeMap[lowerName] || (lowerName.endsWith('.exe') ? lowerName : lowerName + '.exe');
    exec(`taskkill /F /IM "${exe}"`, (error, stdout) => {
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

// ---- SCREEN CAPTURE IPC (Vision Layer) ----
const { desktopCapturer } = require('electron');
ipcMain.handle('automation-screen-capture', async () => {
  try {
    const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 1920, height: 1080 } });
    if (sources.length > 0) {
      return sources[0].thumbnail.toDataURL(); // Base64 png
    }
    return null;
  } catch (err) {
    console.error('Failed to capture screen:', err);
    return null;
  }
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

// ---- AUTOMATION IPC (using nut-js & active-win) ----
const { keyboard, Key, mouse, Button, Point, clipboard: nutClipboard } = require('@nut-tree-fork/nut-js');

const activeWin = require('active-win');
const { shell, clipboard: electronClipboard } = require('electron');

// Configure nut-js keyboard
keyboard.config.autoDelayMs = 50; // Human-like typing delay

ipcMain.handle('automation-keyboard-type', async (event, text) => {
  try {
    await keyboard.type(text);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('automation-keyboard-press', async (event, keyStr) => {
  try {
    const k = Key[keyStr.toUpperCase()];
    if (k) await keyboard.pressKey(k);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('automation-keyboard-shortcut', async (event, keysArray) => {
  try {
    const keys = keysArray.map(k => Key[k.toUpperCase()]).filter(k => k);
    await keyboard.pressKey(...keys);
    await keyboard.releaseKey(...keys.reverse());
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('automation-keyboard-delay', async (event, ms) => {
  return new Promise(resolve => setTimeout(() => resolve({ success: true }), ms));
});

ipcMain.handle('automation-keyboard-paste', async (event, text) => {
  try {
    const oldText = electronClipboard.readText();
    electronClipboard.writeText(text);
    // Paste shortcut: Ctrl+V (Windows/Linux), Cmd+V (Mac)
    const modifier = process.platform === 'darwin' ? Key.LeftCmd : Key.LeftControl;
    await keyboard.pressKey(modifier, Key.V);
    await keyboard.releaseKey(Key.V, modifier);
    // Restore later if needed, but it's usually fine to just leave it
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('automation-clipboard-read', async () => {
  return electronClipboard.readText();
});

ipcMain.handle('automation-clipboard-write', async (event, text) => {
  electronClipboard.writeText(text);
  return { success: true };
});

// ---- PRESS KEY IPC ----
ipcMain.handle('automation-keyboard-press-key', async (event, keyStr) => {
  try {
    const k = Key[keyStr];
    if (!k) return { success: false, error: `Unknown key: ${keyStr}` };
    await keyboard.pressKey(k);
    await keyboard.releaseKey(k);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// ---- MOUSE IPC ----
mouse.config.mouseSpeed = 2000; // Fast mouse movement

ipcMain.handle('automation-mouse-move', async (event, x, y) => {
  try {
    await mouse.setPosition(new Point(x, y));
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('automation-mouse-click', async (event, x, y, button) => {
  try {
    if (x !== undefined && y !== undefined) {
      await mouse.setPosition(new Point(x, y));
      await new Promise(r => setTimeout(r, 80));
    }
    const btn = button === 'right' ? Button.RIGHT : Button.LEFT;
    await mouse.click(btn);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('automation-mouse-double-click', async (event, x, y) => {
  try {
    if (x !== undefined && y !== undefined) {
      await mouse.setPosition(new Point(x, y));
      await new Promise(r => setTimeout(r, 80));
    }
    await mouse.doubleClick(Button.LEFT);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('automation-mouse-scroll', async (event, direction, amount) => {
  try {
    const scrollAmount = amount || 3;
    if (direction === 'up') {
      await mouse.scrollUp(scrollAmount);
    } else {
      await mouse.scrollDown(scrollAmount);
    }
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('automation-mouse-position', async () => {
  try {
    const pos = await mouse.getPosition();
    return { x: pos.x, y: pos.y };
  } catch (err) {
    return { x: 0, y: 0 };
  }
});
ipcMain.handle('automation-mouse-drag', async (event, fromX, fromY, toX, toY) => {
  try {
    await mouse.setPosition(new Point(fromX, fromY));
    await new Promise(r => setTimeout(r, 100));
    await mouse.pressButton(Button.LEFT);
    await new Promise(r => setTimeout(r, 100));
    await mouse.setPosition(new Point(toX, toY));
    await new Promise(r => setTimeout(r, 100));
    await mouse.releaseButton(Button.LEFT);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('automation-browser-open', async (event, url, browser) => {
  // Use PowerShell Start-Process with full known paths — reliable regardless of Windows PATH
  const BROWSER_PATHS = {
    chrome:  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    edge:    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    msedge:  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    firefox: 'C:\\Program Files\\Mozilla Firefox\\firefox.exe',
  };

  const browserKey = (browser || 'chrome').toLowerCase();
  const exePath = BROWSER_PATHS[browserKey];

  if (process.platform === 'win32') {
    return new Promise((resolve) => {
      if (exePath) {
        // Launch directly with full path — most reliable method
        const command = `powershell -NoProfile -Command "Start-Process '${exePath}' -ArgumentList '${url}'"`;
        console.log(`[BrowserOpen] ${command}`);
        exec(command, (error) => {
          if (error) {
            // Fallback: try shell.openExternal which uses default OS association
            console.warn(`[BrowserOpen] PowerShell failed, using shell.openExternal. Error: ${error.message}`);
            shell.openExternal(url)
              .then(() => resolve({ success: true }))
              .catch(e => resolve({ success: false, error: e.message }));
          } else {
            resolve({ success: true });
          }
        });
      } else {
        // Unknown browser — fall back to OS default
        shell.openExternal(url)
          .then(() => resolve({ success: true }))
          .catch(e => resolve({ success: false, error: e.message }));
      }
    });
  } else {
    // Mac / Linux
    return shell.openExternal(url)
      .then(() => ({ success: true }))
      .catch(e => ({ success: false, error: e.message }));
  }
});

// Active window tracking to recall focus to target app after user talks/clicks on Lumi
let lastActiveNonLumiWin = { name: null, title: null };

setInterval(async () => {
  try {
    const win = await activeWin();
    if (win && win.owner && win.owner.name) {
      const nameLower = win.owner.name.toLowerCase();
      const isLumi = nameLower.includes('electron') || nameLower.includes('desktop-companion') || nameLower.includes('lumi');
      if (!isLumi) {
        lastActiveNonLumiWin = {
          name: win.owner.name,
          title: win.title
        };
      }
    }
  } catch (e) {
    // Ignore errors from activeWin
  }
}, 300);

ipcMain.handle('automation-context-focused-app', async () => {
  try {
    const win = await activeWin();
    if (!win) return lastActiveNonLumiWin.name;
    const nameLower = win.owner.name.toLowerCase();
    const isLumi = nameLower.includes('electron') || nameLower.includes('desktop-companion') || nameLower.includes('lumi');
    if (isLumi) {
      return lastActiveNonLumiWin.name;
    }
    return win.owner.name;
  } catch (err) {
    return lastActiveNonLumiWin.name;
  }
});

ipcMain.handle('automation-context-focused-window', async () => {
  try {
    const win = await activeWin();
    if (!win) return lastActiveNonLumiWin.title;
    const nameLower = win.owner.name.toLowerCase();
    const isLumi = nameLower.includes('electron') || nameLower.includes('desktop-companion') || nameLower.includes('lumi');
    if (isLumi) {
      return lastActiveNonLumiWin.title;
    }
    return win.title;
  } catch (err) {
    return lastActiveNonLumiWin.title;
  }
});

ipcMain.handle('automation-context-has-editable-field', async () => {
  try {
    const win = await activeWin();
    if (!win) return false;
    let appName = win.owner.name.toLowerCase();
    const isLumi = appName.includes('electron') || appName.includes('desktop-companion') || appName.includes('lumi');
    if (isLumi && lastActiveNonLumiWin.name) {
      appName = lastActiveNonLumiWin.name.toLowerCase();
    }
    const editableApps = ['code', 'notepad', 'word', 'slack', 'discord', 'chrome', 'msedge', 'firefox', 'winword', 'excel'];
    return editableApps.some(app => appName.includes(app));
  } catch (err) {
    return false;
  }
});

ipcMain.handle('automation-context-running-apps', async () => {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      exec('powershell -Command "Get-Process | Where-Object MainWindowTitle | Select-Object Name, MainWindowTitle | ConvertTo-Json"', (error, stdout) => {
        if (error || !stdout.trim()) return resolve([]);
        try {
          const apps = JSON.parse(stdout);
          const appArray = Array.isArray(apps) ? apps : [apps];
          resolve(appArray.map(a => ({ name: a.Name, title: a.MainWindowTitle })));
        } catch(e) {
          resolve([]);
        }
      });
    } else {
      resolve([]); // Future: macOS/Linux implementation
    }
  });
});

ipcMain.handle('automation-context-browser-url', async () => {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      const script = `
        Add-Type -AssemblyName UIAutomationClient
        Add-Type -AssemblyName UIAutomationTypes
        $auto = New-Object -ComObject UIAutomationClient.CUIAutomation
        $root = $auto.GetRootElement()
        $cond = $auto.CreatePropertyCondition([UIAutomationClient.UIA_PropertyIds]::UIA_NamePropertyId, "Address and search bar")
        $elm = $root.FindFirst([UIAutomationClient.TreeScope]::TreeScope_Descendants, $cond)
        if ($elm) { Write-Output $elm.CurrentValue } else { Write-Output "" }
      `;
      exec(`powershell -Command "${script.replace(/\n/g, ' ')}"`, (err, stdout) => {
        if (err) resolve("");
        else resolve(stdout.trim());
      });
    } else {
      resolve("");
    }
  });
});

// ---- FOCUS WINDOW IPC ----
// Bring a specific app window to the foreground so keyboard/mouse events land on it.
// Uses WScript.Shell AppActivate — works reliably as a single-line PowerShell call.
ipcMain.handle('focus-window-by-app', async (event, appName) => {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      // First find the process with that name and get its main window title,
      // then use AppActivate to bring it to front by title.
      const findCmd = `powershell -Command "` +
        `$p = Get-Process | Where-Object { $_.MainWindowTitle -ne '' -and $_.Name -like '*${appName}*' } | Select-Object -First 1; ` +
        `if ($p) { $wsh = New-Object -ComObject WScript.Shell; $wsh.AppActivate($p.Id) | Out-Null; Write-Output 'ok' } else { Write-Output 'notfound' }"`;
      
      exec(findCmd, (err, stdout) => {
        if (err) resolve({ success: false, error: err.message });
        else resolve({ success: stdout.trim().includes('ok') });
      });
    } else {
      resolve({ success: false, error: 'Unsupported platform' });
    }
  });
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
