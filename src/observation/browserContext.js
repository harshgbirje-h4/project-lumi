import { getFocusedWindow, hasEditableField } from './windowObserver.js';

const getChromeUrl = async () => {
  try {
    return await window.lumi.automation.context.getBrowserUrl();
  } catch (err) {
    console.error("Failed to get browser URL", err);
    return "";
  }
};

/**
 * browserContext.js
 * 
 * BrowserContextManager maintains an authoritative runtime state of the currently active browser session.
 */
export const getBrowserContext = async () => {
  const win = await getFocusedWindow();
  if (!win || !win.owner) {
    return { 
      isBrowser: false, 
      currentBrowser: null, 
      currentUrl: null, 
      currentDomain: null,
      currentTitle: null, 
      isFocused: false 
    };
  }

  const ownerLower = win.owner.toLowerCase();
  const browsers = ['chrome', 'msedge', 'firefox', 'brave', 'opera'];
  const currentBrowser = browsers.find(b => ownerLower.includes(b));
  
  if (currentBrowser) {
    const isFocused = true;
    const title = win.title || '';
    
    // 1. Attempt programmatic URL extraction
    let url = await getChromeUrl();
    
    // 2. Parse Domain
    let domain = null;
    if (url && url.length > 3) {
      if (!url.startsWith('http')) url = 'https://' + url;
      try {
        domain = new URL(url).hostname.replace('www.', '');
      } catch (e) {
        domain = null;
      }
    }

    // 3. Fallback to Window Title
    if (!domain) {
      const lowerTitle = title.toLowerCase();
      if (lowerTitle.includes('google')) domain = 'google.com';
      else if (lowerTitle.includes('youtube')) domain = 'youtube.com';
      else if (lowerTitle.includes('github')) domain = 'github.com';
    }

    return { 
      isBrowser: true,
      currentBrowser: currentBrowser,
      currentUrl: url || null,
      currentDomain: domain,
      currentTitle: title,
      isFocused: isFocused
    };
  }
  
  return { 
    isBrowser: false, 
    currentBrowser: null, 
    currentUrl: null, 
    currentDomain: null,
    currentTitle: win.title || null,
    isFocused: true
  };
};
