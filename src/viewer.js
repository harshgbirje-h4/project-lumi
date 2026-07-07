import { initScene, scene, camera, renderer, clock } from './scene.js';
import { loadVRM } from './modelLoader.js';
import { updateAnimation, setState } from './animationController.js';

export const viewer = {
  async init(container, modelUrl) {
    initScene(container);
    
    try {
      await loadVRM(modelUrl, scene);
      
      const animate = () => {
        requestAnimationFrame(animate);
        const delta = clock.getDelta();
        updateAnimation(delta);
        renderer.render(scene, camera);
      };
      
      animate();
    } catch (e) {
      console.error('Failed to load VRM:', e);
    }
  },

  setState(state) {
    setState(state);
  }
};

window.viewer = viewer; // Expose to window so other non-module scripts could access it if needed