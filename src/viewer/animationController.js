import * as THREE from 'three';
import { currentVrm } from './modelLoader.js';
import { behaviorState } from './behaviorController.js';

let time = 0;
let blinkTimer = 0;
let isBlinking = false;
let nextBlinkTime = 3.0;

let mouseX = 0;
let mouseY = 0;
let isHovered = false;

const currentRotations = {
  head: new THREE.Euler(),
  neck: new THREE.Euler(),
  leftEye: new THREE.Euler(),
  rightEye: new THREE.Euler(),
  spine: new THREE.Euler()
};

export function setMousePosition(x, y) { mouseX = x; mouseY = y; }
export function setHoverState(hover) { isHovered = hover; }

// Helper for deep finger curls
const FingerBones = [
  'leftIndexProximal', 'leftMiddleProximal', 'leftRingProximal', 'leftLittleProximal',
  'leftIndexIntermediate', 'leftMiddleIntermediate', 'leftRingIntermediate', 'leftLittleIntermediate',
  'rightIndexProximal', 'rightMiddleProximal', 'rightRingProximal', 'rightLittleProximal',
  'rightIndexIntermediate', 'rightMiddleIntermediate', 'rightRingIntermediate', 'rightLittleIntermediate'
];

export function updateAnimation(delta) {
  if (!currentVrm) return;
  time += delta;

  // 1. Expressions (Blinking & Mouth)
  if (currentVrm.expressionManager) {
    blinkTimer += delta;
    if (isBlinking) {
      if (blinkTimer > 0.15) {
        currentVrm.expressionManager.setValue('blink', 0);
        isBlinking = false;
        blinkTimer = 0;
        nextBlinkTime = 0.5 + Math.pow(Math.random(), 2) * 6.0;
      } else {
        const weight = Math.sin((blinkTimer / 0.15) * Math.PI);
        currentVrm.expressionManager.setValue('blink', weight);
      }
    } else {
      if (blinkTimer > nextBlinkTime) {
        isBlinking = true;
        blinkTimer = 0;
      }
    }
    
    if (behaviorState.speaking) {
      const talkWeight = (Math.sin(time * 15) * 0.5 + 0.5) * (Math.random() * 0.5 + 0.5);
      currentVrm.expressionManager.setValue('aa', talkWeight);
    } else {
      currentVrm.expressionManager.setValue('aa', 0);
    }
  }

  // 2. Base Pose (Arms & Hands)
  const leftUpperArm = currentVrm.humanoid.getNormalizedBoneNode('leftUpperArm');
  const rightUpperArm = currentVrm.humanoid.getNormalizedBoneNode('rightUpperArm');
  const leftLowerArm = currentVrm.humanoid.getNormalizedBoneNode('leftLowerArm');
  const rightLowerArm = currentVrm.humanoid.getNormalizedBoneNode('rightLowerArm');
  const leftHand = currentVrm.humanoid.getNormalizedBoneNode('leftHand');
  const rightHand = currentVrm.humanoid.getNormalizedBoneNode('rightHand');

  if (leftUpperArm) leftUpperArm.rotation.set(0.1, 0, 1.35);
  if (rightUpperArm) rightUpperArm.rotation.set(0.1, 0, -1.35);
  
  if (leftLowerArm) leftLowerArm.rotation.set(0.1, 0, 0);
  if (rightLowerArm) rightLowerArm.rotation.set(0.1, 0, 0);

  if (leftHand) leftHand.rotation.set(-0.1, 0, -0.1);
  if (rightHand) rightHand.rotation.set(-0.1, 0, 0.1);

  for (const fingerName of FingerBones) {
    const finger = currentVrm.humanoid.getNormalizedBoneNode(fingerName);
    if (finger) {
      // Aggressively curl fingers on both Z and X axes to ensure it's visible on any rig
      finger.rotation.set(-0.5, 0, fingerName.startsWith('left') ? 0.7 : -0.7);
    }
  }
  
  const leftThumb = currentVrm.humanoid.getNormalizedBoneNode('leftThumbProximal');
  const rightThumb = currentVrm.humanoid.getNormalizedBoneNode('rightThumbProximal');
  if (leftThumb) leftThumb.rotation.set(0, 0.3, 0);
  if (rightThumb) rightThumb.rotation.set(0, -0.3, 0);

  // 3. Dynamic Posture Layers (Breathing & Leaning)
  const chest = currentVrm.humanoid.getNormalizedBoneNode('chest');
  const spine = currentVrm.humanoid.getNormalizedBoneNode('spine');
  
  if (chest) {
    const depth = behaviorState.breathingScale;
    const breathScale = 1.0 + Math.sin(time * Math.PI * 0.8) * 0.015 * depth;
    chest.scale.set(breathScale, breathScale, breathScale);
    
    // Base chest rotation + breathing
    chest.rotation.set(Math.sin(time * Math.PI * 0.8) * 0.02 * depth, 0, 0);
  }
  
  if (spine) {
    const targetSpinePitch = behaviorState.leanForward * 0.15;
    currentRotations.spine.x = THREE.MathUtils.lerp(currentRotations.spine.x, targetSpinePitch, 3.0 * delta);
    // Base spine + state leaning
    spine.rotation.set(currentRotations.spine.x, 0, 0);
  }

  // 4. Dynamic Look Layers
  let targetEyeYaw, targetEyePitch, targetHeadYaw, targetHeadPitch;
  if (behaviorState.lookOverride) {
    targetEyeYaw = behaviorState.lookOverride.yaw;
    targetEyePitch = behaviorState.lookOverride.pitch;
    targetHeadYaw = behaviorState.lookOverride.yaw * 0.5;
    targetHeadPitch = behaviorState.lookOverride.pitch * 0.5;
  } else {
    // Mouse tracking so her eyes follow the cursor
    targetEyeYaw = mouseX * 0.2;
    targetEyePitch = mouseY * 0.15;
    targetHeadYaw = mouseX * 0.6;
    targetHeadPitch = mouseY * 0.3;
  }
  const targetHeadRoll = (isHovered ? 0.08 : 0.0) + behaviorState.tiltHead;

  currentRotations.leftEye.x = THREE.MathUtils.lerp(currentRotations.leftEye.x, targetEyePitch, 15.0 * delta);
  currentRotations.leftEye.y = THREE.MathUtils.lerp(currentRotations.leftEye.y, targetEyeYaw, 15.0 * delta);
  
  currentRotations.head.x = THREE.MathUtils.lerp(currentRotations.head.x, targetHeadPitch, 6.0 * delta);
  currentRotations.head.y = THREE.MathUtils.lerp(currentRotations.head.y, targetHeadYaw, 6.0 * delta);
  currentRotations.head.z = THREE.MathUtils.lerp(currentRotations.head.z, targetHeadRoll, 6.0 * delta);

  const head = currentVrm.humanoid.getNormalizedBoneNode('head');
  const neck = currentVrm.humanoid.getNormalizedBoneNode('neck');
  const leftEye = currentVrm.humanoid.getNormalizedBoneNode('leftEye');
  const rightEye = currentVrm.humanoid.getNormalizedBoneNode('rightEye');

  if (leftEye) leftEye.rotation.set(currentRotations.leftEye.x, currentRotations.leftEye.y, 0);
  if (rightEye) rightEye.rotation.set(currentRotations.leftEye.x, currentRotations.leftEye.y, 0);
  
  if (head) head.rotation.set(currentRotations.head.x * 0.6, currentRotations.head.y * 0.6, currentRotations.head.z);
  if (neck) neck.rotation.set(currentRotations.head.x * 0.4, currentRotations.head.y * 0.4, 0);

  currentVrm.update(delta);
}

export function setState(state) {}
