// Tạo public/game/mini-nu.glb từ Mini Chibi có sẵn trong lib/character3d (không sửa các file đó).
// - giữ nguyên đầu, thân và nét mặt; giảm số tam giác cho iPad
// - thêm khung xương để đi, chạy, nhảy
// - tóc và quần áo ở đây là ĐỒ TẠM để chơi thử, sẽ thay khi có thiết kế nhân vật chính thức
// Chạy: npm i --no-save esbuild meshoptimizer @gltf-transform/core && node scripts/build-game-mini.mjs
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { MeshoptSimplifier as S } from "meshoptimizer";
import { Document, NodeIO } from "@gltf-transform/core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const lib = join(root, "lib/character3d");
const out = join(mkdtempSync(join(tmpdir(), "mini-")), "m.mjs");
await build({
  stdin: { contents: `export * from "./sculpt"; export * from "./sdf"; export * from "./head"; export {paint,rgb} from "./face"`, resolveDir: lib, loader: "ts" },
  bundle: true, format: "esm", outfile: out,
  plugins: [{ name: "mo-them", setup(b) {
    b.onLoad({ filter: /sculpt\.ts$/ }, (a) => ({ contents: readFileSync(a.path, "utf8") + "\nexport { surface, builds };", loader: "ts" }));
  } }],
});
const K = await import(pathToFileURL(out));
const { sculpt, surface, builds, headBase, sweep, blend, flatten, smin, smax, ellipsoid, paint, rgb } = K;

await S.ready;


// Người chơi: chi tiết cao. NPC: ít tam giác hơn, một chất liệu, đổi màu tóc và quần áo lúc chạy.
const variants = [
  { file: "mini-nu", gender: "female", hair: "bob", k: 1 },
  { file: "npc-nu-1", gender: "female", hair: "bob", npc: true, k: 0.3 },
  { file: "npc-nu-2", gender: "female", hair: "long", bag: true, npc: true, k: 0.3 },
  { file: "npc-nu-3", gender: "female", hair: "bun", skirt: true, npc: true, k: 0.3 },
  { file: "npc-nam-1", gender: "male", hair: "short", bag: true, npc: true, k: 0.3 },
  { file: "npc-nam-2", gender: "male", hair: "short", sport: true, npc: true, k: 0.3 },
];
const SLOT = { skin: 0, top: 1, bottom: 2, hair: 3, shoes: 4, bag: 5 };
for (const v of variants) await make(v);

