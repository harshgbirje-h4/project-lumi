/**
 * planner.js
 * 
 * Converts raw user intents and Gemini structured output into an Action Queue.
 */

import { hasCapability } from './capabilityRegistry.js';
import { enqueue } from './actionQueue.js';

/**
 * planner.js
 * 
 * Converts raw user intents and Gemini structured output into an Action Queue.
 */

export const createPlan = (geminiResponse) => {
  const plan = [];
  
  if (geminiResponse.actions && geminiResponse.actions.length > 0) {
    for (const actionObj of geminiResponse.actions) {
      const type = actionObj.type || actionObj.action;
      if (hasCapability(type)) {
        plan.push(actionObj);
      } else {
        console.warn(`[Planner] Ignoring hallucinated capability: ${type}`);
      }
    }
  } else {
    // Fallback heuristic planning if no actions array was provided
    const intent = geminiResponse.intent;
    if (hasCapability(intent)) {
      if (intent === 'TYPE_TEXT') {
        plan.push({ type: 'TYPE_TEXT', params: { text: geminiResponse.text } });
      } else if (intent === 'OPEN_WEBSITE') {
        plan.push({ type: 'OPEN_BROWSER', params: { url: geminiResponse.text } });
      } else if (intent === 'READ_CLIPBOARD') {
        plan.push({ type: 'READ_CLIPBOARD', params: {} });
      }
    }
  }

  // Push valid planned actions to the central queue
  if (plan.length > 0) {
    enqueue(plan);
  }
  
  return plan;
};
