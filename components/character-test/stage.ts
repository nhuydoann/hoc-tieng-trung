// BẢN THỬ: sân khấu 3D để soi model và chuyển động. Không dùng model của game, chỉ đọc file trong public/character-test.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import now from "../../public/character-test/clips.json";
import next from "../../public/character-test/ti-le-moi/clips.json";

export type Clip = keyof typeof now;
export type Shape = "now" | "new"; // tỉ lệ hiện tại hoặc tỉ lệ theo bảng số đo
const files = { now: { url: "/character-test/super-chibi-test.glb", clips: now }, new: { url: "/character-test/ti-le-moi/super-chibi-test.glb", clips: next } };
export type Outfit = { name: string; gender: "f" | "m"; top: string; bottom: string; shoes: string; topColor: string; bottomColor: string; shoesColor: string };
export type Hair = { name: string; back: string; bangs: string };
export const outfits: Outfit[] = [
  { name: "Áo phông, short jeans", gender: "f", top: "f_top_tshirt", bottom: "f_bottom_denim", shoes: "f_shoes_sneaker", topColor: "#F6ADC6", bottomColor: "#7d9bc6", shoesColor: "#fbfaf7" },
  { name: "Cardigan, váy xếp ly", gender: "f", top: "f_top_cardigan", bottom: "f_bottom_pleated", shoes: "f_shoes_loafer", topColor: "#9CCBF2", bottomColor: "#4b5270", shoesColor: "#5b4038" },
  { name: "Hoodie, váy xếp ly", gender: "f", top: "top_hoodie", bottom: "f_bottom_pleated", shoes: "f_shoes_sneaker", topColor: "#C7B3F0", bottomColor: "#6b5a7a", shoesColor: "#fbfaf7" },
  { name: "Nam: áo ba lỗ, short", gender: "m", top: "m_top_tank", bottom: "m_bottom_shorts", shoes: "f_shoes_sneaker", topColor: "#A8DCAA", bottomColor: "#3d4552", shoesColor: "#fbfaf7" },
  { name: "Nam: hoodie, quần dài", gender: "m", top: "top_hoodie", bottom: "m_bottom_trousers", shoes: "m_shoes_campus", topColor: "#FFD66B", bottomColor: "#3a414e", shoesColor: "#cfd8e3" },
  { name: "Nam: cardigan, cà vạt", gender: "m", top: "m_top_cardigan", bottom: "m_bottom_trousers", shoes: "m_shoes_campus", topColor: "#7f93b8", bottomColor: "#3a414e", shoesColor: "#cfd8e3" },
];
export const hairs: Hair[] = [
  { name: "Ngang vai", back: "f_back_medium", bangs: "f_bangs_air" }, { name: "Dài", back: "f_back_long", bangs: "f_bangs_middle" }, { name: "Đuôi ngựa", back: "f_back_ponytail", bangs: "f_bangs_air" },
  { name: "Ngắn nữ", back: "f_back_short", bangs: "f_bangs_air" }, { name: "Ngắn nam", back: "m_back_short", bangs: "m_bangs_natural" }, { name: "Nam xoăn", back: "m_back_wavy", bangs: "m_bangs_middle" },
];
export const views = { front: [0, 0.12], quarter: [Math.PI / 4, 0.16], side: [Math.PI / 2, 0.1], back: [Math.PI, 0.12] } as const;
export type View = keyof typeof views | "face" | "feet";
export type Stage = Awaited<ReturnType<typeof createStage>>;

