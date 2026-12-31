// Khung xương và động tác của Mini Chibi. Động tác tính bằng công thức nên tốc độ chân luôn khớp tốc độ đi.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

const BONES = ["hips", "spine", "head", "armL", "foreL", "armR", "foreR", "legL", "shinL", "footL", "legR", "shinR", "footR"] as const;
type Bone = (typeof BONES)[number];
export type Pose = Partial<Record<Bone, [number, number, number]>> & { lift?: number };
export type Outfit = { top: string; bottom: string; hair: string; shoes: string; bag: string; skin?: string };

const loader = new GLTFLoader();
export const loadMini = async (name: string) => (await loader.loadAsync(`/game/${name}.glb`)).scene;

const gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 });

function outfitMaterial(o: Outfit) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });
  const uSlot = { value: [o.skin ?? "#ffffff", o.top, o.bottom, o.hair, o.shoes, o.bag].map((c) => new THREE.Color(c)) };
  m.onBeforeCompile = (s) => {
    s.uniforms.uSlot = uSlot;
    s.vertexShader = "attribute float _slot; uniform vec3 uSlot[6];\n" + s.vertexShader.replace("#include <color_vertex>", "#include <color_vertex>\n vColor.rgb *= uSlot[int(_slot + 0.5)];");
  };
  m.customProgramCacheKey = () => "mini-npc";
  return m;
}

export class Mini {
  root = new THREE.Group();
  private bones = {} as Record<Bone, THREE.Object3D>;
  private now = {} as Record<Bone, THREE.Vector3>;
  private base = 0;
  private lift = 0;
  private meshes: THREE.SkinnedMesh[] = [];
  materials: THREE.Material[] = [];

  constructor(source: THREE.Object3D, outfit?: Outfit) {
    const body = clone(source);
    this.root.add(body);
    for (const b of BONES) { this.bones[b] = body.getObjectByName(b)!; this.now[b] = new THREE.Vector3(); }
    this.base = this.bones.hips.position.y;
    const mine = outfit ? outfitMaterial(outfit) : null;
    if (mine) this.materials.push(mine);
    body.traverse((m) => {
      if (!(m instanceof THREE.SkinnedMesh)) return;
      const eyes = (m.material as THREE.Material).name === "gloss";
      if (mine) m.material = eyes ? gloss : mine;
      m.castShadow = !eyes; m.receiveShadow = true;
      m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.35);
      this.meshes.push(m);
    });
  }

  shadow(on: boolean) { for (const m of this.meshes) m.castShadow = on && m.material !== gloss; }
  hold(bone: Bone, thing: THREE.Object3D) { this.bones[bone].add(thing); }

  // Tiến dần tới tư thế đích để chuyển động tác không giật
  pose(p: Pose, dt: number, speed = 16) {
    const k = 1 - Math.exp(-speed * dt);
    for (const b of BONES) {
      const t = p[b], v = this.now[b];
      v.x += ((t?.[0] ?? 0) - v.x) * k; v.y += ((t?.[1] ?? 0) - v.y) * k; v.z += ((t?.[2] ?? 0) - v.z) * k;
      this.bones[b].rotation.set(v.x, v.y, v.z);
    }
    this.lift += ((p.lift ?? 0) - this.lift) * k;
    this.bones.hips.position.y = this.base + this.lift;
  }
}

/* ---------- Động tác. Chân: x âm = đưa ra trước. Gối: x dương = gập. Tay: x âm = đưa ra trước ---------- */
const S = Math.sin, C = Math.cos, up = (v: number) => Math.max(0, v);

export function idle(t: number): Pose {
  const b = S(t * 1.7);
  return { armL: [0.03 * b, 0, -0.44 + 0.02 * b], armR: [-0.03 * b, 0, 0.44 - 0.02 * b], foreL: [-0.18, 0, 0], foreR: [-0.18, 0, 0], spine: [0.012 * b, 0.03 * S(t * 0.5), 0], head: [0.02 * S(t * 1.1), 0.12 * S(t * 0.43), 0.02 * S(t * 0.7)], lift: 0.004 * b };
}

// run 0 = đi, 1 = chạy
export function stride(phase: number, run: number): Pose {
  const a = 0.48 + 0.34 * run, knee = 0.75 + 0.7 * run, s = S(phase), c = C(phase), arm = 0.42 + 0.5 * run, bend = -0.35 - 1.05 * run;
  return {
    legL: [-a * s - 0.12 * run, 0, 0], legR: [a * s - 0.12 * run, 0, 0],
    shinL: [knee * up(c) + 0.12, 0, 0], shinR: [knee * up(-c) + 0.12, 0, 0],
    footL: [-0.3 * up(s) + 0.25 * up(-s), 0, 0], footR: [-0.3 * up(-s) + 0.25 * up(s), 0, 0],
    armL: [arm * s, 0, -0.42 + 0.1 * run], armR: [-arm * s, 0, 0.42 - 0.1 * run], foreL: [bend, 0, 0], foreR: [bend, 0, 0],
    spine: [0.04 + 0.13 * run, 0.1 * s, 0], hips: [0, -0.07 * s, 0.025 * c], head: [-0.03 - 0.1 * run, -0.04 * s, 0],
    lift: (0.018 + 0.03 * run) * Math.abs(c) - 0.014,
  };
}

