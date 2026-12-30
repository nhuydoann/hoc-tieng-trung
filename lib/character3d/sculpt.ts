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

// Một "cọng đất sét": đường cong đi qua các nút [x, y, z, độ dày], độ dày đổi liên tục.
// Nhờ vậy tay chân không còn là các đoạn nối với nhau.
type Knot = [number, number, number, number];

function sweep(knots: Knot[], steps = 6): Field {
  const points: Knot[] = [];
  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[Math.max(i - 1, 0)], b = knots[i], c = knots[i + 1], d = knots[Math.min(i + 2, knots.length - 1)];
    for (let j = 0; j < steps; j++) {
      const s = j / steps;
      points.push([0, 1, 2, 3].map((k) =>
        0.5 * (2 * b[k] + (c[k] - a[k]) * s + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * s * s + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * s * s * s),
      ) as Knot);
    }
  }
  points.push(knots[knots.length - 1]);
  const parts = points.slice(1).map((b, i) => {
    const a = points[i];
    return taper([a[0], a[1], a[2]], [b[0], b[1], b[2]], a[3], b[3]);
  });
  const low = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k] - p[3])));
  const high = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k] + p[3])));
  return (x, y, z) => {
    // ở xa thì trả lời nhanh, đỡ tính
    const outside = Math.max(low[0] - x, x - high[0], low[1] - y, y - high[1], low[2] - z, z - high[2]);
    if (outside > 0.13) return outside;
    let d = Infinity;
    for (const part of parts) d = Math.min(d, part(x, y, z));
    return d;
  };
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
// Super ≈ 2,05 đầu: đầu rất to, thân đầy, chân ngắn. Mini ≈ 2,6 đầu: đầu nhỏ hơn, chân dài hơn.
// Mỗi tỷ lệ, mỗi giới tính có bộ số đo riêng, không phóng to thu nhỏ từ nhau.

const heads: Record<Ratio, { y: number; size: Vec3 }> = {
  mini: { y: 2.206, size: [0.55, 0.544, 0.5] },
  super: { y: 1.815, size: [0.64, 0.605, 0.57] },
};

type Pair = [number, number]; // [độ cao, nửa bề ngang hoặc độ dày]
type Build = {
  chin: number; // độ rộng cằm
  torso: Pair[]; // từ hông lên ngực
  shoulder: { x: number; y: number; r: number };
  neck: number;
  arm: [number, number, number][]; // [lệch ngang so với vai, độ cao, độ dày]
  leg: [number, number, number][]; // [vị trí ngang, độ cao, độ dày]
  crotch: number;
  foot: number; // cỡ bàn chân
  hand: number; // cỡ bàn tay
};

