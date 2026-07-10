/**
 * actionQueue.js
 * 
 * Manages the explicit Action Queue.
 * The Planner pushes discrete actions here instead of directly executing.
 */

let queue = [];

export const enqueue = (actions) => {
  if (Array.isArray(actions)) {
    queue.push(...actions);
  } else {
    queue.push(actions);
  }
};

export const dequeue = () => {
  return queue.shift();
};

export const peek = () => {
  return queue.length > 0 ? queue[0] : null;
};

export const clearQueue = () => {
  queue = [];
};

export const hasActions = () => {
  return queue.length > 0;
};
