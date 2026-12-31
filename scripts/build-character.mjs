// Tạo public/character/super.glb (đầy đủ) và super-lite.glb (cùng model, ít tam giác hơn, cho người ở xa và NPC).
// Một bộ xương, một thân, một đầu. Tóc, quần áo, giày là các mảnh rời, tên mảnh trùng id trong bảng items khi có.
// Chạy: npm i --no-save esbuild meshoptimizer @gltf-transform/core && node scripts/build-character.mjs
import { build } from "esbuild";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { serialize } from "node:v8";
import { MeshoptSimplifier as S } from "meshoptimizer";
import { Document, NodeIO } from "@gltf-transform/core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(mkdtempSync(join(tmpdir(), "super-")), "m.mjs");
await build({ stdin: { contents: `export * from "./base"; export * from "./surface"; export * from "./sdf"; export {paint,rgb} from "./face"`, resolveDir: join(root, "scripts/character"), loader: "ts" }, bundle: true, format: "esm", outfile: out });
const { loadBase, skin, face, lowerArms, normalsOf, surface, sweep, blend, smin, smax, ellipsoid, paint, faceZ, smooth: st, NECK } = await import(pathToFileURL(out));
await S.ready;

const base = loadBase(), SLOT = { skin: 0, top: 1, bottom: 2, hair: 3, shoes: 4, bag: 5, fixed: 6 };

/* ---------- Khoảng cách tới thân (lúc dang tay) và tới đầu, để may đồ và làm tóc vừa khít ---------- */
function near(keep) {
  const p = base.spread, n = base.spreadNormals, t = base.triangles, size = 0.05, cells = new Map(), P = [];
  const key = (a, b, c) => a * 73856093 ^ b * 19349663 ^ c * 83492791;
  for (let i = 0; i < t.length; i += 3) {
    const v = [0, 1, 2].map((k) => t[i + k] * 3); if (!v.every((j) => keep(p[j], p[j + 1], p[j + 2]))) continue;
    const len = Math.max(...v.map((j, k) => Math.hypot(p[j] - p[v[(k + 1) % 3]], p[j + 1] - p[v[(k + 1) % 3] + 1], p[j + 2] - p[v[(k + 1) % 3] + 2]))), m = Math.min(5, Math.max(1, Math.ceil(len / 0.014)));
    for (let a = 0; a <= m; a++) for (let b = 0; a + b <= m; b++) { const w = [a / m, b / m, 1 - (a + b) / m], q = [0, 0, 0, 0, 0, 0]; for (let k = 0; k < 3; k++) for (let c = 0; c < 3; c++) { q[c] += w[k] * p[v[k] + c]; q[c + 3] += w[k] * n[v[k] + c]; } const id = P.push(q) - 1, h = key(Math.floor(q[0] / size), Math.floor(q[1] / size), Math.floor(q[2] / size)); (cells.get(h) ?? cells.set(h, []).get(h)).push(id); }
  }
  return (x, y, z) => {
    const i = Math.floor(x / size), j = Math.floor(y / size), k = Math.floor(z / size); let best = 0.25 * 0.25, hit = null;
    for (let r = 0; r <= 4; r++) {
      if (hit && Math.sqrt(best) < (r - 1) * size) break;
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) {
        if (Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) !== r) continue; const l = cells.get(key(i + a, j + b, k + c)); if (!l) continue;
        for (const id of l) { const q = P[id], d = (x - q[0]) ** 2 + (y - q[1]) ** 2 + (z - q[2]) ** 2; if (d < best) { best = d; hit = q; } }
      }
    }
    if (!hit) return 0.25; const dx = x - hit[0], dy = y - hit[1], dz = z - hit[2], along = dx * hit[3] + dy * hit[4] + dz * hit[5], d = Math.sqrt(best);
    return d < 0.02 ? along : Math.sign(along) * d;
  };
}
const memo = (f) => { const m = new Map(); return (x, y, z) => { const k = `${Math.round(x * 5000)},${Math.round(y * 5000)},${Math.round(z * 5000)}`; let v = m.get(k); if (v === undefined) m.set(k, (v = f(x, y, z))); return v; }; };
const F = memo(near((x, y) => y < NECK + 0.02)), HEAD = memo(near((x, y) => y > NECK - 0.02));
const Z = (x, y) => faceZ(base.field, Math.max(-0.5, Math.min(0.5, x)), Math.min(2.3, y));

