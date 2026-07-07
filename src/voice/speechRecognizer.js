/**
 * speechRecognizer.js
 * 
 * Records audio using the audioRecorder and routes it to the STTManager.
 */

import { eventBus } from '../brain/events.js';
import { EVENTS } from '../brain/constants.js';
import { startRecording } from './audioRecorder.js';
import { transcribeAudio } from '../providers/sttManager.js';

let activeRecorder = null;

export async function startListening(onResultCallback) {
  if (activeRecorder) {
    return; // already listening
  }

  eventBus.emit(EVENTS.VOICE_STARTED);

  try {
    activeRecorder = await startRecording(async (audioData, mimeType) => {
      // VAD detected silence and stopped recording.
      activeRecorder = null;
      
      // Tell UI that we are done recording audio, but transcript isn't ready yet
      eventBus.emit(EVENTS.VOICE_STOPPED, { hasTranscript: true }); 
      
      // Send audio to STT Manager
      const sttResult = await transcribeAudio(audioData, mimeType);
      
      if (sttResult.success && sttResult.transcript) {
        onResultCallback(sttResult);
      } else {
        console.error("STT Failed:", sttResult.error);
        eventBus.emit(EVENTS.VOICE_STOPPED, { hasTranscript: false });
      }
    });
  } catch (err) {
    console.error("Failed to start voice recognition:", err);
    eventBus.emit(EVENTS.VOICE_STOPPED, { hasTranscript: false });
  }
}

export function stopListening() {
  if (activeRecorder) {
    activeRecorder.stop();
    activeRecorder = null;
  }
}

