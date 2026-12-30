// Nặn thân Soft Chibi bằng SDF (signed distance field): mỗi phần là một "cục đất sét",
// hòa vào nhau (smooth union) rồi mới tạo bề mặt, nên không có đường nối.
// Mini ≈ 3 đầu, Super ≈ 2 đầu. Đây vẫn là model tạm, GLB trong models.ts sẽ thay thế.
import type { Gender, Group, Mesh, Ratio, Vec3 } from "./types";

type Field = (x: number, y: number, z: number) => number;

/* ---------- Hình cơ bản và phép hòa trộn ---------- */

const ellipsoid = (cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): Field => (x, y, z) => {
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz;
  const k0 = Math.sqrt(a * a + b * b + c * c);
  const d = a / rx, e = b / ry, f = c / rz;
  const k1 = Math.sqrt(d * d + e * e + f * f);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};

// Thanh tròn hai đầu to nhỏ khác nhau (công thức của Inigo Quilez)
const taper = (a: Vec3, b: Vec3, r1: number, r2: number): Field => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const l2 = bx * bx + by * by + bz * bz;
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = px * bx + py * by + pz * bz;
    const u = t - l2;
    const qx = px * l2 - bx * t, qy = py * l2 - by * t, qz = pz * l2 - bz * t;
    const x2 = qx * qx + qy * qy + qz * qz;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(u) * a2 * u * u * l2 > k) return Math.sqrt(x2 + u * u * l2) * il2 - r2;
    if (Math.sign(t) * a2 * t * t * l2 < k) return Math.sqrt(x2 + t * t * l2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + t * rr) * il2 - r1;
  };
};

const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
const blend = (k: number, first: Field, ...rest: Field[]): Field => (x, y, z) => {
  let d = first(x, y, z);
  for (const f of rest) d = smin(d, f(x, y, z), k);
  return d;
};
const flatten = (f: Field, depth: number): Field => (x, y, z) => f(x, y, z / depth) * depth;

function gradient(f: Field, x: number, y: number, z: number): Vec3 {
  const e = 0.004;
  const gx = f(x + e, y, z) - f(x - e, y, z);
  const gy = f(x, y + e, z) - f(x, y - e, z);
  const gz = f(x, y, z + e) - f(x, y, z - e);
  const n = Math.hypot(gx, gy, gz) || 1;
  return [gx / n, gy / n, gz / n];
}

/* ---------- Tạo bề mặt (surface nets) ---------- */

type Surface = { positions: number[]; normals: number[]; indices: number[] };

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
// Theo ảnh mẫu: Mini ≈ 3 đầu, chân dài và gọn. Super ≈ 2,2 đầu, đầu to, tay chân mũm mĩm.

const heads: Record<Ratio, { y: number; size: Vec3 }> = {
  mini: { y: 2.47, size: [0.54, 0.53, 0.49] },
  super: { y: 1.8, size: [0.62, 0.56, 0.56] },
};
// legs/torso: hệ số chiều cao; wide: hệ số bề ngang; còn lại là bán kính tay chân
const fit: Record<Ratio, { legs: number; torso: number; wide: number; arm: Vec3; leg: [number, number, number, number] }> = {
  mini: { legs: 1, torso: 1, wide: 1, arm: [0.092, 0.07, 0.05], leg: [0.127, 0.086, 0.086, 0.06] },
  super: { legs: 0.62, torso: 0.66, wide: 1.1, arm: [0.104, 0.082, 0.056], leg: [0.134, 0.097, 0.09, 0.073] },
};
const shapes: Record<Gender, { shoulder: number; chest: number; waist: number; hip: number; chin: number }> = {
  female: { shoulder: 0.2, chest: 0.19, waist: 0.165, hip: 0.235, chin: 0.6 },
  male: { shoulder: 0.245, chest: 0.215, waist: 0.195, hip: 0.215, chin: 0.65 },
};

// Vị trí đầu, dùng để gắn tóc và phụ kiện sau này
export const headAnchor = (ratio: Ratio) => heads[ratio];

/* ---------- Màu ---------- */

const rgb = (hex: string): Vec3 => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Vec3;
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

type Spot = { at: Vec3; radius: number; amount: number };

