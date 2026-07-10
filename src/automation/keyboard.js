/**
 * keyboard.js
 * 
 * Automation Layer for Keyboard Simulation.
 * Delegates to the Main Process IPC.
 */

export const typeText = async (text) => {
  return await window.lumi.automation.keyboard.type(text);
};

export const pressKey = async (key) => {
  return await window.lumi.automation.keyboard.press(key);
};

export const typeShortcut = async (keys) => {
  return await window.lumi.automation.keyboard.shortcut(keys);
};

export const delay = async (ms) => {
  return await window.lumi.automation.keyboard.delay(ms);
};

export const pasteText = async (text) => {
  return await window.lumi.automation.keyboard.paste(text);
};
