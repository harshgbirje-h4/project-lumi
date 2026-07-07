export function initDrag(element) {
  let isDragging = false;
  let hasDragged = false;
  let lastX = 0;
  let lastY = 0;

  element.addEventListener('mousedown', (e) => {
    // Only left click
    if (e.button !== 0) return;
    
    isDragging = true;
    hasDragged = false;
    lastX = e.screenX;
    lastY = e.screenY;
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    
    const dx = e.screenX - lastX;
    const dy = e.screenY - lastY;
    
    if (dx !== 0 || dy !== 0) {
      hasDragged = true;
      window.lumi.windowDrag(dx, dy);
      lastX = e.screenX;
      lastY = e.screenY;
    }
  });

  window.addEventListener('mouseup', () => {
    isDragging = false;
  });
  
  return {
    wasDragged() { return hasDragged; }
  };
}
