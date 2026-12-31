// Nặn thân Soft Chibi bằng SDF (signed distance field): mỗi phần là một "cục đất sét",
// hòa vào nhau (smooth union) rồi mới tạo bề mặt, nên không có đường nối.
// Mini ≈ 3 đầu, nặn bằng code. Super dùng model có sẵn (super.ts).
import { drawFace, paint, rgb, type Spot, type Surface } from "./face";
import { headBase } from "./head";
import { superChibi } from "./super";
import { blend, ellipsoid, faceZ, flatten, gradient, smax, smin, sweep, taper, type Field, type Knot } from "./sdf";
import type { Gender, Group, Mesh, Ratio, Vec3 } from "./types";

/* ---------- Tạo bề mặt (surface nets) ---------- */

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

/* ---------- Số đo ---------- */
// Theo bảng tỷ lệ tham khảo: Mini đúng 3 đầu (đầu : thân : chân = 1 : 1 : 1), số đo riêng cho nam và nữ.

type Pair = [number, number]; // [độ cao, nửa bề ngang hoặc độ dày]
type Build = {
  torso: Pair[]; // từ hông lên ngực
  shoulder: { x: number; y: number; r: number };
  neck: number;
  arm: [number, number, number][]; // [lệch ngang so với vai, độ cao, độ dày]
  leg: [number, number, number][]; // [vị trí ngang, độ cao, độ dày]
  crotch: number;
  foot: number; // cỡ bàn chân
  hand: number; // cỡ bàn tay
  reach: Pair; // hướng bàn tay [xòe ngang, xuống]
  depth: number; // độ dày thân so với bề ngang
  soft: Pair; // độ bo chỗ nối [tay, chân]
};

const builds: Record<Gender, Build> = {
    female: {
      torso: [[1.23, 0.26], [1.35, 0.235], [1.52, 0.188], [1.68, 0.19], [1.77, 0.18]],
      shoulder: { x: 0.2, y: 1.8, r: 0.08 }, neck: 0.076,
      arm: [[-0.03, 1.8, 0.082], [0.1, 1.64, 0.076], [0.215, 1.49, 0.068], [0.305, 1.35, 0.065], [0.39, 1.2, 0.054]],
      leg: [[0.142, 1.2, 0.138], [0.148, 1.0, 0.132], [0.146, 0.76, 0.112], [0.14, 0.52, 0.096], [0.142, 0.36, 0.099], [0.135, 0.22, 0.078], [0.133, 0.12, 0.066]],
      crotch: 1.0, foot: 0.95, hand: 1.22,
      reach: [0.62, 0.78], depth: 0.81, soft: [0.07, 0.085],
    },
    male: {
      torso: [[1.22, 0.235], [1.35, 0.222], [1.52, 0.214], [1.68, 0.238], [1.76, 0.235]],
      shoulder: { x: 0.265, y: 1.8, r: 0.102 }, neck: 0.096,
      arm: [[-0.045, 1.8, 0.1], [0.08, 1.64, 0.09], [0.185, 1.49, 0.08], [0.27, 1.35, 0.077], [0.35, 1.2, 0.063]],
      leg: [[0.135, 1.2, 0.126], [0.148, 1.0, 0.125], [0.152, 0.76, 0.11], [0.15, 0.52, 0.099], [0.153, 0.36, 0.105], [0.148, 0.22, 0.088], [0.146, 0.12, 0.077]],
      crotch: 1.0, foot: 1.05, hand: 1.32,
      reach: [0.62, 0.78], depth: 0.81, soft: [0.07, 0.085],
    },
};

/* ---------- Nặn nhân vật ---------- */

