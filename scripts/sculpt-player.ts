// Nặn nhân vật đi trong phố rồi lưu thành public/models/player.glb.
// Chạy lại khi muốn đổi dáng hoặc quần áo: npx tsx scripts/sculpt-player.ts
// Đầu dùng đúng "fixed head base" của Mini (lib/character3d/head.ts). Cao 3 đầu, tổng 1,75 m.
import { writeFileSync } from "fs";
import { drawFace, paint, rgb, type Spot, type Surface } from "../lib/character3d/face";
import { headBase } from "../lib/character3d/head";
import { blend, ellipsoid, faceZ, flatten, gradient, smax, smin, sweep, taper, type Field, type Knot } from "../lib/character3d/sdf";
import type { Mesh, Vec3 } from "../lib/character3d/types";

/* ---------- Tạo bề mặt, giống lib/character3d/sculpt.ts ---------- */

function surface(f: Field, min: Vec3, max: Vec3, h: number): Surface {
  const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / h) + 1);
  const [nx, ny, nz] = n;
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const values = new Float32Array(nx * ny * nz);

  // Bỏ qua nhanh các khối ở xa bề mặt
  const B = 4;
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i < nx; i += B) {
        const c = f(min[0] + (i + 1.5) * h, min[1] + (j + 1.5) * h, min[2] + (k + 1.5) * h);
        const far = Math.abs(c) > h * B * 1.8;
        for (let z = k; z < Math.min(k + B, nz); z++)
          for (let y = j; y < Math.min(j + B, ny); y++)
            for (let x = i; x < Math.min(i + B, nx); x++)
              values[at(x, y, z)] = far ? c : f(min[0] + x * h, min[1] + y * h, min[2] + z * h);
      }

  const positions: number[] = [], normals: number[] = [], indices: number[] = [];
  const cell = new Int32Array(nx * ny * nz).fill(-1);
  const corner = new Float32Array(8);

  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let inside = 0;
        for (let c = 0; c < 8; c++) {
          corner[c] = values[at(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))];
          if (corner[c] < 0) inside++;
        }
        if (inside === 0 || inside === 8) continue;
        let sx = 0, sy = 0, sz = 0, count = 0;
        for (let c = 0; c < 8; c++)
          for (const bit of [1, 2, 4]) {
            if (c & bit) continue;
            const a = corner[c], b = corner[c | bit];
            if (a < 0 === b < 0) continue;
            const t = a / (a - b);
            sx += (c & 1) + (bit === 1 ? t : 0);
            sy += ((c >> 1) & 1) + (bit === 2 ? t : 0);
            sz += ((c >> 2) & 1) + (bit === 4 ? t : 0);
            count++;
          }
        let x = min[0] + (i + sx / count) * h;
        let y = min[1] + (j + sy / count) * h;
        let z = min[2] + (k + sz / count) * h;
        // Kéo điểm về đúng bề mặt cho mịn
        const g = gradient(f, x, y, z);
        const d = Math.max(-h / 2, Math.min(h / 2, f(x, y, z)));
        x -= g[0] * d; y -= g[1] * d; z -= g[2] * d;
        cell[at(i, j, k)] = positions.length / 3;
        positions.push(x, y, z);
        normals.push(...gradient(f, x, y, z));
      }

  const stride = [1, nx, nx * ny];
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const p = [i, j, k];
        const here = at(i, j, k);
        for (let axis = 0; axis < 3; axis++) {
          const u = (axis + 1) % 3, v = (axis + 2) % 3;
          if (p[axis] >= n[axis] - 1 || p[u] < 1 || p[v] < 1 || p[u] >= n[u] - 1 || p[v] >= n[v] - 1) continue;
          const a = values[here], b = values[here + stride[axis]];
          if (a < 0 === b < 0) continue;
          const q = [
            cell[here - stride[u] - stride[v]],
            cell[here - stride[v]],
            cell[here],
            cell[here - stride[u]],
          ];
          if (q.some((index) => index < 0)) continue;
          if (a >= 0) q.reverse();
          indices.push(q[0], q[1], q[2], q[0], q[2], q[3]);
        }
      }
  return { positions, normals, indices };
}


/* ---------- Thân và quần áo ---------- */