/* ---------- Trang phục (may lúc dang tay, rồi hạ tay cùng cơ thể) ---------- */
const neckHole = (r, drop) => ellipsoid(0, 1.235, 0.03 + drop * 0.4, r, 0.05 + drop, r + drop * 0.6);
function top({ thick, flare = 0.02, hem, sleeve, wide = 0, hole = [0.15, 0.02], loose = 0 }) {
  const h = neckHole(...hole);
  return (x, y, z) => {
    const a = Math.abs(x), t = thick + flare * st(0.85, 0.55, y) * st(0.4, 0.3, a) + loose * st(0.2, sleeve, a);
    let d = F(x, y, z) - t;
    d = smax(d, hem - y, 0.016); d = smax(d, a - sleeve, 0.016); d = smax(d, y - 1.245, 0.01); d = smax(d, -h(x, y, z), 0.012);
    return wide ? smax(d, a - wide - 0.3 * st(1.0, 0.88, y), 0.012) : d;
  };
}
const hoodie = (() => {
  const body = top({ thick: 0.034, flare: 0.012, hem: 0.52, sleeve: 0.7, loose: 0.012, hole: [0.13, 0.02] });
  const hood = sweep([[-0.03, 1.13, 0.2, 0.03], [-0.13, 1.18, 0.14, 0.045], [-0.2, 1.19, 0.0, 0.052], [-0.14, 1.16, -0.13, 0.066], [0, 1.13, -0.17, 0.08], [0.14, 1.16, -0.13, 0.066], [0.2, 1.19, 0.0, 0.052], [0.13, 1.18, 0.14, 0.045], [0.03, 1.13, 0.2, 0.03]], 4);
  const pocket = (x, y, z) => smax(F(x, y, z) - 0.056, Math.max(Math.abs(x) - 0.12 + Math.max(0, y - 0.68) * 0.5, Math.abs(y - 0.7) - 0.065, -z), 0.014);
  const band = (x, y, z) => smax(F(x, y, z) - 0.054, Math.abs(y - 0.55) - 0.03, 0.012);
  const cuff = (x, y, z) => smax(F(x, y, z) - 0.05, Math.abs(Math.abs(x) - 0.665) - 0.024, 0.012);
  return (x, y, z) => { let d = smin(body(x, y, z), hood(x, y, z), 0.02); d = smin(d, pocket(x, y, z), 0.016); return Math.min(d, band(x, y, z), cuff(x, y, z)); };
})();
const vee = (x, y) => Math.abs(x) - 0.012 - Math.max(0, y - 0.72) * 0.26; // cổ chữ V của cardigan
const cardigan = (() => { const b = top({ thick: 0.036, flare: 0.014, hem: 0.53, sleeve: 0.69, loose: 0.01, hole: [0.14, 0.03] }); return (x, y, z) => smax(b(x, y, z), z > 0.02 ? -vee(x, y) : -1, 0.012); })();
const shirt = (() => {
  const b = top({ thick: 0.02, flare: 0.004, hem: 0.6, sleeve: 0.17, hole: [0.12, 0.015] });
  const collar = [-1, 1].map((k) => sweep([[k * 0.13, 1.225, 0.02, 0.022], [k * 0.1, 1.215, 0.12, 0.024], [k * 0.05, 1.165, 0.185, 0.02]], 4));
  return (x, y, z) => { let d = b(x, y, z); for (const f of collar) d = smin(d, f(x, y, z), 0.012); return d; };
})();
const bow = blend(0.012, ellipsoid(0, 1.13, 0.222, 0.022, 0.022, 0.02), ...[-1, 1].flatMap((k) => [ellipsoid(k * 0.055, 1.135, 0.215, 0.042, 0.028, 0.016), sweep([[k * 0.012, 1.12, 0.222, 0.012], [k * 0.035, 1.05, 0.235, 0.015]], 3)]));
const tie = sweep([[0, 1.15, 0.21, 0.02], [0, 1.09, 0.226, 0.02], [0, 0.96, 0.25, 0.028], [0, 0.88, 0.262, 0.016]], 4);
function pants(cuff, thick, flare) {
  return (x, y, z) => { let d = F(x, y, z) - thick - flare * st(0.6, cuff, y); d = smax(d, cuff - y, 0.014); d = smax(d, y - 0.69, 0.01); return smax(d, y < 0.5 ? 0.006 - Math.abs(x) : -1, 0.01); };
}
const skirt = (x, y, z) => { const a = Math.atan2(x, z - 0.06), t = 0.68 - y, r = 0.2 + 0.3 * t + t * t + Math.sin(a * 16) * 0.012 * st(0.68, 0.45, y); return smax((Math.hypot(x, (z - 0.06) * (1.55 - 0.38 * st(0.56, 0.4, y))) - r) * 0.75, Math.max(0.36 - y, y - 0.69), 0.012); };
const shoe = (high) => (x, y, z) => smax(smax(F(x, y, z) - 0.026 - 0.012 * st(0.05, 0.01, y), y - high - st(0, -0.04, z) * 0.02, 0.014), -0.004 - y, 0.008);
const bag = (() => {
  const b = blend(0.05, ellipsoid(0, 0.9, -0.15, 0.17, 0.19, 0.1), ellipsoid(0, 0.8, -0.21, 0.12, 0.09, 0.06));
  const straps = [-1, 1].map((k) => sweep([[k * 0.11, 0.8, -0.12, 0.02], [k * 0.13, 1.1, -0.1, 0.022], [k * 0.14, 1.2, 0.0, 0.022], [k * 0.14, 1.1, 0.14, 0.022], [k * 0.16, 0.9, 0.17, 0.02], [k * 0.22, 0.75, 0.06, 0.02]], 4));
  return (x, y, z) => { let d = b(x, y, z); for (const f of straps) d = Math.min(d, f(x, y, z)); return d; };
})();

