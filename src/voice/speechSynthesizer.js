/**
 * speechSynthesizer.js
 * 
 * Handles Text-To-Speech.
 * Ensures a natural female voice, with specific rate and pitch.
 */

import { eventBus } from '../brain/events.js';
import { EVENTS } from '../brain/constants.js';

let voices = [];
let selectedVoice = null;

function loadVoices() {
  voices = window.speechSynthesis.getVoices();
  // Try to find a good female voice (Google US Female, Zira, etc.)
  selectedVoice = voices.find(v => v.name.includes('Google US English') || v.name.includes('Female') || v.name.includes('Zira'));
  if (!selectedVoice && voices.length > 0) {
    selectedVoice = voices[0];
  }
}

// Voices sometimes load asynchronously in Chromium
window.speechSynthesis.onvoiceschanged = loadVoices;

export function speak(text) {
  if (!voices.length) loadVoices();
  
  // Clean up any markdown or asterisks from the text before speaking
  const cleanText = text.replace(/[*#]/g, '');
  
  const utterance = new SpeechSynthesisUtterance(cleanText);
  if (selectedVoice) {
    utterance.voice = selectedVoice;
  }
  utterance.rate = 0.95;
  utterance.pitch = 1.1;
  utterance.volume = 1.0;

  utterance.onstart = () => {
    eventBus.emit(EVENTS.SPEECH_STARTED);
  };

  utterance.onend = () => {
    eventBus.emit(EVENTS.SPEECH_FINISHED);
  };

  utterance.onerror = () => {
    eventBus.emit(EVENTS.SPEECH_FINISHED);
  };

  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    eventBus.emit(EVENTS.SPEECH_FINISHED); // forcefully resolve the state
  }
}
