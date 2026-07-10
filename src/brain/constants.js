/**
 * constants.js
 * Single source of truth for all Enums and global constants.
 * Prevents magic strings and ensures type safety across the architecture.
 */

export const INTENTS = {
  QUESTION: 'QUESTION',
  COMMAND: 'COMMAND',
  CODING: 'CODING',
  WRITING: 'WRITING',
  MEMORY: 'MEMORY',
  SMALL_TALK: 'SMALL_TALK',
  UNKNOWN: 'UNKNOWN'
};

export const STATES = {
  IDLE: 'idle',
  LISTENING: 'listening',
  THINKING: 'thinking',
  SPEAKING: 'speaking',
  PLANNING: 'planning',
  EXECUTING: 'executing',
  VERIFYING: 'verifying',
  WAITING: 'waiting',
  TYPING: 'typing',
  READING_CLIPBOARD: 'reading_clipboard',
  OPENING_BROWSER: 'opening_browser',
  WAITING_CONFIRMATION: 'waiting_confirmation',
  ERROR: 'error'
};

export const EMOTIONS = {
  NEUTRAL: 'neutral',
  HAPPY: 'happy',
  THINKING: 'thinking',
  EXCITED: 'excited',
  CONFUSED: 'confused'
};

export const PROVIDERS = {
  GEMINI: 'gemini',
  OPENAI: 'openai',
  CLAUDE: 'claude',
  OLLAMA: 'ollama'
};

export const VOICE_MODES = {
  MANUAL: 'MANUAL',
  CONTINUOUS: 'CONTINUOUS'
};

export const EVENTS = {
  VOICE_STARTED: 'VOICE_STARTED',
  VOICE_STOPPED: 'VOICE_STOPPED',
  LLM_STARTED: 'LLM_STARTED',
  LLM_FINISHED: 'LLM_FINISHED',
  SPEECH_STARTED: 'SPEECH_STARTED',
  SPEECH_FINISHED: 'SPEECH_FINISHED',
  CONTINUOUS_MODE_ENABLED: 'CONTINUOUS_MODE_ENABLED',
  CONTINUOUS_MODE_DISABLED: 'CONTINUOUS_MODE_DISABLED'
};