function paint(s: Surface, group: Group, color: Vec3, shade: Vec3, occluder: Field | null, spots: Spot[] = [], tint?: Vec3): Mesh {
  const colors = new Float32Array(s.positions.length);
  for (let i = 0; i < s.positions.length; i += 3) {
    const [x, y, z] = [s.positions[i], s.positions[i + 1], s.positions[i + 2]];
    let c = color;
    if (tint)
      for (const spot of spots) {
        const d2 = (x - spot.at[0]) ** 2 + (y - spot.at[1]) ** 2 + (z - spot.at[2]) ** 2;
        const w = spot.amount * Math.exp(-d2 / (spot.radius * spot.radius));
        if (w > 0.01) c = mix(c, tint, w);
      }
    if (occluder) {
      // Đổ bóng nhẹ ở chỗ lõm và chỗ tiếp giáp (ambient occlusion)
      let ao = 0;
      for (const [step, weight] of [[0.03, 0.45], [0.07, 0.35], [0.14, 0.2]]) {
        const free = occluder(x + s.normals[i] * step, y + s.normals[i + 1] * step, z + s.normals[i + 2] * step);
        ao += weight * Math.max(0, Math.min(1, (step - free) / step));
      }
      c = mix(c, shade, Math.min(1, ao) * 0.55);
    }
    colors.set(c, i);
  }
  return {
    group,
    positions: new Float32Array(s.positions),
    normals: new Float32Array(s.normals),
    colors,
    indices: new Uint32Array(s.indices),
  };
}

/* ---------- Mắt, mày, miệng: các lớp mỏng ôm sát mặt ---------- */

type Point = [number, number];
type Lift = (x: number, y: number) => number; // độ nổi lên khỏi da
type Ink = string | ((x: number, y: number) => Vec3);

function faceZ(head: Field, x: number, y: number) {
  let z = 1.2;
  for (let i = 0; i < 80; i++) {
    const d = head(x, y, z);
    if (d < 0.0005) break;
    z -= Math.max(d * 0.8, 0.0005);
  }
  return z;
}

function decal(head: Field, grid: Point[][], lift: Lift, ink: Ink, finish?: Mesh["finish"]): Mesh {
  const positions: number[] = [], normals: number[] = [], colors: number[] = [], indices: number[] = [];
  const cols = grid[0].length;
  const e = 0.006;
  const solid = typeof ink === "string" ? rgb(ink) : null;
  for (const row of grid)
    for (const [x, y] of row) {
      const z = faceZ(head, x, y);
      const g = gradient(head, x, y, z);
      const h = lift(x, y);
      positions.push(x + g[0] * h, y + g[1] * h, z + g[2] * h);
      // pháp tuyến nghiêng theo độ lồi để mắt bắt sáng như một mặt cong
      const nx = g[0] - (lift(x + e, y) - lift(x - e, y)) / (2 * e);
      const ny = g[1] - (lift(x, y + e) - lift(x, y - e)) / (2 * e);
      const n = Math.hypot(nx, ny, g[2]);
      normals.push(nx / n, ny / n, g[2] / n);
      colors.push(...(solid ?? (ink as (x: number, y: number) => Vec3)(x, y)));
    }
  for (let r = 0; r < grid.length - 1; r++)
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, k = d + 1;
      indices.push(a, d, k, a, k, b);
    }
  return {
    group: "face",
    finish,
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(colors),
    indices: new Uint32Array(indices),
  };
}

// Hình bầu dục: các vòng tròn từ tâm ra ngoài
function oval(head: Field, x: number, y: number, rx: number, ry: number, lift: Lift, ink: Ink, finish?: Mesh["finish"]): Mesh {
  const grid: Point[][] = [];
  for (let r = 0; r <= 8; r++)
    grid.push(Array.from({ length: 41 }, (_, i): Point => {
      const a = (i / 40) * Math.PI * 2;
      return [x + Math.cos(a) * rx * (r / 8), y + Math.sin(a) * ry * (r / 8)];
    }));
  return decal(head, grid, lift, ink, finish);
}

// Nét cong, nhọn dần ở hai đầu
function stroke(head: Field, a: Point, mid: Point, b: Point, width: number, lift: Lift, ink: Ink): Mesh {
  const steps = 24;
  const left: Point[] = [], right: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    const x = u * u * a[0] + 2 * u * t * mid[0] + t * t * b[0];
    const y = u * u * a[1] + 2 * u * t * mid[1] + t * t * b[1];
    let dx = 2 * u * (mid[0] - a[0]) + 2 * t * (b[0] - mid[0]);
    let dy = 2 * u * (mid[1] - a[1]) + 2 * t * (b[1] - mid[1]);
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    const w = (width / 2) * (0.25 + 0.75 * Math.sin(Math.PI * t) ** 0.6);
    left.push([x - dy * w, y + dx * w]);
    right.push([x + dy * w, y - dx * w]);
  }
  return decal(head, [left, right], lift, ink);
}

/* ---------- Nặn nhân vật ---------- */

