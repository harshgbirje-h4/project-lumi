import { getCached } from './observationCache.js';

export const getRunningApplications = async () => {
  return await getCached('running-apps', async () => {
    try {
      const apps = await window.lumi.automation.context.getRunningApps();
      return apps || [];
    } catch (err) {
      console.warn("[ApplicationObserver] Failed to get running apps", err);
      return [];
    }
  });
};

export const isApplicationRunning = async (appName) => {
  const searchName = appName.toLowerCase().trim();
  
  // Map friendly names to Windows process names
  const processMap = {
    'edge': 'msedge',
    'microsoft edge': 'msedge',
    'edge browser': 'msedge',
    'msedge': 'msedge',
    'chrome': 'chrome',
    'google chrome': 'chrome',
    'firefox': 'firefox',
    'notepad': 'notepad',
    'word': 'winword',
    'excel': 'excel',
    'spotify': 'spotify'
  };
  const targetProcess = processMap[searchName] || searchName;

  try {
    // Direct check of process memory — instant and ignores window state
    const res = await window.lumi.executeCommand(`powershell -NoProfile -Command "Get-Process -Name '${targetProcess}' -ErrorAction SilentlyContinue | Select-Object Name"`);
    if (res && res.success && res.output && res.output.toLowerCase().includes(targetProcess)) {
      console.log(`[ApplicationObserver] Verified process running via Get-Process: ${targetProcess}`);
      return true;
    }
  } catch (err) {
    console.warn("[ApplicationObserver] Process check failed, using fallback", err);
  }

  // Fallback: check GUI apps with window titles
  const apps = await getRunningApplications();
  return apps.some(app => 
    app.name.toLowerCase().includes(searchName) || 
    (app.title && app.title.toLowerCase().includes(searchName))
  );
};
