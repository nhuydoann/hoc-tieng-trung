// Nặn các mảnh ghép cho người bán hàng và người đi đường, lưu thành public/ximending/people.glb.
// Mỗi mảnh (kiểu tóc, áo, tạp dề, mũ…) là một hình riêng. Game chọn mảnh và tô màu cho từng người, xem src/data/people.ts.
// Màu trong file không phải màu thật: đỏ = màu chính, lục = chỗ khuất bóng, lam = chỗ ửng hồng.
// Chạy lại khi muốn đổi: npx tsx scripts/sculpt-people.ts
import { writeFileSync } from "fs";
import { paint, type Spot } from "../lib/character3d/face";
import { headBase } from "../lib/character3d/head";
import { blend, ellipsoid, faceZ, flatten, gradient, smax, smin, sweep, taper, type Field, type Knot } from "../lib/character3d/sdf";
import type { Mesh, Vec3 } from "../lib/character3d/types";
import { S } from "../src/game/people/rig";
import { surface } from "./surface";

const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const sides = [-1, 1];
const base = headBase(), { cy, rx, ry, field: head } = base;
const any = (...f: Field[]): Field => (x, y, z) => { let d = 9; for (const g of f) d = Math.min(d, g(x, y, z)); return d; };
const cut = (f: Field, grow: number, limit: Field): Field => (x, y, z) => smax(f(x, y, z) - grow, limit(x, y, z), 0.026);
const roundBox = (c: Vec3, h: Vec3, r: number): Field => (x, y, z) => {
  const q = [Math.abs(x - c[0]) - h[0] + r, Math.abs(y - c[1]) - h[1] + r, Math.abs(z - c[2]) - h[2] + r];
  return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(q[0], q[1], q[2]), 0) - r;
};

/* ---------- Thân, áo ---------- */
const SH = { x: 0.25, y: 1.79, r: 0.095 };
const armPts: Vec3[] = [[0.205, 1.79, 0.095], [0.335, 1.64, 0.09], [0.43, 1.49, 0.08], [0.51, 1.35, 0.076], [0.585, 1.21, 0.062]];
const legPts: Vec3[] = [[0.135, 1.2, 0.13], [0.148, 1.0, 0.13], [0.152, 0.76, 0.112], [0.15, 0.52, 0.1], [0.152, 0.36, 0.1], [0.148, 0.22, 0.082], [0.146, 0.12, 0.072]];
const torso = flatten(blend(0.08,
  sweep(([[1.2, 0.262], [1.35, 0.238], [1.52, 0.216], [1.68, 0.228], [1.76, 0.222]] as const).map(([h, r]): Knot => [0, h, 0, r + 0.045])),
  ...sides.map((s) => sweep([[0, SH.y + 0.06, 0, 0.135], [s * (SH.x - 0.05), SH.y, 0, SH.r + 0.045]], 4))), 0.84);