const HEIGHT = 1.75;
const DETAIL = 1.5; // lớn hơn = ít tam giác hơn, nhẹ máy hơn
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const sides = [-1, 1];
const base = headBase();
const { cy, rx, ry, field: head } = base;

const SH = { x: 0.25, y: 1.79, r: 0.095 };
const armPts: Vec3[] = [[0.205, 1.79, 0.095], [0.335, 1.64, 0.09], [0.43, 1.49, 0.08], [0.51, 1.35, 0.076], [0.585, 1.21, 0.062]];
const legPts: Vec3[] = [[0.135, 1.2, 0.13], [0.148, 1.0, 0.13], [0.152, 0.76, 0.112], [0.15, 0.52, 0.1], [0.152, 0.36, 0.1], [0.148, 0.22, 0.082], [0.146, 0.12, 0.072]];

const torsoAt = (grow: number): Field => flatten(blend(0.08,
  sweep(([[1.2, 0.262], [1.35, 0.238], [1.52, 0.216], [1.68, 0.228], [1.76, 0.222]] as const).map(([h, r]): Knot => [0, h, 0, r + grow])),
  ...sides.map((s) => sweep([[0, SH.y + 0.06, 0, 0.09 + grow], [s * (SH.x - 0.05), SH.y, 0, SH.r + grow]], 4)),
), 0.84);
const armAt = (s: number, grow: number) => sweep(armPts.map(([x, y, r], i): Knot => [s * x, y, i > 3 ? 0.02 : 0, r + grow]));
const legAt = (s: number, grow: number) => sweep(legPts.map(([x, y, r]): Knot => [s * x, y, 0, r + grow]));

const torso = torsoAt(0.045);
const sleeves = sides.map((s) => armAt(s, 0.036));
const sleeveEnd: Field = (x, y) => { // mặt cắt ở cổ tay, vuông góc với cẳng tay
  const ax = Math.abs(x) - 0.57, ay = y - 1.235; return ax * 0.47 - ay * 0.88;
};
const cuffs = sides.map((s) => sweep([[s * 0.553, 1.27, 0.014, 0.103], [s * 0.573, 1.232, 0.018, 0.1]], 3));
const hem: Field = flatten(sweep([[0, 1.17, 0, 0.318], [0, 1.215, 0, 0.312]], 3), 0.86);
const hoodieRaw: Field = (x, y, z) => {
  let d = smax(torso(x, y, z), 1.15 - y, 0.03);
  d = smin(d, smax(hem(x, y, z), Math.abs(y - 1.185) - 0.05, 0.025), 0.018);
  for (const i of [0, 1]) {
    const arm = smin(smax(sleeves[i](x, y, z), sleeveEnd(x, y, z), 0.02), smax(cuffs[i](x, y, z), Math.abs(sleeveEnd(x, y, z) + 0.018) - 0.033, 0.02), 0.014);
    d = smin(d, arm, 0.07);
  }
  return d;
};
// Mũ áo nằm sau gáy
const hood = blend(0.07,
  sweep([[0.14, 1.86, 0.17, 0.045], [0.215, 1.9, 0.03, 0.07], [0.16, 1.9, -0.17, 0.095], [0, 1.87, -0.245, 0.11], [-0.16, 1.9, -0.17, 0.095], [-0.215, 1.9, 0.03, 0.07], [-0.14, 1.86, 0.17, 0.045]], 5),
);
const pocket = ellipsoid(0, 1.33, 0.21, 0.17, 0.085, 0.035);
const neckHole = ellipsoid(0, 1.97, 0.03, 0.125, 0.13, 0.15);
const hoodie: Field = (x, y, z) => smax(smin(smin(hoodieRaw(x, y, z), pocket(x, y, z), 0.02), hood(x, y, z), 0.035), -neckHole(x, y, z), 0.02);

