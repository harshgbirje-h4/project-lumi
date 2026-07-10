import { executeWritingCommand } from './writingSkill.js';

export const executePromptCommand = async (action, params) => {
  if (action === 'GENERATE_PROMPT') {
    console.log(`[PromptSkill] Inserting generated prompt...`);
    await executeWritingCommand('TYPE_TEXT', params);
  }
};
