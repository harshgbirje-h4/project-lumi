/**
 * coordinateResolver.js
 * 
 * Translates semantic elements/bounding boxes into precise X,Y coordinates
 * to guarantee pixel-perfect accuracy for clicks and drags.
 */

export const resolveClickCoordinates = (boundingBox) => {
  if (!boundingBox) return null;
  // Click the center of the bounding box
  return {
    x: Math.round(boundingBox.x + (boundingBox.width / 2)),
    y: Math.round(boundingBox.y + (boundingBox.height / 2))
  };
};
