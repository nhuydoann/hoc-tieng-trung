// BẢN THỬ, chưa dùng trong game. Gắn các mảnh của Super Chibi vào bộ xương chi tiết hơn (cổ, ngực, cổ tay, ngón chân, tóc, váy, gấu áo)
// và thêm mí mắt, miệng cử động. Kết quả là file trung gian để animate.py mở trong Blender.
// Chạy: node scripts/build-character.mjs --manh /tmp/manh.bin && node scripts/character-test/rig.mjs /tmp/manh.bin /tmp/rig.glb [--ti-le-moi]
import { build } from "esbuild";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { deserialize } from "node:v8";
import { MeshoptSimplifier as S } from "meshoptimizer";
import { proportion } from "./proportion.mjs";
import { Document, NodeIO } from "@gltf-transform/core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../.."), out = join(mkdtempSync(join(tmpdir(), "rig-")), "m.mjs");
await build({ stdin: { contents: `export * from "./base"; export * from "./sdf"; export {rgb} from "./face"`, resolveDir: join(root, "scripts/character"), loader: "ts" }, bundle: true, format: "esm", outfile: out });
const { loadBase, face, faceZ, gradient, rgb, smooth: st } = await import(pathToFileURL(out));
await S.ready;
const pieces = deserialize(readFileSync(process.argv[2])), base = loadBase();
const Z = (x, y) => faceZ(base.field, x, y);

/* ---------- Xương ---------- */
const side = (n, p, [x, y, z]) => [[n + "L", p.endsWith("*") ? p.slice(0, -1) + "L" : p, [x, y, z]], [n + "R", p.endsWith("*") ? p.slice(0, -1) + "R" : p, [-x, y, z]]];
const ring = (n, count, y, r, d) => Array.from({ length: count }, (_, k) => { const a = (k / count) * Math.PI * 2; return [n + k, "hips", [Math.sin(a) * r, y, 0.06 + Math.cos(a) * d]]; });
const original = [
  ["hips", null, [0, 0.62, 0.05]], ["spine", "hips", [0, 0.74, 0.06]], ["chest", "spine", [0, 0.93, 0.05]], ["neck", "chest", [0, 1.17, 0.03]], ["head", "neck", [0, 1.27, 0.03]],
  ...side("arm", "chest", [0.19, 1.13, -0.02]), ...side("fore", "arm*", [0.335, 0.88, -0.02]), ...side("hand", "fore*", [0.41, 0.75, -0.01]),
  ...side("leg", "hips", [0.14, 0.58, 0.05]), ...side("shin", "leg*", [0.175, 0.32, 0.045]), ...side("foot", "shin*", [0.2, 0.09, 0.03]), ...side("toe", "foot*", [0.21, 0.03, 0.14]),
  ["hair1", "head", [0, 1.74, -0.34]], ["hair2", "hair1", [0, 1.42, -0.36]], ["hair3", "hair2", [0, 1.1, -0.34]],
  ["tail1", "head", [0, 2.1, -0.6]], ["tail2", "tail1", [0, 1.9, -0.84]], ["tail3", "tail2", [0, 1.6, -0.85]], ...side("lock", "head", [0.5, 1.84, 0.21]),
  ...ring("skirt", 8, 0.66, 0.2, 0.15), ...ring("hem", 8, 0.8, 0.2, 0.15),
];
const shape = process.argv.includes("--ti-le-moi") ? proportion(original) : null, bones = shape ? shape.bones : original;
const id = Object.fromEntries(bones.map(([n], i) => [n, i]));
function around(w, name, count, x, z, total) { const a = ((Math.atan2(x, z - 0.06) / (Math.PI * 2) + 1) % 1) * count, k = Math.floor(a), f = a - k; w[name + (k % count)] = total * (1 - f); w[name + ((k + 1) % count)] = total * f; }
function weights(x, y, z, part, name) {
  const w = {}, a = Math.abs(x), s = x >= 0 ? "L" : "R";
  if (part === "head") {
    let rest = 1;
    if (/_back_/.test(name)) {
      if (/ponytail/.test(name) && z < -0.56) { const t1 = st(-0.56, -0.7, z), t2 = st(2.0, 1.8, y), t3 = st(1.72, 1.5, y); w.tail1 = t1 * (1 - t2); w.tail2 = t1 * t2 * (1 - t3); w.tail3 = t1 * t2 * t3; rest = 1 - t1; }
      else if (!/^m_|ponytail/.test(name)) { const h1 = st(1.8, 1.55, y) * st(0.12, -0.12, z), h2 = st(1.52, 1.34, y), h3 = st(1.2, 1.02, y); w.hair1 = h1 * (1 - h2); w.hair2 = h1 * h2 * (1 - h3); w.hair3 = h1 * h2 * h3; rest = 1 - h1; }
    } else if (/_bangs_/.test(name)) { const l = st(1.84, 1.5, y) * st(0.4, 0.48, a); w["lock" + s] = l; rest = 1 - l; }
    w.head = rest; return w;
  }
  if (part === "bag") { w.chest = 1; return w; }
  const body = part === "body", head = body ? st(1.225, 1.3, y) : 0, neck = body && a < 0.2 ? (1 - head) * st(1.13, 1.2, y) : 0;
  const arm = (1 - head - neck) * st(0.14, 0.33, a) * st(0.96, 1.05, y), fore = st(0.41, 0.55, a), hand = st(0.6, 0.67, a);
  w.head = head; w.neck = neck; w["arm" + s] = arm * (1 - fore); w["fore" + s] = arm * fore * (1 - hand); w["hand" + s] = arm * fore * hand;
  let rest = 1 - head - neck - arm;
  if (part === "skirt") { const f = st(0.665, 0.52, y); around(w, "skirt", 8, x, z, rest * f); w.hips = rest * (1 - f); return w; }
  if (part === "top") { const f = st(0.8, 0.58, y); around(w, "hem", 8, x, z, rest * f); rest *= 1 - f; }
  const leg = part === "top" ? 0 : st(0.68, 0.5, y), knee = st(0.42, 0.22, y), foot = st(0.15, 0.08, y), toe = st(0.1, 0.17, z), up = st(0.62, 0.84, y), high = st(0.82, 1.02, y);
  const mid = rest * (1 - leg); w.hips = mid * (1 - up); w.spine = mid * up * (1 - high); w.chest = mid * up * high;
  w["leg" + s] = rest * leg * (1 - knee); w["shin" + s] = rest * leg * knee * (1 - foot); w["foot" + s] = rest * leg * knee * foot * (1 - toe); w["toe" + s] = rest * leg * knee * foot * toe;
  return w;
}

