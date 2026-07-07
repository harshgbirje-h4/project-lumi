import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin } from '@pixiv/three-vrm';

export let currentVrm = undefined;

export function loadVRM(url, scene) {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    
    loader.register((parser) => {
      return new VRMLoaderPlugin(parser);
    });
    
    loader.load(
      url,
      (gltf) => {
        const vrm = gltf.userData.vrm;
        scene.add(vrm.scene);
        currentVrm = vrm;
        
        vrm.scene.rotation.y = Math.PI; // Face the camera
        vrm.scene.position.set(0, 0, 0); 
        
        // Disable frustum culling for VRM specifically
        vrm.scene.traverse((obj) => {
          obj.frustumCulled = false;
        });

        // Set natural relaxed A-pose instead of T-pose
        const leftUpperArm = vrm.humanoid.getNormalizedBoneNode('leftUpperArm');
        const rightUpperArm = vrm.humanoid.getNormalizedBoneNode('rightUpperArm');
        if (leftUpperArm) leftUpperArm.rotation.z = 1.2; // Move arms down
        if (rightUpperArm) rightUpperArm.rotation.z = -1.2;

        resolve(vrm);
      },
      (progress) => {},
      (error) => reject(error)
    );
  });
}