const builds: Record<Ratio, Record<Gender, Build>> = {
  mini: {
    female: {
      chin: 0.33,
      torso: [[0.99, 0.21], [1.07, 0.23], [1.25, 0.183], [1.4, 0.184], [1.5, 0.173]],
      shoulder: { x: 0.2, y: 1.53, r: 0.078 }, neck: 0.092,
      arm: [[-0.05, 1.52, 0.078], [0.055, 1.39, 0.076], [0.14, 1.25, 0.065], [0.205, 1.14, 0.064], [0.265, 1.02, 0.046]],
      leg: [[0.118, 1.0, 0.122], [0.124, 0.82, 0.116], [0.132, 0.58, 0.09], [0.135, 0.45, 0.084], [0.137, 0.32, 0.084], [0.138, 0.2, 0.063], [0.138, 0.12, 0.054]],
      crotch: 0.78, foot: 1.08, hand: 1,
    },
    male: {
      chin: 0.42,
      torso: [[0.98, 0.19], [1.07, 0.198], [1.24, 0.204], [1.4, 0.236], [1.49, 0.236]],
      shoulder: { x: 0.29, y: 1.535, r: 0.106 }, neck: 0.118,
      arm: [[-0.055, 1.52, 0.1], [0.045, 1.39, 0.091], [0.115, 1.25, 0.077], [0.175, 1.14, 0.076], [0.23, 1.01, 0.055]],
      leg: [[0.116, 1.0, 0.106], [0.128, 0.82, 0.105], [0.142, 0.58, 0.09], [0.147, 0.45, 0.087], [0.15, 0.32, 0.09], [0.151, 0.2, 0.072], [0.151, 0.12, 0.065]],
      crotch: 0.78, foot: 1.2, hand: 1.14,
    },
  },
  super: {
    female: {
      chin: 0.34,
      torso: [[0.7, 0.25], [0.8, 0.266], [0.93, 0.232], [1.05, 0.21], [1.1, 0.192]],
      shoulder: { x: 0.215, y: 1.11, r: 0.095 }, neck: 0.118,
      arm: [[-0.045, 1.1, 0.1], [0.06, 1.0, 0.104], [0.14, 0.9, 0.097], [0.205, 0.82, 0.089], [0.26, 0.73, 0.062]],
      leg: [[0.135, 0.68, 0.153], [0.145, 0.52, 0.15], [0.158, 0.36, 0.126], [0.163, 0.23, 0.104], [0.164, 0.14, 0.078]],
      crotch: 0.48, foot: 1.42, hand: 1.08,
    },
    male: {
      chin: 0.43,
      torso: [[0.69, 0.225], [0.8, 0.235], [0.93, 0.245], [1.04, 0.275], [1.09, 0.268]],
      shoulder: { x: 0.32, y: 1.11, r: 0.125 }, neck: 0.15,
      arm: [[-0.065, 1.1, 0.122], [0.045, 1.0, 0.117], [0.12, 0.9, 0.108], [0.18, 0.82, 0.1], [0.23, 0.72, 0.072]],
      leg: [[0.13, 0.68, 0.14], [0.147, 0.52, 0.14], [0.168, 0.36, 0.129], [0.176, 0.23, 0.115], [0.177, 0.14, 0.09]],
      crotch: 0.48, foot: 1.56, hand: 1.2,
    },
  },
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
  const s = builds[ratio][gender];
  const { y: cy, size: [rx, ry, rz] } = heads[ratio];

  // Đầu: hộp sọ bầu, má đầy, cằm nhỏ bo cong
  const faceShape = blend(0.13,
    ellipsoid(0, cy + ry * 0.06, -0.01, rx * 0.912, ry * 0.94, rz),
    ...[-1, 1].map((side) => ellipsoid(side * rx * 0.45, cy - ry * 0.39, rz * 0.3, rx * 0.52, ry * 0.45, rz * 0.56)),
    ellipsoid(0, cy - ry * 0.6, rz * 0.3, rx * s.chin, ry * 0.35, rz * 0.52),
  );
  const noseY = cy - ry * 0.46;
  const nose = ellipsoid(0, noseY, faceZ(faceShape, 0, noseY) - 0.008, 0.026, 0.02, 0.022);
  const earY = cy - ry * 0.35;
  const ears = [-1, 1].map((side) => ({
    out: ellipsoid(side * rx * 0.99, earY, -0.03, 0.105, ry * 0.27, 0.064),
    hole: ellipsoid(side * (rx * 0.99 + 0.04), earY - 0.005, 0.042, 0.052, ry * 0.16, 0.042),
  }));
  const head: Field = (px, py, pz) => {
    let d = smin(faceShape(px, py, pz), nose(px, py, pz), 0.03);
    for (const ear of ears) d = smax(smin(d, ear.out(px, py, pz), 0.035), -ear.hole(px, py, pz), 0.03);
    return d;
  };

  // Thân: một khối liền từ hông lên ngực, vai xuôi, cổ ngắn
  const { x: sx, y: sy, r: sr } = s.shoulder;
  const torso = flatten(blend(0.07,
    sweep(s.torso.map(([h, r]): Knot => [0, h, 0, r])),
    ...[-1, 1].map((side) => sweep([[0, sy + 0.07, 0, s.neck], [side * (sx - 0.05), sy, 0, sr]], 4)),
  ), 0.81);
  const neck = sweep([[0, sy, -0.015, s.neck * 1.08], [0, cy - ry * 0.68, -0.015, s.neck]], 3);
  const trunk = blend(0.06, torso, neck);

  const arms = [-1, 1].map((side) => {
    const knots = s.arm.map(([out, h, r], i): Knot => [side * (sx + out), h, i === s.arm.length - 1 ? 0.025 : 0, r]);
    const last = knots[knots.length - 1];
    return { field: sweep(knots), elbow: [knots[2][0], knots[2][1], knots[2][2]] as Vec3, wrist: [last[0], last[1], last[2]] as Vec3, wristR: last[3], side };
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
  const body = join([...arms.map((a) => ({ field: a.field, k: 0.07 })), ...legs.map((l) => ({ field: l.field, k: 0.085 }))]);
  const all: Field = (px, py, pz) => smin(body(px, py, pz), head(px, py, pz), 0.055);

  const skin = rgb("#FFE3D5"), skinShade = rgb("#DC8D85"), pink = rgb("#F79A9A");
  const reach = sx + s.arm[s.arm.length - 1][0] + 0.18;
  const bounds = Math.max(reach, rx + 0.16);
  const skinSurface = surface(all, [-bounds, -0.03, -0.64], [bounds, cy + ry + 0.08, 0.7], 0.021);

  // Số đo khuôn mặt tính theo đầu, lấy theo ảnh mẫu
  const ex = rx * 0.47, ey = cy - ry * 0.2;
  const cheekX = rx * 0.64, cheekY = cy - ry * 0.52;
  const spots: Spot[] = [
    ...[-1, 1].map((side) => ({ at: [side * cheekX, cheekY, faceZ(faceShape, side * cheekX, cheekY)] as Vec3, radius: 0.13, amount: 0.68 })),
    ...[-1, 1].map((side) => ({ at: [side * (rx + 0.05), earY, 0.02] as Vec3, radius: 0.12, amount: 0.5 })),
    { at: [0, noseY, faceZ(head, 0, noseY)], radius: 0.035, amount: 0.34 },
    ...arms.map((a) => ({ at: a.elbow, radius: 0.07, amount: 0.14 })),
    ...legs.map((l) => ({ at: [l.knee[0], l.knee[1], 0.09] as Vec3, radius: 0.085, amount: 0.22 })),
    ...legs.map((l) => ({ at: l.foot, radius: 0.09, amount: 0.3 })),
  ];
  const meshes = [paint(skinSurface, "body", skin, skinShade, all, spots, pink)];

  // Bàn tay nhỏ, mũm mĩm: các ngón khép sát, ngón cái tách ra
  for (const { side, wrist, wristR } of arms) {
    const k = s.hand;
    const d: Vec3 = [side * 0.36, -0.93, 0.06]; // hướng của cánh tay
    const across: Vec3 = [0.93, side * 0.36, 0];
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
      taper(move(-0.045, 0), wrist, wristR * 0.99, wristR * 1.02),
      ellipsoid(palmAt[0], palmAt[1], palmAt[2], 0.053 * k, 0.056 * k, 0.04 * k),
      taper(move(0.025, -side * 0.032, 0.018), move(0.078, -side * 0.066, 0.034), 0.023 * k, 0.017 * k),
    );
    const hand = blend(0.009, palm, ...fingers);
    const tip = move(0.11, 0);
    const lo: Vec3 = [wrist[0] - 0.16 * k, wrist[1] - 0.17 * k, wrist[2] - 0.1 * k];
    const hi: Vec3 = [wrist[0] + 0.16 * k, wrist[1] + 0.11 * k, wrist[2] + 0.13 * k];
    meshes.push(paint(surface(hand, lo, hi, 0.0068), "body", skin, skinShade, hand, [{ at: tip, radius: 0.055 * k, amount: 0.3 }], pink));
  }

  // Bodysuit trơn để kiểm tra dáng: là model riêng (nhóm "base"), tháo ra hay thay đồ khác đều được
  const neckline = sy + 0.035;
  const legCut = s.crotch - 0.03;
  const covered = join(legs.map((l) => ({ field: l.field, k: 0.085 })));
  const armholes = [-1, 1].map((side) => ellipsoid(side * (sx + 0.015), sy - 0.005, 0, sr * 1.12, sr * 1.75, 0.6));
  const suit: Field = (px, py, pz) => {
    let d = smax(covered(px, py, pz) - 0.013, smax(legCut - py, py - neckline, 0.01), 0.01);
    for (const hole of armholes) d = smax(d, -hole(px, py, pz), 0.012);
    return d;
  };
  meshes.push(paint(surface(suit, [-0.5, legCut - 0.05, -0.45], [0.5, neckline + 0.05, 0.45], 0.015), "base", rgb("#CDBFC6"), rgb("#8F7C86"), all));

  // Khuôn mặt
  const er = rx * 0.235, et = ry * 0.255;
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
  const my = cy - ry * 0.61;
  meshes.push(stroke(head, [-0.068, my + 0.014], [0, my - 0.03], [0.068, my + 0.014], 0.012, flatLift(0.006), "#B9605A"));
  return meshes;
}