export function sculpt(gender: Gender, ratio: Ratio): Mesh[] {
  if (ratio === "super") return superChibi(gender); // model có sẵn, xem super.ts
  const s = builds[gender];
  const base = headBase(); // không phụ thuộc giới tính
  const { cy, rx, ry, noseY, earY, face: faceShape, field: head } = base;

  // Thân: một khối liền từ hông lên ngực, vai xuôi, cổ ngắn
  const { x: sx, y: sy, r: sr } = s.shoulder;
  const torso = flatten(blend(0.07,
    sweep(s.torso.map(([h, r]): Knot => [0, h, 0, r])),
    ...[-1, 1].map((side) => sweep([[0, sy + 0.07, 0, s.neck], [side * (sx - 0.05), sy, 0, sr]], 4)),
  ), s.depth);
  const neck = sweep([[0, sy, -0.015, s.neck * 1.08], [0, cy - ry * 0.68, -0.015, s.neck]], 3);
  const trunk = blend(0.06, torso, neck);

  const arms = [-1, 1].map((side) => {
    const knots = s.arm.map(([out, h, r], i): Knot => [side * (sx + out), h, i === s.arm.length - 1 ? 0.025 : 0, r]);
    const last = knots[knots.length - 1];
    const before = knots[knots.length - 2];
    const len = Math.hypot(last[0] - before[0], last[1] - before[1], last[2] - before[2]);
    const along = [0, 1, 2].map((i) => (last[i] - before[i]) / len) as Vec3;
    return { field: sweep(knots), elbow: [knots[2][0], knots[2][1], knots[2][2]] as Vec3, wrist: [last[0], last[1], last[2]] as Vec3, along, side };
  });

  const legs = [-1, 1].map((side) => {
    const limb = sweep(s.leg.map(([x, h, r]): Knot => [side * x, h, 0, r]));
    const k = s.foot;
    const ax = side * s.leg[s.leg.length - 1][0];
    // bàn chân: gót tròn, mu bàn chân, mũi chân hơi xòe ra ngoài, đế phẳng
    const foot = sweep([
      [ax, 0.064 * k, -0.04 * k, 0.058 * k],
      [ax + side * 0.008, 0.068 * k, 0.015 * k, 0.07 * k],
      [ax + side * 0.028, 0.055 * k, 0.085 * k, 0.064 * k],
      [ax + side * 0.042, 0.048 * k, 0.125 * k, 0.052 * k],
    ], 4);
    const field: Field = (px, py, pz) => smin(limb(px, py, pz), smax(foot(px, py, pz), 0.008 - py, 0.02), 0.05);
    const knee = s.leg[Math.floor(s.leg.length / 2)];
    return { field, knee: [side * knee[0], knee[1], knee[2]] as Vec3, foot: [ax, 0.06, 0.15 * k] as Vec3 };
  });

  // Mỗi tay, chân chỉ hòa vào thân, không dính vào nhau
  const join = (limbs: { field: Field; k: number }[]): Field => (px, py, pz) => {
    const t = trunk(px, py, pz);
    let d = t;
    for (const l of limbs) d = Math.min(d, smin(t, l.field(px, py, pz), l.k));
    return d;
  };
  const body = join([...arms.map((a) => ({ field: a.field, k: s.soft[0] })), ...legs.map((l) => ({ field: l.field, k: s.soft[1] }))]);
  const all: Field = (px, py, pz) => smin(body(px, py, pz), head(px, py, pz), 0.055);

  const skin = rgb("#FFE3D5"), skinShade = rgb("#DC8D85"), pink = rgb("#F79A9A");
  const reach = sx + s.arm[s.arm.length - 1][0] + 0.18;
  const bounds = Math.max(reach, 0.62);
  // Đầu là một mảnh riêng, lấy đúng từ head base
  const headSurface = surface(head, [-rx - 0.16, cy - ry - 0.08, -0.7], [rx + 0.16, cy + ry + 0.08, 0.7], 0.021);
  // Thân thêm một "cổ áo da" bo mềm chỗ cổ gắn vào đầu, nằm ngoài head base nên đầu không bị đổi
  const collarTop = cy - ry * 0.55;
  const skinField: Field = (px, py, pz) => {
    const b = body(px, py, pz);
    const outside = Math.max(py - collarTop, Math.hypot(px, pz + 0.015) - s.neck - 0.12);
    return Math.min(b, smax(smin(b, head(px, py, pz) + 0.004, 0.055), outside, 0.004));
  };
  const skinSurface = surface(skinField, [-bounds, -0.03, -0.64], [bounds, collarTop + 0.1, 0.7], 0.021);

  // Số đo khuôn mặt tính theo đầu, lấy theo ảnh mẫu
  const ex = rx * 0.47, ey = base.eyeY;
  const cheekX = rx * 0.64, cheekY = base.cheekY;
  const spots: Spot[] = [
    ...[-1, 1].map((side) => ({ at: [side * cheekX, cheekY, faceZ(faceShape, side * cheekX, cheekY)] as Vec3, radius: 0.13, amount: 0.68 })),
    ...[-1, 1].map((side) => ({ at: [side * (rx + 0.05), earY, 0.02] as Vec3, radius: 0.12, amount: 0.5 })),
    { at: [0, noseY, faceZ(head, 0, noseY)], radius: 0.035, amount: 0.34 },
    ...arms.map((a) => ({ at: a.elbow, radius: 0.07, amount: 0.14 })),
    ...legs.map((l) => ({ at: [l.knee[0], l.knee[1], 0.09] as Vec3, radius: 0.085, amount: 0.22 })),
    ...legs.map((l) => ({ at: l.foot, radius: 0.09, amount: 0.3 })),
  ];
  const meshes = [
    paint(headSurface, "head", skin, skinShade, all, spots, pink),
    paint(skinSurface, "body", skin, skinShade, all, spots, pink),
  ];

  // Bàn tay nhỏ, mũm mĩm: các ngón khép sát, ngón cái tách ra
  for (const { side, wrist, along: forearm, field: armField } of arms) {
    const k = s.hand;
    const d: Vec3 = [side * s.reach[0], -s.reach[1], 0.06]; // hướng của bàn tay, hơi xòe ra
    const across: Vec3 = [s.reach[1], side * s.reach[0], 0];
    const move = (along: number, sideways: number, forward = 0): Vec3 => [
      wrist[0] + (d[0] * along + across[0] * sideways) * k,
      wrist[1] + (d[1] * along + across[1] * sideways) * k,
      wrist[2] + (d[2] * along + forward) * k,
    ];
    const palmAt = move(0.048, 0);
    const fingers = [-1.5, -0.5, 0.5, 1.5].map((n) => {
      const length = Math.abs(n) > 1 ? 0.024 : 0.036;
      return taper(move(0.075, n * 0.022), move(0.075 + length, n * 0.022, 0.014), 0.0175 * k, 0.0155 * k);
    });
    const palm = blend(0.022,
      armField,
      ellipsoid(palmAt[0], palmAt[1], palmAt[2], 0.053 * k, 0.056 * k, 0.04 * k),
      taper(move(0.025, -side * 0.032, 0.018), move(0.078, -side * 0.066, 0.034), 0.023 * k, 0.017 * k),
    );
    const shape = blend(0.009, palm, ...fingers);
    // chỉ giữ từ sát cổ tay trở xuống; nhích ra một chút để đè khít lên cẳng tay
    const hand: Field = (px, py, pz) => {
      const past = (px - wrist[0]) * forearm[0] + (py - wrist[1]) * forearm[1] + (pz - wrist[2]) * forearm[2];
      return smax(shape(px, py, pz) - 0.0008, -0.05 - past, 0.004);
    };
    const around: Field = (px, py, pz) => Math.min(hand(px, py, pz), all(px, py, pz));
    const tip = move(0.11, 0);
    const lo: Vec3 = [wrist[0] - 0.18 * k, wrist[1] - 0.17 * k, wrist[2] - 0.1 * k];
    const hi: Vec3 = [wrist[0] + 0.18 * k, wrist[1] + 0.12 * k, wrist[2] + 0.13 * k];
    meshes.push(paint(surface(hand, lo, hi, 0.0068), "body", skin, skinShade, around, [{ at: tip, radius: 0.055 * k, amount: 0.3 }], pink));
  }

  // Bodysuit trơn để kiểm tra dáng: là model riêng (nhóm "base"), tháo ra hay thay đồ khác đều được
  const neckline = sy + 0.035;
  const legCut = s.crotch - 0.03;
  const covered = join(legs.map((l) => ({ field: l.field, k: s.soft[1] })));
  const armholes = [-1, 1].map((side) => ellipsoid(side * (sx + 0.015), sy - 0.005, 0, sr * 1.12, sr * 1.75, 0.6));
  const suit: Field = (px, py, pz) => {
    let d = smax(covered(px, py, pz) - 0.013, smax(legCut - py, py - neckline, 0.01), 0.01);
    for (const hole of armholes) d = smax(d, -hole(px, py, pz), 0.012);
    return d;
  };
  meshes.push(paint(surface(suit, [-0.5, legCut - 0.05, -0.45], [0.5, neckline + 0.05, 0.45], 0.015), "base", rgb("#CDBFC6"), rgb("#8F7C86"), all));

  meshes.push(...drawFace(head, {
    ex, ey, er: rx * 0.235, et: ry * 0.255, cheekX, cheekY, mouthY: base.mouthY,
  }, gender === "male"));
  return meshes;
}