const pantLegs = sides.map((s) => legAt(s, 0.034));
const rolls = sides.map((s) => sweep([[s * 0.152, 0.33, 0, 0.142], [s * 0.152, 0.385, 0, 0.146]], 3));
const pants: Field = (x, y, z) => {
  const hips = ellipsoid(0, 1.16, 0, 0.27, 0.16, 0.225)(x, y, z);
  let d = hips;
  for (const i of [0, 1]) {
    const leg = smin(smax(pantLegs[i](x, y, z), 0.33 - y, 0.01), smax(rolls[i](x, y, z), Math.abs(y - 0.358) - 0.038, 0.022), 0.01);
    d = Math.min(d, smin(hips, leg, 0.08));
  }
  return d;
};
const socks: Field = (x, y, z) => Math.min(...sides.map((s, i) => smax(legAt(s, 0.012)(x, y, z), Math.max(y - 0.4, 0.1 - y), 0.01)));

// Giày: mũi tròn, đế dày
const shoe = (s: number): Field => {
  const k = 1.42, ax = s * 0.15;
  const upper = blend(0.05,
    sweep([[ax, 0.095 * k, -0.045 * k, 0.07 * k], [ax + s * 0.008, 0.09 * k, 0.02 * k, 0.078 * k], [ax + s * 0.02, 0.066 * k, 0.1 * k, 0.07 * k], [ax + s * 0.026, 0.06 * k, 0.13 * k, 0.062 * k]], 4),
    sweep([[ax, 0.13, -0.01, 0.1], [ax, 0.215, -0.015, 0.098]], 3));
  const sole = sweep([[ax, 0.05, -0.05 * k, 0.116], [ax + s * 0.01, 0.05, 0.03 * k, 0.118], [ax + s * 0.026, 0.05, 0.128 * k, 0.106]], 4);
  return (x, y, z) => smin(smax(upper(x, y, z), Math.max(0.03 - y, y - 0.24), 0.02), smax(sole(x, y, z), Math.max(0.004 - y, y - 0.07), 0.016), 0.006);
};
const shoes = sides.map(shoe);

const roundBox = (c: Vec3, h: Vec3, r: number): Field => (x, y, z) => {
  const q = [Math.abs(x - c[0]) - h[0] + r, Math.abs(y - c[1]) - h[1] + r, Math.abs(z - c[2]) - h[2] + r];
  return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(q[0], q[1], q[2]), 0) - r;
};
const bagBody = roundBox([0, 1.47, -0.335], [0.215, 0.27, 0.125], 0.1);
const bagPocket = roundBox([0, 1.345, -0.46], [0.15, 0.11, 0.05], 0.045);
const bagFlap: Field = (x, y, z) => smax(bagBody(x, y, z) - 0.016, 1.56 - 0.35 * x * x - y, 0.018);
const handle = sweep([[-0.06, 1.72, -0.34, 0.02], [-0.04, 1.79, -0.34, 0.02], [0.04, 1.79, -0.34, 0.02], [0.06, 1.72, -0.34, 0.02]], 4);
const straps: Field = (x, y, z) => smax(hoodieRaw(x, y, z) - 0.026, Math.max(Math.abs(Math.abs(x) - 0.185 + 0.05 * smooth(1.55, 1.85, y)) - 0.036, 1.3 - y, -0.2 - z), 0.016);
const bag: Field = (x, y, z) => Math.min(smin(bagBody(x, y, z), bagPocket(x, y, z), 0.015), bagFlap(x, y, z), handle(x, y, z), straps(x, y, z));

/* ---------- Tóc: bồng, mái lệch ---------- */

