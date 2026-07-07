// renderer.js
// This runs INSIDE the window (the UI side). It's the file you'll vibecode
// the most — safe to experiment here since it can't touch OS-level window
// stuff directly (that's the whole point of preload.js).

import { viewer } from './viewer/viewer.js';
import { initDrag } from './window/dragManager.js';
import { initLayoutManager, toggleCollapse } from './window/layoutManager.js';
import { initRadialMenu } from './overlay/radialMenu.js';
import { eventBus } from './brain/events.js';
import { EVENTS, STATES } from './brain/constants.js';
import { submitText } from './voice/voiceManager.js';
import { getHistory } from './brain/contextBuilder.js';

const lumiContainer = document.getElementById('lumi-container');
const characterLayer = document.getElementById('character-layer');
const chatOverlay = document.getElementById('chat-overlay');
const radialMenu = document.getElementById('radial-menu');
const notepadPopup = document.getElementById('notepad-popup');
const notepadContent = document.getElementById('notepad-content');
const closeNotepadBtn = document.getElementById('close-notepad');
const micBtn = document.getElementById('mic-btn');
const textInput = document.getElementById('text-input');

// Initialize the 3D Viewer
viewer.init(document.getElementById('vrm-container'), './assets/vrm/lumi.vrm').then(() => {
  // Model is loaded, she will remain in her idle stance until you speak to her.
  // Make sure the chat controls are visible so the user can interact!
  chatOverlay.classList.remove('hidden');
});

// Initialize Window Management & UI
initLayoutManager(lumiContainer, characterLayer, chatOverlay);
initRadialMenu(characterLayer, radialMenu, chatOverlay);
const dragManager = initDrag(characterLayer);

// Double-click to collapse/restore
characterLayer.addEventListener('dblclick', () => {
  toggleCollapse(lumiContainer, characterLayer, chatOverlay);
});

// ---- MOUSE TRACKING FOR ANIMATION ----
if (window.lumi && window.lumi.onGlobalMouseMove) {
  window.lumi.onGlobalMouseMove((data) => {
    if (isUIHovered) {
      viewer.setMousePosition(0, 0);
      return;
    }
    const charCenterX = data.winX + (data.winWidth / 2);
    const charCenterY = data.winY + (data.winHeight / 2) - 50; 
    let dx = data.x - charCenterX;
    let dy = data.y - charCenterY;
    let nx = dx / 800;
    let ny = -(dy / 800); 
    nx = Math.max(-1, Math.min(1, nx));
    ny = Math.max(-1, Math.min(1, ny));
    viewer.setMousePosition(nx, ny);
  });
}

characterLayer.addEventListener('mouseenter', () => {
  viewer.setHoverState(true);
});

characterLayer.addEventListener('mouseleave', () => {
  viewer.setHoverState(false);
});

let isUIHovered = false;

document.addEventListener('mousemove', (e) => {
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const isInteractive = el && el.closest('.interactive');
  isUIHovered = !!(el && el.closest('#ui-layer > .interactive'));
  window.lumi.setIgnoreMouseEvents(!isInteractive, { forward: true });
});

document.addEventListener('mouseleave', () => {
  isUIHovered = false;
});

// ---- 2. STATE -> VISUAL SYNC ----
function syncUIState(newState) {
  characterLayer.setAttribute('data-state', newState);
  viewer.setState(newState);
}

eventBus.on(EVENTS.VOICE_STARTED, () => syncUIState(STATES.LISTENING));
eventBus.on(EVENTS.VOICE_STOPPED, (data) => {
  if (!data || !data.hasTranscript) syncUIState(STATES.IDLE);
});
eventBus.on(EVENTS.LLM_STARTED, () => syncUIState(STATES.THINKING));
eventBus.on(EVENTS.SPEECH_STARTED, () => syncUIState(STATES.SPEAKING));
eventBus.on(EVENTS.SPEECH_FINISHED, () => syncUIState(STATES.IDLE));

// ---- 3. BUBBLE HELPER ----
let speechHideTimeout = null;

function showBubble(text) {
  if (speechHideTimeout) {
    clearTimeout(speechHideTimeout);
    speechHideTimeout = null;
  }
  notepadContent.textContent = text;
  notepadPopup.classList.remove('hidden');
  chatOverlay.classList.remove('hidden'); // ensure overlay is visible
}
function hideBubble() {
  notepadPopup.classList.add('hidden');
}

closeNotepadBtn.addEventListener('click', () => {
  hideBubble();
});

// ---- HISTORY MODE ----
const historyBtn = radialMenu.querySelector('[data-action="history"]');
historyBtn.addEventListener('click', () => {
  if (speechHideTimeout) {
    clearTimeout(speechHideTimeout);
    speechHideTimeout = null;
  }
  
  const history = getHistory();
  if (history.length === 0) {
    notepadContent.innerHTML = "<em>No chat history yet!</em>";
  } else {
    notepadContent.innerHTML = history.map(msg => {
      const isUser = msg.role === 'user';
      const color = isUser ? '#aaddff' : '#ffffff';
      const name = isUser ? 'You' : 'Lumi';
      return `<div style="margin-bottom: 8px;"><strong style="color: ${color};">${name}:</strong> ${msg.text}</div>`;
    }).join('');
    
    // Auto scroll to bottom
    setTimeout(() => {
      notepadContent.scrollTop = notepadContent.scrollHeight;
    }, 50);
  }
  
  notepadPopup.classList.remove('hidden');
  radialMenu.classList.add('hidden'); // auto-hide menu after clicking
});

// ---- 4. LUMI BRAIN & EVENT BUS INTEGRATION ----

// The behaviorState logic (listening, thinking, speaking) is now handled 
// centrally in behaviorController.js via the eventBus! 
// Here in renderer, we ONLY care about the chat bubble UI and buttons.

eventBus.on(EVENTS.VOICE_STARTED, () => {
  showBubble('Listening...');
});

eventBus.on(EVENTS.VOICE_STOPPED, (data) => {
  if (!data || !data.hasTranscript) {
    hideBubble();
  }
});

eventBus.on(EVENTS.LLM_STARTED, () => {
  showBubble('Thinking...');
});

eventBus.on(EVENTS.LLM_FINISHED, (response) => {
  showBubble(response.text);
});

eventBus.on(EVENTS.SPEECH_FINISHED, () => {
  // Auto-hide the notepad after a delay so they have time to read and copy-paste it!
  speechHideTimeout = setTimeout(() => {
    hideBubble();
  }, 10000); // 10 seconds
});

// Continuous Mode UI Sync
eventBus.on(EVENTS.CONTINUOUS_MODE_ENABLED, () => {
  micBtn.style.background = '#ff4444'; // Red to indicate live mode
});

eventBus.on(EVENTS.CONTINUOUS_MODE_DISABLED, () => {
  micBtn.style.background = '#333'; // Revert to default
});

// ---- 5. TEXT INPUT FLOW ----
textInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && textInput.value.trim()) {
    const question = textInput.value.trim();
    textInput.value = '';
    submitText(question);
  }
});

// ---- 6. MIC BUTTON FLOW ----
import { toggleVoiceMode } from './voice/voiceManager.js';

micBtn.addEventListener('click', () => {
  toggleVoiceMode();
});
