// Va chạm: nhân vật là một hình tròn, tường là các cạnh của mặt bằng trong mapLayout.ts.
import { bollards, bounds, buildings, exit6, gate, pillars, poles, trees, type P } from "../../data/mapLayout";

export const RADIUS = 0.3;
const rect = (r: readonly number[]): P[] => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
const z1 = gate.z - gate.depth / 2, z2 = gate.z + gate.depth / 2;

const walls = [
  ...buildings.map((b) => b.poly),
  rect(exit6.body), rect(exit6.stairs),
  rect([gate.postL[0], z1, gate.postL[1], z2]), rect([gate.postR[0], z1, gate.postR[1], z2]),
].map((poly) => ({
  poly,
  box: [Math.min(...poly.map((p) => p[0])), Math.min(...poly.map((p) => p[1])), Math.max(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[1]))],
}));
const rounds: [number, number, number][] = [
  ...poles.map((p): [number, number, number] => [p.x, p.z, 0.2]),
  ...pillars.map((p): [number, number, number] => [p[0], p[1], 0.62]),
  ...trees.map((p): [number, number, number] => [p[0], p[1], 0.25]),
  ...bollards.map((p): [number, number, number] => [p[0], p[1], 0.2]),
];

// Đẩy nhân vật ra khỏi vật cản, nhờ vậy đi sát tường thì trượt dọc theo tường
export function resolve(x: number, z: number): [number, number] {
  for (let pass = 0; pass < 3; pass++) {
    for (const { poly, box } of walls) {
      if (x < box[0] - RADIUS || x > box[2] + RADIUS || z < box[1] - RADIUS || z > box[3] + RADIUS) continue;
      let best = Infinity, cx = 0, cz = 0, inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [ax, az] = poly[j], [bx, bz] = poly[i];
        if (bz > z !== az > z && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) inside = !inside;
        const dx = bx - ax, dz = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
        if (d < best) { best = d; cx = px; cz = pz; }
      }
      if (!inside && best >= RADIUS) continue;
      const n = best || 1, s = inside ? -1 : 1;
      x = cx + ((x - cx) / n) * s * RADIUS;
      z = cz + ((z - cz) / n) * s * RADIUS;
    }
    for (const [ox, oz, r] of rounds) {
      const d = Math.hypot(x - ox, z - oz), min = r + RADIUS;
      if (d < min && d > 1e-6) { x = ox + ((x - ox) / d) * min; z = oz + ((z - oz) / d) * min; }
    }
    x = Math.max(bounds.x1 + RADIUS, Math.min(bounds.x2 - RADIUS, x));
    z = Math.max(bounds.z1 + RADIUS, Math.min(bounds.z2 - RADIUS, z));
  }
  return [x, z];
}

// Camera lùi ra sau tới đâu thì chạm tường? Trả về 0..1
export function sight(ax: number, az: number, bx: number, bz: number): number {
  let t = 1;
  const dx = bx - ax, dz = bz - az;
  for (const { poly } of walls)
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [px, pz] = poly[j], ex = poly[i][0] - px, ez = poly[i][1] - pz;
      const det = dx * ez - dz * ex;
      if (Math.abs(det) < 1e-9) continue;
      const u = ((px - ax) * ez - (pz - az) * ex) / det, v = ((px - ax) * dz - (pz - az) * dx) / det;
      if (u > 0 && u < t && v >= 0 && v <= 1) t = u;
    }
  return t;
}
