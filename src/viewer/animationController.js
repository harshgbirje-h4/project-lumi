import * as THREE from 'three';
import { currentVrm } from './modelLoader.js';
import { behaviorState } from './behaviorController.js';
import { STATES, EMOTIONS } from '../brain/constants.js';

let globalTime = 0;
let mouseX = 0;
let mouseY = 0;
let isHovered = false;

// Blink State
let blinkTimer = 0;
let nextBlinkTime = 3.0;
let isBlinking = false;

// Speech State
let speechTimer = 0;
let currentViseme = 'aa';
let nextViseme = 'aa';
let visemeBlend = 0;

// Gesture State
let activeGesture = null;
let gestureTimer = 0;

export function setMousePosition(x, y) { mouseX = x; mouseY = y; }
export function setHoverState(hover) { isHovered = hover; }

// ---- HELPER FUNCTIONS ----
function getBone(name) {
  return currentVrm.humanoid.getNormalizedBoneNode(name);
}

function getVisemeForChar(char) {
  const c = char.toLowerCase();
  if ('ae'.includes(c)) return 'aa';
  if ('iy'.includes(c)) return 'ee';
  if ('ou'.includes(c)) return 'ou';
  if ('w'.includes(c)) return 'oh';
  if ('sztdn'.includes(c)) return 'ih';
  return 'relaxed'; // closed/neutral
}

// ---- LAYER 1: BASE POSE & FINGERS ----
function applyBasePose(rotations) {
  rotations.leftUpperArm.set(0.1, 0, 1.35);
  rotations.rightUpperArm.set(0.1, 0, -1.35);
  rotations.leftLowerArm.set(0.1, 0, 0);
  rotations.rightLowerArm.set(0.1, 0, 0);
  rotations.leftHand.set(-0.1, 0, -0.1);
  rotations.rightHand.set(-0.1, 0, 0.1);

  // Relaxed curled fingers
  const curl = -0.5;
  const FingerBones = [
    'leftIndexProximal', 'leftMiddleProximal', 'leftRingProximal', 'leftLittleProximal',
    'leftIndexIntermediate', 'leftMiddleIntermediate', 'leftRingIntermediate', 'leftLittleIntermediate',
    'rightIndexProximal', 'rightMiddleProximal', 'rightRingProximal', 'rightLittleProximal',
    'rightIndexIntermediate', 'rightMiddleIntermediate', 'rightRingIntermediate', 'rightLittleIntermediate'
  ];
  for (const fingerName of FingerBones) {
    const finger = getBone(fingerName);
    if (finger) finger.rotation.set(curl, 0, fingerName.startsWith('left') ? 0.2 : -0.2);
  }
  
  const leftThumb = getBone('leftThumbProximal');
  const rightThumb = getBone('rightThumbProximal');
  if (leftThumb) leftThumb.rotation.set(0, 0.3, 0);
  if (rightThumb) rightThumb.rotation.set(0, -0.3, 0);
}

// ---- LAYER 2: IDLE MICRO-MOVEMENTS ----
function applyIdleLayer(rotations) {
  // Tiny sine waves to keep her feeling alive
  const sway = Math.sin(globalTime * 0.5) * 0.02;
  const shoulderShift = Math.sin(globalTime * 0.3) * 0.05;
  
  rotations.spine.x += sway;
  rotations.spine.y += sway * 0.5;
  
  rotations.leftUpperArm.z += shoulderShift;
  rotations.rightUpperArm.z -= shoulderShift;
}

// ---- LAYER 3: BREATHING ----
function applyBreathingLayer(rotations, chestScale, stateWeights) {
  // Slower breathing when listening/thinking, faster when idle/speaking
  const breathRate = 1.0 + (stateWeights[STATES.LISTENING] * -0.3) + (stateWeights[STATES.THINKING] * -0.2);
  const depth = 0.015;
  const cycle = Math.sin(globalTime * Math.PI * 0.8 * breathRate);
  
  const scale = 1.0 + cycle * depth;
  chestScale.set(scale, scale, scale);
  
  rotations.chest.x += cycle * 0.02; // Chest expansion rotation
}

