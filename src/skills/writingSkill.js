import { hasEditableField } from '../automation/context.js';
import { executeTypingCommand } from './typingSkill.js';
import { setState, AgentState } from '../brain/stateManager.js';

export const executeWritingCommand = async (action, params) => {
  const result = {
    success: false,
    verified: false,
    confidence: 1.0,
    data: {},
    nextAction: null,
    retry: false,
    error: null
  };

  // ─── CRITICAL: Capture which window is focused BEFORE we blur Lumi ───
  // This ensures Ctrl+V paste goes to the correct target app, not into the void.
  let targetAppName = null;
  try {
    targetAppName = await window.lumi.automation.context.getFocusedApplication();
    await window.lumi.blurWindow();
    await new Promise(r => setTimeout(r, 80));
    // Re-focus the correct target window
    if (targetAppName && !targetAppName.toLowerCase().includes('electron')) {
      await window.lumi.focusWindowByApp(targetAppName.replace('.exe', ''));
    }
    // Give the OS 150ms to register focus transfer
    await new Promise(r => setTimeout(r, 150));
  } catch (e) {
    console.warn('[WritingSkill] Could not blur/focus Lumi window:', e);
  }

  // Target Detection — now we check what actually has focus
  const canType = await hasEditableField();
  
  if (!canType) {
    console.warn(`[WritingSkill] No editable field detected. Asking user to focus an app.`);
    setState(AgentState.WAITING_CONFIRMATION, { message: "Please focus a text field first." });
    result.error = "No writable field detected.";
    return result;
  }

  let text = params.text || params.content || params.code || params.message;
  if (!text && typeof params === 'object') {
    const excluded = ['TYPE_TEXT', 'PASTE_TEXT'];
    text = Object.values(params).find(val => typeof val === 'string' && !excluded.includes(val));
  }

  if (!text || typeof text !== 'string') {
    console.warn(`[WritingSkill] No text provided to write, or incorrect format.`, params);
    result.error = "No text provided to write.";
    return result;
  }

  try {
    // Always use paste for any text — it's faster, preserves formatting, and handles
    // long text, newlines, and special characters correctly (typing char by char breaks these)
    await executeTypingCommand('PASTE_TEXT', { text });
    result.success = true;
    result.data = { chars: text.length };
  } catch (err) {
    result.error = err.message;
  }
  
  return result;
};
