/**
 * stateManager.js
 * 
 * Controls the global Agent State and broadcasts changes via the EventBus.
 * Acts as the centralized finite state machine for the entire application.
 */
import { eventBus } from './events.js';

export const AgentState = {
  IDLE: 'IDLE',
  LISTENING: 'LISTENING',
  OBSERVING: 'OBSERVING',
  VISION_ANALYSIS: 'VISION_ANALYSIS',
  THINKING: 'THINKING',
  PLANNING: 'PLANNING',
  EXECUTING: 'EXECUTING',
  VERIFYING: 'VERIFYING',
  WAITING: 'WAITING',
  SPEAKING: 'SPEAKING',
  ERROR: 'ERROR',
  INTERRUPTED: 'INTERRUPTED'
};

let currentState = AgentState.IDLE;

export const getState = () => currentState;

export const setState = (newState, payload = {}) => {
  if (!AgentState[newState]) {
    console.error(`[AgentState] Invalid state transition attempted: ${newState}`);
    return;
  }
  
  if (currentState !== newState) {
    currentState = newState;
    console.log(`[AgentState] Transitioned to: ${newState}`);
    eventBus.emit('state-changed', { state: newState, payload });
  }
};
