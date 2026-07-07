/**
 * router.js
 * 
 * A lightweight rule-based router to categorize user intent.
 * This determines which skill should execute.
 */

import { INTENTS } from './constants.js';

export function determineIntent(text) {
  const t = text.toLowerCase();
  
  // 1. COMMAND
  if (
    t.startsWith('open ') || 
    t.startsWith('launch ') || 
    t.includes('shutdown') || 
    t.includes('restart')
  ) {
    return INTENTS.COMMAND;
  }
  
  // 2. MEMORY
  if (
    t.startsWith('remember ') || 
    t.startsWith('forget ') || 
    t.includes('what did i say about') ||
    t.includes('what do you remember')
  ) {
    return INTENTS.MEMORY;
  }

  // 3. CODING
  if (
    t.includes('code') ||
    t.includes('function') ||
    t.includes('react') ||
    t.includes('html') ||
    t.includes('css') ||
    t.includes('javascript') ||
    t.includes('script')
  ) {
    return INTENTS.CODING;
  }

  // 4. WRITING
  if (
    t.startsWith('write') ||
    t.includes('email') ||
    t.includes('essay') ||
    t.includes('poem') ||
    t.includes('story')
  ) {
    return INTENTS.WRITING;
  }

  // 3. QUESTION
  if (
    t.startsWith('what') || 
    t.startsWith('how') || 
    t.startsWith('why') || 
    t.startsWith('who') || 
    t.startsWith('where') ||
    t.startsWith('when') ||
    t.endsWith('?')
  ) {
    return INTENTS.QUESTION;
  }
  
  // 4. SMALL TALK
  if (
    t === 'hello' || 
    t === 'hi' || 
    t === 'hey' || 
    t.startsWith('hello ') || 
    t.startsWith('good morning')
  ) {
    return INTENTS.SMALL_TALK;
  }
  
  // 5. UNKNOWN (Fallback to LLM)
  return INTENTS.UNKNOWN;
}