/* ---------- Tóc. Đầu không bao giờ bị sửa, tóc chỉ đặt lên trên ---------- */
const C = 1.84; // giữa đầu
const shell = (grow) => (x, y, z) => HEAD(x, y, z) - grow;
// phần chừa cho mặt: trước tai, dưới chân tóc
const window3 = (line, side) => (x, y, z) => smax(smax(0.06 + Math.abs(x) * side - z, y - line + 0.35 * x * x, 0.05), -1, 0.02);
const lock = (path, r) => sweep(path.map(([x, y, lift], i) => [x, y, (x === 0 && y > 2.35 ? 0 : Z(x, y)) + lift, r[i]]), 5);
const backs = {
  f_back_short: { cut: 1.36, extra: [ellipsoid(0, 1.66, -0.2, 0.56, 0.4, 0.42)] },
  f_back_medium: { cut: 1.14, extra: [ellipsoid(0, 1.6, -0.2, 0.55, 0.44, 0.42), ellipsoid(0, 1.32, -0.24, 0.42, 0.24, 0.24)] },
  f_back_long: { cut: 0.7, extra: [ellipsoid(0, 1.6, -0.2, 0.54, 0.44, 0.42), ellipsoid(0, 1.15, -0.3, 0.36, 0.5, 0.15)] },
  f_back_ponytail: { cut: 1.44, extra: [ellipsoid(0, 2.1, -0.6, 0.09, 0.09, 0.09), sweep([[0, 2.12, -0.58, 0.1], [0, 2.1, -0.76, 0.15], [0, 1.85, -0.86, 0.16], [0.02, 1.56, -0.84, 0.12], [0.05, 1.36, -0.76, 0.03]], 5)] },
  m_back_short: { cut: 1.5, male: true, extra: [] },
  m_back_layer: { cut: 1.36, male: true, extra: [-0.3, -0.1, 0.1, 0.3].map((x) => sweep([[x, 1.7, -0.5 + Math.abs(x) * 0.25, 0.1], [x * 1.05, 1.5, -0.47 + Math.abs(x) * 0.25, 0.085], [x * 1.15, 1.33, -0.42 + Math.abs(x) * 0.2, 0.025]], 4)) },
  m_back_wavy: { cut: 1.46, male: true, wavy: 0.022, extra: [] },
};
function backHair({ cut, extra, male, wavy = 0 }) {
  const cap = shell(male ? 0.05 : 0.055), open = window3(male ? 2.13 : 2.15, male ? 0.12 : 0.3), crown = ellipsoid(0, 2.02, -0.06, 0.5, 0.46, 0.5);
  const jaw = male ? (x, y, z) => cut + Math.max(0, z + 0.3) * 1.05 + 0.1 * x * x + 0.012 * Math.sin(Math.atan2(x, -z) * 15) - y : (x, y, z) => cut + Math.max(0, z + 0.1) * 0.2 + 0.018 * Math.sin(Math.atan2(x, -z) * 13) - y;
  return (x, y, z) => {
    let d = smin(cap(x, y, z), crown(x, y, z), 0.05);
    for (const f of extra) d = smin(d, f(x, y, z), 0.06);
    if (wavy) d -= wavy * Math.sin(x * 21 + y * 6) * Math.sin(y * 19) * Math.cos(z * 17 + x * 5);
    if (male) d += 0.03 * st(cut + 0.32, cut, y); // gáy tỉa mỏng
    d = smax(d, -open(x, y, z), 0.03);
    d = smax(d, Math.min(1.27 - y, z + 0.1), 0.02); // tóc dài nằm sau vai
    return smax(d, jaw(x, y, z), 0.03);
  };
}
const sideLocks = (low) => [-1, 1].map((k) => sweep([[k * 0.42, 2.12, 0.27, 0.07], [k * 0.52, 1.92, 0.22, 0.075], [k * 0.565, 1.66, 0.17, 0.066], [k * 0.53, low, 0.14, 0.022]], 5));
const fringe = (xs, ends, r, top = 2.2) => xs.map((x, i) => lock([[x * 0.45 + 0.03, top + 0.06, -0.03], [x * 0.8 + 0.02, 2.13, 0.018], [x * 0.95, 2.02, 0.026], [x - 0.012, ends[i], 0.03]], [r * 0.7, r, r * 0.95, 0.036]));
const parted = (low, r) => [-1, 1].flatMap((k) => [
  lock([[k * 0.02, 2.25, -0.03], [k * 0.13, 2.14, 0.02], [k * 0.28, 2.0, 0.03], [k * 0.4, low, 0.04]], [r * 0.7, r, r * 0.95, 0.03]),
  lock([[k * 0.12, 2.27, -0.03], [k * 0.28, 2.15, 0.02], [k * 0.41, 1.98, 0.04], [k * 0.49, low - 0.14, 0.05]], [r * 0.7, r, r * 0.95, 0.025])]);