export const jump = (rising: number): Pose => ({ legL: [-0.75 * rising - 0.15, 0, 0], shinL: [1.1 * rising + 0.2, 0, 0], legR: [0.1, 0, 0], shinR: [0.5 * rising + 0.2, 0, 0], armL: [-0.3, 0, 0.35 * rising - 0.1], armR: [-0.3, 0, -0.35 * rising + 0.1], foreL: [-0.4, 0, 0], foreR: [-0.4, 0, 0], spine: [0.06, 0, 0] });

export function sit(t: number, seat: number, kind: "nghi" | "dienthoai" | "sach" | "noi" = "nghi"): Pose {
  const b = S(t * 1.6), p: Pose = { legL: [-1.48, 0.06, 0], legR: [-1.48, -0.06, 0], shinL: [1.42, 0, 0], shinR: [1.42 + 0.06 * S(t * 2), 0, 0], armL: [-0.42, 0, -0.42], armR: [-0.42, 0, 0.42], foreL: [-0.45, 0, 0], foreR: [-0.45, 0, 0], spine: [0.02 * b, 0, 0], head: [0.02 * b, 0.2 * S(t * 0.4), 0], lift: seat - 0.545 };
  if (kind === "dienthoai") { p.armR = [-0.5, 0, 0.42]; p.foreR = [-1.35, 0, 0.12]; p.armL = [-0.5, 0, -0.42]; p.foreL = [-1.25, 0, -0.18]; p.head = [0.3 + 0.02 * b, 0.05 * S(t * 0.3), 0]; }
  if (kind === "sach") { p.armR = [-0.5, 0, 0.3]; p.foreR = [-1.15, 0, 0.2]; p.armL = [-0.5, 0, -0.3]; p.foreL = [-1.15, 0, -0.2]; p.head = [0.28, 0.12 * S(t * 0.35), 0]; }
  if (kind === "noi") { const g = up(S(t * 0.7)); p.armR = [-0.55 - 0.3 * g * S(t * 3.1), 0, 0.4]; p.foreR = [-0.9 - 0.5 * g, 0, 0]; p.head = [0.05 * S(t * 2.6) * g, 0.25, 0]; }
  return p;
}

export function talk(t: number, active: number): Pose {
  const p = idle(t), g = active;
  p.armR = [-0.35 * g - 0.22 * g * S(t * 2.9), 0, 0.42]; p.foreR = [-0.2 - 0.95 * g - 0.3 * g * S(t * 3.7), 0, 0]; p.armL = [-0.12 * g + 0.1 * g * S(t * 2.1), 0, -0.44]; p.foreL = [-0.25 - 0.5 * g * up(S(t * 1.3)), 0, 0];
  p.head = [0.07 * S(t * 3.3) * (0.4 + g), 0.1 * S(t * 0.8), 0.04 * S(t * 1.9)];
  return p;
}
export const phone = (t: number): Pose => ({ ...idle(t), armR: [-0.35, 0, 0.42], foreR: [-1.55, 0, 0.1], head: [0.3 + 0.02 * S(t), 0.06 * S(t * 0.4), 0] });
export const wave = (t: number): Pose => ({ ...idle(t), armR: [0, 0, -1.75], foreR: [0, 0, -0.45 + 0.35 * S(t * 9)], head: [0, 0, 0.08] });
export const ride = (p: number): Pose => ({ legL: [-1.12 - 0.42 * S(p), 0, 0], legR: [-1.12 + 0.42 * S(p), 0, 0], shinL: [1.05 + 0.42 * C(p), 0, 0], shinR: [1.05 - 0.42 * C(p), 0, 0], armL: [-0.95, 0, -0.35], armR: [-0.95, 0, 0.35], foreL: [-0.35, 0, 0], foreR: [-0.35, 0, 0], spine: [0.24, 0, 0], head: [-0.2, 0, 0], lift: 0.3 });
export const stretch = (t: number): Pose => { const s = S(t * 1.1); return { armL: [0, 0, 1.5 + 0.3 * up(s)], armR: [0, 0, -1.5 - 0.3 * up(-s)], spine: [0, 0, 0.32 * s], hips: [0, 0, -0.05 * s], legL: [0, 0, 0.14], legR: [0, 0, -0.14], head: [0, 0, 0.12 * s] }; };
export const kick = (k: number): Pose => ({ ...idle(0), legR: [k < 0.4 ? 0.9 : -1.15, 0, 0], shinR: [k < 0.4 ? 1.1 : 0.1, 0, 0], armL: [-0.6, 0, -0.1], armR: [0.5, 0, 0.1], spine: [0.1, 0, 0] });
export const shoot = (k: number): Pose => ({ ...idle(0), legL: [k < 0.45 ? -0.5 : 0.05, 0, 0], legR: [k < 0.45 ? -0.5 : 0.05, 0, 0], shinL: [k < 0.45 ? 0.95 : 0.15, 0, 0], shinR: [k < 0.45 ? 0.95 : 0.15, 0, 0], armL: [k < 0.45 ? -0.9 : -2.5, 0, -0.35], armR: [k < 0.45 ? -0.9 : -2.7, 0, 0.35], foreL: [k < 0.45 ? -1.5 : -0.35, 0, 0], foreR: [k < 0.45 ? -1.5 : -0.2, 0, 0], head: [-0.25, 0, 0], lift: k < 0.45 ? -0.07 : 0 });
export const swing = (k: number): Pose => ({ ...idle(k), legL: [-0.3, 0, 0.1], legR: [-0.3, 0, -0.1], shinL: [0.5, 0, 0], shinR: [0.5, 0, 0], spine: [0.16, 0.35 * S(k), 0], armR: [-0.7 - 0.4 * S(k), 0, 0.2], foreR: [-1.0, 0, 0.4 * S(k)], armL: [-0.3, 0, -0.4], foreL: [-0.8, 0, 0], lift: -0.035 });

