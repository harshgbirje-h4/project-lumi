/**
 * memorySkill.js
 * 
 * Temporary JSON memory storage.
 * Future versions could upgrade this to a vector database for semantic search.
 */

const memoryStore = {};

export function remember(key, value) {
  memoryStore[key] = value;
  return `I have remembered that ${key} is ${value}.`;
}

export function recall(key) {
  if (memoryStore[key]) {
    return `I remember that ${key} is ${memoryStore[key]}.`;
  }
  return `I don't have anything in my memory about ${key}.`;
}

export function forget(key) {
  if (memoryStore[key]) {
    delete memoryStore[key];
    return `I have forgotten about ${key}.`;
  }
  return `I didn't have anything saved for ${key} anyway.`;
}

export function listMemory() {
  const keys = Object.keys(memoryStore);
  if (keys.length === 0) return "My memory is currently empty.";
  
  return `I remember the following things:\n` + 
         keys.map(k => `- ${k}: ${memoryStore[k]}`).join('\n');
}

export function getFullMemoryContext() {
  return memoryStore;
}