/* ---------- Mặt: mí mắt nhắm dần, miệng mở theo âm ---------- */
const EX = 0.245, EY = 1.65, ER = 0.112, ET = 0.128, MY = 1.425, SHAPES = ["blink", "aa", "ee", "oo"];
function faceParts(male) {
  const all = face(base.field, male), list = [], eyes = all.filter((m) => m.eyes === "open"), still = all.filter((m) => !m.eyes).slice(0, -1); // mảnh cuối là miệng cũ
  const none = (m) => SHAPES.map(() => m.positions);
  for (const m of still) list.push({ ...m, mat: "fixed", shapes: none(m) });
  eyes.forEach((m, i) => {
    const k = i % (eyes.length / 2), p = m.positions, q = new Float32Array(p.length), line = k >= 5, half = p.length / 6, s = Math.sign(p[0]);
    for (let v = 0; v < p.length / 3; v++) {
      const x = p[v * 3], y = p[v * 3 + 1], c = line ? (p[(v % half) * 3 + 1] + p[((v % half) + half) * 3 + 1]) / 2 : EY, u = (x - s * EX) / (ER * 1.12);
      const ny = EY - 0.03 - ET * 0.42 * (1 - Math.min(1.3, u * u)) + (y - c) * (line ? 0.62 : 0.05); q.set([x, ny, Z(x, ny) + 0.006 + k * 0.0022], v * 3);
    }
    list.push({ ...m, mat: "eye", shapes: [q, p, p, p] });
  });
  const cols = 21, rows = [0, 0.001, 0.16, 0.3, 0.31, 0.6, 0.61, 0.8, 0.999, 1], line = rgb("#A34E4C"), dark = rgb("#5A1F25"), tongue = rgb("#E77F86"), teeth = rgb("#FFF9F5");
  const curve = { rest: [0.068, (u) => MY - 0.008 + 0.022 * u * u, (u) => MY - 0.008 + 0.022 * u * u], aa: [0.06, (u) => MY + 0.014 - 0.006 * (1 - u * u), (u) => MY + 0.012 - 0.082 * Math.sqrt(1 - u * u)], ee: [0.078, (u) => MY + 0.012 - 0.01 * (1 - u * u), (u) => MY + 0.012 - 0.042 * Math.sqrt(1 - u * u)], oo: [0.032, (u) => MY - 0.012 + 0.028 * Math.sqrt(1 - u * u), (u) => MY - 0.012 - 0.03 * Math.sqrt(1 - u * u)] };
  const make = ([w, hi, lo]) => { const p = []; for (const [r, v] of rows.entries()) for (let c = 0; c < cols; c++) { const u = (c / (cols - 1)) * 2 - 1, t = Math.sin((u * Math.PI) / 2), edge = 0.0062 * (0.35 + 0.65 * Math.sqrt(1 - t * t)), x = t * w, y = r === 0 ? hi(t) + edge : r === rows.length - 1 ? lo(t) - edge : hi(t) + (lo(t) - hi(t)) * v; p.push(x, y, Z(x, y) + 0.007); } return new Float32Array(p); };
  const positions = make(curve.rest), colors = [], normals = [], indices = [];
  rows.forEach((v, r) => { for (let c = 0; c < cols; c++) { colors.push(...(r < 2 || r > rows.length - 3 ? line : v <= 0.3 && v > 0.1 ? teeth : v >= 0.61 ? tongue : dark)); const i = (r * cols + c) * 3; normals.push(...gradient(base.field, positions[i], positions[i + 1], positions[i + 2])); if (r && c) { const b = r * cols + c, a = b - 1, d = b - cols, e = d - 1; indices.push(e, a, b, e, b, d); } } });
  list.push({ positions, normals, colors, indices, mat: "fixed", shapes: [positions, make(curve.aa), make(curve.ee), make(curve.oo)] });
  return list;
}

