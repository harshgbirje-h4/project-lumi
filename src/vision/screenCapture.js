/**
 * screenCapture.js
 * 
 * Captures a screenshot of the user's primary desktop via Electron IPC.
 * Returns a Base64 encoded PNG image.
 */

export const captureScreen = async () => {
  try {
    if (!window.lumi?.automation?.context?.getScreenshot) {
      console.warn('[ScreenCapture] IPC getScreenshot not available.');
      return null;
    }
    const base64Image = await window.lumi.automation.context.getScreenshot();
    return base64Image;
  } catch (error) {
    console.error('[ScreenCapture] Failed to capture screen:', error);
    return null;
  }
};
