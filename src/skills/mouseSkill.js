/**
 * mouseSkill.js
 * 
 * Handles all mouse-based desktop actions:
 * MOUSE_CLICK, MOUSE_RIGHT_CLICK, MOUSE_DOUBLE_CLICK, MOUSE_SCROLL, MOUSE_MOVE, PRESS_KEY, KEY_SHORTCUT
 */
import { clickMouse, rightClickMouse, doubleClickMouse, scrollMouse, moveMouse, dragMouse } from '../automation/mouse.js';
import { moveMouseHumanLike, clickElement, dragElementHumanLike } from '../automation/humanMouse.js';

// Map friendly key names to nut-js Key enum string names
const KEY_MAP = {
  'backspace': 'Backspace',
  'delete': 'Delete',
  'enter': 'Return',
  'escape': 'Escape',
  'tab': 'Tab',
  'space': 'Space',
  'up': 'Up',
  'down': 'Down',
  'left': 'Left',
  'right': 'Right',
  'home': 'Home',
  'end': 'End',
  'pageup': 'PageUp',
  'pagedown': 'PageDown',
  'f5': 'F5',
  'f11': 'F11',
  'f12': 'F12',
};

// Map friendly shortcut names to key arrays for nut-js
const SHORTCUT_MAP = {
  // Selection
  'select all':           ['LeftControl', 'A'],
  'ctrl+a':               ['LeftControl', 'A'],
  'select line':          ['Home'],          // go to line start, then shift+end done separately
  'select to end':        ['LeftControl', 'LeftShift', 'End'],
  'select to start':      ['LeftControl', 'LeftShift', 'Home'],
  'select word right':    ['LeftControl', 'LeftShift', 'Right'],
  'select word left':     ['LeftControl', 'LeftShift', 'Left'],
  'select right':         ['LeftShift', 'Right'],
  'select left':          ['LeftShift', 'Left'],
  'select up':            ['LeftShift', 'Up'],
  'select down':          ['LeftShift', 'Down'],
  'select line end':      ['LeftShift', 'End'],
  'select line start':    ['LeftShift', 'Home'],

  // Clipboard
  'copy':                 ['LeftControl', 'C'],
  'ctrl+c':               ['LeftControl', 'C'],
  'paste':                ['LeftControl', 'V'],
  'ctrl+v':               ['LeftControl', 'V'],
  'cut':                  ['LeftControl', 'X'],
  'ctrl+x':               ['LeftControl', 'X'],

  // Undo/Redo
  'undo':                 ['LeftControl', 'Z'],
  'ctrl+z':               ['LeftControl', 'Z'],
  'redo':                 ['LeftControl', 'Y'],
  'ctrl+y':               ['LeftControl', 'Y'],

  // File ops
  'save':                 ['LeftControl', 'S'],
  'ctrl+s':               ['LeftControl', 'S'],
  'find':                 ['LeftControl', 'F'],
  'ctrl+f':               ['LeftControl', 'F'],
  'new file':             ['LeftControl', 'N'],
  'ctrl+n':               ['LeftControl', 'N'],
  'open file':            ['LeftControl', 'O'],

  // Tabs / windows
  'close tab':            ['LeftControl', 'W'],
  'ctrl+w':               ['LeftControl', 'W'],
  'new tab':              ['LeftControl', 'T'],
  'ctrl+t':               ['LeftControl', 'T'],
  'reopen tab':           ['LeftControl', 'LeftShift', 'T'],

  // Navigation
  'go to line start':     ['Home'],
  'go to line end':       ['End'],
  'go to start':          ['LeftControl', 'Home'],
  'go to end':            ['LeftControl', 'End'],
  'page up':              ['PageUp'],
  'page down':            ['PageDown'],

  // Window management
  'refresh':              ['F5'],
  'fullscreen':           ['F11'],
  'devtools':             ['F12'],
  'alt+f4':               ['LeftAlt', 'F4'],
  'close window':         ['LeftAlt', 'F4'],
  'minimize':             ['LeftMeta', 'Down'],
  'maximize':             ['LeftMeta', 'Up'],
  'switch window':        ['LeftAlt', 'Tab'],
  'alt+tab':              ['LeftAlt', 'Tab'],

  // Zoom
  'zoom in':              ['LeftControl', 'Equal'],
  'zoom out':             ['LeftControl', 'Minus'],
  'zoom reset':           ['LeftControl', '0'],

  // Delete selected
  'delete selected':      ['Delete'],
  'clear':                ['LeftControl', 'A'],
};

