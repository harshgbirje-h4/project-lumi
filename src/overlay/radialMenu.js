export function initRadialMenu(characterLayer, radialMenu, chatOverlay) {
  let hoverTimer = null;
  
  characterLayer.addEventListener('mouseenter', () => {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
      if (!characterLayer.classList.contains('collapsed')) {
        radialMenu.classList.remove('hidden');
      }
    }, 500);
  });
  
  characterLayer.addEventListener('mouseleave', () => {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
      radialMenu.classList.add('hidden');
    }, 300);
  });

  radialMenu.addEventListener('mouseenter', () => {
    clearTimeout(hoverTimer);
  });

  radialMenu.addEventListener('mouseleave', () => {
    hoverTimer = setTimeout(() => {
      radialMenu.classList.add('hidden');
    }, 300);
  });

  radialMenu.querySelector('[data-action="chat"]').addEventListener('click', () => {
    chatOverlay.classList.remove('hidden');
    document.getElementById('text-input').focus();
  });
  
  radialMenu.querySelector('[data-action="voice"]').addEventListener('click', () => {
    document.getElementById('mic-btn').click();
  });
  
  radialMenu.querySelector('[data-action="settings"]').addEventListener('click', () => {
    console.log("Settings clicked");
  });
  
  radialMenu.querySelector('[data-action="hide"]').addEventListener('click', () => {
    chatOverlay.classList.add('hidden');
  });
}