export async function createStage(host: HTMLElement, shape: Shape, onTime: (t: number, long: number) => void, onEnd: () => void) {
  const { url, clips } = files[shape], gltf = await new GLTFLoader().loadAsync(url);
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setPixelRatio(Math.min(2, devicePixelRatio)); host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#eef1f4"); scene.fog = new THREE.Fog("#eef1f4", 6, 14);
  const sun = new THREE.DirectionalLight("#fff6ea", 2.1), rim = new THREE.DirectionalLight("#dfe9ff", 0.7); sun.position.set(1.8, 3.4, 2.6); rim.position.set(-2, 2, -3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = 0.012; Object.assign(sun.shadow.camera, { left: -1.4, right: 1.4, top: 1.9, bottom: -1.2, near: 0.5, far: 8 });
  scene.add(new THREE.HemisphereLight("#ffffff", "#d9cfc8", 1.7), sun, rim);

  // Nền có vạch mỗi 25 cm, trôi đúng bằng tốc độ bước chân: chân trụ phải đứng yên so với vạch
  const sheet = document.createElement("canvas"); sheet.width = sheet.height = 256; const g = sheet.getContext("2d")!; g.fillStyle = "#dfe3e8"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#cfd5dc"; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); g.fillStyle = "#aeb8c4"; g.fillRect(0, 0, 256, 3); g.fillRect(0, 128, 256, 2);
  const tiles = new THREE.CanvasTexture(sheet); tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(40, 40); tiles.colorSpace = THREE.SRGBColorSpace; tiles.anisotropy = 8;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ map: tiles, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const model = gltf.scene, parts = new Map<string, THREE.Object3D>(), paint = new Map<string, THREE.MeshStandardMaterial>(); scene.add(model);
  model.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh)) return;
    o.frustumCulled = false; o.castShadow = o.receiveShadow = true; const m = o.material as THREE.MeshStandardMaterial; paint.set(m.name, m);
    const owner = o.parent && /^(skin_|face_|top_|f_|m_|bag)/.test(o.parent.name) ? o.parent : o; parts.set(owner.name, owner); // mảnh nhiều vật liệu được tách thành nhóm
  });
  const bones = new THREE.SkeletonHelper(model); bones.visible = false; (bones.material as THREE.LineBasicMaterial).depthTest = false; (bones.material as THREE.LineBasicMaterial).linewidth = 2; bones.renderOrder = 5; scene.add(bones);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 40), orbit = new OrbitControls(camera, renderer.domElement); orbit.enableDamping = true; orbit.dampingFactor = 0.12; orbit.minDistance = 0.7; orbit.maxDistance = 8; orbit.maxPolarAngle = Math.PI / 2 + 0.05; orbit.autoRotateSpeed = 3;
  const mixer = new THREE.AnimationMixer(model), actions = new Map(gltf.animations.map((c) => [c.name, mixer.clipAction(c)]));
  let clip: Clip = "Idle", time = 0, rate = 1, playing = true, loop = true, ground = 0, last = 0, stopped = false, goal: { at: THREE.Vector3; target: THREE.Vector3 } | null = null;

  function pose() { const a = actions.get(clip)!; a.time = Math.min(time, clips[clip].seconds - 1e-4); mixer.update(0); }
  function choose(c: Clip) { mixer.stopAllAction(); clip = c; time = 0; const a = actions.get(c)!; a.reset(); a.play(); pose(); onTime(0, clips[c].seconds); }
  function look(v: View, jump = false) {
    const target = new THREE.Vector3(0, v === "face" ? (shape === "new" ? 1.2 : 1.05) : v === "feet" ? 0.14 : 0.72, 0), fit = Math.max(1, 0.95 / camera.aspect), far = (v === "face" ? (shape === "new" ? 1.5 : 2) : v === "feet" ? 1.35 : 4.9) * fit, [yaw, up] = v === "face" ? [0.35, 0.05] : v === "feet" ? [Math.PI / 2.4, 0.12] : views[v];
    const at = new THREE.Vector3(Math.sin(yaw) * Math.cos(up), Math.sin(up), Math.cos(yaw) * Math.cos(up)).multiplyScalar(far).add(target); if (jump) { camera.position.copy(at); orbit.target.copy(target); orbit.update(); } else goal = { at, target };
  }
  function zoom(k: number) { goal = { target: orbit.target.clone(), at: camera.position.clone().sub(orbit.target).multiplyScalar(k).clampLength(orbit.minDistance, orbit.maxDistance).add(orbit.target) }; }
  function wear(o: Outfit, h: Hair, skin: string, hair: string) {
    const long = /hoodie|cardigan/.test(o.top), on = new Set(["skin_head", "skin_hand", `face_${o.gender}`, o.top, o.bottom, o.shoes, h.back, h.bangs]);
    if (!long) on.add("skin_arm"); if (/tank/.test(o.top)) on.add("skin_torso"); if (!/trousers/.test(o.bottom)) on.add(/pleated/.test(o.bottom) && parts.has("skin_calf_skirt") ? "skin_calf_skirt" : "skin_calf"); // váy là khối kín nên không cần da đùi bên trong
    parts.forEach((p, n) => { p.visible = on.has(n); }); for (const [n, c] of [["skin", skin], ["hair", hair], ["top", o.topColor], ["bottom", o.bottomColor], ["shoes", o.shoesColor]]) paint.get(n)?.color.set(c);
  }
  const wires = (on: boolean) => paint.forEach((m) => { m.wireframe = on; });

  orbit.addEventListener("start", () => { goal = null; });
  let aside = 0; // bề ngang bảng trang phục đang che, để dời nhân vật sang phần còn trống
  const resize = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h); camera.aspect = w / h; if (aside) camera.setViewOffset(w, h, -aside / 2, 0, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); }; const watch = new ResizeObserver(resize); watch.observe(host); resize(); look("quarter", true); wear(outfits[0], hairs[0], "#FFD9C2", "#5B3A33"); choose("Idle");
  function advance(dt: number) {
    if (playing) {
      const long = clips[clip].seconds, d = dt * rate; time += d; ground += d * clips[clip].speed;
      if (time >= long) { if (loop) time %= long; else { time = long; playing = false; onEnd(); } } pose(); onTime(time, long);
    }
    tiles.offset.y = (ground / 0.5) % 1; // tấm vạch 0,5 m lặp lại
  }
  renderer.setAnimationLoop((ms) => {
    const dt = Math.min(0.1, (ms - last) / 1000); last = ms; if (stopped) return; advance(dt);
    if (goal) { const k = 1 - Math.exp(-9 * dt); camera.position.lerp(goal.at, k); orbit.target.lerp(goal.target, k); if (camera.position.distanceTo(goal.at) < 0.004) goal = null; } orbit.update(dt); renderer.render(scene, camera);
  });
  return {
    choose, look, zoom, wear, wires, camera, orbit,
    play: (v: boolean) => { if (v && !loop && time >= clips[clip].seconds - 0.001) time = 0; playing = v; }, replay: () => { time = 0; playing = true; }, seek: (t: number) => { ground += (t - time) * clips[clip].speed; time = t; pose(); onTime(t, clips[clip].seconds); },
    room: (px: number) => { aside = px; resize(); }, speed: (v: number) => { rate = v; }, repeat: (v: boolean) => { loop = v; }, spin: (v: boolean) => { orbit.autoRotate = v; }, skeleton: (v: boolean) => { bones.visible = v; },
    // dùng khi quay video và kiểm tra: tự điều khiển từng khung hình
    dress: (o: number, h: number) => wear(outfits[o], hairs[h], "#FFD9C2", "#5B3A33"), manual: (on: boolean) => { stopped = on; }, frame: (dt: number) => { advance(dt); orbit.update(dt); renderer.render(scene, camera); },
    dispose: () => { renderer.setAnimationLoop(null); watch.disconnect(); orbit.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); },
  };
}
