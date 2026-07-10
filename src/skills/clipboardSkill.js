import { readClipboardText, writeClipboardText } from '../automation/clipboard.js';

export const executeClipboardCommand = async (action, params) => {
  const result = {
    success: false,
    verified: false,
    confidence: 1.0,
    data: {},
    nextAction: null,
    retry: false,
    error: null
  };

  try {
    if (action === 'READ_CLIPBOARD') {
      const text = await readClipboardText();
      console.log(`[ClipboardSkill] Read from clipboard: ${text.substring(0, 50)}...`);
      result.success = true;
      result.data = { text };
    } else if (action === 'COPY_TEXT') {
      const text = params.text || params.content || '';
      if (!text) {
        result.error = "No text provided to copy.";
        return result;
      }
      await writeClipboardText(text);
      console.log(`[ClipboardSkill] Copied text to clipboard.`);
      result.success = true;
    } else {
      result.error = "Unknown clipboard action.";
    }
  } catch (err) {
    result.error = err.message;
  }
  
  return result;
};
