/**
 * windowManager.js
 * 
 * Automation Layer for Window Management.
 * Maps friendly app names to reliable Windows launch strategies.
 */

// Known app name → direct executable or PowerShell launch path
const BROWSER_LAUNCH_MAP = {
  msedge:  `Start-Process 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'`,
  chrome:  `Start-Process 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'`,
  firefox: `Start-Process 'C:\\Program Files\\Mozilla Firefox\\firefox.exe'`,
};

const APP_LAUNCH_MAP = {
  notepad: `Start-Process notepad`,
  calc:    `Start-Process calc`,
  winword: `Start-Process winword`,
  excel:   `Start-Process excel`,
  spotify: `Start-Process spotify`,
};

export const openApplication = async (appName) => {
  const key = appName.toLowerCase().trim();

  // 1. Browser? Use full known path so it always finds the exe
  if (BROWSER_LAUNCH_MAP[key]) {
    const psCmd = BROWSER_LAUNCH_MAP[key];
    return await window.lumi.executeCommand(`powershell -NoProfile -Command "${psCmd}"`);
  }

  // 2. Known app shorthand?
  if (APP_LAUNCH_MAP[key]) {
    const psCmd = APP_LAUNCH_MAP[key];
    return await window.lumi.executeCommand(`powershell -NoProfile -Command "${psCmd}"`);
  }

  // 3. Generic fallback — use Shell Run which Windows resolves from PATH
  return await window.lumi.executeCommand(`powershell -NoProfile -Command "Start-Process '${appName}'"`);
};
