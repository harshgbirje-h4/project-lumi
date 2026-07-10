/**
 * humanMouse.js
 * 
 * Replaces instant teleportation with human-like cursor behavior.
 * Uses nut.js under the hood but injects ease-in/out, Bezier curves, and micro-jitters.
 */

// Helper: wait for ms
const wait = (ms) => new Promise(r => setTimeout(r, ms));

// Helper: ease in out quad
const easeInOutQuad = t => t < .5 ? 2 * t * t : -1 + (4 - 2 * t) * t;

export const moveMouseHumanLike = async (targetX, targetY) => {
  try {
    if (!window.lumi?.automation?.mouse) {
      console.warn('[HumanMouse] Mouse API not available');
      return false;
    }

    const mouse = window.lumi.automation.mouse;
    const startPos = await mouse.getPosition();
    
    const steps = 30;
    const duration = 500; // ms
    const stepTime = duration / steps;

    // Simple linear interpolation with easing for now. 
    // Future: implement true Bezier curve math here.
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const easedT = easeInOutQuad(t);
      
      const currentX = startPos.x + (targetX - startPos.x) * easedT;
      const currentY = startPos.y + (targetY - startPos.y) * easedT;
      
      // Add micro-jitter (between -1 and 1 px)
      const jitterX = (Math.random() * 2) - 1;
      const jitterY = (Math.random() * 2) - 1;

      await mouse.move(Math.round(currentX + jitterX), Math.round(currentY + jitterY));
      await wait(stepTime);
    }

    // Ensure final position is exact
    await mouse.move(targetX, targetY);
    
    // Hover pause before clicking
    await wait(150 + Math.random() * 100); 

    return true;
  } catch (err) {
    console.error('[HumanMouse] Move failed', err);
    return false;
  }
};

export const clickElement = async (x, y, button = 'left') => {
  await moveMouseHumanLike(x, y);
  
  if (button === 'right') {
    await window.lumi.automation.mouse.rightClick(x, y);
  } else if (button === 'double') {
    await window.lumi.automation.mouse.doubleClick(x, y);
  } else {
    await window.lumi.automation.mouse.click(x, y, 'left');
  }
  return true;
};

export const dragElementHumanLike = async (fromX, fromY, toX, toY) => {
  try {
    const mouse = window.lumi.automation.mouse;
    await moveMouseHumanLike(fromX, fromY);
    await wait(200);
    // use basic drag but with smooth movement
    await mouse.drag(fromX, fromY, toX, toY);
    return true;
  } catch (err) {
    console.error('[HumanMouse] Drag failed', err);
    return false;
  }
};
