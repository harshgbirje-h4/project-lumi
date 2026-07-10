import { eventBus } from '../brain/events.js';
import { EVENTS, STATES, EMOTIONS } from '../brain/constants.js';

export const behaviorState = {
  currentState: STATES.IDLE,
  currentEmotion: EMOTIONS.NEUTRAL,
  speechText: '', // Text to drive visemes
  speechDuration: 0,
  
  // Transition properties (0 to 1) for smooth blending in animationController
  stateWeights: {
    [STATES.IDLE]: 1.0,
    [STATES.LISTENING]: 0.0,
    [STATES.THINKING]: 0.0,
    [STATES.SPEAKING]: 0.0,
    [STATES.PLANNING]: 0.0,
    [STATES.EXECUTING]: 0.0,
    [STATES.VERIFYING]: 0.0,
    [STATES.WAITING]: 0.0,
    [STATES.TYPING]: 0.0,
    [STATES.READING_CLIPBOARD]: 0.0,
    [STATES.OPENING_BROWSER]: 0.0,
    [STATES.WAITING_CONFIRMATION]: 0.0,
    [STATES.ERROR]: 0.0
  }
};

let hasGreeted = false;

// ---- STATE MANAGEMENT ----
export function setLumiState(newState, text = '') {
  behaviorState.currentState = newState;
  if (text) {
    behaviorState.speechText = text;
    // Rough estimate of duration based on text length (approx 15 chars per sec)
    behaviorState.speechDuration = Math.max(1.0, text.length / 15.0);
  } else if (newState !== STATES.SPEAKING) {
    behaviorState.speechText = '';
  }
}

export function setLumiEmotion(newEmotion) {
  behaviorState.currentEmotion = newEmotion;
}

// ---- EVENT BUS SUBSCRIPTIONS ----
eventBus.on(EVENTS.VOICE_STARTED, () => {
  setLumiState(STATES.LISTENING);
  setLumiEmotion(EMOTIONS.NEUTRAL);
});

eventBus.on(EVENTS.VOICE_STOPPED, (data) => {
  if (!data || !data.hasTranscript) setLumiState(STATES.IDLE);
});

eventBus.on(EVENTS.LLM_STARTED, () => {
  setLumiState(STATES.THINKING);
});

eventBus.on(EVENTS.LLM_FINISHED, (response) => {
  // Store the text for the upcoming SPEECH_STARTED event
  behaviorState.speechText = response.text;
  if (response.emotion) {
    setLumiEmotion(response.emotion);
  }
});

eventBus.on(EVENTS.SPEECH_STARTED, () => {
  setLumiState(STATES.SPEAKING, behaviorState.speechText);
});

eventBus.on(EVENTS.SPEECH_FINISHED, () => {
  setLumiState(STATES.IDLE);
  setTimeout(() => setLumiEmotion(EMOTIONS.NEUTRAL), 2000); // Hold emotion briefly after speaking
});

eventBus.on('state-changed', ({ state, payload }) => {
  // Map AgentState to STATES
  const mappedState = Object.values(STATES).find(s => s.toUpperCase() === state) || STATES.IDLE;
  setLumiState(mappedState);
  
  if (state === 'ERROR' && payload?.error) {
    setLumiEmotion(EMOTIONS.CONFUSED);
  }
});

// ---- UPDATE LOOP (Easing State Weights) ----
export function updateBehavior(delta) {
  // Smoothly interpolate state weights toward 1.0 for the active state, and 0.0 for others
  const transitionSpeed = 3.0; // configurable easing speed
  
  for (const state of Object.keys(behaviorState.stateWeights)) {
    const target = (state === behaviorState.currentState) ? 1.0 : 0.0;
    behaviorState.stateWeights[state] += (target - behaviorState.stateWeights[state]) * transitionSpeed * delta;
  }
}

export function triggerGreeting(showBubbleFn, hideBubbleFn) {
  if (hasGreeted) return;
  hasGreeted = true;
  
  const text = "Hi! I'm Lumi. How can I help you today?";
  setLumiEmotion(EMOTIONS.HAPPY);
  setLumiState(STATES.SPEAKING, text);
  showBubbleFn(text);
  
  setTimeout(() => {
    setLumiState(STATES.IDLE);
    setLumiEmotion(EMOTIONS.NEUTRAL);
    if (hideBubbleFn) {
      hideBubbleFn();
    }
  }, 4000); // Show for 4 seconds then gracefully hide
}
