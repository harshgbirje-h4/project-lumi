/**
 * browser.js
 * 
 * Automation Layer for Browser Interactions.
 */

export const openUrl = async (url, browser = 'chrome') => {
  return await window.lumi.automation.browser.openUrl(url, browser);
};
