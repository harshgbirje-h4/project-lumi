/**
 * brain.js
 * 
 * The central orchestrator for Lumi's intelligence.
 * Receives input, builds context, routes to a skill, and returns a response.
 */

import { buildContext, addHistory } from './contextBuilder.js';
import { determineIntent } from './router.js';
import { INTENTS, EMOTIONS } from './constants.js';
import { executeDesktopCommand } from '../skills/desktopSkill.js';
import { askLLM } from '../skills/llmSkill.js';
import { remember, recall, forget, listMemory } from '../skills/memorySkill.js';

export async function processInput(text) {
  // 1. Log user input
  addHistory('user', text);
  
  // 2. Build Context
  const context = buildContext();
  
  // 3. Ask Router for Intent
  const intent = determineIntent(text);
  console.log(`[Brain] Intent determined: ${intent}`);
  
  let responseObj = {
    success: true,
    intent: intent,
    text: '',
    emotion: EMOTIONS.NEUTRAL,
    actions: []
  };

  // 4. Execute Skill based on Intent
  switch (intent) {
    case INTENTS.COMMAND:
      responseObj.text = await executeDesktopCommand(text);
      break;
      
    case INTENTS.MEMORY:
      if (text.toLowerCase().startsWith('remember that ')) {
        const memoryFact = text.substring('remember that '.length);
        const parts = memoryFact.split(' is ');
        if (parts.length === 2) {
          responseObj.text = remember(parts[0].trim(), parts[1].trim());
        } else {
          responseObj.text = remember('fact', memoryFact);
        }
      } else if (text.toLowerCase().includes('what do you remember')) {
        responseObj.text = listMemory();
      } else {
        responseObj = await askLLM(text, context);
      }
      break;

    case INTENTS.SMALL_TALK:
      responseObj.text = "Hello! I am Lumi, your desktop companion. How can I help you today?";
      responseObj.emotion = EMOTIONS.HAPPY;
      break;

    case INTENTS.CODING:
    case INTENTS.WRITING:
    case INTENTS.QUESTION:
    case INTENTS.UNKNOWN:
    default:
      // Default fallback is passing it to the general LLM skill
      responseObj = await askLLM(text, context);
      break;
  }
  
  // 5. Log Lumi's response and return
  addHistory('lumi', responseObj.text);
  return responseObj;
}