// ---- LAYER 4: EYES & HEAD TRACKING ----
function applyEyeLayer(rotations, delta) {
  let targetYaw = mouseX * 0.4;
  let targetPitch = mouseY * 0.3;
  
  // Saccades (tiny random eye darts) when thinking
  if (behaviorState.currentState === STATES.THINKING) {
    targetYaw += (Math.random() - 0.5) * 0.2;
    targetPitch += (Math.random() - 0.5) * 0.2;
  }
  
  rotations.leftEye.x = THREE.MathUtils.lerp(rotations.leftEye.x, targetPitch, 10.0 * delta);
  rotations.leftEye.y = THREE.MathUtils.lerp(rotations.leftEye.y, targetYaw, 10.0 * delta);
  rotations.rightEye.x = rotations.leftEye.x;
  rotations.rightEye.y = rotations.leftEye.y;
  
  // Head loosely follows eyes
  rotations.head.x += rotations.leftEye.x * 0.5;
  rotations.head.y += rotations.leftEye.y * 0.5;
  rotations.neck.x += rotations.leftEye.x * 0.3;
  rotations.neck.y += rotations.leftEye.y * 0.3;
}

// ---- LAYER 5: BLINK SCHEDULER ----
function applyBlinkLayer(delta) {
  if (!currentVrm.expressionManager) return;
  blinkTimer += delta;
  
  let blinkWeight = 0;
  
  // Less blinking when listening closely
  const blinkDelayMod = behaviorState.currentState === STATES.LISTENING ? 2.0 : 1.0;
  
  if (isBlinking) {
    if (blinkTimer > 0.15) {
      isBlinking = false;
      blinkTimer = 0;
      nextBlinkTime = (0.5 + Math.pow(Math.random(), 2) * 4.0) * blinkDelayMod;
      // 10% chance of double blink
      if (Math.random() > 0.9) nextBlinkTime = 0.1;
    } else {
      blinkWeight = Math.sin((blinkTimer / 0.15) * Math.PI);
    }
  } else {
    if (blinkTimer > nextBlinkTime) {
      isBlinking = true;
      blinkTimer = 0;
    }
  }
  
  // Apply blink, but also handle Emotion layer eye overrides
  if (behaviorState.currentEmotion === EMOTIONS.HAPPY) {
    currentVrm.expressionManager.setValue('happy', 1.0 - blinkWeight);
    currentVrm.expressionManager.setValue('blink', blinkWeight);
  } else {
    currentVrm.expressionManager.setValue('happy', 0);
    currentVrm.expressionManager.setValue('blink', blinkWeight);
  }
}

// ---- LAYER 6: TEXT-DRIVEN SPEECH ----
function applySpeechLayer(delta) {
  if (!currentVrm.expressionManager) return;
  
  const allVisemes = ['aa', 'ih', 'ou', 'ee', 'oh'];
  // Reset all
  for (const v of allVisemes) currentVrm.expressionManager.setValue(v, 0);
  
  if (behaviorState.stateWeights[STATES.SPEAKING] > 0.1 && behaviorState.speechText) {
    speechTimer += delta;
    
    // Calculate progress through the sentence based on estimated duration
    const progress = Math.min(1.0, speechTimer / behaviorState.speechDuration);
    const textLen = behaviorState.speechText.length;
    
    if (progress < 1.0) {
      // Find current character being spoken
      const charIndex = Math.floor(progress * textLen);
      const char = behaviorState.speechText[charIndex] || ' ';
      
      const targetViseme = getVisemeForChar(char);
      
      if (targetViseme !== nextViseme) {
        currentViseme = nextViseme;
        nextViseme = targetViseme;
        visemeBlend = 0;
      }
      
      visemeBlend += delta * 15.0; // Fast blend between mouth shapes
      if (visemeBlend > 1.0) visemeBlend = 1.0;
      
      // Apply blended visemes
      const overallWeight = behaviorState.stateWeights[STATES.SPEAKING];
      if (currentViseme !== 'relaxed') {
        currentVrm.expressionManager.setValue(currentViseme, (1.0 - visemeBlend) * overallWeight);
      }
      if (nextViseme !== 'relaxed') {
        currentVrm.expressionManager.setValue(nextViseme, visemeBlend * overallWeight);
      }
    } else {
      // Finished speaking this block
      speechTimer = 0;
    }
  } else {
    speechTimer = 0;
  }
}

