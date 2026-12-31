// SUPER CHIBI: hệ thống nhân vật duy nhất của website. Game, trang chủ và Account đều dựng nhân vật từ đây.
// File model do scripts/build-character.mjs tạo: một bộ xương, một thân, một đầu; tóc và trang phục là mảnh rời, tên trùng id trong bảng items.
// super.glb = đầy đủ, super-lite.glb = cùng model nhưng ít tam giác, cho NPC.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const BONES = ["hips", "spine", "head", "armL", "foreL", "armR", "foreR", "legL", "shinL", "footL", "legR", "shinR", "footR"] as const;
export type Bone = (typeof BONES)[number];
export type Pose = Partial<Record<Bone, [number, number, number]>> & { lift?: number };

export type Parts = { gender: "female" | "male"; bangs: string; back_hair: string; top: string; bottom: string; shoes: string; bag?: boolean };
export type Colors = { skin: string; hair: string; top: string; bottom?: string; shoes?: string; bag?: string };
export type Look = Parts & { colors: Colors };

// Màu mặc định của món đồ chưa cho chọn màu
const DYE: Record<string, string> = { f_bottom_denim: "#7d9bc6", f_bottom_pleated: "#4b5270", m_bottom_shorts: "#3d4552", m_bottom_trousers: "#3a414e", f_shoes_loafer: "#5b4038", m_shoes_campus: "#cfd8e3" };
const SAME: Record<string, string> = { m_shoes_white: "f_shoes_sneaker" }; // hai món cùng hình

export type Library = { parts: Map<string, THREE.BufferGeometry>; rest: THREE.Vector3[]; inverses: THREE.Matrix4[]; built: Map<string, THREE.BufferGeometry> };
const libraries = new Map<string, Promise<Library>>();

export function loadCharacter(lite = false): Promise<Library> {
  const file = lite ? "super-lite" : "super", have = libraries.get(file); if (have) return have;
  const wait = new GLTFLoader().loadAsync(`/character/${file}.glb`).then(({ scene }) => {
    const parts = new Map<string, THREE.BufferGeometry>(); let skeleton: THREE.Skeleton | null = null;
    scene.traverse((o) => { if (o instanceof THREE.SkinnedMesh) { parts.set(o.name, o.geometry); skeleton = o.skeleton; } });
    const order = BONES.map((b) => skeleton!.bones.findIndex((q) => q.name === b));
    return { parts, rest: order.map((i) => skeleton!.bones[i].position.clone()), inverses: order.map((i) => skeleton!.boneInverses[i].clone()), built: new Map() };
  });
  libraries.set(file, wait); wait.catch(() => libraries.delete(file)); return wait;
}

// Chọn mảnh theo ngoại hình, bỏ phần da nằm dưới quần áo
function partList(l: Parts) {
  const g = l.gender === "male" ? "m" : "f", long = /hoodie|cardigan/.test(l.top), list = ["skin_head", "skin_hand", `face_${g}`, l.top, l.bottom, SAME[l.shoes] ?? l.shoes, l.back_hair, l.bangs];
  if (!long) list.push("skin_arm"); if (/tank/.test(l.top)) list.push("skin_torso"); if (!/trousers/.test(l.bottom)) list.push("skin_calf"); if (/pleated/.test(l.bottom)) list.push("skin_thigh"); if (l.bag) list.push("bag");
  return list;
}
function merged(lib: Library, names: string[]) {
  const key = names.join(), have = lib.built.get(key); if (have) return have;
  const g = mergeGeometries(names.map((n) => lib.parts.get(n)).filter((q) => !!q))!; lib.built.set(key, g); return g;
}

const gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 });
const line = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
const shape = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.4);

