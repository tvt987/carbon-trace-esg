import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

export interface NorthSeaHighGpuBloomHandle {
  render(): void;
  setSize(width: number, height: number, pixelRatio: number): void;
  dispose(): void;
}

/**
 * Lazy-loaded discrete-GPU HDR bloom pipeline (EffectComposer + UnrealBloomPass + OutputPass).
 * Strictly dynamically imported ONLY on discrete high-GPU tiers; completely bypassed (0 B fetched)
 * on SwiftShader and integrated GPUs (`balanced-swiftshader`).
 */
export function createNorthSeaHighGpuBloom(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  width: number,
  height: number,
  pixelRatio: number
): NorthSeaHighGpuBloomHandle {
  const safeW = Math.max(1, Math.floor(width));
  const safeH = Math.max(1, Math.floor(height));

  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(safeW, safeH);

  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(safeW, safeH),
    0.22,
    0.34,
    0.94
  );
  const outputPass = new OutputPass();

  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(outputPass);

  return {
    render() {
      composer.render();
    },
    setSize(nextW: number, nextH: number, nextDpr: number) {
      const w = Math.max(1, Math.floor(nextW));
      const h = Math.max(1, Math.floor(nextH));
      composer.setPixelRatio(nextDpr);
      composer.setSize(w, h);
      bloomPass.setSize(w, h);
    },
    dispose() {
      bloomPass.dispose();
      outputPass.dispose();
      composer.dispose();
    }
  };
}
