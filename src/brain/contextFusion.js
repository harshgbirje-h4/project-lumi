import { getSystemContext } from '../observation/observationManager.js';
import { getVisionContext } from '../vision/visionManager.js';
import { getMemory } from './actionMemory.js';

/**
 * contextFusion.js
 * 
 * Fuses all context layers (Observation, Vision, Memory) into a Single Source of Truth
 * for the Planner.
 */

export const getFusedContext = async () => {
  // 1. Get OS Truth
  const osContext = await getSystemContext();

  // 2. Get Vision Truth (if enabled/necessary)
  const visionContext = await getVisionContext();

  // 3. Get Short-term Memory
  const memory = getMemory();

  // 4. Combine into a unified state
  return {
    os: osContext,
    vision: visionContext,
    memory: memory,
    timestamp: new Date().toISOString()
  };
};