// ---- LAYER 7: GESTURE LIBRARY ----
function applyGestureLayer(rotations, delta) {
  const speakingWeight = behaviorState.stateWeights[STATES.SPEAKING];
  if (speakingWeight < 0.1) {
    activeGesture = null;
    return; // Fast exit
  }
  
  gestureTimer += delta;
  
  // Pick a random gesture every 3 seconds while speaking
  if (!activeGesture || gestureTimer > 3.0) {
    const gestures = ['explain', 'point', 'shrug', 'welcome'];
    activeGesture = gestures[Math.floor(Math.random() * gestures.length)];
    gestureTimer = 0;
  }
  
  const progress = Math.sin((gestureTimer / 3.0) * Math.PI); // 0 to 1 to 0 smooth curve
  const intensity = progress * speakingWeight * 0.5; // Scaled by speaking state
  
  if (activeGesture === 'explain') {
    rotations.leftUpperArm.z -= 0.3 * intensity;
    rotations.leftLowerArm.z += 0.5 * intensity;
    rotations.rightUpperArm.z += 0.3 * intensity;
    rotations.rightLowerArm.z -= 0.5 * intensity;
  } else if (activeGesture === 'point') {
    rotations.rightUpperArm.x -= 0.8 * intensity; // Raise arm forward
    rotations.rightLowerArm.x -= 0.2 * intensity;
  } else if (activeGesture === 'shrug') {
    rotations.leftUpperArm.z -= 0.4 * intensity;
    rotations.rightUpperArm.z += 0.4 * intensity;
    rotations.leftLowerArm.y -= 0.5 * intensity;
    rotations.rightLowerArm.y += 0.5 * intensity;
    rotations.head.z += 0.1 * intensity;
  } else if (activeGesture === 'welcome') {
    rotations.leftUpperArm.z -= 0.6 * intensity;
    rotations.rightUpperArm.z += 0.6 * intensity;
    rotations.leftLowerArm.z -= 0.3 * intensity;
    rotations.rightLowerArm.z += 0.3 * intensity;
  }
}

// ---- LAYER 8: EMOTION LAYER ----
function applyEmotionLayer(rotations) {
  if (!currentVrm.expressionManager) return;
  
  // We handle happy/blink in the Blink Layer to avoid conflicts
  const isNeutral = behaviorState.currentEmotion === EMOTIONS.NEUTRAL;
  const isThinking = behaviorState.currentState === STATES.THINKING;
  
  if (isThinking) {
    rotations.head.x -= 0.1; // Look up slightly
    rotations.head.y += 0.2;
    rotations.neck.x -= 0.05;
  }
  
  if (behaviorState.currentEmotion === EMOTIONS.CONFUSED) {
    rotations.head.z += 0.15; // Head tilt
  }
}

// ---- LAYER 9: BEHAVIOR & TRANSITION LAYER ----
function applyBehaviorLayer(rotations) {
  // LISTENING: Lean forward, focus
  const listenW = behaviorState.stateWeights[STATES.LISTENING];
  rotations.spine.x += 0.15 * listenW;
  rotations.head.x -= 0.1 * listenW; // Keep eyes level while leaning
  
  // THINKING: Lean back, look up
  const thinkW = behaviorState.stateWeights[STATES.THINKING];
  rotations.spine.x -= 0.05 * thinkW;
  
  // SPEAKING ANTICIPATION: (Pre-speech inhale, head raise)
  // We use the speaking weight ramping up (0.1 to 0.9) to detect anticipation
  const speakW = behaviorState.stateWeights[STATES.SPEAKING];
  if (speakW > 0 && speakW < 1.0) {
    rotations.chest.x += 0.05 * speakW; // Inhale
    rotations.head.x -= 0.05 * speakW;  // Raise head
  }
}

// ---- MAIN UPDATE LOOP ----
export function updateAnimation(delta) {
  if (!currentVrm) return;
  globalTime += delta;

  // Initialize fresh additive rotations for this frame
  const rotations = {
    chest: new THREE.Euler(),
    spine: new THREE.Euler(),
    neck: new THREE.Euler(),
    head: new THREE.Euler(),
    leftEye: new THREE.Euler(),
    rightEye: new THREE.Euler(),
    leftUpperArm: new THREE.Euler(),
    rightUpperArm: new THREE.Euler(),
    leftLowerArm: new THREE.Euler(),
    rightLowerArm: new THREE.Euler(),
    leftHand: new THREE.Euler(),
    rightHand: new THREE.Euler()
  };
  
  const chestScale = new THREE.Vector3(1, 1, 1);

  // Apply all layers sequentially (Additive Architecture)
  applyBasePose(rotations);
  applyIdleLayer(rotations);
  applyBreathingLayer(rotations, chestScale, behaviorState.stateWeights);
  applyEyeLayer(rotations, delta);
  applyBlinkLayer(delta);
  applySpeechLayer(delta);
  applyGestureLayer(rotations, delta);
  applyEmotionLayer(rotations);
  applyBehaviorLayer(rotations);

  // Apply final transforms to bones
  for (const [boneName, euler] of Object.entries(rotations)) {
    const bone = getBone(boneName);
    if (bone) bone.rotation.copy(euler);
  }
  
  const chestBone = getBone('chest');
  if (chestBone) chestBone.scale.copy(chestScale);

  currentVrm.update(delta);
}

export function setState(state) {
  // Deprecated: State is now managed by behaviorController
}
