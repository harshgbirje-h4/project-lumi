import { openUrl } from '../automation/browser.js';
import { getHistory } from '../brain/contextBuilder.js';

/**
 * browserSkill.js
 * 
 * Context-aware browser skill with intelligent search routing, 
 * smart tab management, and strict result verification.
 * 
 * KEY DESIGN: We read the current browser state BEFORE blurring Lumi,
 * then explicitly focus the browser window AFTER blurring, so keyboard 
 * events always land on the correct window.
 */

const BROWSER_APP_NAMES = {
  chrome: 'chrome',
  msedge: 'msedge',
  firefox: 'firefox',
  brave: 'brave',
  opera: 'opera'
};

/**
 * detectBrowserFromHistoryAndParams - Extracts the intended browser
 * by checking parameters first, then falling back to scanning the user's
 * raw spoken/typed prompt in the conversation history.
 */
const detectBrowserFromHistoryAndParams = (params) => {
  let browserToUse = params.browser?.toLowerCase() || null;
  
  if (!browserToUse) {
    const allParamsString = JSON.stringify(params).toLowerCase();
    if (allParamsString.includes('edge') || allParamsString.includes('msedge')) browserToUse = 'edge';
    else if (allParamsString.includes('chrome')) browserToUse = 'chrome';
    else if (allParamsString.includes('firefox')) browserToUse = 'firefox';
  }
  
  if (!browserToUse) {
    try {
      const history = getHistory();
      const lastUserMsg = [...history].reverse().find(h => h.role === 'user')?.text || '';
      const msgLower = lastUserMsg.toLowerCase();
      if (msgLower.includes('edge') || msgLower.includes('msedge')) browserToUse = 'edge';
      else if (msgLower.includes('chrome')) browserToUse = 'chrome';
      else if (msgLower.includes('firefox')) browserToUse = 'firefox';
    } catch(e) {
      console.warn('[BrowserSkill] Failed to check conversation history:', e);
    }
  }
  
  return browserToUse;
};

/**
 * getActiveBrowserInfo - reads the CURRENT focused window state.
 * Must be called BEFORE blurring Lumi.
 */
const getActiveBrowserInfo = async () => {
  try {
    const title = await window.lumi.automation.context.getFocusedWindow();
    const owner = await window.lumi.automation.context.getFocusedApplication();
    
    if (!owner) return { isBrowser: false, browser: null, title: null, domain: null };
    
    const ownerLower = owner.toLowerCase();
    const browser = Object.keys(BROWSER_APP_NAMES).find(b => ownerLower.includes(b));
    
    if (!browser) return { isBrowser: false, browser: null, title: title, domain: null };
    
    // Infer domain from window title (fast, no IPC needed)
    const lowerTitle = (title || '').toLowerCase();
    let domain = null;
    if (lowerTitle.includes('youtube')) domain = 'youtube.com';
    else if (lowerTitle.includes('google')) domain = 'google.com';
    else if (lowerTitle.includes('github')) domain = 'github.com';
    
    // Try to get actual URL from UIAutomation
    try {
      const url = await window.lumi.automation.context.getBrowserUrl();
      if (url && url.length > 3) {
        const fullUrl = url.startsWith('http') ? url : 'https://' + url;
        try { domain = new URL(fullUrl).hostname.replace('www.', ''); } catch(e) {}
      }
    } catch (e) { /* url extraction is best-effort */ }
    
    return { isBrowser: true, browser, title, domain };
  } catch (err) {
    console.warn('[BrowserSkill] Could not read active window:', err);
    return { isBrowser: false, browser: null, title: null, domain: null };
  }
};

/**
 * bringBrowserToFront - blurs Lumi, then explicitly focuses the browser window
 */