/* ---------- Ghi file ---------- */
const scale = 1.56 / 2.4, lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), at = (i) => bones[i][2];
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(), top = doc.createNode("super-chibi"), nodes = bones.map(([n]) => doc.createNode(n)); scene.addChild(top);
bones.forEach(([, p, b], i) => { const o = p === null ? [0, 0, 0] : at(id[p]); nodes[i].setTranslation(b.map((v, c) => (v - o[c]) * scale)); (p === null ? top : nodes[id[p]]).addChild(nodes[i]); });
const acc = (type, arr, norm = false) => doc.createAccessor().setType(type).setArray(arr).setNormalized(norm).setBuffer(buf);
const ibm = new Float32Array(bones.length * 16); bones.forEach(([, , b], i) => ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...b.map((v) => -v * scale), 1], i * 16));
const rig = doc.createSkin("rig").setInverseBindMatrices(acc("MAT4", ibm)).setSkeleton(nodes[0]); nodes.forEach((n) => rig.addJoint(n));
const mats = Object.fromEntries([["skin", 0.84], ["top", 0.9], ["bottom", 0.9], ["hair", 0.7], ["shoes", 0.7], ["bag", 0.8], ["fixed", 0.9], ["eye", 0.25]].map(([n, r]) => [n, doc.createMaterial(n).setRoughnessFactor(r).setMetallicFactor(0)]));
function put(name, list, shaped) {
  const mesh = doc.createMesh(name);
  for (const mat of new Set(list.map((m) => m.mat))) {
    const P = [], N = [], Q = [], J = [], W = [], I = [], T = SHAPES.map(() => []);
    for (const m of list.filter((q) => q.mat === mat)) {
      const pos = new Float32Array(m.positions), idx = new Uint32Array(m.indices), want = (m.target ?? 1e9) * 3, map = new Map(), src = m.spread ?? m.positions;
      const [res] = idx.length > want ? S.simplifyWithAttributes(idx, pos, 3, new Float32Array(m.colors), 3, [0.25, 0.25, 0.25], null, want, 0.05, name.startsWith("skin_") ? ["LockBorder"] : []) : [idx];
      for (const o of res) {
        let v = map.get(o);
        if (v === undefined) {
          map.set(o, (v = P.length / 3)); const g = (a, c) => a[o * 3 + c];
          const w = Object.entries(weights(g(src, 0), g(src, 1), g(src, 2), m.part ?? "head", name)).filter(([, q]) => q > 0.002).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = w.reduce((a, b) => a + b[1], 0), part = w.map(([n, k]) => [n, k / sum]), three = (a) => [g(a, 0), g(a, 1), g(a, 2)], put3 = (a) => (shape ? shape.move(three(a), part) : three(a)), here = put3(pos), n = shape ? shape.lean(three(m.normals), part) : three(m.normals);
          for (let c = 0; c < 3; c++) { P.push(here[c] * scale); N.push(n[c]); Q.push(Math.round(lin(Math.max(0, Math.min(1, g(m.colors, c)))) * 65535)); }
          if (shaped) T.forEach((t, k) => t.push(...put3(m.shapes[k]).map((v, c) => (v - here[c]) * scale)));
          for (let k = 0; k < 4; k++) { J.push(w[k] ? id[w[k][0]] : 0); W.push(w[k] ? w[k][1] / sum : 0); }
        }
        I.push(v);
      }
    }
    const prim = doc.createPrimitive().setMaterial(mats[mat]).setIndices(acc("SCALAR", new Uint16Array(I))).setAttribute("POSITION", acc("VEC3", new Float32Array(P))).setAttribute("NORMAL", acc("VEC3", new Float32Array(N))).setAttribute("COLOR_0", acc("VEC3", new Uint16Array(Q), true)).setAttribute("JOINTS_0", acc("VEC4", new Uint8Array(J))).setAttribute("WEIGHTS_0", acc("VEC4", new Float32Array(W)));
    if (shaped) SHAPES.forEach((s, k) => prim.addTarget(doc.createPrimitiveTarget(s).setAttribute("POSITION", acc("VEC3", new Float32Array(T[k])))));
    mesh.addPrimitive(prim);
  }
  if (shaped) mesh.setExtras({ targetNames: SHAPES }).setWeights([0, 0, 0, 0]);
  top.addChild(doc.createNode(name).setMesh(mesh).setSkin(rig));
}
// cạp quần và cạp váy nằm khuất dưới áo: thu vào trong một chút để không lòi ra khi gập hông
for (const [name, list] of Object.entries(pieces)) if (list[0].slot === "bottom") for (const m of list) { m.positions = Array.from(m.positions); for (let i = 0; i < m.positions.length; i += 3) { const k = shape && m.part === "legs" ? 0.045 * st(0.5, 0.58, m.spread[i + 1]) : 0.032 * st(0.54, 0.62, m.spread[i + 1]); for (let c = 0; c < 3; c++) m.positions[i + c] -= m.normals[i + c] * k; } }
// áo trong nằm khuất sau thân cardigan: thu vào để không lộ vệt trắng xuyên qua cardigan
for (const n of ["f_top_cardigan", "m_top_cardigan"]) { const m = pieces[n][1], p = Array.from(m.positions), s = m.spread ?? m.positions; for (let i = 0; i < p.length; i += 3) { const v = Math.abs(s[i]) - 0.012 - Math.max(0, s[i + 1] - 0.72) * 0.26, k = (0.024 + 0.036 * st(0.95, 0.8, s[i + 1])) * (s[i + 2] > 0.02 ? st(0.02, 0.06, v) : 1) * st(1.14, 1.06, s[i + 1]); for (let c = 0; c < 3; c++) p[i + c] -= m.normals[i + c] * k; } m.positions = p; }
// tóc ngang vai ở tỉ lệ mới: thu ngắn phần dưới để chạm vai chứ không chìm vào vai
if (shape) for (const m of pieces.f_back_medium) { m.positions = Array.from(m.positions); for (let i = 1; i < m.positions.length; i += 3) { const y = m.positions[i]; if (y < 1.34) m.positions[i] = 1.34 - (1.34 - y) * 0.45; } }
// mép trên của bắp chân nằm khuất trong quần, váy: thu vào để không đâm qua váy lúc nhấc chân
for (const m of pieces.skin_calf) { const p = Array.from(m.positions); for (let i = 0; i < p.length; i += 3) { const k = 0.07 * st(0.4, 0.425, m.spread[i + 1]); for (let c = 0; c < 3; c++) p[i + c] -= m.normals[i + c] * k; } m.positions = p; }
// bắp chân dùng riêng khi mặc váy: bỏ phần trên gối vì váy đã che, để gối không đâm qua váy lúc chạy
pieces.skin_calf_skirt = pieces.skin_calf.map((m) => { const p = Array.from(m.positions), y = (v) => m.spread[v * 3 + 1]; for (let i = 0; i < p.length; i += 3) { const k = 0.05 * st(0.36, 0.395, m.spread[i + 1]) + 0.05 * st(0.3, 0.35, m.spread[i + 1]) * st(0.1, 0.8, m.normals[i + 2]); for (let c = 0; c < 3; c++) p[i + c] -= m.normals[i + c] * k; } const idx = []; for (let i = 0; i < m.indices.length; i += 3) { const t = [0, 1, 2].map((k) => m.indices[i + k]); if (Math.max(...t.map(y)) < 0.405) idx.push(...t); } return { ...m, positions: p, indices: idx }; });
for (const [name, list] of Object.entries(pieces)) if (!/^(face|eyes|closed)_/.test(name)) put(name, list.map((m) => ({ ...m, mat: m.slot })), false);
put("face_f", faceParts(false), true); put("face_m", faceParts(true), true);
writeFileSync(process.argv[3], await new NodeIO().writeBinary(doc)); console.log(bones.length, "xương", Object.keys(pieces).length, "mảnh");
