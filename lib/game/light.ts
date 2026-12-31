// Trời, nắng và phản chiếu: chiều thu Bắc Kinh, nắng xiên vàng nhẹ
import * as THREE from "three";
import { skyTexture } from "./textures";

const SUN = new THREE.Vector3(0.52, 0.62, 0.58).normalize(); // từ đông nam

export function makeLight(renderer: THREE.WebGLRenderer, scene: THREE.Scene, shadowSize: number) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const sky = skyTexture();
  scene.background = sky;
  scene.backgroundIntensity = 1.05;
  const fog = new THREE.Fog("#cbd6da", 55, 330);
  scene.fog = fog;
  const pmrem = new THREE.PMREMGenerator(renderer), env = pmrem.fromEquirectangular(sky);
  pmrem.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight("#cfe0ee", "#8d7f68", 0.75));
  const sun = new THREE.DirectionalLight("#ffe3ba", 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.045;
  sun.shadow.radius = 2.2;
  scene.add(sun, sun.target);
  let extent = 0;
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN).normalize(), up = new THREE.Vector3().crossVectors(SUN, right);
  // Khung bóng đổ đi theo người chơi, nhảy từng điểm ảnh để bóng không rung
  const follow = (at: THREE.Vector3, size: number) => {
    if (Math.abs(size - extent) > 0.5) {
      extent = size;
      Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 260 });
      sun.shadow.camera.updateProjectionMatrix();
    }
    const px = (2 * extent) / sun.shadow.mapSize.x, a = Math.round(at.dot(right) / px) * px, b = Math.round(at.dot(up) / px) * px, c = at.dot(SUN);
    sun.target.position.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(SUN, c);
    sun.position.copy(sun.target.position).addScaledVector(SUN, 130);
  };
  return { sun, fog, follow, dispose: () => { sky.dispose(); env.dispose(); sun.shadow.map?.dispose(); } };
}
