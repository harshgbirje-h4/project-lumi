/**
 * mouse.js
 * 
 * Automation Layer for Mouse Simulation.
 * Delegates to the Main Process IPC via nut-js.
 */

export const moveMouse = async (x, y) => {
  return await window.lumi.automation.mouse.move(x, y);
};

export const clickMouse = async (x, y, button = 'left') => {
  return await window.lumi.automation.mouse.click(x, y, button);
};

export const rightClickMouse = async (x, y) => {
  return await window.lumi.automation.mouse.rightClick(x, y);
};

export const doubleClickMouse = async (x, y) => {
  return await window.lumi.automation.mouse.doubleClick(x, y);
};

export const scrollMouse = async (direction = 'down', amount = 3) => {
  return await window.lumi.automation.mouse.scroll(direction, amount);
};

export const getMousePosition = async () => {
  return await window.lumi.automation.mouse.getPosition();
};

export const dragMouse = async (fromX, fromY, toX, toY) => {
  return await window.lumi.automation.mouse.drag(fromX, fromY, toX, toY);
};