const union = (list, k) => (x, y, z) => { let d = 9; for (const f of list) d = smin(d, f(x, y, z), k); return d; };
const bangs = {
  f_bangs_air: union([...fringe([-0.38, -0.25, -0.12, 0.01, 0.14, 0.27, 0.39], [1.88, 1.9, 1.87, 1.885, 1.86, 1.9, 1.88], 0.088), ...sideLocks(1.36)], 0.035),
  f_bangs_middle: union([...parted(1.86, 0.1), ...sideLocks(1.3)], 0.018),
  f_bangs_none: union(sideLocks(1.42), 0.02),
  m_bangs_natural: union([...fringe([-0.4, -0.27, -0.13, 0.02, 0.17, 0.31, 0.41], [1.98, 1.9, 1.94, 1.88, 1.93, 1.9, 1.99], 0.098)], 0.028),
  m_bangs_middle: union(parted(1.9, 0.095), 0.02),
  m_bangs_none: union([-0.3, -0.1, 0.1, 0.3].map((x) => sweep([[x, 2.12, 0.38 - Math.abs(x) * 0.3, 0.07], [x * 1.05, 2.3, 0.26, 0.1], [x, 2.4, 0.05, 0.05]], 4)), 0.03),
};

/* ---------- Xương và trọng số (tính lúc dang tay) ---------- */
const bones = [
  ["hips", null, [0, 0.62, 0.07]], ["spine", 0, [0, 0.8, 0.07]], ["head", 1, [0, 1.25, 0.03]],
  ["armL", 1, [0.19, 1.13, -0.02]], ["foreL", 3, [0.34, 0.9, -0.02]], ["armR", 1, [-0.19, 1.13, -0.02]], ["foreR", 5, [-0.34, 0.9, -0.02]],
  ["legL", 0, [0.14, 0.58, 0.05]], ["shinL", 7, [0.175, 0.32, 0.04]], ["footL", 8, [0.2, 0.09, 0.03]],
  ["legR", 0, [-0.14, 0.58, 0.05]], ["shinR", 10, [-0.175, 0.32, 0.04]], ["footR", 11, [-0.2, 0.09, 0.03]],
];
function weights(x, y, z, part) {
  const w = new Array(bones.length).fill(0), a = Math.abs(x), [ARM, FORE, LEG, SHIN, FOOT] = x >= 0 ? [3, 4, 7, 8, 9] : [5, 6, 10, 11, 12];
  if (part === "head") { w[2] = 1; return w; }
  if (part === "bag") { w[1] = 1; return w; }
  const head = part === "body" ? st(1.225, 1.3, y) : 0, arm = (1 - head) * st(0.14, 0.33, a) * st(0.96, 1.05, y), fore = st(0.42, 0.54, a);
  w[2] = head; w[ARM] = arm * (1 - fore); w[FORE] = arm * fore;
  const rest = 1 - head - arm;
  if (part === "skirt") { const f = (z > 0.05 ? 1 : 1 - 0.55 * st(0.05, -0.08, z)) * st(0.66, 0.56, y), r = st(-0.09, 0.09, x); w[0] = rest * (1 - f); w[7] = rest * f * r; w[10] = rest * f * (1 - r); return w; }
  const leg = st(0.68, 0.5, y) * (part === "top" ? 0.5 * st(0.03, 0.12, a) : 1), knee = part === "top" ? 0 : st(0.39, 0.25, y), foot = st(0.15, 0.08, y), sp = st(0.62, 0.86, y);
  const mid = rest * (1 - leg); w[1] += mid * sp; w[0] += mid * (1 - sp);
  w[LEG] += rest * leg * (1 - knee); w[SHIN] += rest * leg * knee * (1 - foot); w[FOOT] += rest * leg * knee * foot;
  return w;
}

