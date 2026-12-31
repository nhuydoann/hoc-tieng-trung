// Các phép "nặn đất sét" (SDF) dùng chung cho đầu và thân.
import type { Vec3 } from "./types";

export type Field = (x: number, y: number, z: number) => number;

/* ---------- Hình cơ bản và phép hòa trộn ---------- */

export const ellipsoid = (cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): Field => (x, y, z) => {
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz;
  const k0 = Math.sqrt(a * a + b * b + c * c);
  const d = a / rx, e = b / ry, f = c / rz;
  const k1 = Math.sqrt(d * d + e * e + f * f);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};

// Thanh tròn hai đầu to nhỏ khác nhau (công thức của Inigo Quilez)
export const taper = (a: Vec3, b: Vec3, r1: number, r2: number): Field => {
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

export const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
export const blend = (k: number, first: Field, ...rest: Field[]): Field => (x, y, z) => {
  let d = first(x, y, z);
  for (const f of rest) d = smin(d, f(x, y, z), k);
  return d;
};
export const flatten = (f: Field, depth: number): Field => (x, y, z) => f(x, y, z / depth) * depth;

export function gradient(f: Field, x: number, y: number, z: number): Vec3 {
  const e = 0.004;
  const gx = f(x + e, y, z) - f(x - e, y, z);
  const gy = f(x, y + e, z) - f(x, y - e, z);
  const gz = f(x, y, z + e) - f(x, y, z - e);
  const n = Math.hypot(gx, gy, gz) || 1;
  return [gx / n, gy / n, gz / n];
}

// Một "cọng đất sét": đường cong đi qua các nút [x, y, z, độ dày], độ dày đổi liên tục.
// Nhờ vậy tay chân không còn là các đoạn nối với nhau.
export type Knot = [number, number, number, number];

export function sweep(knots: Knot[], steps = 6): Field {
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

// Tìm mặt trước của đầu tại (x, y)
export function faceZ(head: Field, x: number, y: number) {
  let z = 1.2;
  for (let i = 0; i < 80; i++) {
    const d = head(x, y, z);
    if (d < 0.0005) break;
    z -= Math.max(d * 0.8, 0.0005);
  }
  return z;
}