async function make(v) {
const gender = v.gender, s = builds[gender], H = headBase(), { cy, rx, ry, rz } = H;
const sx = s.shoulder.x, sy = s.shoulder.y;

/* ---------- Dựng lại hình thân để may đồ vừa người ---------- */
const torso = flatten(blend(0.07, sweep(s.torso.map(([h, r]) => [0, h, 0, r])),
  ...[-1, 1].map((k) => sweep([[0, sy + 0.07, 0, s.neck], [k * (sx - 0.05), sy, 0, s.shoulder.r]], 4))), s.depth);
const arm = (k, grow) => sweep(s.arm.map(([o, h, r], i) => [k * (sx + o), h, i === s.arm.length - 1 ? 0.025 : 0, r + grow(i)]));
const leg = (k, grow) => sweep(s.leg.map(([x, h, r], i) => [k * x, h, 0, r + grow(i)]));

const sleeves = [-1, 1].map((k) => arm(k, (i) => 0.022 + i * 0.007));
const wristY = v.sport ? 1.56 : 1.255;
const hoodie = (() => {
  const chest = (x, y, z) => torso(x, y, z) - 0.04 - 0.035 * Math.max(0, 1.5 - y);
  const hood = blend(0.05, ellipsoid(0, 1.9, -0.15, 0.24, 0.12, 0.15), sweep([[-0.15, 1.9, 0.0, 0.05], [-0.09, 1.845, 0.12, 0.045], [0, 1.815, 0.155, 0.04], [0.09, 1.845, 0.12, 0.045], [0.15, 1.9, 0.0, 0.05]], 4));
  const pocket = ellipsoid(0, 1.36, 0.2, 0.15, 0.085, 0.045);
  const hem = (x, y, z) => { const d = chest(x, y, z) - 0.014; return smax(d, Math.abs(y - 1.15) - 0.035, 0.02); };
  return (x, y, z) => {
    let d = smax(chest(x, y, z), 1.13 - y, 0.03);
    for (const f of sleeves) d = smin(d, smax(f(x, y, z), wristY - y, 0.02), 0.05);
    d = smin(d, hood(x, y, z), 0.025);
    d = smin(d, pocket(x, y, z), 0.02);
    return Math.min(d, hem(x, y, z));
  };
})();
const pants = (x, y, z) => {
  const hip = smax(torso(x, y, z) - 0.024, y - 1.2, 0.02);
  const l = leg(-1, (i) => 0.024 + i * 0.004)(x, y, z), r = leg(1, (i) => 0.024 + i * 0.004)(x, y, z);
  const gap = Math.min(0.007 - Math.abs(x), 0.97 - y); // hai ống quần tách rời
  const cuff = v.sport ? 0.66 : 0.15;
  return smax(smax(smax(Math.min(smin(hip, l, 0.08), smin(hip, r, 0.08)), gap, 0.012), cuff - y, 0.015), y - 1.21, 0.01);
};
const skirt = (x, y, z) => { // váy xếp ly dài quá gối
  const a = Math.atan2(x, z), r = 0.25 + (1.24 - y) * 0.27 + Math.sin(a * 18) * 0.008 * (1.3 - y);
  return smax((Math.hypot(x, z * 1.12) - r) * 0.85, Math.max(0.68 - y, y - 1.22), 0.012);
};
const bag = (() => {
  const b = blend(0.05, ellipsoid(0, 1.62, -0.25, 0.17, 0.21, 0.1), ellipsoid(0, 1.5, -0.3, 0.13, 0.1, 0.07));
  const straps = [-1, 1].map((k) => sweep([[k * 0.13, 1.5, -0.2, 0.02], [k * 0.16, 1.8, -0.1, 0.024], [k * 0.15, 1.86, 0.03, 0.024], [k * 0.15, 1.72, 0.19, 0.024], [k * 0.17, 1.5, 0.16, 0.02], [k * 0.19, 1.45, -0.05, 0.02]], 4));
  return (x, y, z) => { let d = b(x, y, z); for (const f of straps) d = Math.min(d, f(x, y, z)); return d; };
})();
const shoes = (() => {
  const f = [-1, 1].map((k) => {
    const ax = k * 0.133;
    return [
      sweep([[ax, 0.095, -0.05, 0.088], [ax + k * 0.008, 0.1, 0.03, 0.094], [ax + k * 0.026, 0.085, 0.11, 0.088], [ax + k * 0.036, 0.078, 0.155, 0.076]], 4),
      sweep([[ax, 0.12, -0.02, 0.092], [ax, 0.2, -0.015, 0.088]], 3)];
  });
  return (x, y, z) => { let d = 9; for (const [a, b] of f) d = Math.min(d, smax(smin(a(x, y, z), b(x, y, z), 0.04), Math.max(-y, y - 0.215), 0.015)); return d; };
})();
const hair = (() => {
  const cap = ellipsoid(0, cy + 0.045, -0.045, rx + 0.055, ry + 0.045, rz + 0.075);
  const back = blend(0.08, ellipsoid(0, cy - 0.18, -0.2, rx + 0.035, 0.42, 0.33), ellipsoid(0, cy - 0.42, -0.2, rx * 0.8, 0.2, 0.26));
  const inner = (x, y, z) => H.field(x, y, z) + 0.02;
  if (v.hair === "short") { // nam: tóc ngắn, mái lệch
    const top = ellipsoid(0, cy + 0.075, -0.035, rx + 0.05, ry + 0.045, rz + 0.07);
    const tufts = [-0.34, -0.2, -0.05, 0.1, 0.25].map((x, i) => sweep([[x * 0.5 - 0.1, cy + 0.42, 0.2, 0.07], [x * 0.9 - 0.02, cy + 0.33, 0.43 - Math.abs(x) * 0.3, 0.095], [x + 0.08, cy + 0.2 - (i % 2) * 0.02, 0.49 - Math.abs(x + 0.06) * 0.36, 0.045]], 4));
    return (x, y, z) => {
      let d = smax(top(x, y, z), cy - 0.16 + Math.max(0, z + 0.12) * 0.85 - Math.max(0, -z - 0.15) * 0.45 - y, 0.03);
      for (const t of tufts) d = smin(d, t(x, y, z), 0.02);
      return smax(d, -inner(x, y, z), 0.004);
    };
  }
  // tóc mái: các lọn xếp cạnh nhau, và hai lọn bên má
  const locks = [-0.36, -0.21, -0.06, 0.09, 0.24, 0.37].map((x, i) => {
    const w = [0.09, 0.105, 0.105, 0.105, 0.105, 0.085][i], end = [0.14, 0.1, 0.085, 0.09, 0.11, 0.15][i];
    const z = (q, yy) => Math.sqrt(Math.max(0.02, 1 - (q / 0.6) ** 2 - ((yy - cy) / 0.6) ** 2)) * 0.52;
    return sweep([[x * 0.5 + 0.06, cy + 0.42, 0.16, 0.05], [x * 0.85 + 0.03, cy + 0.32, z(x, cy + 0.33) - 0.03, w * 0.9], [x, cy + 0.2, z(x, cy + 0.2) + 0.005, w * 0.9], [x - 0.02, cy + end, z(x, cy + end) + 0.0, 0.028]], 5);
  });
  const sides = [-1, 1].map((k) => sweep([[k * 0.4, cy + 0.22, 0.14, 0.07], [k * 0.52, cy + 0.02, 0.13, 0.085], [k * 0.54, cy - 0.24, 0.1, 0.075], [k * 0.47, cy - 0.46, 0.08, 0.03]], 5));
  const face = (x, y, z) => smax(smax(0.09 - z, y - (cy + 0.2), 0.03), Math.abs(x) - 0.62, 0.02); // khoảng trống cho mặt
  return (x, y, z) => {
    let d = smax(cap(x, y, z), -face(x, y, z), 0.03);
    d = smin(d, smax(back(x, y, z), Math.max(z - 0.06, v.hair === "bun" ? cy - 0.36 - y : -9), 0.03), 0.05);
    for (const l of locks) d = smin(d, l(x, y, z), 0.014);
    for (const l of sides) d = smin(d, l(x, y, z), 0.03);
    if (v.hair === "long") d = smin(d, ellipsoid(0, 1.93, -0.24, 0.36 , 0.42, 0.13)(x, y, z), 0.08);
    if (v.hair === "bun") d = smin(d, ellipsoid(0, cy + 0.52, -0.3, 0.2, 0.18, 0.19)(x, y, z), 0.03);
    return smax(d, -inner(x, y, z), 0.004);
  };
})();

/* ---------- Xương và trọng số ---------- */
const A = s.arm, L = s.leg;
const bones = [
  ["hips", null, [0, 1.16, 0]], ["spine", 0, [0, 1.4, 0]], ["head", 1, [0, 1.96, -0.015]],
  ["armL", 1, [sx - 0.01, 1.79, 0]], ["foreL", 3, [sx + A[2][0], A[2][1], 0]],
  ["armR", 1, [-sx + 0.01, 1.79, 0]], ["foreR", 5, [-sx - A[2][0], A[2][1], 0]],
  ["legL", 0, [L[0][0], 1.1, 0]], ["shinL", 7, [L[3][0], 0.58, 0]], ["footL", 8, [0.133, 0.14, 0]],
  ["legR", 0, [-L[0][0], 1.1, 0]], ["shinR", 10, [-L[3][0], 0.58, 0]], ["footR", 11, [-0.133, 0.14, 0]],
];
const st = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function weights(x, y, part) {
  const w = new Array(bones.length).fill(0), left = x >= 0, a = Math.abs(x);
  if (part === "head") { w[2] = 1; return w; }
  const [ARM, FORE, LEG, SHIN, FOOT] = left ? [3, 4, 7, 8, 9] : [5, 6, 10, 11, 12];
  // tay: tính theo khoảng lệch so với trục cánh tay
  const armAxis = sx + 0.02 + (1.8 - y) * 0.62;
  const armness = (y > 1.05 || (a > 0.4 && y > 0.85)) && part !== "legs" ? Math.max(st(-0.12, -0.035, a - armAxis) * st(0.16, 0.24, a), st(0.37, 0.43, a)) * st(1.93, 1.86, y) : 0;
  const fore = st(1.57, 1.41, y);
  w[ARM] = armness * (1 - fore); w[FORE] = armness * fore;
  const rest = 1 - armness;
  if (y > 1.18 || part === "top") {
    const h = part === "top" ? 0 : st(1.88, 1.98, y), sp = st(1.18, 1.45, y);
    // gấu áo đi theo đùi một chút để không bị đùi xuyên qua
    const sway = part === "top" ? st(1.3, 1.12, y) * 0.35 * st(0.02, 0.12, a) : 0;
    w[2] = rest * h; w[1] = rest * (1 - h) * sp; w[0] = rest * (1 - h) * (1 - sp) * (1 - sway); w[LEG] = rest * (1 - h) * (1 - sp) * sway;
  } else {
    const hip = st(0.98, 1.18, y) * (1 - 0.35 * st(0.05, 0.2, a)), knee = st(0.68, 0.48, y), ank = st(0.2, 0.12, y);
    w[0] = rest * hip;
    const g = rest * (1 - hip);
    w[LEG] = g * (1 - knee); w[SHIN] = g * knee * (1 - ank); w[FOOT] = g * knee * ank;
  }
  if (part === "skirt") { // váy đi theo hông là chính, đùi chỉ kéo nhẹ
    const f = 0.55 * st(1.15, 0.8, y), r = st(-0.16, 0.16, x);
    w.fill(0); w[0] = 1 - f; w[7] = f * r; w[10] = f * (1 - r);
  }
  if (part === "shoes") { w.fill(0); w[FOOT] = 1; }
  return w;
}

/* ---------- Gộp, giảm tam giác ---------- */
const pieces = [];
const skin = rgb("#FFE3D5"), shade = rgb("#DC8D85");
const src = sculpt(gender, "mini");
for (const m of src) {
  if (m.group === "base" || m.eyes === "closed") continue;
  if (m.group === "body") { // bỏ phần da nằm dưới quần áo
    const keep = [];
    for (let i = 0; i < m.indices.length; i += 3) {
      const t = [0, 1, 2].map((k) => m.indices[i + k] * 3);
      const hid = t.every((j) => { const p = [m.positions[j], m.positions[j + 1], m.positions[j + 2]]; return Math.min(hoodie(...p), v.skirt ? 9 : pants(...p), shoes(...p)) < -0.008; });
      if (!hid) keep.push(...t.map((j) => j / 3));
    }
    m.indices = new Uint32Array(keep);
  }
  pieces.push({ ...m, part: m.group === "body" ? "body" : "head", target: m.group === "head" ? 2200 : m.group === "body" ? 1100 : 260, finish: m.finish ?? "skin" });
}
const cloth = (f, lo, hi, h, color, dark, part, target, slot, tint) => {
  if (v.npc) { color = "#ffffff"; dark = "#a8a4a8"; } // NPC nhân màu lúc chạy
  const g = surface(f, lo, hi, h), m = paint(g, "base", rgb(color), rgb(dark), f);
  if (tint) for (let i = 0; i < m.positions.length; i += 3) { const c = tint(m.positions[i], m.positions[i + 1], m.positions[i + 2]); if (c) m.colors.set(rgb(c), i); }
  pieces.push({ ...m, part, target, finish: "cloth", slot });
};
cloth(hoodie, [-0.75, 1.08, -0.42], [0.75, 2.05, 0.42], 0.018, "#F3B3C8", "#B96C86", "top", 2600, "top");
cloth(v.skirt ? skirt : pants, [-0.48, 0.1, -0.46], [0.48, 1.34, 0.46], 0.018, "#46587A", "#27324A", v.skirt ? "skirt" : "legs", 1300, "bottom", v.npc ? null : (x, y) => (y < 0.185 ? "#5D7198" : null));
cloth(shoes, [-0.36, -0.03, -0.22], [0.36, 0.25, 0.32], 0.013, "#FBFAF7", "#A9A39B", "shoes", 1100, "shoes", (x, y, z) => (y < 0.035 ? "#D88BA5" : null));
cloth(hair, [-0.72, 1.72, -0.72], [0.72, 3.15, 0.72], 0.02, "#4A322B", "#23150F", "head", 3400, "hair");
if (v.bag) cloth(bag, [-0.3, 1.25, -0.42], [0.3, 1.98, 0.3], 0.016, "#ffffff", "#8c8c8c", "top", 1300, "bag");

const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene();
const scale = 1.62 / 3.05; // người chơi cao khoảng 1,62 m
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const nodes = bones.map(([name]) => doc.createNode(name));
const rootNode = doc.createNode("mini"); scene.addChild(rootNode);
bones.forEach(([, p, at], i) => {
  const o = p === null ? [0, 0, 0] : bones[p][2];
  nodes[i].setTranslation(at.map((v, k) => (v - o[k]) * scale));
  (p === null ? rootNode : nodes[p]).addChild(nodes[i]);
});
const ibm = new Float32Array(bones.length * 16);
bones.forEach(([, , at], i) => ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -at[0] * scale, -at[1] * scale, -at[2] * scale, 1], i * 16));
const skinObj = doc.createSkin().setInverseBindMatrices(doc.createAccessor().setType("MAT4").setArray(ibm).setBuffer(buf));
nodes.forEach((n) => skinObj.addJoint(n)); skinObj.setSkeleton(nodes[0]);
const mats = { skin: [0.75, 0], cloth: [0.9, 0], gloss: [0.25, 0], flat: [1, 0] };
let total = 0;
const groups = {};
for (const p of pieces) (groups[v.npc ? (p.finish === "gloss" || p.finish === "flat" ? "gloss" : "cloth") : p.finish] ??= []).push(p);
const mesh = doc.createMesh("mini");
for (const [finish, list] of Object.entries(groups)) {
  const P = [], N = [], C = [], J = [], W = [], I = [], T = [];
  for (const m of list) {
    const pos = new Float32Array(m.positions), idx = new Uint32Array(m.indices);
    const want = Math.min(idx.length, Math.round(m.target * (m.group === "face" ? Math.max(v.k, 0.35) : v.k)) * 3);
    const [res, err] = idx.length > want ? S.simplifyWithAttributes(idx, pos, 3, new Float32Array(m.colors), 3, [0.25, 0.25, 0.25], null, want, 0.05, []) : [idx, 0];
    const map = new Map();
    for (const o of res) {
      let id = map.get(o);
      if (id === undefined) {
        id = P.length / 3; map.set(o, id);
        const x = pos[o * 3], y = pos[o * 3 + 1], z = pos[o * 3 + 2];
        P.push(x * scale, y * scale, z * scale); N.push(m.normals[o * 3], m.normals[o * 3 + 1], m.normals[o * 3 + 2]);
        for (let k = 0; k < 3; k++) C.push(Math.round(lin(m.colors[o * 3 + k]) * 65535));
        const w = weights(x, y, m.part).map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 4);
        const sum = w.reduce((a, b) => a + b[0], 0);
        T.push(SLOT[m.slot ?? "skin"]);
        J.push(...w.map((v) => v[1])); W.push(...w.map((v) => v[0] / sum));
      }
      I.push(id);
    }
    total += res.length / 3; 
  }
  const acc = (type, arr, norm = false) => doc.createAccessor().setType(type).setArray(arr).setNormalized(norm).setBuffer(buf);
  const mat = doc.createMaterial(finish).setRoughnessFactor(mats[finish][0]).setMetallicFactor(0);
  mesh.addPrimitive(doc.createPrimitive().setMaterial(mat).setIndices(acc("SCALAR", new Uint16Array(I)))
    .setAttribute("POSITION", acc("VEC3", new Float32Array(P))).setAttribute("NORMAL", acc("VEC3", new Int8Array(N.map((v) => Math.round(v * 127))), true))
    .setAttribute("COLOR_0", acc("VEC3", new Uint16Array(C), true))
    .setAttribute("_SLOT", acc("SCALAR", new Uint8Array(T)))
    .setAttribute("JOINTS_0", acc("VEC4", new Uint8Array(J))).setAttribute("WEIGHTS_0", acc("VEC4", new Float32Array(W))));
}
rootNode.addChild(doc.createNode("mini-mesh").setMesh(mesh).setSkin(skinObj));
const glb = await new NodeIO().writeBinary(doc);
writeFileSync(join(root, `public/game/${v.file}.glb`), glb);
console.log(v.file, "tam giác:", total, "KB:", (glb.length / 1024) | 0);
}