/* ---------- Các mảnh ---------- */
const pieces = {}; // tên mảnh -> danh sách lưới
const add = (name, m) => (pieces[name] ??= []).push(m);
{ // da: cắt theo vùng để bỏ phần nằm dưới quần áo
  const m = skin(base), p = base.spread, zone = {};
  for (let i = 0; i < base.triangles.length; i += 3) {
    const t = base.triangles.slice(i, i + 3), c = [0, 1, 2].map((k) => (p[t[0] * 3 + k] + p[t[1] * 3 + k] + p[t[2] * 3 + k]) / 3), a = Math.abs(c[0]);
    const n = c[1] > NECK - 0.09 && a < 0.2 || c[1] > NECK ? "head" : a > 0.6 && c[1] > 0.9 ? "hand" : a > 0.28 && c[1] > 0.9 ? "arm" : c[1] > 0.62 ? "torso" : c[1] > 0.42 ? "thigh" : c[1] > 0.1 ? "calf" : "foot";
    (zone[n] ??= []).push(...t);
  }
  const want = { head: 3000, hand: 900, arm: 260, torso: 500, thigh: 260, calf: 420, foot: 500 };
  for (const [n, indices] of Object.entries(zone)) add("skin_" + n, { ...m, indices, spread: base.spread, part: "body", target: want[n], slot: "skin" });
}
for (const g of ["f", "m"]) for (const m of face(base.field, g === "m")) add(m.eyes === "open" ? `eyes_${g}` : m.eyes === "closed" ? `closed_${g}` : `face_${g}`, { ...m, spread: m.positions, part: "head", target: 130, slot: "fixed", face: true });
const lift = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
function sew(name, f, lo, hi, h, part, target, slot, { color = "#ffffff", dark = "#a39da3", tint } = {}) {
  const g = surface(f, lo, hi, h), m = paint(g, "base", lift(color), lift(dark), f), spread = [...m.positions];
  if (tint) for (let i = 0; i < spread.length; i += 3) { const c = tint(spread[i], spread[i + 1], spread[i + 2]); if (c) m.colors.set(typeof c === "string" ? lift(c) : [0, 1, 2].map((k) => Math.min(1, m.colors[i + k] * c)), i); }
  const positions = [...spread]; let normals = Array.from(m.normals);
  if (part === "top") { lowerArms(positions); normals = normalsOf(positions, m.indices); }
  add(name, { ...m, positions, normals, spread, part, target, slot });
}
const T = [[-0.76, 0.46, -0.3], [0.76, 1.32, 0.4]], B = [[-0.5, 0.02, -0.36], [0.5, 0.74, 0.5]];
sew("top_hoodie", hoodie, ...T, 0.016, "top", 2600, "top");
sew("f_top_tshirt", top({ thick: 0.026, flare: 0.022, hem: 0.55, sleeve: 0.35, loose: 0.02, hole: [0.13, 0.025] }), ...T, 0.016, "top", 1700, "top");
sew("m_top_tank", top({ thick: 0.02, flare: 0.016, hem: 0.55, sleeve: 0.22, wide: 0.175, hole: [0.14, 0.05] }), ...T, 0.015, "top", 1300, "top");
for (const [n, neck] of [["f_top_cardigan", bow], ["m_top_cardigan", tie]]) {
  sew(n, cardigan, ...T, 0.016, "top", 2300, "top", { tint: (x, y, z) => (z > 0.1 && vee(x, y) < 0.022 ? 0.86 : null) });
  sew(n, shirt, ...T, 0.016, "top", 900, "fixed", { color: "#fbf8f4", dark: "#c9bfc4" });
  sew(n, neck, [-0.13, 0.84, 0.15], [0.13, 1.2, 0.31], 0.008, "top", 420, "fixed", n[0] === "f" ? { color: "#c9566f", dark: "#8f3148" } : { color: "#3c4a6b", dark: "#232c44" });
}
sew("f_bottom_denim", pants(0.4, 0.026, 0.02), ...B, 0.015, "legs", 1000, "bottom", { tint: (x, y) => (y < 0.425 ? 1.35 : null) });
sew("m_bottom_shorts", pants(0.33, 0.028, 0.02), ...B, 0.015, "legs", 1000, "bottom");
sew("m_bottom_trousers", pants(0.06, 0.026, 0.014), ...B, 0.015, "legs", 1500, "bottom");
sew("f_bottom_pleated", skirt, ...B, 0.013, "skirt", 1700, "bottom");
const sole = (color) => (x, y) => (y < 0.022 ? color : null);
for (const n of ["f_shoes_sneaker", "m_shoes_white"]) if (n[0] === "f") sew(n, shoe(0.105), [-0.4, -0.03, -0.18], [0.4, 0.2, 0.3], 0.011, "legs", 1100, "shoes", { tint: sole("#e6b3c4") });
sew("m_shoes_campus", shoe(0.115), [-0.4, -0.03, -0.18], [0.4, 0.2, 0.3], 0.011, "legs", 1100, "shoes", { tint: sole("#ffffff") });
sew("f_shoes_loafer", shoe(0.07), [-0.4, -0.03, -0.18], [0.4, 0.2, 0.3], 0.011, "legs", 1000, "shoes", { tint: sole("#7d6a62") });
sew("bag", bag, [-0.32, 0.6, -0.34], [0.32, 1.3, 0.3], 0.014, "bag", 1100, "bag");
const strand = (x, y, z) => 1 - 0.1 * (0.5 + 0.5 * Math.sin(Math.atan2(x, z + 0.05) * 34 + Math.sin(y * 5) * 1.5)) * st(2.42, 2.1, y);
for (const [n, o] of Object.entries(backs)) sew(n, backHair(o), [-0.72, 0.62, -1.12], [0.72, 2.6, 0.62], 0.022, "head", n.includes("wavy") ? 3000 : 2600, "hair", { dark: "#7d7278", tint: strand });
for (const [n, f] of Object.entries(bangs)) sew(n, f, [-0.72, 1.2, -0.1], [0.72, 2.6, 0.72], 0.018, "head", 1700, "hair", { dark: "#7d7278", tint: strand });

