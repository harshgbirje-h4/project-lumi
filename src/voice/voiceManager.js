/**
 * voiceManager.js
 * 
 * Orchestrates STT and TTS, handling interruptions and Continuous Voice Mode cleanly.
 */

import { startListening as recognizeVoice, stopListening as stopRecognizing } from './speechRecognizer.js';
import { speak as synthesizeSpeech, stopSpeaking as haltSpeech } from './speechSynthesizer.js';
import { processInput } from '../brain/brain.js';
import { eventBus } from '../brain/events.js';
import { EVENTS, VOICE_MODES } from '../brain/constants.js';

let activeVoiceMode = VOICE_MODES.MANUAL;
let silenceTimeout = null;

// ---- CONVERSATION LOOP CONTROL ----

export function toggleVoiceMode() {
  if (activeVoiceMode === VOICE_MODES.MANUAL) {
    activeVoiceMode = VOICE_MODES.CONTINUOUS;
    eventBus.emit(EVENTS.CONTINUOUS_MODE_ENABLED);
    resetSilenceTimeout();
    startListening();
  } else {
    disableContinuousMode();
    stopRecognizing();
  }
}

function disableContinuousMode() {
  activeVoiceMode = VOICE_MODES.MANUAL;
  clearSilenceTimeout();
  eventBus.emit(EVENTS.CONTINUOUS_MODE_DISABLED);
}

function resetSilenceTimeout() {
  clearSilenceTimeout();
  if (activeVoiceMode === VOICE_MODES.CONTINUOUS) {
    // 5 minutes of silence = auto disable continuous mode
    silenceTimeout = setTimeout(() => {
      disableContinuousMode();
      stopRecognizing();
      synthesizeSpeech("I'll be right here whenever you need me.");
    }, 5 * 60 * 1000);
  }
}

function clearSilenceTimeout() {
  if (silenceTimeout) {
    clearTimeout(silenceTimeout);
    silenceTimeout = null;
  }
}

// Subscribe to internal events to drive the continuous loop
eventBus.on(EVENTS.SPEECH_FINISHED, () => {
  if (activeVoiceMode === VOICE_MODES.CONTINUOUS) {
    // Half-duplex safe fallback: wait 500ms to allow speaker echo and room reverberation to clear out before recording again!
    setTimeout(() => {
      if (activeVoiceMode === VOICE_MODES.CONTINUOUS) {
        startListening();
      }
    }, 500);
  }
});

eventBus.on(EVENTS.VOICE_STOPPED, (data) => {
  if (activeVoiceMode === VOICE_MODES.CONTINUOUS) {
    if (!data || !data.hasTranscript) {
      // VAD stopped but no valid transcript was found (e.g. background noise or API failure)
      // Wait 1 second and resume listening gracefully
      setTimeout(() => {
        if (activeVoiceMode === VOICE_MODES.CONTINUOUS) {
          startListening();
        }
      }, 1000);
    }
  }
});

// ---- CORE ACTIONS ----

export function startListening() {
  // INTERRUPTIBLE SPEECH:
  // If Lumi is currently talking, and the user hits mic/starts speaking, halt speech.
  haltSpeech();
  resetSilenceTimeout();

  recognizeVoice(async (result) => {
    // Microphone caught something, stop STT UI
    eventBus.emit(EVENTS.VOICE_STOPPED, { hasTranscript: true });
    
    const transcript = result.transcript;
    if (!transcript || transcript.trim() === '') {
      // The STT engine detected no human speech (only noise). Ignore it!
      // The VOICE_STOPPED event handler will NOT automatically restart the loop because hasTranscript was technically true, 
      // but we discovered it was empty. So we must manually restart it here:
      if (activeVoiceMode === VOICE_MODES.CONTINUOUS) {
         setTimeout(() => startListening(), 500);
      }
      return; 
    }

    eventBus.emit(EVENTS.LLM_STARTED, { text: transcript });
    
    const response = await processInput(transcript);
    
    eventBus.emit(EVENTS.LLM_FINISHED, response);
    
    synthesizeSpeech(response.text);
  });
}

export async function submitText(text) {
  haltSpeech();
  stopRecognizing();
  
  eventBus.emit(EVENTS.LLM_STARTED, { text });
  const response = await processInput(text);
  eventBus.emit(EVENTS.LLM_FINISHED, response);
  synthesizeSpeech(response.text);
}