/* ---------- Động tác đời thường ---------- */
export const cheer = (t: number): Pose => ({ ...idle(t), armL: [0, 0, 1.9 + 0.2 * S(t * 11)], armR: [0, 0, -1.9 + 0.2 * S(t * 11)], head: [-0.15, 0, 0], lift: 0.05 * Math.abs(S(t * 9)) });
export const photo = (t: number): Pose => { const low = S(t * 0.55) > 0.72 ? 1 : 0; return { ...idle(t), armR: [-1.05 + 0.5 * low, 0, 0.12], foreR: [-1.0 - 0.3 * low, 0, 0.25], armL: [-1.05 + 0.5 * low, 0, -0.12], foreL: [-1.0 - 0.3 * low, 0, -0.25], head: [0.02 + 0.25 * low, 0, 0.08 * S(t * 0.8)], spine: [0.05, 0, 0.05 * S(t * 0.6)] }; };
export const drink = (t: number): Pose => { const u = up(S(t * 0.9)); return { ...idle(t), armR: [-0.55 - 0.5 * u, 0, 0.36], foreR: [-1.1 - 0.85 * u, 0, 0.35 * u], head: [-0.16 * u, 0.1 * S(t * 0.4), 0] }; };
export const reach = (t: number): Pose => ({ ...idle(t), armR: [-1.25 + 0.12 * S(t * 4), 0, 0.2], foreR: [-0.35, 0, 0], head: [0.08, 0, 0], spine: [0.08, 0, 0] });
export const water = (t: number): Pose => ({ ...idle(t), armR: [-0.75, 0, 0.2 + 0.12 * S(t * 1.1)], foreR: [-0.7, 0, 0], spine: [0.24, 0.2 * S(t * 0.55), 0], head: [0.2, 0, 0] });
export const gaze = (t: number): Pose => ({ ...idle(t), armL: [0.38, 0, -0.3], armR: [0.38, 0, 0.3], foreL: [-0.55, 0, 0.45], foreR: [-0.55, 0, -0.45], head: [-0.08 + 0.05 * S(t * 0.5), 0.32 * S(t * 0.31), 0] });
export const write = (t: number): Pose => ({ ...idle(t), armR: [-0.62, 0, 0.3], foreR: [-1.0 + 0.05 * S(t * 7), 0, 0.12 * S(t * 3)], armL: [-0.5, 0, -0.3], foreL: [-1.0, 0, 0], head: [0.3, 0.05 * S(t), 0], spine: [0.08, 0, 0] });
export const lying = (t: number): Pose => ({ armL: [0, 0, -0.34], armR: [0, 0, 0.34], foreL: [-0.25, 0, 0], foreR: [-0.25, 0, 0], head: [0, 0.22, 0], spine: [0.012 * S(t * 1.3), 0, 0] });
export const wakeStretch = (k: number): Pose => ({ ...sit(0, 0.56), armL: [-0.3, 0, 1.2 * S(k * 3.1)], armR: [-0.3, 0, -1.2 * S(k * 3.1)], head: [-0.2 * S(k * 3.1), 0, 0.1 * S(k * 3.1)] });
