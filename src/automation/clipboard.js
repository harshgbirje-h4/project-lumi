/**
 * clipboard.js
 * 
 * Automation Layer for Clipboard access.
 */

export const readClipboardText = async () => {
  return await window.lumi.automation.clipboard.readText();
};

export const writeClipboardText = async (text) => {
  return await window.lumi.automation.clipboard.writeText(text);
};
