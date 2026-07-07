/**
 * contextBuilder.js
 * 
 * Responsible for aggregating all context (memory, time, state) into a single object
 * that can be passed to the LLM or other skills.
 */

import { behaviorState } from '../viewer/behaviorController.js';
import { getFullMemoryContext } from '../skills/memorySkill.js';
import { getSystemPrompt } from './personality.js';

// Simple history array for this session
const conversationHistory = [];

export function addHistory(role, text) {
  conversationHistory.push({ role, text });
  if (conversationHistory.length > 20) {
    conversationHistory.shift(); // keep only last 20 messages
  }
}

export function getHistory() {
  return [...conversationHistory];
}

export function buildContext() {
  return {
    systemPrompt: getSystemPrompt(),
    time: new Date().toLocaleTimeString(),
    date: new Date().toLocaleDateString(),
    behaviorState: { ...behaviorState },
    memory: getFullMemoryContext(),
    recentHistory: [...conversationHistory]
  };
}