const armAt = (s: number, grow: number) => sweep(armPts.map(([x, y, r], i): Knot => [s * x, y, i > 3 ? 0.02 : 0, r + grow]));
const legAt = (s: number, grow: number) => sweep(legPts.map(([x, y, r]): Knot => [s * x, y, 0, r + grow]));
const sleeves = sides.map((s) => armAt(s, 0.036)), wide = sides.map((s) => armAt(s, 0.06)), bare = sides.map((s) => armAt(s, 0.004));
const along: Field = (x, y) => (Math.abs(x) - 0.235) * 0.57 - (y - 1.77) * 0.82;
const sleeveEnd: Field = (x, y) => (Math.abs(x) - 0.57) * 0.47 - (y - 1.235) * 0.88;
const neckHole = ellipsoid(0, 1.99, 0.03, 0.13, 0.13, 0.16);
const bodyTo = (bottom: number): Field => (x, y, z) => smax(smax(torso(x, y, z), bottom - y, 0.07), -neckHole(x, y, z), 0.02);
const longTop: Field = (x, y, z) => { let d = bodyTo(1.13)(x, y, z); for (const i of [0, 1]) d = smin(d, smax(sleeves[i](x, y, z), sleeveEnd(x, y, z), 0.045), 0.07); return d; };
const tee: Field = (x, y, z) => { let d = bodyTo(1.11)(x, y, z); for (const i of [0, 1]) d = smin(d, smax(wide[i](x, y, z), along(x, y, z) - 0.28, 0.05), 0.06); return d; };
const arms: Field = (x, y, z) => smax(Math.min(bare[0](x, y, z), bare[1](x, y, z)), Math.max(0.2 - along(x, y, z), sleeveEnd(x, y, z) - 0.06), 0.01);
const hood = sweep([[0.14, 1.86, 0.17, 0.045], [0.215, 1.9, 0.03, 0.07], [0.16, 1.9, -0.17, 0.095], [0, 1.87, -0.245, 0.11], [-0.16, 1.9, -0.17, 0.095], [-0.215, 1.9, 0.03, 0.07], [-0.14, 1.86, 0.17, 0.045]], 5);
const hoodie: Field = (x, y, z) => smin(longTop(x, y, z), hood(x, y, z), 0.035);
const drape = flatten(sweep([[0, 0.8, 0, 0.345], [0, 1.0, 0, 0.325], [0, 1.24, 0, 0.3]], 4), 0.88);
const coat: Field = (x, y, z) => smin(longTop(x, y, z), smax(drape(x, y, z), 0.8 - y, 0.07), 0.04);
const front = any(torso, drape);
const apron = cut(front, 0.02, (x, y, z) => Math.max(-0.03 - z, Math.min(
  Math.max(Math.abs(x) - 0.27 - 0.1 * smooth(1.2, 0.9, y), Math.abs(y - 1.05) - 0.24),
  Math.max(Math.abs(x) - 0.175, Math.abs(y - 1.42) - 0.22),
  Math.max(Math.abs(Math.abs(x) - 0.15) - 0.03, Math.abs(y - 1.73) - 0.13))));
const vest = cut(torso, 0.026, (x, y, z) => Math.max(1.15 - y, z > 0 ? 0.055 + 0.16 * smooth(1.5, 1.85, y) - Math.abs(x) : -1, y - 1.86, Math.abs(x) - 0.3));
const sash = cut(front, 0.016, (x, y) => Math.max(Math.abs(x * 0.66 + (y - 1.52) * 0.75) - 0.036, Math.abs(x) - 0.3, 1.16 - y));
const pouch = roundBox([-0.35, 1.06, 0.07], [0.07, 0.14, 0.17], 0.06);
const bagBody = blend(0.015, roundBox([0, 1.47, -0.335], [0.215, 0.27, 0.125], 0.1), roundBox([0, 1.345, -0.46], [0.15, 0.11, 0.05], 0.045));
const straps = cut(longTop, 0.026, (x, y, z) => Math.max(Math.abs(Math.abs(x) - 0.185 + 0.05 * smooth(1.55, 1.85, y)) - 0.036, 1.3 - y, -0.2 - z));

/* ---------- Quần, váy, giày ---------- */
const pantLegs = sides.map((s) => legAt(s, 0.036));
const pants: Field = (x, y, z) => { const hips = ellipsoid(0, 1.16, 0, 0.272, 0.16, 0.228)(x, y, z); let d = hips; for (const i of [0, 1]) d = Math.min(d, smin(hips, smax(pantLegs[i](x, y, z), 0.24 - y, 0.05), 0.08)); return d; };
const skirt = (() => { const f = flatten(sweep([[0, 0.72, 0, 0.42], [0, 0.95, 0, 0.345], [0, 1.2, 0, 0.27]], 5), 0.88); return ((x, y, z) => smax(f(x, y, z) + 0.012 * Math.cos(Math.atan2(x, z) * 12) * smooth(1.15, 0.8, y), 0.73 - y, 0.06)) as Field; })();
const socks: Field = (x, y, z) => smax(Math.min(legAt(-1, 0.014)(x, y, z), legAt(1, 0.014)(x, y, z)), Math.max(y - 0.38, 0.1 - y), 0.02);
const legs: Field = (x, y, z) => smax(Math.min(legAt(-1, 0.006)(x, y, z), legAt(1, 0.006)(x, y, z)), Math.max(y - 0.95, 0.1 - y), 0.01);
const shoe = (s: number) => {
  const k = 1.42, ax = s * 0.15;
  const upper = blend(0.05,
    sweep([[ax, 0.095 * k, -0.045 * k, 0.07 * k], [ax + s * 0.008, 0.09 * k, 0.02 * k, 0.078 * k], [ax + s * 0.02, 0.066 * k, 0.1 * k, 0.07 * k], [ax + s * 0.026, 0.06 * k, 0.13 * k, 0.062 * k]], 4),
    sweep([[ax, 0.13, -0.01, 0.1], [ax, 0.215, -0.015, 0.098]], 3));
  const sole = sweep([[ax, 0.05, -0.05 * k, 0.118], [ax + s * 0.01, 0.05, 0.03 * k, 0.12], [ax + s * 0.026, 0.05, 0.128 * k, 0.108]], 4);
  return { upper: ((x, y, z) => smax(upper(x, y, z), Math.max(0.03 - y, y - 0.24), 0.02)) as Field, sole: ((x, y, z) => smax(sole(x, y, z), Math.max(0.004 - y, y - 0.07), 0.016)) as Field };
};