const cap = ellipsoid(0, cy + 0.05, -0.035, rx * 1.07, ry * 1.06, 0.535);
const faceCut = ellipsoid(0, cy - 0.27, 0.5, 0.44, 0.45, 0.46);
const nape: Field = (x, y, z) => (cy - 0.3 + 0.12 * smooth(-0.3, 0.15, z)) - y;
const lock = (pts: Knot[]) => sweep(pts, 5);
const bangs = [
  lock([[0.1, cy + 0.44, 0.3, 0.12], [0.0, cy + 0.3, 0.44, 0.095], [-0.1, cy + 0.15, 0.485, 0.055], [-0.15, cy + 0.06, 0.48, 0.012]]),
  lock([[0.0, cy + 0.44, 0.28, 0.12], [-0.17, cy + 0.3, 0.4, 0.1], [-0.28, cy + 0.14, 0.425, 0.06], [-0.325, cy + 0.02, 0.39, 0.012]]),
  lock([[-0.1, cy + 0.4, 0.2, 0.12], [-0.33, cy + 0.22, 0.28, 0.1], [-0.44, cy + 0.02, 0.27, 0.06], [-0.465, cy - 0.16, 0.22, 0.012]]),
  lock([[0.1, cy + 0.44, 0.28, 0.12], [0.16, cy + 0.3, 0.42, 0.095], [0.13, cy + 0.17, 0.475, 0.055], [0.06, cy + 0.08, 0.5, 0.012]]),
  lock([[0.12, cy + 0.43, 0.26, 0.12], [0.3, cy + 0.27, 0.34, 0.1], [0.35, cy + 0.12, 0.38, 0.058], [0.33, cy + 0.02, 0.4, 0.012]]),
  lock([[0.16, cy + 0.4, 0.18, 0.12], [0.4, cy + 0.2, 0.22, 0.1], [0.475, cy + 0.0, 0.21, 0.058], [0.475, cy - 0.17, 0.18, 0.012]]),
];
const tufts = [
  lock([[-0.02, cy + 0.5, -0.05, 0.07], [0.05, cy + 0.6, -0.1, 0.04], [0.13, cy + 0.62, -0.16, 0.008]]),
  ...[-0.3, -0.1, 0.1, 0.3].map((x) => lock([[x, cy - 0.05, -0.44 + x * x, 0.13], [x * 1.12, cy - 0.27, -0.42 + x * x, 0.085], [x * 1.25, cy - 0.41, -0.43 + x * x, 0.012]])),
  ...sides.map((s) => lock([[s * 0.47, cy + 0.06, -0.14, 0.11], [s * 0.525, cy - 0.16, -0.17, 0.07], [s * 0.55, cy - 0.31, -0.2, 0.012]])),
];
const hair: Field = (x, y, z) => {
  const rough = smax(smax(cap(x, y, z), -faceCut(x, y, z), 0.05), nape(x, y, z), 0.05);
  const groove = 0.007 * Math.cos(Math.atan2(x, z + 0.02) * 17 + y * 5) * smooth(cy + 0.5, cy + 0.2, y);
  let d = rough + groove;
  for (const f of bangs) d = smin(d, f(x, y, z), 0.028);
  for (const f of tufts) d = smin(d, f(x, y, z), 0.035);
  return d;
};

/* ---------- Ghép màu ---------- */

const skin = rgb("#FFE0CF"), skinShade = rgb("#D98A7E"), pink = rgb("#F79A9A");
const neckSkin = sweep([[0, 1.72, -0.015, 0.1], [0, cy - ry * 0.68, -0.015, 0.098]], 3);
const everything: Field = (x, y, z) => {
  const near = y > 1.9 ? Math.min(head(x, y, z), hair(x, y, z)) : 9;
  return Math.min(near, neckSkin(x, y, z), hoodie(x, y, z), pants(x, y, z), bag(x, y, z), shoes[0](x, y, z), shoes[1](x, y, z), y);
};

const ex = rx * 0.47, cheekX = rx * 0.64;
const spots: Spot[] = [
  ...sides.map((s) => ({ at: [s * cheekX, base.cheekY, faceZ(base.face, s * cheekX, base.cheekY)] as Vec3, radius: 0.13, amount: 0.62 })),
  ...sides.map((s) => ({ at: [s * (rx + 0.05), base.earY, 0.02] as Vec3, radius: 0.12, amount: 0.5 })),
  { at: [0, base.noseY, faceZ(head, 0, base.noseY)], radius: 0.035, amount: 0.34 },
];