export const executeMouseCommand = async (action, params) => {
  const result = {
    success: false,
    verified: false,
    confidence: 1.0,
    data: {},
    error: null
  };

  // ─── CRITICAL: Capture which window is focused BEFORE we blur Lumi ───
  // After blurring Lumi, we explicitly bring that same window back to front.
  // This guarantees keyboard events land on the right target app.
  let targetAppName = null;
  if (action !== 'MOUSE_MOVE') {
    try {
      targetAppName = await window.lumi.automation.context.getFocusedApplication();
      await window.lumi.blurWindow();
      await new Promise(r => setTimeout(r, 80));
      // Bring the previously-focused app back to front
      if (targetAppName && !targetAppName.toLowerCase().includes('electron')) {
        await window.lumi.focusWindowByApp(targetAppName.replace('.exe', ''));
      }
      // Give the OS 150ms to register focus transfer
      await new Promise(r => setTimeout(r, 150));
    } catch (e) {
      console.warn('[MouseSkill] Could not blur/focus Lumi window:', e);
    }
  }

  try {
    const x = params.x !== undefined ? Number(params.x) : undefined;
    const y = params.y !== undefined ? Number(params.y) : undefined;

    switch (action) {
      case 'MOUSE_MOVE':
        if (x === undefined || y === undefined) { result.error = 'x and y required'; return result; }
        await moveMouseHumanLike(x, y);
        result.success = true;
        break;

      case 'MOUSE_CLICK':
      case 'CLICK':
      case 'CLICK_ELEMENT':
        await clickElement(x, y, params.button || 'left');
        result.success = true;
        break;

      case 'MOUSE_RIGHT_CLICK':
      case 'RIGHT_CLICK':
        await clickElement(x, y, 'right');
        result.success = true;
        break;

      case 'MOUSE_DOUBLE_CLICK':
      case 'DOUBLE_CLICK':
        await clickElement(x, y, 'double');
        result.success = true;
        break;

      case 'MOUSE_SCROLL':
        await scrollMouse(params.direction || 'down', params.amount || 3);
        result.success = true;
        break;

      case 'MOUSE_DRAG':
      case 'DRAG_DROP': {
        const fromX = params.fromX !== undefined ? Number(params.fromX) : undefined;
        const fromY = params.fromY !== undefined ? Number(params.fromY) : undefined;
        const toX = params.toX !== undefined ? Number(params.toX) : undefined;
        const toY = params.toY !== undefined ? Number(params.toY) : undefined;
        if (fromX === undefined || fromY === undefined || toX === undefined || toY === undefined) {
          result.error = 'fromX, fromY, toX, and toY are required for MOUSE_DRAG';
          return result;
        }
        await dragElementHumanLike(fromX, fromY, toX, toY);
        result.success = true;
        break;
      }

      case 'PRESS_KEY':
      case 'KEY_SHORTCUT':
      case 'SHORTCUT': {
        const isShortcut = params.keys || params.shortcut || (params.key && params.key.includes('+'));
        
        // Wait 150ms after blur/focus before the first keystroke
        await new Promise(r => setTimeout(r, 150));

        if (isShortcut) {
          const shortcutName = (params.keys || params.shortcut || params.key || params.text)?.toLowerCase();
          const keys = SHORTCUT_MAP[shortcutName] || shortcutName.split('+').map(k => {
             const keyName = k.trim().toLowerCase();
             return KEY_MAP[keyName] || (keyName.charAt(0).toUpperCase() + keyName.slice(1));
          });
          
          if (!keys || keys.length === 0) { result.error = `Unknown shortcut: ${shortcutName}`; return result; }
          await window.lumi.automation.keyboard.shortcut(keys);
        } else {
          const keyName = params.key?.toLowerCase() || params.keys?.toLowerCase();
          const nutKey = KEY_MAP[keyName] || (keyName ? keyName.charAt(0).toUpperCase() + keyName.slice(1) : null);
          if (!nutKey) { result.error = `Unknown key: ${keyName}`; return result; }
          await window.lumi.automation.keyboard.pressKey(nutKey);
        }
        
        // Wait 80ms after key stroke
        await new Promise(r => setTimeout(r, 80));
        
        result.success = true;
        break;
      }

      default:
        result.error = `Unknown mouse/key action: ${action}`;
    }
  } catch (err) {
    result.error = err.message;
  }

  return result;
};
