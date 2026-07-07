/**
 * llmSkill.js
 * 
 * Middleware for LLM tasks. Passes the prompt and context to the ProviderManager.
 */

import { askProvider } from '../providers/providerManager.js';

export async function askLLM(prompt, context) {
  // Delegate the heavy lifting to the swappable provider abstraction
  return await askProvider(prompt, context);
}
