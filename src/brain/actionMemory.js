/**
 * actionMemory.js
 * 
 * Short-term memory for contextual action resolution.
 * Enables semantic commands like "click it", "close this", "go back".
 */

const memory = {
  lastApp: null,
  lastBrowser: null,
  lastUrl: null,
  lastWindow: null,
  lastClick: null,
  lastMousePosition: null,
  lastTypedText: null,
  lastSelectedText: null,
  lastClipboard: null,
  lastCommand: null,
  executionHistory: [],
  verificationHistory: []
};

export const updateMemory = (updates) => {
  Object.assign(memory, updates);
};

export const getMemory = () => {
  return { ...memory };
};

export const addExecution = (executionData) => {
  memory.executionHistory.push({
    timestamp: new Date().toISOString(),
    ...executionData
  });
  // Keep last 50 executions
  if (memory.executionHistory.length > 50) {
    memory.executionHistory.shift();
  }
};

export const addVerification = (verificationData) => {
  memory.verificationHistory.push({
    timestamp: new Date().toISOString(),
    ...verificationData
  });
  // Keep last 50 verifications
  if (memory.verificationHistory.length > 50) {
    memory.verificationHistory.shift();
  }
};

export const clearMemory = () => {
  memory.lastApp = null;
  memory.lastBrowser = null;
  memory.lastUrl = null;
  memory.lastWindow = null;
  memory.lastClick = null;
  memory.lastMousePosition = null;
  memory.lastTypedText = null;
  memory.lastSelectedText = null;
  memory.lastClipboard = null;
  memory.lastCommand = null;
  // Intentionally leaving history arrays intact for debugging, or we could clear them.
};