type Kind = "head" | "neck" | "top" | "hand" | "pants" | "sock" | "shoe" | "bag";
const pieces: { kind: Kind; mesh: Mesh }[] = [];
const add = (kind: Kind, f: Field, lo: Vec3, hi: Vec3, h: number, color: string, shade: string) => {
  const s = surface(f, lo, hi, h * DETAIL), t = s.indices as number[], p = s.positions as number[];
  // bỏ các tam giác nằm khuất bên trong, không ai nhìn thấy
  const deep = Array.from({ length: p.length / 3 }, (_, i) => everything(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]) < -0.03);
  const keep: number[] = [];
  for (let i = 0; i < t.length; i += 3) if (!(deep[t[i]] && deep[t[i + 1]] && deep[t[i + 2]])) keep.push(t[i], t[i + 1], t[i + 2]);
  const order = new Map<number, number>(), pos: number[] = [], nor: number[] = [];
  const indices = keep.map((v) => {
    if (!order.has(v)) { order.set(v, order.size); for (let k = 0; k < 3; k++) { pos.push(p[v * 3 + k]); nor.push(s.normals[v * 3 + k]); } }
    return order.get(v)!;
  });
  pieces.push({ kind, mesh: paint({ positions: pos, normals: nor, indices }, "body", rgb(color), rgb(shade), everything) });
};
// Mỗi mảng màu là một lớp vải riêng nên đường viền luôn sắc nét
const smaxed = (f: Field, limit: (y: number) => number): Field => (x, y, z) => smax(f(x, y, z) - 0.004, limit(y), 0.022);
const cut = (f: Field, grow: number, limit: Field): Field => (x, y, z) => smax(f(x, y, z) - grow, limit(x, y, z), 0.008);

pieces.push({ kind: "head", mesh: paint(surface(head, [-rx - 0.16, cy - ry - 0.08, -0.7], [rx + 0.16, cy + ry + 0.08, 0.7], 0.042), "head", skin, skinShade, everything, spots, pink) });
pieces.push({ kind: "neck", mesh: paint(surface(neckSkin, [-0.16, 1.6, -0.16], [0.16, 2.2, 0.14], 0.03), "body", skin, skinShade, everything) });
add("head", hair, [-0.72, cy - 0.5, -0.68], [0.72, cy + 0.74, 0.66], 0.024, "#63402F", "#2E1913");
const TEAL = "#3FB6A4", TEAL_DARK = "#1C6A66", TEAL_TRIM = "#2F9385", CREAM = "#FFF1DA", CREAM_DARK = "#C6A995";
add("top", hoodie, [-0.74, 1.08, -0.42], [0.74, 2.08, 0.36], 0.022, TEAL, TEAL_DARK);
add("top", cut(hoodieRaw, 0.006, (x, y) => Math.max(Math.abs(y - 1.182) - 0.05, Math.abs(x) - 0.4)), [-0.44, 1.08, -0.42], [0.44, 1.28, 0.42], 0.016, TEAL_TRIM, TEAL_DARK);
add("top", cut(hoodieRaw, 0.006, (x, y, z) => Math.max(Math.abs(y - 1.545) - 0.048, 0.04 - z, Math.abs(x) - 0.27)), [-0.34, 1.45, 0], [0.34, 1.64, 0.36], 0.014, CREAM, CREAM_DARK);
for (const s of sides)
  add("top", cut(hoodieRaw, 0.006, (x, y, z) => Math.max(-0.052 - sleeveEnd(x, y, z), 0.45 - s * x)), [s * 0.56 - 0.2, 1.08, -0.18], [s * 0.56 + 0.2, 1.42, 0.2], 0.014, TEAL_TRIM, TEAL_DARK);
add("pants", pants, [-0.36, 0.28, -0.3], [0.36, 1.4, 0.3], 0.024, "#34466F", "#18213D");
sides.forEach((s, i) => add("pants", smaxed(rolls[i], (y) => Math.abs(y - 0.358) - 0.041), [s * 0.152 - 0.18, 0.28, -0.18], [s * 0.152 + 0.18, 0.44, 0.18], 0.015, "#7F97C4", "#3F548A"));
add("sock", socks, [-0.3, 0.06, -0.16], [0.3, 0.44, 0.16], 0.026, "#FFF6E6", CREAM_DARK);
sides.forEach((s, i) => {
  const lo: Vec3 = [s * 0.16 - 0.19, -0.03, -0.25], hi: Vec3 = [s * 0.16 + 0.19, 0.28, 0.34];
  add("shoe", shoes[i], lo, hi, 0.019, "#E8573F", "#8C2A20");
  add("shoe", cut(shoes[i], 0.005, (_x, y) => y - 0.072), lo, hi, 0.014, "#FFF8EE", CREAM_DARK);
  add("shoe", cut(shoes[i], 0.006, (_x, y, z) => Math.max(0.185 + 0.25 * y - z, 0.06 - y)), lo, hi, 0.013, CREAM, CREAM_DARK);
  add("shoe", cut(shoes[i], 0.006, (_x, y) => 0.198 - y), lo, hi, 0.014, CREAM, CREAM_DARK);
});
const bagLo: Vec3 = [-0.32, 1.14, -0.56], bagHi: Vec3 = [0.32, 2.02, 0.34];
add("bag", (x, y, z) => smin(bagBody(x, y, z), bagPocket(x, y, z), 0.015), bagLo, bagHi, 0.022, "#F2B234", "#9A5D12");
add("bag", bagFlap, bagLo, bagHi, 0.018, "#DD9522", "#8A4E10");
add("bag", (x, y, z) => Math.min(handle(x, y, z), straps(x, y, z)), bagLo, bagHi, 0.014, "#C97F1E", "#7A430D");

