let currentScale = 1.0;
let isCollapsed = false;

const CHAR_BASE = 320;
const UI_HEIGHT = 100;

export async function initLayoutManager(lumiContainer, charLayer, chatOverlay) {
  const config = await window.lumi.getConfig();
  if (config.scale) {
    currentScale = config.scale;
  }
  if (config.isCollapsed) {
    isCollapsed = config.isCollapsed;
  }

  applyLayout(lumiContainer, charLayer, chatOverlay);

  // Ctrl + Scroll to scale
  charLayer.addEventListener('wheel', (e) => {
    if (e.ctrlKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      currentScale = Math.max(0.5, Math.min(2.5, currentScale + delta));
      
      applyLayout(lumiContainer, charLayer, chatOverlay);
      window.lumi.saveConfig({ scale: currentScale });
    }
  });
}

export function toggleCollapse(lumiContainer, charLayer, chatOverlay) {
  isCollapsed = !isCollapsed;
  applyLayout(lumiContainer, charLayer, chatOverlay);
  window.lumi.saveConfig({ isCollapsed });
}

function applyLayout(lumiContainer, charLayer, chatOverlay) {
  if (isCollapsed) {
    lumiContainer.style.width = '100px';
    lumiContainer.style.height = '100px';
    charLayer.classList.add('collapsed');
    charLayer.style.left = '50%'; // CSS transform will center it
    charLayer.style.width = '100px';
    charLayer.style.height = '100px';
    chatOverlay.classList.add('hidden');
    window.lumi.windowResize(100, 100);
  } else {
    charLayer.classList.remove('collapsed');
    
    const newCharSize = Math.round(CHAR_BASE * currentScale);
    
    // The VRM model is centered in the canvas.
    const centerOffset = newCharSize / 2;
    
    // 22px adds a tiny, clean gap between the tail and her face
    const faceLeftOffset = centerOffset - (22 * currentScale);
    
    const notepadWidth = 240; 
    const tailWidth = 12;
    const gap = 0;
    
    const spaceNeededLeft = (notepadWidth + tailWidth + gap) - faceLeftOffset;
    const charLeft = Math.max(0, Math.round(spaceNeededLeft)); 
    
    const newWidth = charLeft + newCharSize;
    
    // Her 3D feet don't reach the absolute bottom of the WebGL canvas (there is empty transparent space inside).
    // By keeping the window height exactly at newCharSize, the chat box (which sits at the bottom) will overlap that empty space and perfectly touch her feet.
    const newHeight = newCharSize; 
    
    lumiContainer.style.width = `${newWidth}px`;
    lumiContainer.style.height = `${newHeight}px`;
    
    charLayer.style.left = `${charLeft}px`;
    charLayer.style.width = `${newCharSize}px`;
    charLayer.style.height = `${newCharSize}px`;
    
    // Shift left by 20px to perfectly balance the visual weight of the wide white text box versus the small mic button
    chatOverlay.style.left = `${charLeft + centerOffset - 20}px`;
    
    // Position the notepad!
    const notepad = document.getElementById('notepad-popup');
    if (notepad) {
      // Face is roughly 35% downwards from the top of the canvas
      const faceTopOffset = Math.round(newCharSize * 0.35);
      
      const notepadLeft = (charLeft + faceLeftOffset) - notepadWidth - tailWidth - gap;
      
      notepad.style.left = `${Math.max(10, notepadLeft)}px`;
      notepad.style.top = `${faceTopOffset}px`;
    }
    
    window.lumi.windowResize(newWidth, newHeight);
  }
}