/* ---------- Tóc và mũ ---------- */
const lock = (pts: Knot[]) => sweep(pts, 4);
const faceCut = ellipsoid(0, cy - 0.27, 0.5, 0.44, 0.45, 0.46);
const capAt = (g: number) => ellipsoid(0, cy + 0.05, -0.035, rx * (1.07 + g), ry * (1.06 + g), 0.535 + g * 0.5);
const scalp = (g: number, nape: number, cutAt: Field = faceCut): Field => (x, y, z) => smax(smax(capAt(g)(x, y, z), -cutAt(x, y, z), 0.05), cy + nape + 0.12 * smooth(-0.3, 0.15, z) - y, 0.05) + 0.007 * Math.cos(Math.atan2(x, z + 0.02) * 15 + y * 5) * smooth(cy + 0.5, cy + 0.2, y);
const sweptBangs = [
  lock([[0.1, cy + 0.44, 0.3, 0.12], [0.0, cy + 0.3, 0.44, 0.095], [-0.1, cy + 0.15, 0.485, 0.055], [-0.15, cy + 0.08, 0.48, 0.02]]),
  lock([[0.0, cy + 0.44, 0.28, 0.12], [-0.17, cy + 0.3, 0.4, 0.1], [-0.28, cy + 0.14, 0.425, 0.06], [-0.325, cy + 0.04, 0.39, 0.02]]),
  lock([[-0.1, cy + 0.4, 0.2, 0.12], [-0.33, cy + 0.22, 0.28, 0.1], [-0.44, cy + 0.02, 0.27, 0.06], [-0.465, cy - 0.14, 0.22, 0.02]]),
  lock([[0.1, cy + 0.44, 0.28, 0.12], [0.16, cy + 0.3, 0.42, 0.095], [0.13, cy + 0.17, 0.475, 0.055], [0.06, cy + 0.1, 0.5, 0.02]]),
  lock([[0.12, cy + 0.43, 0.26, 0.12], [0.3, cy + 0.27, 0.34, 0.1], [0.35, cy + 0.12, 0.38, 0.058], [0.33, cy + 0.04, 0.4, 0.02]]),
  lock([[0.16, cy + 0.4, 0.18, 0.12], [0.4, cy + 0.2, 0.22, 0.1], [0.475, cy + 0.0, 0.21, 0.058], [0.475, cy - 0.15, 0.18, 0.02]]),
];
const straightBangs = [-0.3, -0.15, 0, 0.15, 0.3].map((x) => lock([[x * 0.8, cy + 0.42, 0.28 - x * x, 0.12], [x * 1.05, cy + 0.27, 0.44 - x * x * 1.3, 0.085], [x * 1.1, cy + 0.1, 0.475 - x * x * 1.4, 0.06]]));
const tails = [-0.3, -0.1, 0.1, 0.3].map((x) => lock([[x, cy - 0.05, -0.44 + x * x, 0.13], [x * 1.12, cy - 0.27, -0.42 + x * x, 0.085], [x * 1.25, cy - 0.4, -0.43 + x * x, 0.025]]));
const sideLocks = (to: number) => sides.map((s) => lock([[s * 0.44, cy + 0.2, 0.12, 0.13], [s * 0.53, cy - 0.08, 0.1, 0.095], [s * 0.53, cy + to, 0.1, 0.06]]));
const bobBack = ellipsoid(0, cy - 0.1, -0.13, 0.59, 0.5, 0.45);
const bobCut = ellipsoid(0, cy - 0.3, 0.52, 0.46, 0.62, 0.52);
const bob: Field = blend(0.04, scalp(0, -0.3), (x, y, z) => smax(smax(bobBack(x, y, z), -bobCut(x, y, z), 0.05), cy - 0.47 - y, 0.05), ...straightBangs, ...sideLocks(-0.34));
const fall = flatten(sweep([[0, cy + 0.05, -0.24, 0.47], [0, cy - 0.4, -0.3, 0.42], [0, 1.72, -0.33, 0.36], [0, 1.45, -0.34, 0.25]], 5), 0.62);
const hair: Record<string, Field> = {
  short: blend(0.032, scalp(0, -0.3), ...sweptBangs, ...tails, ...sides.map((s) => lock([[s * 0.47, cy + 0.06, -0.14, 0.11], [s * 0.525, cy - 0.16, -0.17, 0.07], [s * 0.55, cy - 0.29, -0.2, 0.02]]))),
  crop: blend(0.05, scalp(-0.015, -0.26, ellipsoid(0, cy - 0.2, 0.52, 0.45, 0.5, 0.42)), lock([[-0.2, cy + 0.4, 0.26, 0.1], [0, cy + 0.43, 0.32, 0.11], [0.22, cy + 0.38, 0.25, 0.09]])),
  bob,
  long: blend(0.05, bob, fall),
  bun: blend(0.035, scalp(0, -0.27), ...sweptBangs.slice(0, 5), ellipsoid(0, cy + 0.6, -0.12, 0.2, 0.17, 0.2)),
  pony: blend(0.035, scalp(0, -0.27), ...straightBangs, ...sideLocks(-0.12), lock([[0, cy + 0.3, -0.5, 0.11], [0, cy + 0.2, -0.7, 0.16], [0, cy - 0.15, -0.76, 0.14], [0, cy - 0.5, -0.7, 0.05]])),
  curly: ((f: Field) => ((x, y, z) => f(x, y, z) - 0.02 - 0.034 * Math.sin(x * 15) * Math.sin(y * 15 + 1) * Math.sin(z * 15)) as Field)(blend(0.05, scalp(0.05, -0.3, ellipsoid(0, cy - 0.24, 0.52, 0.43, 0.46, 0.45)))),
};
const dome = ellipsoid(0, cy + 0.08, -0.03, rx * 1.19, ry * 1.2, 0.61);
const visor = ellipsoid(0, cy + 0.24, 0.52, 0.37, 0.05, 0.33);
const capHat: Field = (x, y, z) => smin(smax(dome(x, y, z), cy + 0.16 - y, 0.07), visor(x, y + 0.03 + 0.25 * (x * x), z), 0.05);
const straw: Field = (x, y, z) => smax((Math.hypot(x, z + 0.02) - (cy + 0.92 - y) * 1.35) * 0.595, cy + 0.26 - y, 0.05);
const ex = rx * 0.47;
const glasses = (() => { const z = faceZ(head, ex, base.eyeY) + 0.045, ring = (s: number) => sweep(Array.from({ length: 13 }, (_, i): Knot => [s * ex + Math.cos((i * Math.PI) / 6) * 0.155, base.eyeY + Math.sin((i * Math.PI) / 6) * 0.15, z - Math.abs(Math.cos((i * Math.PI) / 6)) * 0.01, 0.017]), 2); return any(ring(-1), ring(1), sweep([[-0.095, base.eyeY + 0.02, z, 0.016], [0, base.eyeY + 0.035, z + 0.02, 0.016], [0.095, base.eyeY + 0.02, z, 0.016]], 3), ...sides.map((s) => taper([s * (ex + 0.15), base.eyeY + 0.02, z - 0.01], [s * 0.53, base.eyeY + 0.03, 0.05], 0.016, 0.014))); })();

