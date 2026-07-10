import { getRunningApplications } from './applicationObserver.js';
import { getFocusedWindow, hasEditableField } from './windowObserver.js';
import { getClipboardText } from './clipboardObserver.js';
import { getBrowserContext } from './browserContext.js';

/**
 * observationManager.js
 * 
 * The single source of truth for OS-level state.
 * NEVER executes actions, only observes.
 */
export const getSystemContext = async () => {
  const [apps, focusedWin, clipboard, editable, browser, mousePos] = await Promise.all([
    getRunningApplications(),
    getFocusedWindow(),
    getClipboardText(),
    hasEditableField(),
    getBrowserContext(),
    window.lumi?.automation?.mouse?.getPosition() || Promise.resolve({ x: 0, y: 0 })
  ]);

  return {
    runningApps: apps.map(a => a.name),
    focusedWindow: focusedWin,
    clipboardContent: clipboard,
    hasEditableField: editable, // General editable field
    browser: browser, // deep browser context
    mousePosition: mousePos,
    timestamp: new Date().toISOString()
  };
};