export class SuperChibi {
  root = new THREE.Group();
  private bones = {} as Record<Bone, THREE.Bone>;
  private now = {} as Record<Bone, THREE.Vector3>;
  private base: number;
  private lift = 0;
  private slots = { value: Array.from({ length: 7 }, () => new THREE.Color("#ffffff")) };
  private skeleton: THREE.Skeleton;
  private body: THREE.SkinnedMesh; private eyes: THREE.SkinnedMesh; private lids: THREE.SkinnedMesh;
  readonly material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 });

  constructor(private lib: Library, look: Look) {
    const bones = BONES.map((b, i) => { const o = new THREE.Bone(); o.name = b; o.position.copy(lib.rest[i]); this.bones[b] = o; this.now[b] = new THREE.Vector3(); return o; });
    const up: Partial<Record<Bone, Bone>> = { spine: "hips", head: "spine", armL: "spine", foreL: "armL", armR: "spine", foreR: "armR", legL: "hips", shinL: "legL", footL: "shinL", legR: "hips", shinR: "legR", footR: "shinR" };
    for (const b of BONES) if (up[b]) this.bones[up[b]!].add(this.bones[b]);
    this.base = this.bones.hips.position.y; this.skeleton = new THREE.Skeleton(bones, lib.inverses); this.root.add(this.bones.hips);
    this.material.onBeforeCompile = (s) => {
      s.uniforms.uSlot = this.slots;
      s.vertexShader = "attribute float _slot; uniform vec3 uSlot[7];\n" + s.vertexShader.replace("#include <color_vertex>", "#include <color_vertex>\n vColor.rgb *= uSlot[int(_slot + 0.5)];");
    };
    this.material.customProgramCacheKey = () => "super-chibi";
    const mesh = (m: THREE.Material) => { const o = new THREE.SkinnedMesh(new THREE.BufferGeometry(), m); o.bind(this.skeleton, new THREE.Matrix4()); o.boundingSphere = shape; o.receiveShadow = true; this.root.add(o); return o; };
    this.body = mesh(this.material); this.eyes = mesh(gloss); this.lids = mesh(line); this.body.castShadow = true; this.lids.visible = false;
    this.dress(look);
  }

  // Đổi ngoại hình ngay trên nhân vật đang có, không tạo nhân vật thứ hai
  dress(l: Look) {
    const g = l.gender === "male" ? "m" : "f", c = l.colors;
    this.body.geometry = merged(this.lib, partList(l)); this.eyes.geometry = merged(this.lib, [`eyes_${g}`]); this.lids.geometry = merged(this.lib, [`closed_${g}`]);
    [c.skin, c.top, c.bottom ?? DYE[l.bottom] ?? "#4a5a78", c.hair, c.shoes ?? DYE[l.shoes] ?? "#fbfaf7", c.bag ?? "#3c4a5c", "#ffffff"].forEach((v, i) => this.slots.value[i].set(v));
  }
  sleep(closed: boolean) { this.eyes.visible = !closed; this.lids.visible = closed; }
  shadow(on: boolean) { this.body.castShadow = on; }
  hold(bone: Bone, thing: THREE.Object3D) { this.bones[bone].add(thing); }

  // Tiến dần tới tư thế đích để chuyển động tác không giật. Đầu to nên gật và ngửa ít hơn, tay không giơ sát tai
  pose(p: Pose, dt: number, speed = 16) {
    const k = 1 - Math.exp(-speed * dt);
    for (const b of BONES) {
      const t = p[b], v = this.now[b]; let x = t?.[0] ?? 0, z = t?.[2] ?? 0; const y = t?.[1] ?? 0;
      if (b === "head") { x *= 0.5; z *= 0.8; } else if (b === "armL") z = Math.min(1.5, z); else if (b === "armR") z = Math.max(-1.5, z);
      if (b === "armL" || b === "armR") x = Math.max(-2.05, x);
      v.x += (x - v.x) * k; v.y += (y - v.y) * k; v.z += (z - v.z) * k; this.bones[b].rotation.set(v.x, v.y, v.z);
    }
    this.lift += ((p.lift ?? 0) - this.lift) * k; this.bones.hips.position.y = this.base + this.lift;
  }
  dispose() { this.material.dispose(); this.skeleton.dispose(); }
}
