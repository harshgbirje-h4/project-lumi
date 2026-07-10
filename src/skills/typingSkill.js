import { typeText, pasteText } from '../automation/keyboard.js';

export const executeTypingCommand = async (action, params) => {
  if (action === 'TYPE_TEXT') {
    console.log(`[TypingSkill] Typing text...`);
    await typeText(params.text);
  } else if (action === 'PASTE_TEXT') {
    console.log(`[TypingSkill] Pasting text...`);
    await pasteText(params.text);
  }
};