export function sculpt(gender: Gender, ratio: Ratio): Mesh[] {
  const s = shapes[gender];
  const f = fit[ratio];
  const { y: cy, size: [rx, ry, rz] } = heads[ratio];
  const y = (v: number) => (v <= 1 ? v * f.legs : f.legs + (v - 1) * f.torso);
  const w = (v: number) => v * f.wide;

  // Đầu bầu bĩnh: hộp sọ tròn, hai má đầy, cằm rộng và bo tròn
  const faceShape = blend(0.12,
    ellipsoid(0, cy + ry * 0.06, -0.01, rx * 0.97, ry * 0.94, rz),
    ...[-1, 1].map((side) => ellipsoid(side * rx * 0.41, cy - ry * 0.4, rz * 0.33, rx * 0.5, ry * 0.45, rz * 0.57)),
    ellipsoid(0, cy - ry * 0.5, rz * 0.24, rx * s.chin, ry * 0.45, rz * 0.63),
  );
  const noseY = cy - ry * 0.47;
  const nose = ellipsoid(0, noseY, faceZ(faceShape, 0, noseY) - 0.008, 0.026, 0.02, 0.022);
  const earY = cy - ry * 0.37;
  const ears = [-1, 1].map((side) => ({
    out: ellipsoid(side * rx * 1.0, earY, -0.03, 0.11, ry * 0.3, 0.065),
    hole: ellipsoid(side * (rx * 1.0 + 0.04), earY - 0.005, 0.042, 0.055, ry * 0.18, 0.042),
  }));
  const head: Field = (px, py, pz) => {
    let d = smin(faceShape(px, py, pz), nose(px, py, pz), 0.03);
    for (const ear of ears) d = smax(smin(d, ear.out(px, py, pz), 0.035), -ear.hole(px, py, pz), 0.03);
    return d;
  };

  // Thân: ngực, eo, bụng mềm, hông, vai xuôi
  const torso = flatten(blend(0.09,
    taper([0, y(1.74), 0], [0, y(1.48), 0], w(s.chest), w(s.waist)),
    taper([0, y(1.48), 0], [0, y(1.18), 0], w(s.waist), w(s.hip * 0.93)),
    ellipsoid(0, y(1.14), 0, w(s.hip), 0.175 * Math.max(f.torso, 0.75), w(s.hip)),
    ellipsoid(0, y(1.33), 0.035, w(s.waist * 0.9), 0.16 * f.torso, w(s.waist)),
    ...[-1, 1].map((side) => taper([0, y(1.8), 0], [side * w(s.shoulder - 0.055), y(1.73), 0], w(0.1), w(0.08))),
  ), 0.82);
  const neck = taper([0, y(1.74), -0.015], [0, cy - ry * 0.7, -0.015], w(0.095), w(0.082));
  const trunk = blend(0.065, torso, neck);

  const arms = [-1, 1].map((side) => {
    const shoulder: Vec3 = [side * (w(s.shoulder) - 0.03), y(1.74), 0];
    const elbow: Vec3 = [side * (w(s.shoulder) + w(0.13)), y(1.45), -0.005];
    const wrist: Vec3 = [side * (w(s.shoulder) + w(0.25)), y(1.21), 0.025];
    const field = blend(0.012, taper(shoulder, elbow, f.arm[0], f.arm[1]), taper(elbow, wrist, f.arm[1], f.arm[2]));
    return { field, elbow, wrist, side };
  });

  const legs = [-1, 1].map((side) => {
    const [thigh, kneeR, calf, ankleR] = f.leg;
    const hip: Vec3 = [side * w(0.11), y(1.1), 0];
    const knee: Vec3 = [side * w(0.127), y(0.57), 0.006];
    const ankle: Vec3 = [side * w(0.134), 0.14, -0.006];
    const foot = blend(0.04,
      ellipsoid(ankle[0] + side * 0.006, 0.068, 0.048, w(0.084), 0.076, w(0.128)),
      ellipsoid(ankle[0], 0.078, -0.022, w(0.068), 0.07, w(0.072)),
    );
    const limb = ratio === "super"
      ? taper(hip, ankle, thigh, ankleR)
      : blend(0.015,
          blend(0.012, taper(hip, knee, thigh, kneeR), taper(knee, ankle, kneeR, ankleR)),
          ellipsoid(knee[0], y(0.39), -0.012, calf, (knee[1] - ankle[1]) * 0.55, calf),
        );
    const field: Field = (px, py, pz) => smin(limb(px, py, pz), Math.max(foot(px, py, pz), 0.008 - py), 0.055);
    return { field, knee, foot: [ankle[0], 0.06, 0.14] as Vec3 };
  });

  // Mỗi tay, chân chỉ hòa vào thân, không dính vào nhau
  const join = (limbs: { field: Field; k: number }[]): Field => (px, py, pz) => {
    const t = trunk(px, py, pz);
    let d = t;
    for (const l of limbs) d = Math.min(d, smin(t, l.field(px, py, pz), l.k));
    return d;
  };
  const body = join([...arms.map((a) => ({ field: a.field, k: 0.055 })), ...legs.map((l) => ({ field: l.field, k: 0.075 }))]);
  const all: Field = (px, py, pz) => smin(body(px, py, pz), head(px, py, pz), 0.05);

  const skin = rgb("#FFE3D5"), skinShade = rgb("#DC8D85"), pink = rgb("#F79A9A");
  const reach = w(s.shoulder) + w(0.25) + 0.16;
  const bounds = Math.max(reach, rx + 0.15);
  const skinSurface = surface(all, [-bounds, -0.03, -0.64], [bounds, cy + ry + 0.08, 0.7], 0.021);

  // Số đo khuôn mặt tính theo đầu, lấy theo ảnh mẫu
  const ex = rx * 0.49, ey = cy - ry * 0.23;
  const cheekX = rx * 0.66, cheekY = cy - ry * 0.55;
  const spots: Spot[] = [
    ...[-1, 1].map((side) => ({ at: [side * cheekX, cheekY, faceZ(faceShape, side * cheekX, cheekY)] as Vec3, radius: 0.13, amount: 0.68 })),
    ...[-1, 1].map((side) => ({ at: [side * (rx + 0.05), earY, 0.02] as Vec3, radius: 0.12, amount: 0.5 })),
    { at: [0, noseY, faceZ(head, 0, noseY)], radius: 0.035, amount: 0.34 },
    ...arms.map((a) => ({ at: a.elbow, radius: 0.07, amount: 0.18 })),
    ...legs.map((l) => ({ at: [l.knee[0], l.knee[1], 0.09] as Vec3, radius: 0.08, amount: 0.3 })),
    ...legs.map((l) => ({ at: l.foot, radius: 0.09, amount: 0.3 })),
  ];
  const meshes = [paint(skinSurface, "body", skin, skinShade, all, spots, pink)];

  // Bàn tay nhỏ có ngón, nặn riêng với lưới mịn hơn
  for (const { side, wrist } of arms) {
    const k = f.wide;
    const d: Vec3 = [side * 0.42, -0.9, 0.08]; // hướng của cánh tay
    const across: Vec3 = [0.9, side * 0.42, 0];
    const move = (along: number, sideways: number, forward = 0): Vec3 => [
      wrist[0] + (d[0] * along + across[0] * sideways) * k,
      wrist[1] + (d[1] * along + across[1] * sideways) * k,
      wrist[2] + (d[2] * along + forward) * k,
    ];
    const palmAt = move(0.052, 0);
    const fingers = [-1.5, -0.5, 0.5, 1.5].map((n) => {
      const length = Math.abs(n) > 1 ? 0.04 : 0.052;
      return taper(move(0.08, n * 0.025), move(0.08 + length, n * 0.031, 0.008), 0.0165 * k, 0.0145 * k);
    });
    const palm = blend(0.02,
      taper(move(-0.035, 0), wrist, f.arm[2] * 0.98, f.arm[2] * 1.02),
      ellipsoid(palmAt[0], palmAt[1], palmAt[2], 0.053 * k, 0.058 * k, 0.038 * k),
      // ngón cái hướng vào thân
      taper(move(0.035, -side * 0.035, 0.018), move(0.085, -side * 0.07, 0.035), 0.022 * k, 0.017 * k),
    );
    const hand = blend(0.007, palm, ...fingers);
    const tip = move(0.13, 0);
    const lo: Vec3 = [wrist[0] - 0.17 * k, wrist[1] - 0.19 * k, wrist[2] - 0.09 * k];
    const hi: Vec3 = [wrist[0] + 0.17 * k, wrist[1] + 0.09 * k, wrist[2] + 0.13 * k];
    meshes.push(paint(surface(hand, lo, hi, 0.0068), "body", skin, skinShade, hand, [{ at: tip, radius: 0.06 * k, amount: 0.35 }], pink));
  }

  // Đồ lót nền: lớp mỏng ôm theo thân
  const cloth = rgb("#FFF7EE"), clothShade = rgb("#D8B7A8");
  const holes = [
    ellipsoid(0, y(1.93), 0.09, w(0.135), 0.13 * f.torso + 0.02, 0.2),
    ...[-1, 1].map((side) => ellipsoid(side * (w(s.shoulder) + 0.005), y(1.77), 0, w(0.1), 0.16 * f.torso + 0.02, 0.25)),
  ];
  const hem = y(gender === "female" ? 1.5 : 1.19);
  const top: Field = (px, py, pz) => {
    let d = smax(torso(px, py, pz) - 0.017, smax(hem - py, py - y(1.88), 0.012), 0.012);
    for (const hole of holes) d = smax(d, -hole(px, py, pz), 0.012);
    return d;
  };
  const lower = join(legs.map((l) => ({ field: l.field, k: 0.075 })));
  const shorts: Field = (px, py, pz) => smax(lower(px, py, pz) - 0.019, smax(y(0.8) - py, py - y(1.27), 0.012), 0.012);
  for (const [field, low, high, color] of [[top, hem, y(1.88), cloth], [shorts, y(0.8), y(1.27), rgb("#F4E3D6")]] as [Field, number, number, Vec3][])
    meshes.push(paint(surface(field, [-0.45, low - 0.05, -0.42], [0.45, high + 0.05, 0.42], 0.018), "base", color, clothShade, all));

  // Khuôn mặt
  const er = rx * 0.25, et = ry * 0.27;
  const male = gender === "male";
  const flatLift = (h: number): Lift => () => h;
  for (const side of [-1, 1]) {
    const x = side * ex;
    // cả con mắt hơi lồi lên như thủy tinh
    const dome = (h: number): Lift => (px, py) => h + 0.026 * Math.max(0, 1 - ((px - x) / (er * 1.3)) ** 2 - ((py - ey) / (et * 1.3)) ** 2);
    const ix = x - side * er * 0.08, iy = ey - et * 0.04;
    const irisRx = er * 0.76, irisRy = et * 0.84;
    const dark = rgb("#2A1712"), warm = rgb("#8D523C");
    const iris = (px: number, py: number) => {
      const down = Math.max(0, Math.min(1, (iy - py) / irisRy + 0.25)); // trên tối, dưới ấm
      const edge = Math.min(1, Math.hypot((px - ix) / irisRx, (py - iy) / irisRy));
      return mix(mix(dark, warm, down * down), dark, edge ** 6);
    };
    meshes.push(
      oval(head, x, ey, er, et, dome(0.004), "#FFF8F4", "gloss"),
      oval(head, ix, iy, irisRx, irisRy, dome(0.008), iris, "gloss"),
      oval(head, ix, iy + et * 0.06, irisRx * 0.55, irisRy * 0.55, dome(0.011), "#1E0F0B", "gloss"),
      oval(head, ix - er * 0.27, iy + et * 0.34, er * 0.2, et * 0.19, dome(0.015), "#FFFFFF", "flat"),
      oval(head, ix + er * 0.3, iy - et * 0.38, er * 0.085, et * 0.08, dome(0.015), "#FFFFFF", "flat"),
      // viền mi trên dày
      stroke(head, [x - side * er * 1.03, ey + et * 0.3], [x + side * er * 0.05, ey + et * 1.6], [x + side * er * 1.14, ey + et * 0.32], male ? 0.034 : 0.043, dome(0.017), "#2E1A16"),
      // chân mày ngắn, đậm
      stroke(head, [x - side * er * 0.62, ey + et * 1.62], [x + side * er * 0.08, ey + et * 1.93], [x + side * er * 0.86, ey + et * 1.62], male ? 0.036 : 0.026, flatLift(0.006), "#6B463A"),
    );
    if (!male)
      for (const [from, at, out, up] of [[0.8, 0.66, 1.26, 0.93], [1.0, 0.45, 1.36, 0.56]])
        meshes.push(stroke(head, [x + side * er * from, ey + et * at], [x + side * er * (from + out) / 2, ey + et * (at + up) / 2], [x + side * er * out, ey + et * up], 0.017, dome(0.018), "#2E1A16"));
    // ba vạch má hồng
    for (const n of [-1, 0, 1]) {
      const bx = side * cheekX + n * 0.038;
      meshes.push(stroke(head, [bx + 0.006, cheekY + 0.024], [bx, cheekY], [bx - 0.006, cheekY - 0.024], 0.008, flatLift(0.005), male ? "#F5A49E" : "#EE8C8C"));
    }
  }
  const my = cy - ry * 0.62;
  meshes.push(stroke(head, [-0.068, my + 0.014], [0, my - 0.03], [0.068, my + 0.014], 0.012, flatLift(0.006), "#B9605A"));
  return meshes;
}
