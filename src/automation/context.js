/**
 * context.js
 * 
 * Automation Context - Discovers what the user is currently doing.
 */

export const getFocusedApplication = async () => {
  return await window.lumi.automation.context.getFocusedApplication();
};

export const getFocusedWindow = async () => {
  return await window.lumi.automation.context.getFocusedWindow();
};

export const hasEditableField = async () => {
  return await window.lumi.automation.context.hasEditableField();
};

export const getClipboard = async () => {
  return await window.lumi.automation.clipboard.readText();
};

export const getSelectedText = async () => {
  // A simple hack to get selected text: send Ctrl+C, then read clipboard.
  // Note: this modifies the clipboard!
  await window.lumi.automation.keyboard.shortcut(['LeftControl', 'C']);
  await window.lumi.automation.keyboard.delay(100);
  return await getClipboard();
};

export const isBrowser = async () => {
  const app = await getFocusedApplication();
  if (!app) return false;
  const lowerApp = app.toLowerCase();
  return lowerApp.includes('chrome') || lowerApp.includes('msedge') || lowerApp.includes('firefox');
};

export const isVSCode = async () => {
  const app = await getFocusedApplication();
  return app && app.toLowerCase().includes('code');
};

export const isChatApplication = async () => {
  const app = await getFocusedApplication();
  if (!app) return false;
  const lowerApp = app.toLowerCase();
  return lowerApp.includes('discord') || lowerApp.includes('slack') || lowerApp.includes('whatsapp');
};