// Dây rút mũ áo
for (const s of sides) {
  const z = (y: number) => faceZ(hoodieRaw, s * 0.07, y) + 0.006;
  add("top", sweep([[s * 0.085, 1.83, z(1.83) + 0.01, 0.012], [s * 0.075, 1.74, z(1.74), 0.012], [s * 0.07, 1.65, z(1.65), 0.012], [s * 0.07, 1.63, z(1.63), 0.019]], 4), [s * 0.08 - 0.06, 1.58, 0.1], [s * 0.08 + 0.06, 1.9, 0.4], 0.012, CREAM, CREAM_DARK);
}

// Bàn tay mũm mĩm
for (const side of sides) {
  const k = 1.42, reach = [0.5, 0.86];
  const wrist: Vec3 = [side * 0.585, 1.21, 0.02];
  const at = (along: number, sideways: number, forward = 0): Vec3 => [
    wrist[0] + (side * reach[0] * along + reach[1] * sideways) * k,
    wrist[1] + (-reach[1] * along + side * reach[0] * sideways) * k,
    wrist[2] + (0.06 * along + forward) * k,
  ];
  const c = at(0.048, 0);
  const palm = blend(0.022, taper(at(-0.04, 0), at(0.02, 0), 0.05, 0.055),
    ellipsoid(c[0], c[1], c[2], 0.053 * k, 0.056 * k, 0.04 * k),
    taper(at(0.025, -side * 0.032, 0.018), at(0.078, -side * 0.062, 0.034), 0.023 * k, 0.018 * k));
  const fingers = [-1.5, -0.5, 0.5, 1.5].map((n) => taper(at(0.075, n * 0.022), at(0.075 + (Math.abs(n) > 1 ? 0.024 : 0.036), n * 0.022, 0.014), 0.0185 * k, 0.0165 * k));
  const hand = blend(0.01, palm, ...fingers);
  pieces.push({ kind: "hand", mesh: paint(surface(hand, [wrist[0] - 0.22, wrist[1] - 0.25, -0.12], [wrist[0] + 0.22, wrist[1] + 0.1, 0.18], 0.018), "body", skin, skinShade, everything, [{ at: at(0.11, 0), radius: 0.08, amount: 0.3 }], pink) });
}

const face = drawFace(head, { ex, ey: base.eyeY, er: rx * 0.235, et: ry * 0.255, cheekX, cheekY: base.cheekY, mouthY: base.mouthY }, true);

/* ---------- Khung xương ---------- */

const bones: { name: string; parent: number; at: Vec3 }[] = [
  { name: "hips", parent: -1, at: [0, 1.16, 0] },
  { name: "spine", parent: 0, at: [0, 1.36, 0] },
  { name: "head", parent: 1, at: [0, 1.97, -0.01] },
  { name: "armL", parent: 1, at: [0.235, 1.77, 0] }, { name: "foreL", parent: 3, at: [0.43, 1.49, 0] },
  { name: "armR", parent: 1, at: [-0.235, 1.77, 0] }, { name: "foreR", parent: 5, at: [-0.43, 1.49, 0] },
  { name: "legL", parent: 0, at: [0.145, 1.1, 0] }, { name: "shinL", parent: 7, at: [0.15, 0.66, 0] }, { name: "footL", parent: 8, at: [0.147, 0.17, 0] },
  { name: "legR", parent: 0, at: [-0.145, 1.1, 0] }, { name: "shinR", parent: 10, at: [-0.15, 0.66, 0] }, { name: "footR", parent: 11, at: [-0.147, 0.17, 0] },
];
const upper = [0.57, -0.82], armRaw = sides.map((s) => armAt(s, 0.036)), torsoRaw = torsoAt(0.045);