/* ---------- Ghép và tô ---------- */
const neckSkin = sweep([[0, 1.72, -0.015, 0.1], [0, cy - ry * 0.68, -0.015, 0.098]], 3);
const shoes = sides.map(shoe);
const around = any(head, scalp(0, -0.3), longTop, pants, neckSkin, shoes[0].upper, shoes[1].upper, (_x, y) => y);
const R: Vec3 = [1, 0, 0], G: Vec3 = [0, 1, 0], B: Vec3 = [0, 0, 1];
type Kind = "head" | "neck" | "top" | "torso" | "hand" | "pants" | "skirt" | "sock" | "shoe" | "eyes" | "mouth";
const chunks: { name: string; kind: Kind; mesh: Mesh }[] = [];
const add = (name: string, kind: Kind, f: Field, lo: Vec3, hi: Vec3, h: number, hide: Field | null = null, spots: Spot[] = []) => {
  const s = surface(f, lo, hi, h), t = s.indices as number[], p = s.positions as number[], deep = (v: number) => hide !== null && hide(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]) < -0.03;
  const keep: number[] = []; for (let i = 0; i < t.length; i += 3) if (!(deep(t[i]) && deep(t[i + 1]) && deep(t[i + 2]))) keep.push(t[i], t[i + 1], t[i + 2]);
  const order = new Map<number, number>(), pos: number[] = [], nor: number[] = [];
  const indices = keep.map((v) => { if (!order.has(v)) { order.set(v, order.size); for (let k = 0; k < 3; k++) { pos.push(p[v * 3 + k]); nor.push(s.normals[v * 3 + k]); } } return order.get(v)!; });
  chunks.push({ name, kind, mesh: paint({ positions: pos, normals: nor, indices }, "body", R, G, around, spots, B) });
};
const cheekX = rx * 0.64;
add("head", "head", head, [-rx - 0.16, cy - ry - 0.1, -0.7], [rx + 0.16, cy + ry + 0.1, 0.7], 0.06, scalp(-0.03, -0.24), [
  ...sides.map((s) => ({ at: [s * cheekX, base.cheekY, faceZ(base.face, s * cheekX, base.cheekY)] as Vec3, radius: 0.13, amount: 0.62 })),
  ...sides.map((s) => ({ at: [s * (rx + 0.05), base.earY, 0.02] as Vec3, radius: 0.12, amount: 0.5 })),
]);
add("neck", "neck", neckSkin, [-0.2, 1.6, -0.2], [0.2, 2.24, 0.18], 0.05);
for (const [n, f] of Object.entries(hair)) add(`hair-${n}`, "head", f, [-0.78, n === "long" ? 1.15 : cy - 0.66, -0.98], [0.78, cy + 0.88, 0.72], n === "curly" ? 0.052 : 0.055, smaxHead());
function smaxHead(): Field { return (x, y, z) => head(x, y, z) + 0.02; }
add("hat-cap", "head", capHat, [-0.75, cy + 0.08, -0.78], [0.75, cy + 0.86, 0.98], 0.06, smaxHead());
add("hat-straw", "head", straw, [-1.02, cy + 0.15, -1.02], [1.02, cy + 1.02, 1.02], 0.075, smaxHead());
add("glasses", "head", glasses, [-0.58, base.eyeY - 0.22, 0], [0.58, base.eyeY + 0.22, 0.62], 0.024);
const T: [Vec3, Vec3] = [[-0.76, 1.0, -0.44], [0.76, 2.1, 0.4]];
add("top-long", "top", longTop, ...T, 0.046); add("top-tee", "top", tee, ...T, 0.046); add("top-hoodie", "top", hoodie, ...T, 0.046);
add("top-coat", "top", coat, [-0.76, 0.72, -0.5], [0.76, 2.1, 0.5], 0.05);
add("arms", "top", arms, ...T, 0.04);
add("apron", "torso", apron, [-0.48, 0.72, -0.14], [0.48, 1.96, 0.5], 0.036, (x, y, z) => longTop(x, y, z) + 0.01);
add("vest", "torso", vest, [-0.42, 1.08, -0.42], [0.42, 1.98, 0.42], 0.036, (x, y, z) => longTop(x, y, z) + 0.01);
add("bag-side", "torso", any(sash, pouch), [-0.5, 0.84, -0.4], [0.44, 1.98, 0.42], 0.034, (x, y, z) => longTop(x, y, z) + 0.01);
add("bag-back", "torso", any(bagBody, straps), [-0.34, 1.12, -0.58], [0.34, 2.02, 0.36], 0.04, (x, y, z) => longTop(x, y, z) + 0.01);
add("pants", "pants", pants, [-0.4, 0.2, -0.34], [0.4, 1.42, 0.34], 0.05, (x, y, z) => smax(longTop(x, y, z), 1.2 - y, 0.01));
add("skirt", "skirt", skirt, [-0.52, 0.66, -0.48], [0.52, 1.46, 0.48], 0.05, (x, y, z) => smax(longTop(x, y, z), 1.2 - y, 0.01));
add("socks", "sock", socks, [-0.34, 0.04, -0.2], [0.34, 0.44, 0.2], 0.045, any(shoes[0].upper, shoes[1].upper));
add("legs", "pants", legs, [-0.34, 0.06, -0.2], [0.34, 1.0, 0.2], 0.045);
sides.forEach((s, i) => { const lo: Vec3 = [s * 0.16 - 0.22, -0.04, -0.28], hi: Vec3 = [s * 0.16 + 0.22, 0.3, 0.38]; add("shoes", "shoe", shoes[i].upper, lo, hi, 0.042, shoes[i].sole); add("soles", "shoe", shoes[i].sole, lo, hi, 0.036, shoes[i].upper); });
for (const side of sides) {
  const k = 1.42, w: Vec3 = [side * 0.585, 1.21, 0.02], at = (a: number, b: number, f = 0): Vec3 => [w[0] + (side * 0.5 * a + 0.86 * b) * k, w[1] + (-0.86 * a + side * 0.5 * b) * k, w[2] + (0.06 * a + f) * k], c = at(0.06, 0);
  add("hands", "hand", blend(0.03, taper(at(-0.04, 0), at(0.02, 0), 0.05, 0.055), ellipsoid(c[0], c[1], c[2], 0.06 * k, 0.07 * k, 0.045 * k), taper(at(0.025, -side * 0.032, 0.018), at(0.085, -side * 0.066, 0.034), 0.025 * k, 0.02 * k)), [w[0] - 0.24, w[1] - 0.26, -0.14], [w[0] + 0.24, w[1] + 0.12, 0.2], 0.034);
}

