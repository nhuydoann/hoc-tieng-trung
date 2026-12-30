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

const heads: Record<Ratio, { y: number; size: Vec3 }> = {
  mini: { y: 2.49, size: [0.53, 0.5, 0.48] },
  super: { y: 1.52, size: [0.64, 0.54, 0.55] },
};
// legs/torso: hệ số chiều cao; wide: hệ số bề ngang
const fit: Record<Ratio, { legs: number; torso: number; wide: number }> = {
  mini: { legs: 1, torso: 1, wide: 1 },
  super: { legs: 0.48, torso: 0.56, wide: 1.1 },
};
const shapes: Record<Gender, { shoulder: number; chest: number; waist: number; hip: number; chin: number }> = {
  female: { shoulder: 0.2, chest: 0.19, waist: 0.155, hip: 0.235, chin: 0.33 },
  male: { shoulder: 0.245, chest: 0.215, waist: 0.19, hip: 0.215, chin: 0.39 },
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

function faceZ(head: Field, x: number, y: number) {
  let z = 1.2;
  for (let i = 0; i < 80; i++) {
    const d = head(x, y, z);
    if (d < 0.0005) break;
    z -= Math.max(d * 0.8, 0.0005);
  }
  return z;
}

function decal(head: Field, grid: [number, number][][], lift: number, color: string): Mesh {
  const positions: number[] = [], normals: number[] = [], indices: number[] = [];
  const cols = grid[0].length;
  for (const row of grid)
    for (const [x, y] of row) {
      const z = faceZ(head, x, y);
      const g = gradient(head, x, y, z);
      positions.push(x + g[0] * lift, y + g[1] * lift, z + g[2] * lift);
      normals.push(...g);
    }
  for (let r = 0; r < grid.length - 1; r++)
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      indices.push(a, d, e, a, e, b);
    }
  return paint({ positions, normals, indices }, "face", rgb(color), rgb(color), null);
}

// Hình bầu dục: các vòng tròn từ tâm ra ngoài
function oval(head: Field, x: number, y: number, rx: number, ry: number, lift: number, color: string): Mesh {
  const grid: [number, number][][] = [];
  for (let r = 0; r <= 6; r++)
    grid.push(Array.from({ length: 33 }, (_, i) => {
      const a = (i / 32) * Math.PI * 2;
      return [x + Math.cos(a) * rx * (r / 6), y + Math.sin(a) * ry * (r / 6)] as [number, number];
    }));
  return decal(head, grid, lift, color);
}

// Nét cong, nhọn dần ở hai đầu
function stroke(head: Field, a: [number, number], mid: [number, number], b: [number, number], width: number, lift: number, color: string): Mesh {
  const steps = 24;
  const top: [number, number][] = [], bottom: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    const x = u * u * a[0] + 2 * u * t * mid[0] + t * t * b[0];
    const y = u * u * a[1] + 2 * u * t * mid[1] + t * t * b[1];
    let dx = 2 * u * (mid[0] - a[0]) + 2 * t * (b[0] - mid[0]);
    let dy = 2 * u * (mid[1] - a[1]) + 2 * t * (b[1] - mid[1]);
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    const w = (width / 2) * (0.25 + 0.75 * Math.sin(Math.PI * t) ** 0.6);
    const left: [number, number] = [x - dy * w, y + dx * w];
    const right: [number, number] = [x + dy * w, y - dx * w];
    // hàng "top" phải nằm phía trên để mặt quay ra ngoài
    if (dx >= 0) { bottom.push(right); top.push(left); } else { bottom.push(left); top.push(right); }
  }
  if (b[0] < a[0]) { top.reverse(); bottom.reverse(); }
  return decal(head, [top, bottom], lift, color);
}

/* ---------- Nặn nhân vật ---------- */

