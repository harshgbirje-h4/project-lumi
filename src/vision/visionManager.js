import { captureScreen } from './screenCapture.js';

/**
 * visionManager.js
 * 
 * Orchestrates the Vision Layer.
 * Provides a structured Vision Result using OCR by default, and Gemini Vision when needed.
 */

export const getVisionContext = async (requireSemantic = false) => {
  try {
    const screenshot = await captureScreen();
    
    if (!screenshot) {
      return {
        elements: [],
        ocr: "",
        resolution: { width: 1920, height: 1080 }, // Default fallback
        timestamp: new Date().toISOString()
      };
    }

    // Future: Run OCR on `screenshot` here for fast text extraction
    
    // Future: If `requireSemantic` is true, pass to geminiVisionProvider.js

    return {
      elements: [], // Will be populated by uiElementDetector / geminiVisionProvider
      ocr: "OCR integration pending...",
      screenshotBase64: screenshot,
      resolution: { width: 1920, height: 1080 },
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error("[VisionManager] Failed to get vision context:", error);
    return null;
  }
};