function weights(kind: Kind, x: number, y: number, z: number): [number, number][] {
  const left = x > 0, ax = Math.abs(x);
  const arm = left ? 3 : 5, leg = left ? 7 : 10;
  if (kind === "head") return [[2, 1]];
  if (kind === "neck") { const h = smooth(1.86, 2.02, y); return [[1, 1 - h], [2, h]]; }
  if (kind === "hand") return [[arm + 1, 1]];
  if (kind === "bag") return [[1, 1]];
  if (kind === "shoe") return [[leg + 2, 1]];
  if (kind === "sock") { const f = smooth(0.26, 0.14, y); return [[leg + 1, 1 - f], [leg + 2, f]]; }
  if (kind === "pants") {
    const l = smooth(1.24, 1.0, y), k = smooth(0.76, 0.56, y), share = smooth(-0.07, 0.07, x);
    const main = left ? share : 1 - share;
    return [[0, 1 - l], [leg, l * (1 - k) * main], [leg + 1, l * k], [left ? 10 : 7, l * (1 - k) * (1 - main)]];
  }
  const along = (ax - 0.235) * upper[0] + (y - 1.77) * upper[1];
  const near = smooth(-0.07, 0.07, torsoRaw(x, y, z) - armRaw[left ? 1 : 0](x, y, z));
  const a = ax > 0.1 ? Math.max(near * smooth(-0.06, 0.1, along), ax > 0.42 ? 1 : 0) : 0;
  const e = smooth(-0.09, 0.09, (ax - 0.43) * 0.5 + (y - 1.49) * -0.86);
  const h = smooth(1.42, 1.2, y) * (1 - a);
  return [[1, (1 - a) - h], [0, h], [arm, a * (1 - e)], [arm + 1, a * e]];
}

/* ---------- Ghi file GLB ---------- */

