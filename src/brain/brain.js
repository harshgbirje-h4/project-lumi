/**
 * brain.js
 * 
 * The central orchestrator for Lumi's intelligence.
 * Receives input, builds context, requests plan from Gemini, 
 * passes to Planner, then to ActionRouter.
 */

import { buildContext, addHistory } from './contextBuilder.js';
import { generateResponse } from '../providers/geminiProvider.js';
import { createPlan } from './planner.js';
import { dispatchQueue } from './actionRouter.js';
import { setState, AgentState } from './stateManager.js';

export async function processInput(text) {
  // 1. Log user input
  addHistory('user', text);
  setState(AgentState.LISTENING);
  
  // 2. Build Context
  const context = await buildContext();
  
  setState(AgentState.THINKING);
  
  // 3. Ask Gemini for Response & Plan
  const geminiData = await generateResponse(text, context);
  
  if (!geminiData.success) {
    setState(AgentState.ERROR, { error: geminiData.text });
    return geminiData;
  }

  // 4. Planner creates the Action Queue
  setState(AgentState.PLANNING);
  const actionQueue = createPlan(geminiData);
  
  // 5. Action Router executes the queue
  if (actionQueue && actionQueue.length > 0) {
    // We execute it asynchronously so we can return the text response immediately
    dispatchQueue(actionQueue);
  } else {
    setState(AgentState.IDLE);
  }

  // 6. Log Lumi's response and return
  addHistory('lumi', geminiData.text);
  return geminiData;
}
