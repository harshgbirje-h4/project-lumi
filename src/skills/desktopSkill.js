import { openApplication } from '../automation/windowManager.js';

const KNOWN_ACTIONS = ['OPEN_APP', 'CLOSE_APP', 'OPEN_BROWSER', 'OPEN_WEBSITE', 'SEARCH_GOOGLE', 'SEARCH_YOUTUBE', 'TYPE_TEXT', 'PASTE_TEXT'];

export const executeDesktopCommand = async (action, params) => {
  const result = {
    success: false,
    verified: false,
    confidence: 1.0,
    data: {},
    nextAction: null,
    retry: false,
    error: null
  };

  if (action === 'OPEN_APP') {
    let appName = params.app || params.name || params.text || params.application;
    if (!appName && typeof params === 'object') {
      appName = Object.values(params).find(val => typeof val === 'string' && !KNOWN_ACTIONS.includes(val));
    }
    
    if (!appName || typeof appName !== 'string') {
      result.error = "Could not determine app name from parameters.";
      return result;
    }
    
    // Map friendly names to Windows executables
    const appMap = {
      'edge': 'msedge',
      'microsoft edge': 'msedge',
      'edge browser': 'msedge',
      'chrome': 'chrome',
      'google chrome': 'chrome',
      'firefox': 'firefox',
      'notepad': 'notepad',
      'word': 'winword',
      'excel': 'excel',
      'calculator': 'calc',
      'spotify': 'spotify'
    };
    const lookup = appName.toLowerCase().trim();
    const exeName = appMap[lookup] || appName;
    
    console.log(`[DesktopSkill] Opening application: ${appName} (exe: ${exeName})`);
    try {
      await openApplication(exeName);
      result.success = true;
      result.data = { appName };
    } catch (err) {
      result.error = err.message;
    }
    return result;
  }

  if (action === 'CLOSE_APP') {
    let appName = params.app || params.name || params.text || params.application;
    if (!appName && typeof params === 'object') {
      appName = Object.values(params).find(val => typeof val === 'string' && !KNOWN_ACTIONS.includes(val));
    }
    
    if (!appName || typeof appName !== 'string') {
      result.error = "Could not determine app name to close.";
      return result;
    }
    
    console.log(`[DesktopSkill] Closing application: ${appName}`);
    try {
      const res = await window.lumi.closeApp(appName);
      if (res && res.success) {
        result.success = true;
        result.data = { appName };
      } else {
        result.error = res?.error || `Could not close ${appName}`;
      }
    } catch (err) {
      result.error = err.message;
    }
    return result;
  }
  
  result.error = "Unknown desktop action.";
  return result;
};