const S = HEIGHT / 3.128; // tính cả chỏm tóc
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const chunks: Buffer[] = []; let size = 0;
const views: object[] = [], accessors: object[] = [];
function accessor(data: Float32Array | Uint8Array | Uint16Array | Uint32Array | Int8Array, type: string, count: number, target?: number, extra: object = {}) {
  const componentType = data instanceof Float32Array ? 5126 : data instanceof Uint32Array ? 5125 : data instanceof Uint16Array ? 5123 : data instanceof Int8Array ? 5120 : 5121;
  const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength), pad = (4 - (b.length % 4)) % 4;
  const stride = target === 34962 ? { byteStride: b.length / count } : {};
  views.push({ buffer: 0, byteOffset: size, byteLength: b.length, ...(target ? { target } : {}), ...stride });
  chunks.push(b, Buffer.alloc(pad)); size += b.length + pad;
  accessors.push({ bufferView: views.length - 1, componentType, count, type, ...extra });
  return accessors.length - 1;
}
function primitive(list: { mesh: Mesh; kind?: Kind }[], origin: Vec3, material: number, skinned: boolean) {
  const n = list.reduce((s, p) => s + p.mesh.positions.length / 3, 0);
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), joints = new Uint8Array(n * 4), w = new Uint8Array(n * 4), idx: number[] = [];
  const lo = [9, 9, 9], hi = [-9, -9, -9]; let o = 0;
  for (const { mesh: m, kind } of list) {
    for (const i of m.indices) idx.push(i + o);
    for (let i = 0; i < m.positions.length / 3; i++, o++) {
      const p = [0, 1, 2].map((k) => m.positions[i * 3 + k]);
      for (let k = 0; k < 3; k++) {
        pos[o * 3 + k] = (p[k] - origin[k]) * S; lo[k] = Math.min(lo[k], pos[o * 3 + k]); hi[k] = Math.max(hi[k], pos[o * 3 + k]);
        nor[o * 4 + k] = Math.round(Math.max(-1, Math.min(1, m.normals[i * 3 + k])) * 127);
        col[o * 4 + k] = Math.round(toLinear(Math.max(0, Math.min(1, m.colors[i * 3 + k]))) * 255);
      }
      col[o * 4 + 3] = 255;
      if (skinned) {
        const ws = weights(kind!, p[0], p[1], p[2]).map(([b, v]) => [b, Math.round(v * 255)]).sort((a, b) => b[1] - a[1]);
        ws[0][1] += 255 - ws.reduce((s, q) => s + q[1], 0);
        ws.forEach(([b, v], k) => { joints[o * 4 + k] = v ? b : 0; w[o * 4 + k] = v; });
      }
    }
  }
  const attributes: Record<string, number> = {
    POSITION: accessor(pos, "VEC3", n, 34962, { min: lo, max: hi }),
    NORMAL: accessor(nor, "VEC3", n, 34962, { normalized: true }),
    COLOR_0: accessor(col, "VEC4", n, 34962, { normalized: true }),
  };
  if (skinned) { attributes.JOINTS_0 = accessor(joints, "VEC4", n, 34962); attributes.WEIGHTS_0 = accessor(w, "VEC4", n, 34962, { normalized: true }); }
  const indices = accessor(n < 65536 ? new Uint16Array(idx) : new Uint32Array(idx), "SCALAR", idx.length, 34963);
  console.log("điểm", n, "tam giác", idx.length / 3, "cao", hi[1].toFixed(3));
  return { attributes, indices, material };
}
const headAt = bones[2].at;
const faceOf = (test: (m: Mesh) => boolean) => face.filter(test).map((mesh) => ({ mesh }));
const meshes = [
  { name: "body", primitives: [primitive(pieces, [0, 0, 0], 0, true)] },
  { name: "face", primitives: [primitive(faceOf((m) => !m.eyes), headAt, 0, false)] },
  { name: "eyesOpen", primitives: [primitive(faceOf((m) => m.eyes === "open"), headAt, 1, false)] },
  { name: "eyesClosed", primitives: [primitive(faceOf((m) => m.eyes === "closed"), headAt, 0, false)] },
];
const inverse = new Float32Array(bones.flatMap((b) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.at[0] * S, -b.at[1] * S, -b.at[2] * S, 1]));
const ibm = accessor(inverse, "MAT4", bones.length);
const nodes: Record<string, unknown>[] = bones.map((b, i) => {
  const p = b.parent < 0 ? [0, 0, 0] : bones[b.parent].at;
  const children = bones.flatMap((c, j) => (c.parent === i ? [j] : [])).concat(i === 2 ? [14, 15, 16] : []);
  return { name: b.name, translation: b.at.map((v, k) => (v - p[k]) * S), ...(children.length ? { children } : {}) };
});
nodes.push({ name: "body", mesh: 0, skin: 0 }, { name: "face", mesh: 1 }, { name: "eyesOpen", mesh: 2 }, { name: "eyesClosed", mesh: 3 });
const json = {
  asset: { version: "2.0", generator: "scripts/sculpt-player.ts" }, extensionsUsed: ["KHR_mesh_quantization"], extensionsRequired: ["KHR_mesh_quantization"], scene: 0, scenes: [{ nodes: [0, 13] }], nodes, meshes,
  skins: [{ joints: bones.map((_, i) => i), inverseBindMatrices: ibm, skeleton: 0 }],
  materials: [
    { name: "cloth", pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.85 } },
    { name: "gloss", pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.3 } },
  ],
  accessors, bufferViews: views, buffers: [{ byteLength: size }],
};
let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]);
const head12 = Buffer.alloc(12), h1 = Buffer.alloc(8), h2 = Buffer.alloc(8);
head12.write("glTF", 0); head12.writeUInt32LE(2, 4); head12.writeUInt32LE(12 + 8 + text.length + 8 + size, 8);
h1.writeUInt32LE(text.length, 0); h1.write("JSON", 4); h2.writeUInt32LE(size, 0); h2.writeUInt32LE(0x004e4942, 4);
writeFileSync(process.argv[2] ?? "public/models/player.glb", Buffer.concat([head12, h1, text, h2, ...chunks]));