/* ---------- Mắt, mày, miệng: lớp mỏng ôm mặt ---------- */
type Pt = [number, number];
const layer = (name: string, kind: Kind, grid: Pt[][], lift: (x: number, y: number) => number, dim: (x: number, y: number) => number = () => 0) => {
  const positions: number[] = [], normals: number[] = [], colors: number[] = [], indices: number[] = [], cols = grid[0].length;
  for (const row of grid) for (const [x, y] of row) { const z = faceZ(head, x, y), g = gradient(head, x, y, z), h = lift(x, y), d = dim(x, y); positions.push(x + g[0] * h, y + g[1] * h, z + g[2] * h); normals.push(...g); colors.push(1 - d, d, 0); }
  for (let r = 0; r < grid.length - 1; r++) for (let c = 0; c < cols - 1; c++) { const a = r * cols + c, b = a + 1, d = a + cols, k = d + 1; if (r) indices.push(a, d, k, a, k, b); else indices.push(a, d, k); }
  chunks.push({ name, kind, mesh: { group: "face", positions: new Float32Array(positions), normals: new Float32Array(normals), colors: new Float32Array(colors), indices: new Uint32Array(indices) } });
};
const oval = (name: string, x: number, y: number, a: number, b: number, lift: number, dim?: (x: number, y: number) => number, seg = 18) => layer(name, "eyes", [0, 0.55, 1].map((r) => Array.from({ length: seg + 1 }, (_, i): Pt => [x + Math.cos((i / seg) * 2 * Math.PI) * a * r, y + Math.sin((i / seg) * 2 * Math.PI) * b * r])), () => lift, dim);
const stroke = (name: string, kind: Kind, a: Pt, m: Pt, b: Pt, width: number, lift: number, steps = 10) => {
  const rows: Pt[][] = [[], [], []];
  for (let i = 0; i <= steps; i++) { const t = i / steps, u = 1 - t, x = u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]; let dx = 2 * u * (m[0] - a[0]) + 2 * t * (b[0] - m[0]), dy = 2 * u * (m[1] - a[1]) + 2 * t * (b[1] - m[1]); const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const w = (width / 2) * (0.25 + 0.75 * Math.sin(Math.PI * t) ** 0.6); rows[0].push([x - dy * w, y + dx * w]); rows[1].push([x - dy * w, y + dx * w]); rows[2].push([x + dy * w, y - dx * w]); }
  layer(name, kind, rows, () => lift);
};
const er = rx * 0.235, et = ry * 0.255, ey = base.eyeY;
for (const s of sides) {
  const x = s * ex, ix = x - s * er * 0.08, iy = ey - et * 0.04, a = er * 0.78, b = et * 0.86;
  oval("eye-white", x, ey, er, et, 0.006); oval("eye-iris", ix, iy, a, b, 0.012, (_x, y) => Math.max(0, Math.min(1, 0.5 + (y - iy) / b))); oval("eye-dark", ix, iy + et * 0.06, a * 0.55, b * 0.55, 0.017, undefined, 14); oval("eye-white", ix - er * 0.27, iy + et * 0.36, er * 0.21, et * 0.2, 0.023, undefined, 10); oval("eye-white", ix + er * 0.3, iy - et * 0.38, er * 0.1, et * 0.09, 0.023, undefined, 8);
  stroke("eye-dark", "eyes", [x - s * er * 1.03, ey + et * 0.3], [x + s * er * 0.05, ey + et * 1.6], [x + s * er * 1.14, ey + et * 0.32], 0.042, 0.02, 12);
  for (const [f, at, out, up] of [[0.8, 0.66, 1.3, 0.95], [1.0, 0.45, 1.4, 0.58]]) stroke("lashes", "eyes", [x + s * er * f, ey + et * at], [x + (s * er * (f + out)) / 2, ey + (et * (at + up)) / 2], [x + s * er * out, ey + et * up], 0.024, 0.021, 4);
  stroke("brows", "head", [x - s * er * 0.62, ey + et * 1.62], [x + s * er * 0.08, ey + et * 1.93], [x + s * er * 0.86, ey + et * 1.62], 0.036, 0.008, 8);
}
stroke("mouth", "mouth", [-0.075, base.mouthY + 0.016], [0, base.mouthY - 0.036], [0.075, base.mouthY + 0.016], 0.02, 0.008, 10);
console.log("mắt", ey.toFixed(3), faceZ(head, ex, ey).toFixed(3), "miệng", base.mouthY.toFixed(3));

