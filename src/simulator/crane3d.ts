import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { simulatorStore } from '../store/simulatorStore';
import type { CameraPreset } from '../types/simulator';

export interface Crane3DBridge {
  THREE: typeof THREE;
  attachOrbitControls: (camera: THREE.PerspectiveCamera, domElement: HTMLElement) => OrbitControls;
  loadGltfCraneModel: (url: string, targetGroup: THREE.Group) => Promise<boolean>;
  applyCameraPreset: (controls: OrbitControls, camera: THREE.PerspectiveCamera, preset: CameraPreset) => void;
}

const gltfLoader = new GLTFLoader();

/**
 * Attaches Three.js OrbitControls with marine-deck camera damping and limits.
 */
export function attachOrbitControls(
  camera: THREE.PerspectiveCamera,
  domElement: HTMLElement
): OrbitControls {
  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = true;
  controls.screenSpacePanning = false;
  controls.minDistance = 8;
  controls.maxDistance = 85;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.set(0, 8, 0);
  controls.update();
  return controls;
}

/**
 * Applies named camera viewpoints cleanly through OrbitControls.
 */
export function applyCameraPreset(
  controls: OrbitControls,
  camera: THREE.PerspectiveCamera,
  preset: CameraPreset
): void {
  simulatorStore.getState().patchCrane({ cameraPreset: preset });
  if (preset === 'top') {
    camera.position.set(0, 56, 0.1);
    controls.target.set(0, 4, 0);
  } else if (preset === 'cabin') {
    camera.position.set(4.5, 13.5, 5.5);
    controls.target.set(16, 10, 0);
  } else {
    camera.position.set(28, 22, 34);
    controls.target.set(0, 8, 0);
  }
  controls.update();
}

/**
 * Optional GLTF/GLB crane mesh loader using Three.js GLTFLoader.
 * Falls back gracefully to the procedural NMF DKII 3D assembly if no .glb file is provided.
 */
export async function loadGltfCraneModel(
  url: string,
  targetGroup: THREE.Group
): Promise<boolean> {
  simulatorStore.getState().setGltfStatus('loading');
  try {
    const gltf = await gltfLoader.loadAsync(url);
    gltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    targetGroup.add(gltf.scene);
    simulatorStore.getState().setGltfStatus('loaded');
    return true;
  } catch {
    simulatorStore.getState().setGltfStatus('fallback');
    return false;
  }
}

/**
 * Registers modern Three.js ESM bundle + OrbitControls + GLTFLoader bridge.
 */
export function initModernThreeBridge(): Crane3DBridge {
  // Expose modern Three.js so legacy procedural crane geometry uses the bundled ESM Three.js
  // without relying on an external CDN script.
  window.THREE = THREE;
  return {
    THREE,
    attachOrbitControls,
    loadGltfCraneModel,
    applyCameraPreset,
  };
}
