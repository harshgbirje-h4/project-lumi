/**
 * capabilityRegistry.js
 * 
 * Source of truth for Lumi's supported capabilities.
 * The Planner must check this registry before generating actions to avoid hallucination.
 */

export const Capabilities = {
  OPEN_APP: 'OPEN_APP',
  CLOSE_APP: 'CLOSE_APP',
  OPEN_BROWSER: 'OPEN_BROWSER',
  OPEN_WEBSITE: 'OPEN_WEBSITE',
  OPEN_URL: 'OPEN_URL',
  TYPE_TEXT: 'TYPE_TEXT',
  PASTE_TEXT: 'PASTE_TEXT',
  WRITE_EMAIL: 'WRITE_EMAIL',
  WRITE_CODE: 'WRITE_CODE',
  MOUSE_CLICK: 'MOUSE_CLICK',
  MOUSE_RIGHT_CLICK: 'MOUSE_RIGHT_CLICK',
  MOUSE_DOUBLE_CLICK: 'MOUSE_DOUBLE_CLICK',
  MOUSE_MOVE: 'MOUSE_MOVE',
  MOUSE_SCROLL: 'MOUSE_SCROLL',
  MOUSE_DRAG: 'MOUSE_DRAG',
  CLICK: 'CLICK',
  DOUBLE_CLICK: 'DOUBLE_CLICK',
  RIGHT_CLICK: 'RIGHT_CLICK',
  CLICK_ELEMENT: 'CLICK_ELEMENT',
  DRAG_DROP: 'DRAG_DROP',
  SCROLL: 'SCROLL',
  SHORTCUT: 'SHORTCUT',
  KEY_SHORTCUT: 'KEY_SHORTCUT',
  PRESS_KEY: 'PRESS_KEY',
  OCR: 'OCR',
  READ_SCREEN: 'READ_SCREEN',
  READ_CLIPBOARD: 'READ_CLIPBOARD',
  READ_SELECTION: 'READ_SELECTION',
  COPY_TEXT: 'COPY_TEXT',
  SEARCH_WEB: 'SEARCH_WEB',
  SEARCH_GOOGLE: 'SEARCH_GOOGLE',
  SEARCH_YOUTUBE: 'SEARCH_YOUTUBE',
  OPEN_FILE: 'OPEN_FILE',
  SAVE_FILE: 'SAVE_FILE',
  WAIT_WINDOW: 'WAIT_WINDOW',
  WAIT_READY: 'WAIT_READY',
  VERIFY_URL: 'VERIFY_URL',
  GENERATE_PROMPT: 'GENERATE_PROMPT',
  CLOSE_TAB: 'CLOSE_TAB'
};

/**
 * Checks if a capability is supported by the agent.
 * @param {string} capability 
 * @returns {boolean}
 */
export const hasCapability = (capability) => {
  return !!Capabilities[capability];
};

/**
 * Returns a list of all supported capabilities for context injection.
 * @returns {string[]}
 */
export const getSupportedCapabilities = () => {
  return Object.values(Capabilities);
};
