const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const configPath = path.join(app.getPath('userData'), 'lumi-config.json');

const defaultState = {
  bounds: null, // { x, y, width, height }
  scale: 1.0,
  isCollapsed: false
};

let currentState = { ...defaultState };

function loadState() {
  try {
    if (fs.existsSync(configPath)) {
      const data = fs.readFileSync(configPath, 'utf8');
      currentState = { ...defaultState, ...JSON.parse(data) };
    }
  } catch (error) {
    console.error('Failed to load Lumi config:', error);
  }
  return currentState;
}

function saveState(newState) {
  currentState = { ...currentState, ...newState };
  try {
    fs.writeFileSync(configPath, JSON.stringify(currentState, null, 2));
  } catch (error) {
    console.error('Failed to save Lumi config:', error);
  }
}

function getState() {
  return currentState;
}

module.exports = { loadState, saveState, getState };