/* ---------- Gắn vào xương ---------- */
const upper = [0.57, -0.82];
function weights(kind: Kind, x: number, y: number, z: number): [number, number][] {
  const left = x > 0, ax = Math.abs(x), arm = left ? 3 : 5, leg = left ? 7 : 10;
  if (kind === "head") return [[2, 1]];
  if (kind === "eyes") return [[13, 1]];
  if (kind === "mouth") return [[14, 1]];
  if (kind === "neck") { const h = smooth(1.86, 2.02, y); return [[1, 1 - h], [2, h]]; }
  if (kind === "hand") return [[arm + 1, 1]];
  if (kind === "shoe") return [[leg + 2, 1]];
  if (kind === "sock") { const f = smooth(0.26, 0.14, y); return [[leg + 1, 1 - f], [leg + 2, f]]; }
  if (kind === "torso") { const h = smooth(1.42, 1.2, y); return [[1, 1 - h], [0, h]]; }
  if (kind === "skirt") { const l = smooth(1.1, 0.74, y) * 0.5, share = smooth(-0.3, 0.3, x); return [[0, 1 - l], [7, l * share], [10, l * (1 - share)]]; }
  if (kind === "pants") { const l = smooth(1.24, 1.0, y), k = smooth(0.76, 0.56, y), share = smooth(-0.07, 0.07, x), main = left ? share : 1 - share; return [[0, 1 - l], [leg, l * (1 - k) * main], [leg + 1, l * k], [left ? 10 : 7, l * (1 - k) * (1 - main)]]; }
  const al = (ax - 0.235) * upper[0] + (y - 1.77) * upper[1], near = smooth(-0.07, 0.07, torso(x, y, z) - sleeves[left ? 1 : 0](x, y, z));
  const a = ax > 0.1 ? Math.max(near * smooth(-0.06, 0.1, al), ax > 0.42 && y > 1.1 ? 1 : 0) : 0, e = smooth(-0.09, 0.09, (ax - 0.43) * 0.5 + (y - 1.49) * -0.86), h = smooth(1.42, 1.2, y) * (1 - a);
  return [[1, 1 - a - h], [0, h], [arm, a * (1 - e)], [arm + 1, a * e]];
}

