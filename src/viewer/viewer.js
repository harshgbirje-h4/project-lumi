import { initScene, scene, camera, renderer, clock } from './scene.js';
import { loadVRM } from './modelLoader.js';
import { updateAnimation, setState as animSetState, setMousePosition, setHoverState } from './animationController.js';
import { updateBehavior, setLumiState, triggerGreeting } from './behaviorController.js';

export const viewer = {
  async init(container, modelUrl) {
    initScene(container);
    
    try {
      await loadVRM(modelUrl, scene);
      
      const animate = () => {
        requestAnimationFrame(animate);
        const delta = clock.getDelta();
        
        // 1. Update behavior logic (decides what to do)
        updateBehavior(delta);
        
        // 2. Update animation (applies how to do it)
        updateAnimation(delta);
        
        renderer.render(scene, camera);
      };
      
      animate();
    } catch (e) {
      console.error('Failed to load VRM:', e);
    }
  },

  setState(state) {
    setLumiState(state); // Update behavior state
  },

  setMousePosition(x, y) {
    setMousePosition(x, y);
  },

  setHoverState(hover) {
    setHoverState(hover);
  },
  
  triggerGreeting(showBubbleFn, hideBubbleFn) {
    triggerGreeting(showBubbleFn, hideBubbleFn);
  }
};

window.viewer = viewer; // Expose to window so other non-module scripts could access it if needed
