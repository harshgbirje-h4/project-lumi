// state.js
//
// *** THIS IS THE FILE YOU SHOULD ACTUALLY UNDERSTAND, NOT JUST VIBECODE ***
//
// PROBLEM IT SOLVES:
// Without this, you'd end up with scattered booleans like:
//   isListening = true, isSpeaking = false, isThinking = true ...
// and eventually two of them become true at once by accident
// (e.g. Lumi tries to "listen" while it's still "speaking" the last answer).
// That's the exact bug ChatGPT warned you about.
//
// SOLUTION: Lumi can only ever be in ONE state at a time, from this list:
//   idle -> listening -> thinking -> speaking -> idle
//
// Every part of your app (mic button, LLM call, TTS) should go THROUGH
// this file to change state, instead of touching the UI directly.
// That way there's only ONE place where "what is Lumi doing right now?"
// is decided.

const LumiState = (() => {
  const STATES = ['idle', 'listening', 'thinking', 'speaking'];
  let current = 'idle';
  const listeners = [];

  // Rules: what transitions are actually allowed.
  // This is what prevents "speak while already speaking" type bugs.
  const ALLOWED_TRANSITIONS = {
    idle: ['listening', 'thinking'],       // idle -> user starts talking, or types
    listening: ['thinking', 'idle'],       // finished capturing speech -> think, or cancelled
    thinking: ['speaking', 'idle'],        // got LLM response -> speak, or error -> idle
    speaking: ['idle', 'listening']        // finished speaking -> idle, or user interrupts ("Lumi!")
  };

  function set(newState) {
    if (!STATES.includes(newState)) {
      console.error(`Unknown state: ${newState}`);
      return false;
    }
    if (!ALLOWED_TRANSITIONS[current].includes(newState)) {
      console.warn(`Blocked illegal transition: ${current} -> ${newState}`);
      return false;
    }
    current = newState;
    listeners.forEach(fn => fn(current));
    return true;
  }

  function get() {
    return current;
  }

  // Let other files (renderer.js) react whenever state changes,
  // e.g. to update the character's appearance.
  function onChange(fn) {
    listeners.push(fn);
  }

  return { set, get, onChange, STATES };
})();
