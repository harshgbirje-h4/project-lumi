/**
 * providerManager.js
 * 
 * Abstract interface for LLMs. Currently routes everything to Gemini.
 * The Brain only talks to this manager.
 */

import { generateResponse as runGemini } from './geminiProvider.js';
import { PROVIDERS } from '../brain/constants.js';

let activeProvider = PROVIDERS.GEMINI;

export function setActiveProvider(provider) {
  activeProvider = provider;
}

export async function askProvider(prompt, context) {
  switch (activeProvider) {
    case PROVIDERS.GEMINI:
      return await runGemini(prompt, context);
      
    // Future providers can be added here without modifying the Brain at all
    case PROVIDERS.OPENAI:
    case PROVIDERS.CLAUDE:
    case PROVIDERS.OLLAMA:
    default:
      console.warn(`[ProviderManager] Provider ${activeProvider} not implemented yet. Falling back to Gemini.`);
      return await runGemini(prompt, context);
  }
}
