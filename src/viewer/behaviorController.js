import { eventBus } from '../brain/events.js';
import { EVENTS, STATES } from '../brain/constants.js';

export const behaviorState = {
  lookOverride: null, // { yaw, pitch } or null to follow mouse
  leanForward: 0.0,   // 0 to 1
  tiltHead: 0.0,      // radians
  speaking: false,    // triggers mouth flaps
  breathingScale: 1.0 // 1.0 normal, 0.5 for small breaths
};

let idleTimer = 0;
let nextIdleEventTime = 20 + Math.random() * 20; // 20-40 seconds
let hasGreeted = false;

// Random Idle Personality Events
function triggerRandomIdleEvent() {
  const events = ['lookAway', 'shiftWeight', 'doubleBlink'];
  const event = events[Math.floor(Math.random() * events.length)];
  
  if (event === 'lookAway') {
    // Look sideways and down briefly
    behaviorState.lookOverride = { yaw: (Math.random() > 0.5 ? 0.3 : -0.3), pitch: 0.2 };
    setTimeout(() => {
      behaviorState.lookOverride = null; // Return to mouse tracking
    }, 1500 + Math.random() * 1000);
  } else if (event === 'shiftWeight') {
    // A subtle tilt to shift weight
    behaviorState.tiltHead = (Math.random() > 0.5 ? 0.05 : -0.05);
    setTimeout(() => {
      if (currentState === STATES.IDLE) behaviorState.tiltHead = 0;
    }, 3000);
  }
}

let currentState = STATES.IDLE;

export function setLumiState(state) {
  currentState = state;
  
  // Reset targets
  behaviorState.lookOverride = null;
  behaviorState.leanForward = 0.0;
  behaviorState.tiltHead = 0.0;
  behaviorState.speaking = false;
  behaviorState.breathingScale = 1.0;

  if (state === STATES.LISTENING) {
    behaviorState.leanForward = 1.0;
    behaviorState.breathingScale = 0.6; // Smaller breaths
  } else if (state === STATES.THINKING) {
    behaviorState.lookOverride = { yaw: 0.2, pitch: -0.2 }; // Look up/sideways
    behaviorState.tiltHead = 0.1;
  } else if (state === STATES.SPEAKING) {
    behaviorState.speaking = true;
  }
}

// ---- EVENT BUS SUBSCRIPTIONS ----
eventBus.on(EVENTS.VOICE_STARTED, () => setLumiState(STATES.LISTENING));
eventBus.on(EVENTS.VOICE_STOPPED, (data) => {
  if (!data || !data.hasTranscript) setLumiState(STATES.IDLE);
});
eventBus.on(EVENTS.LLM_STARTED, () => setLumiState(STATES.THINKING));
eventBus.on(EVENTS.SPEECH_STARTED, () => setLumiState(STATES.SPEAKING));
eventBus.on(EVENTS.SPEECH_FINISHED, () => setLumiState(STATES.IDLE));

export function updateBehavior(delta) {
  if (currentState === STATES.IDLE) {
    idleTimer += delta;
    if (idleTimer > nextIdleEventTime) {
      triggerRandomIdleEvent();
      idleTimer = 0;
      nextIdleEventTime = 20 + Math.random() * 20;
    }
  } else {
    // Pause idle events when not idle
    idleTimer = 0;
  }
}

export function triggerGreeting(showBubbleFn, hideBubbleFn) {
  if (hasGreeted) return;
  hasGreeted = true;
  
  setLumiState(STATES.SPEAKING);
  showBubbleFn("Hi! I'm Lumi. How can I help you today?");
  
  setTimeout(() => {
    setLumiState(STATES.IDLE);
    if (hideBubbleFn) {
      hideBubbleFn();
    }
  }, 4000); // Show for 4 seconds then gracefully hide
}