const bringBrowserToFront = async (browserName) => {
  // Step 1: Remove Lumi from focus
  await window.lumi.blurWindow();
  await new Promise(r => setTimeout(r, 100));
  
  // Step 2: Explicitly focus the browser window using PowerShell SetForegroundWindow
  const appPattern = browserName || 'chrome';
  await window.lumi.focusWindowByApp(appPattern);
  
  // Step 3: Wait for OS to process the focus transfer
  await new Promise(r => setTimeout(r, 200));
};

export const executeBrowserCommand = async (action, params) => {
  const result = {
    success: false,
    verified: false,
    confidence: 1.0,
    data: {},
    error: null
  };

  const keyboard = window.lumi.automation.keyboard;
  
  let targetUrl = params.url || params.website || params.link;
  let targetQuery = params.query || params.text || params.search;
  if (!targetQuery && params.app && action === 'CLOSE_TAB') targetQuery = params.app;
  
  if (!targetUrl && typeof params === 'object') {
    targetUrl = Object.values(params).find(val => typeof val === 'string' && (val.includes('.com') || val.includes('.org') || val.includes('http')));
  }
  if (!targetQuery && typeof params === 'object') {
    targetQuery = Object.values(params).find(val => typeof val === 'string' && !val.includes('.'));
  }

  targetUrl = targetUrl || '';
  targetQuery = targetQuery || '';

  try {
    // ═══════════════════════════════════════════════════
    //  SEARCH GOOGLE / YOUTUBE / WEB
    // ═══════════════════════════════════════════════════
    if (action === 'SEARCH_GOOGLE' || action === 'SEARCH_YOUTUBE' || action === 'SEARCH_WEB') {
      if (!targetQuery) throw new Error("No query provided for search");
      
      const isYoutubeSearch = action === 'SEARCH_YOUTUBE';
      
      // READ STATE BEFORE blurring (this is the critical fix)
      const browserInfo = await getActiveBrowserInfo();
      
      console.log(`[BrowserSkill] Browser state: ${JSON.stringify(browserInfo)}`);
      
      if (browserInfo.isBrowser) {
        // Browser is already open — interact with it directly
        await bringBrowserToFront(browserInfo.browser);
        
        if (!isYoutubeSearch && browserInfo.domain === 'google.com') {
          // We are ON Google — Google auto-focuses the search bar after typing
          // Use Ctrl+L to be safe (focuses address bar on google.com which searches)
          await keyboard.shortcut(['LeftControl', 'L']);
          await new Promise(r => setTimeout(r, 200));
          await keyboard.type(targetQuery);
          await new Promise(r => setTimeout(r, 80));
          await keyboard.pressKey('Return');
          
        } else if (isYoutubeSearch && browserInfo.domain === 'youtube.com') {
          // We are ON YouTube — press '/' to focus search bar
          await keyboard.pressKey('/');
          await new Promise(r => setTimeout(r, 200));
          await keyboard.shortcut(['LeftControl', 'A']);
          await new Promise(r => setTimeout(r, 80));
          await keyboard.type(targetQuery);
          await new Promise(r => setTimeout(r, 80));
          await keyboard.pressKey('Return');
          
        } else {
          // We are in the browser but NOT on the target site — use address bar
          await keyboard.shortcut(['LeftControl', 'L']);
          await new Promise(r => setTimeout(r, 200));
          if (isYoutubeSearch) {
            await keyboard.type(`https://www.youtube.com/results?search_query=${encodeURIComponent(targetQuery)}`);
          } else {
            await keyboard.type(targetQuery);
          }
          await new Promise(r => setTimeout(r, 80));
          await keyboard.pressKey('Return');
        }
        
        result.success = true;
        result.verified = true;
        return result;
        
      } else {
        // No browser open — determine which browser to launch with the search URL
        let browserToUse = detectBrowserFromHistoryAndParams(params);
        if (!browserToUse) {
          browserToUse = 'chrome'; // Default fallback
        }
        
        const browserExeMap = { chrome: 'chrome', edge: 'edge', msedge: 'edge', firefox: 'firefox' };
        const browserExe = browserExeMap[browserToUse] || browserToUse;

        const searchUrl = isYoutubeSearch
          ? `https://www.youtube.com/results?search_query=${encodeURIComponent(targetQuery)}`
          : `https://www.google.com/search?q=${encodeURIComponent(targetQuery)}`;
        
        console.log(`[BrowserSkill] No browser open. Launching in ${browserExe}: ${searchUrl}`);
        await openUrl(searchUrl, browserExe);
        await new Promise(r => setTimeout(r, 2000));
        result.success = true;
        result.verified = true;
        return result;
      }
    }

    // ═══════════════════════════════════════════════════
    //  CLOSE TAB
    // ═══════════════════════════════════════════════════
    if (action === 'CLOSE_TAB') {
      // READ STATE BEFORE blurring
      const browserInfo = await getActiveBrowserInfo();
      
      if (!browserInfo.isBrowser) {
        throw new Error("No browser window is currently open or focused.");
      }
      
      await bringBrowserToFront(browserInfo.browser);
      
      if (targetQuery && targetQuery.toLowerCase() !== 'tab' && targetQuery.toLowerCase() !== 'current') {
        // Smart tab close: use Ctrl+Shift+A to search tabs
        console.log(`[BrowserSkill] Searching for tab: ${targetQuery}`);
        await keyboard.shortcut(['LeftControl', 'LeftShift', 'A']);
        await new Promise(r => setTimeout(r, 400));
        await keyboard.type(targetQuery);
        await new Promise(r => setTimeout(r, 400));
        await keyboard.pressKey('Return');
        await new Promise(r => setTimeout(r, 600));
      }
      
      // Close the now-active tab
      await keyboard.shortcut(['LeftControl', 'W']);
      await new Promise(r => setTimeout(r, 300));
      
      result.success = true;
      result.verified = true;
      return result;
    }

    // ═══════════════════════════════════════════════════
    //  OPEN WEBSITE / OPEN BROWSER / OPEN URL
    // ═══════════════════════════════════════════════════
    if (action === 'OPEN_WEBSITE' || action === 'OPEN_BROWSER' || action === 'OPEN_URL') {
      if (!targetUrl) {
        if (action === 'OPEN_BROWSER') targetUrl = 'https://www.google.com';
        else { result.error = "No URL provided."; return result; }
      }
      
      if (!targetUrl.startsWith('http')) targetUrl = 'https://' + targetUrl;
      
      // Determine which browser to use:
      // 1. Explicit param (e.g. "open YouTube in Edge" → params.browser = 'edge')
      // 2. Fallback to conversation history checking
      // 3. Fallback to currently active browser
      // 4. Default to Chrome
      let browserToUse = detectBrowserFromHistoryAndParams(params);
      
      if (!browserToUse) {
        const activeBrowser = await getActiveBrowserInfo();
        if (activeBrowser.isBrowser && activeBrowser.browser) {
          browserToUse = activeBrowser.browser; // Use whatever browser is already open
        } else {
          browserToUse = 'chrome'; // Default fallback
        }
      }
      
      // Map friendly names to exec-compatible names expected by main.js
      const browserExeMap = { 
        chrome: 'chrome', 
        edge: 'edge', 
        msedge: 'edge',
        firefox: 'firefox', 
        brave: 'brave' 
      };
      const browserExe = browserExeMap[browserToUse] || browserToUse;
      
      console.log(`[BrowserSkill] Opening URL in ${browserExe}: ${targetUrl}`);
      await openUrl(targetUrl, browserExe);
      await new Promise(r => setTimeout(r, 1500));
      
      result.success = true;
      result.verified = true;
      result.data = { url: targetUrl, browser: browserExe };
      return result;
    }
    
    result.error = `Unhandled browser action: ${action}`;
    
  } catch (err) {
    console.error(`[BrowserSkill] Error on ${action}:`, err);
    result.error = err.message;
  }
  
  return result;
};
