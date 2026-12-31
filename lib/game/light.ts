// Trời, nắng và phản chiếu. Ba bộ ánh sáng: sáng thu, chiều muộn, tối có đèn đường.
import * as THREE from "three";
import { mood } from "./materials";
import { skyTexture, type Hour } from "./textures";

type Look = { sun: [number, number, number]; color: string; power: number; sky: string; ground: string; fill: number; env: number; back: number; fog: string; exposure: number; lamps: number; leaf: number };
const LOOKS: Record<Hour, Look> = {
  sang: { sun: [0.52, 0.62, 0.58], color: "#ffe3ba", power: 3.5, sky: "#cfe0ee", ground: "#8d7f68", fill: 0.75, env: 0.5, back: 1.05, fog: "#cbd6da", exposure: 0.92, lamps: 0, leaf: 1 },
  chieu: { sun: [-0.8, 0.34, 0.42], color: "#ffb063", power: 3.7, sky: "#c3bfda", ground: "#94715a", fill: 0.7, env: 0.5, back: 1, fog: "#e2bd9c", exposure: 0.95, lamps: 0.5, leaf: 1.2 },
  toi: { sun: [0.4, 0.75, -0.45], color: "#9db7ee", power: 0.55, sky: "#6e83b8", ground: "#3a3438", fill: 0.62, env: 0.55, back: 1, fog: "#262d42", exposure: 1.12, lamps: 1, leaf: 0.12 },
};
const NEAR = 4; // số đèn thật quanh người chơi khi trời tối

export function makeLight(renderer: THREE.WebGLRenderer, scene: THREE.Scene, shadowSize: number) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const fog = new THREE.Fog("#cbd6da", 55, 330), fill = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight();
  scene.fog = fog; scene.add(fill);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.045;
  sun.shadow.radius = 2.2;
  scene.add(sun, sun.target);

  const SUN = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const skies: Partial<Record<Hour, { sky: THREE.Texture; env: THREE.WebGLRenderTarget }>> = {};
  const bulbs = Array.from({ length: NEAR }, () => { const p = new THREE.PointLight("#ffcf8f", 0, 15, 1.6); p.visible = false; scene.add(p); return p; });
  let hour: Hour = "sang", extent = 0;

  const set = (h: Hour) => {
    hour = h; const l = LOOKS[h];
    if (!skies[h]) { const sky = skyTexture(h), gen = new THREE.PMREMGenerator(renderer); skies[h] = { sky, env: gen.fromEquirectangular(sky) }; gen.dispose(); }
    scene.background = skies[h].sky; scene.backgroundIntensity = l.back; scene.environment = skies[h].env.texture; scene.environmentIntensity = l.env;
    renderer.toneMappingExposure = l.exposure; fog.color.set(l.fog);
    fill.color.set(l.sky); fill.groundColor.set(l.ground); fill.intensity = l.fill;
    sun.color.set(l.color); sun.intensity = l.power;
    SUN.set(...l.sun).normalize(); right.crossVectors(UP, SUN).normalize(); up.crossVectors(SUN, right);
    mood.lamps.value = l.lamps; mood.leaf.value = l.leaf;
    for (const b of bulbs) b.visible = h === "toi";
  };
  set("sang");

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
  // Trời tối: đưa mấy đèn thật tới các cột đèn gần nhất, sáng dần khi tới gần nên không thấy bật tắt
  const glow = (x: number, z: number, lamps: { x: number; y: number; h: number; power: number }[]) => {
    if (hour !== "toi") return;
    const list = lamps.map((l) => ({ l, d: Math.hypot(l.x - x, l.y + z) })).sort((a, b) => a.d - b.d), edge = Math.min(34, list[NEAR]?.d ?? 34);
    bulbs.forEach((b, i) => { const q = list[i]; if (!q) return; b.position.set(q.l.x, q.l.h, -q.l.y); b.intensity = q.l.power * Math.min(1, Math.max(0, (edge - q.d) / 4)); });
  };
  return { sun, fog, follow, set, glow, dispose: () => { for (const s of Object.values(skies)) { s.sky.dispose(); s.env.dispose(); } sun.shadow.map?.dispose(); } };
}