/* ---------- Ghi file GLB ---------- */
const out: Buffer[] = []; let size = 0; const views: object[] = [], accessors: object[] = [];
function accessor(data: Float32Array | Uint8Array | Uint16Array | Int8Array, type: string, count: number, target: number, extra: object = {}) {
  const componentType = data instanceof Float32Array ? 5126 : data instanceof Uint16Array ? 5123 : data instanceof Int8Array ? 5120 : 5121, b = Buffer.from(data.buffer, data.byteOffset, data.byteLength), pad = (4 - (b.length % 4)) % 4;
  views.push({ buffer: 0, byteOffset: size, byteLength: b.length, target, ...(target === 34962 ? { byteStride: b.length / count } : {}) }); out.push(b, Buffer.alloc(pad)); size += b.length + pad;
  accessors.push({ bufferView: views.length - 1, componentType, count, type, ...extra }); return accessors.length - 1;
}
const names = [...new Set(chunks.map((c) => c.name))];
const meshes = names.map((name) => {
  const list = chunks.filter((c) => c.name === name), n = list.reduce((s, c) => s + c.mesh.positions.length / 3, 0);
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), joints = new Uint8Array(n * 4), w = new Uint8Array(n * 4), idx: number[] = [], lo = [9, 9, 9], hi = [-9, -9, -9]; let o = 0;
  for (const { mesh: m, kind } of list) {
    for (const i of m.indices) idx.push(i + o);
    for (let i = 0; i < m.positions.length / 3; i++, o++) {
      const p = [0, 1, 2].map((k) => m.positions[i * 3 + k]);
      for (let k = 0; k < 3; k++) { pos[o * 3 + k] = p[k] * S; lo[k] = Math.min(lo[k], pos[o * 3 + k]); hi[k] = Math.max(hi[k], pos[o * 3 + k]); nor[o * 4 + k] = Math.round(Math.max(-1, Math.min(1, m.normals[i * 3 + k])) * 127); col[o * 4 + k] = Math.round(Math.max(0, Math.min(1, m.colors[i * 3 + k])) * 255); }
      col[o * 4 + 3] = 255;
      const ws = weights(kind, p[0], p[1], p[2]).map(([b, v]) => [b, Math.round(v * 255)]).sort((a, b) => b[1] - a[1]); ws[0][1] += 255 - ws.reduce((s, q) => s + q[1], 0); ws.forEach(([b, v], k) => { joints[o * 4 + k] = v ? b : 0; w[o * 4 + k] = v; });
    }
  }
  console.log(name.padEnd(12), idx.length / 3);
  return { name, primitives: [{ attributes: { POSITION: accessor(pos, "VEC3", n, 34962, { min: lo, max: hi }), NORMAL: accessor(nor, "VEC3", n, 34962, { normalized: true }), COLOR_0: accessor(col, "VEC4", n, 34962, { normalized: true }), JOINTS_0: accessor(joints, "VEC4", n, 34962), WEIGHTS_0: accessor(w, "VEC4", n, 34962, { normalized: true }) }, indices: accessor(new Uint16Array(idx), "SCALAR", idx.length, 34963) }] };
});
const json = { asset: { version: "2.0", generator: "scripts/sculpt-people.ts" }, extensionsUsed: ["KHR_mesh_quantization"], extensionsRequired: ["KHR_mesh_quantization"], scene: 0, scenes: [{ nodes: names.map((_, i) => i) }], nodes: names.map((name, i) => ({ name, mesh: i })), meshes, accessors, bufferViews: views, buffers: [{ byteLength: size }] };
let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]);
const a12 = Buffer.alloc(12), h1 = Buffer.alloc(8), h2 = Buffer.alloc(8);
a12.write("glTF", 0); a12.writeUInt32LE(2, 4); a12.writeUInt32LE(28 + text.length + size, 8); h1.writeUInt32LE(text.length, 0); h1.write("JSON", 4); h2.writeUInt32LE(size, 0); h2.writeUInt32LE(0x004e4942, 4);
writeFileSync(process.argv[2] ?? "public/ximending/people.glb", Buffer.concat([a12, h1, text, h2, ...out]));
console.log("dung lượng", Math.round((28 + text.length + size) / 1024), "KB");