export function sculpt(gender: Gender, ratio: Ratio): Mesh[] {
  const s = shapes[gender];
  const f = fit[ratio];
  const { y: cy, size: [rx, ry, rz] } = heads[ratio];
  const y = (v: number) => (v <= 1 ? v * f.legs : f.legs + (v - 1) * f.torso);
  const w = (v: number) => v * f.wide;

  // Đầu: hộp sọ + hai má bầu + cằm nhỏ
  const faceShape = blend(0.11,
    ellipsoid(0, cy + ry * 0.05, -0.01, rx * 0.98, ry * 0.95, rz),
    ...[-1, 1].map((side) => ellipsoid(side * rx * 0.38, cy - ry * 0.37, rz * 0.36, rx * 0.45, ry * 0.44, rz * 0.54)),
    ellipsoid(0, cy - ry * 0.55, rz * 0.32, rx * (s.chin + 0.15), ry * 0.41, rz * 0.5),
  );
  const noseY = cy - ry * 0.34;
  const nose = ellipsoid(0, noseY, faceZ(faceShape, 0, noseY) - 0.006, 0.028, 0.023, 0.026);
  const ears = [-1, 1].map((side) => ({
    out: ellipsoid(side * rx * 0.98, cy - ry * 0.26, -0.03, 0.085, 0.125, 0.06),
    hole: ellipsoid(side * (rx * 0.98 + 0.03), cy - ry * 0.27, 0.035, 0.04, 0.068, 0.038),
  }));
  const head: Field = (px, py, pz) => {
    let d = smin(faceShape(px, py, pz), nose(px, py, pz), 0.035);
    for (const ear of ears) d = smax(smin(d, ear.out(px, py, pz), 0.035), -ear.hole(px, py, pz), 0.03);
    return d;
  };

  // Thân: ngực, eo, hông, vai xuôi
  const torso = flatten(blend(0.09,
    taper([0, y(1.76), 0], [0, y(1.48), 0], w(s.chest), w(s.waist)),
    taper([0, y(1.48), 0], [0, y(1.18), 0], w(s.waist), w(s.hip * 0.93)),
    ellipsoid(0, y(1.14), 0, w(s.hip), 0.175 * Math.max(f.torso, 0.75), w(s.hip)),
    ...[-1, 1].map((side) => taper([0, y(1.84), 0], [side * w(s.shoulder - 0.055), y(1.77), 0], w(0.105), w(0.082))),
  ), 0.8);
  const neck = taper([0, y(1.76), -0.015], [0, cy - ry * 0.7, -0.015], w(0.11), w(0.098));
  const trunk = blend(0.07, torso, neck);

  const arms = [-1, 1].map((side) => {
    const shoulder: Vec3 = [side * (w(s.shoulder) - 0.03), y(1.78), 0];
    const elbow: Vec3 = [side * (w(s.shoulder) + w(0.13)), y(1.47), -0.005];
    const wrist: Vec3 = [side * (w(s.shoulder) + w(0.25)), y(1.21), 0.025];
    const palm: Vec3 = [wrist[0] + side * 0.028, wrist[1] - 0.062, wrist[2] + 0.005];
    const arm = ratio === "super"
      ? taper(shoulder, wrist, w(0.086), w(0.057))
      : blend(0.012, taper(shoulder, elbow, w(0.084), w(0.067)), taper(elbow, wrist, w(0.067), w(0.05)));
    const hand = blend(0.025,
      ellipsoid(palm[0], palm[1], palm[2], w(0.068), w(0.088), w(0.05)),
      taper([wrist[0] - side * 0.012, wrist[1] - 0.03, 0.05], [wrist[0] - side * 0.048, wrist[1] - 0.088, 0.072], w(0.031), w(0.023)),
    );
    return { field: blend(0.035, arm, hand), palm, elbow };
  });

  const legs = [-1, 1].map((side) => {
    const hip: Vec3 = [side * w(0.108), y(1.1), 0];
    const knee: Vec3 = [side * w(0.127), y(0.57), 0.006];
    const ankle: Vec3 = [side * w(0.134), 0.13, -0.006];
    const foot = blend(0.04,
      ellipsoid(ankle[0] + side * 0.006, 0.072, 0.052, w(0.092), 0.082, w(0.142)),
      ellipsoid(ankle[0], 0.082, -0.025, w(0.072), 0.074, w(0.078)),
    );
    const limb = ratio === "super"
      ? taper(hip, ankle, w(0.122), w(0.074))
      : blend(0.015,
          blend(0.012, taper(hip, knee, w(0.119), w(0.08)), taper(knee, ankle, w(0.08), w(0.059))),
          ellipsoid(knee[0], y(0.39), -0.012, w(0.076), (knee[1] - 0.13) * 0.55, w(0.08)),
        );
    const field: Field = (px, py, pz) => smin(limb(px, py, pz), Math.max(foot(px, py, pz), 0.008 - py), 0.05);
    return { field, knee, foot: [ankle[0], 0.06, 0.15] as Vec3 };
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

  const reach = w(s.shoulder) + w(0.25) + 0.16;
  const bounds = Math.max(reach, rx + 0.14);
  const skinSurface = surface(all, [-bounds, -0.03, -0.62], [bounds, cy + ry + 0.08, 0.68], 0.021);

  const ex = rx * 0.4, ey = cy - ry * 0.17;
  const spots: Spot[] = [
    ...[-1, 1].map((side) => ({ at: [side * rx * 0.62, cy - ry * 0.43, faceZ(faceShape, side * rx * 0.62, cy - ry * 0.43)] as Vec3, radius: 0.1, amount: 0.62 })),
    ...[-1, 1].map((side) => ({ at: [side * (rx * 0.98 + 0.04), cy - ry * 0.27, 0.02] as Vec3, radius: 0.09, amount: 0.4 })),
    { at: [0, noseY, faceZ(head, 0, noseY)], radius: 0.035, amount: 0.3 },
    ...arms.map((a) => ({ at: [a.palm[0], a.palm[1] - 0.06, a.palm[2]] as Vec3, radius: 0.08, amount: 0.3 })),
    ...arms.map((a) => ({ at: a.elbow, radius: 0.07, amount: 0.18 })),
    ...legs.map((l) => ({ at: [l.knee[0], l.knee[1], 0.09] as Vec3, radius: 0.075, amount: 0.18 })),
    ...legs.map((l) => ({ at: l.foot, radius: 0.09, amount: 0.28 })),
  ];
  const meshes = [paint(skinSurface, "body", rgb("#FDE0CF"), rgb("#D98E80"), all, spots, rgb("#F69C98"))];

  // Đồ lót nền: lớp mỏng ôm theo thân
  const cloth = rgb("#FFF7EE"), clothShade = rgb("#D8B7A8");
  const holes = [
    ellipsoid(0, y(1.93), 0.09, w(0.135), 0.13 * f.torso + 0.02, 0.2),
    ...[-1, 1].map((side) => ellipsoid(side * (w(s.shoulder) + 0.005), y(1.79), 0, w(0.095), 0.16 * f.torso + 0.02, 0.25)),
  ];
  const hem = y(gender === "female" ? 1.5 : 1.19);
  const top: Field = (px, py, pz) => {
    let d = smax(torso(px, py, pz) - 0.017, smax(hem - py, py - y(1.9), 0.012), 0.012);
    for (const hole of holes) d = smax(d, -hole(px, py, pz), 0.012);
    return d;
  };
  const lower = join(legs.map((l) => ({ field: l.field, k: 0.075 })));
  const shorts: Field = (px, py, pz) => smax(lower(px, py, pz) - 0.019, smax(y(0.8) - py, py - y(1.27), 0.012), 0.012);
  for (const [field, low, high, color] of [[top, hem, y(1.9), cloth], [shorts, y(0.8), y(1.27), rgb("#F4E3D6")]] as [Field, number, number, Vec3][])
    meshes.push(paint(surface(field, [-0.45, low - 0.05, -0.42], [0.45, high + 0.05, 0.42], 0.018), "base", color, clothShade, all));

  // Khuôn mặt
  const er = rx * 0.165, et = ry * 0.225;
  const male = gender === "male";
  for (const side of [-1, 1]) {
    const x = side * ex;
    meshes.push(
      oval(head, x, ey, er * 1.11, et * 0.98, 0.004, "#FFF6F1"),
      oval(head, x - side * 0.004, ey - 0.004, er, et * 0.97, 0.007, "#6F4A40"),
      oval(head, x - side * 0.004, ey - et * 0.45, er * 0.72, et * 0.4, 0.009, "#B0765C"),
      oval(head, x - side * 0.004, ey + et * 0.05, er * 0.5, et * 0.52, 0.011, "#3B231E"),
      oval(head, x + 0.026, ey + et * 0.38, er * 0.3, et * 0.27, 0.014, "#FFFFFF"),
      oval(head, x - 0.028, ey - et * 0.38, er * 0.14, et * 0.11, 0.014, "#FFFFFF"),
      // viền mi trên
      stroke(head, [x - side * er * 1.12, ey + et * 0.5], [x + side * er * 0.1, ey + et * 1.45], [x + side * er * 1.3, ey + et * 0.45], male ? 0.026 : 0.034, 0.016, "#4A2C25"),
      // chân mày
      stroke(head, [x - side * er * 0.9, ey + et * 1.85], [x + side * er * 0.1, ey + et * 2.2], [x + side * er * 1.15, ey + et * 1.8], male ? 0.027 : 0.019, 0.006, "#8E6355"),
    );
    if (!male)
      meshes.push(stroke(head, [x + side * er * 0.95, ey + et * 0.72], [x + side * er * 1.25, ey + et * 0.78], [x + side * er * 1.55, ey + et * 0.8], 0.016, 0.017, "#4A2C25"));
  }
  const my = cy - ry * 0.52;
  meshes.push(stroke(head, [-0.052, my + 0.008], [0, my - 0.038], [0.052, my + 0.008], 0.017, 0.006, "#D9706C"));
  return meshes;
}