// Bản thử bộ xương mới (scripts/character-test) chỉ cần các mảnh: node scripts/build-character.mjs --manh <file>
if (process.argv[2] === "--manh") { writeFileSync(process.argv[3], serialize(pieces)); process.exit(0); }

/* ---------- Ghi file ---------- */
const scale = 1.56 / 2.4, lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
mkdirSync(join(root, "public/character"), { recursive: true });
async function write(file, k) {
  const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(), rootNode = doc.createNode("super"), nodes = bones.map(([n]) => doc.createNode(n)); scene.addChild(rootNode);
  bones.forEach(([, p, at], i) => { const o = p === null ? [0, 0, 0] : bones[p][2]; nodes[i].setTranslation(at.map((v, c) => (v - o[c]) * scale)); (p === null ? rootNode : nodes[p]).addChild(nodes[i]); });
  const ibm = new Float32Array(bones.length * 16); bones.forEach(([, , at], i) => ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...at.map((v) => -v * scale), 1], i * 16));
  const acc = (type, arr, norm = false) => doc.createAccessor().setType(type).setArray(arr).setNormalized(norm).setBuffer(buf);
  const rig = doc.createSkin().setInverseBindMatrices(acc("MAT4", ibm)).setSkeleton(nodes[0]); nodes.forEach((n) => rig.addJoint(n));
  const mat = doc.createMaterial("super"), report = [];
  for (const [name, list] of Object.entries(pieces)) {
    const P = [], N = [], Q = [], J = [], W = [], I = [], L = [];
    for (const m of list) {
      const pos = new Float32Array(m.positions), idx = new Uint32Array(m.indices), want = Math.round(m.target * (m.face ? Math.max(k, 0.35) : k)) * 3;
      const [res] = idx.length > want ? S.simplifyWithAttributes(idx, pos, 3, new Float32Array(m.colors), 3, [0.25, 0.25, 0.25], null, want, 0.05, name.startsWith("skin_") ? ["LockBorder"] : []) : [idx];
      const map = new Map();
      for (const o of res) {
        let id = map.get(o);
        if (id === undefined) {
          map.set(o, (id = P.length / 3)); const at = (a, c) => a[o * 3 + c];
          for (let c = 0; c < 3; c++) { P.push(at(pos, c) * scale); N.push(Math.round(at(m.normals, c) * 127)); Q.push(Math.round(lin(Math.max(0, Math.min(1, at(m.colors, c)))) * 65535)); }
          const w = weights(at(m.spread, 0), at(m.spread, 1), at(m.spread, 2), m.part).map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 4), sum = w.reduce((a, b) => a + b[0], 0), q = w.map((v) => Math.round((v[0] / sum) * 255));
          q[0] += 255 - q.reduce((a, b) => a + b, 0); J.push(...w.map((v) => v[1])); W.push(...q); L.push(SLOT[m.slot]);
        }
        I.push(id);
      }
    }
    report.push(`${name}:${I.length / 3}`);
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(acc("SCALAR", new Uint16Array(I))).setAttribute("POSITION", acc("VEC3", new Float32Array(P))).setAttribute("NORMAL", acc("VEC3", new Int8Array(N), true)).setAttribute("COLOR_0", acc("VEC3", new Uint16Array(Q), true)).setAttribute("_SLOT", acc("SCALAR", new Uint8Array(L))).setAttribute("JOINTS_0", acc("VEC4", new Uint8Array(J))).setAttribute("WEIGHTS_0", acc("VEC4", new Uint8Array(W), true));
    rootNode.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)).setSkin(rig));
  }
  const glb = await new NodeIO().writeBinary(doc); writeFileSync(join(root, `public/character/${file}.glb`), glb); console.log(file, (glb.length / 1024) | 0, "KB", report.join(" "));
}
await write("super", 1);
await write("super-lite", 0.32);
