/**
 * audioRecorder.js
 * 
 * Records microphone audio and implements basic Voice Activity Detection (VAD).
 * Automatically stops recording after a period of silence and returns base64 audio.
 */

let mediaRecorder = null;
let audioContext = null;
let globalStream = null;

// Initialize the microphone once to avoid 2-second hardware spin-up delays on Windows
export async function initMicrophone() {
  if (!globalStream) {
    globalStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  }
  return globalStream;
}

export async function startRecording(onFinished, onSilenceTick = null) {
  try {
    const stream = await initMicrophone();
    
    // Check supported mime types
    let mimeType = 'audio/webm';
    if (!MediaRecorder.isTypeSupported(mimeType)) {
       mimeType = 'audio/mp4'; // fallback
    }

    mediaRecorder = new MediaRecorder(stream, { mimeType });
    const audioChunks = [];
    
    // VAD Setup
    audioContext = new AudioContext();
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    source.connect(analyser);
    analyser.fftSize = 512;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    let silenceStart = Date.now();
    let isSpeaking = false;
    let isRecording = true;
    
    const checkSilence = () => {
      if (!isRecording) return;

      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
         sum += dataArray[i];
      }
      const average = sum / bufferLength;
      
      // Threshold for speaking
      if (average > 15) {
        isSpeaking = true;
        silenceStart = Date.now();
      } else {
        if (isSpeaking && Date.now() - silenceStart > 800) {
          // 800ms of silence detected, stop recording!
          stopRecordingInternal();
          return;
        }
      }

      if (onSilenceTick) onSilenceTick(average, isSpeaking);
      
      requestAnimationFrame(checkSilence);
    };
    
    mediaRecorder.ondataavailable = e => {
        if (e.data.size > 0) audioChunks.push(e.data);
    };

    const stopRecordingInternal = () => {
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
            isRecording = false;
            mediaRecorder.stop();
        }
    };

    mediaRecorder.onstop = () => {
      isRecording = false;
      const blob = new Blob(audioChunks, { type: mimeType });
      
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = () => {
        const base64data = reader.result.split(',')[1];
        
        // Cleanup AudioContext but DO NOT stop the global microphone stream!
        if (audioContext) audioContext.close();
        
        // Pass base64 data back
        onFinished(base64data, mimeType);
      };
    };
    
    mediaRecorder.start();
    checkSilence();

    return {
        stop: stopRecordingInternal
    };
    
  } catch (err) {
    console.error("Microphone access denied or failed:", err);
    throw err;
  }
}
