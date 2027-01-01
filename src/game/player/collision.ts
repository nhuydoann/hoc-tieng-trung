// Va chạm: nhân vật là một hình tròn, tường là các cạnh của mặt bằng trong mapLayout.ts.
import { rooms } from "../../data/interiors";
import { bollards, bounds, buildings, exit6, gate, pillars, poles, stalls, trees, type P } from "../../data/mapLayout";
import { crowd } from "../people/state";

export const RADIUS = 0.3;
const rect = (r: readonly number[]): P[] => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
const z1 = gate.z - gate.depth / 2, z2 = gate.z + gate.depth / 2;

const inPoly = (x: number, z: number, poly: P[]) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i];
    if (bz > z !== az > z && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) c = !c;
  }
  return c;
};
const shops = buildings.filter((b) => b.id in rooms);
// Đang đứng trong quán nào?
export const roomAt = (x: number, z: number) => shops.find((b) => inPoly(x, z, b.poly))?.id ?? null;

// Quán vào được: mỗi cạnh là một bức tường mỏng, chừa trống chỗ cửa
function thin(poly: P[], door: { x: number; z: number; w: number }): P[][] {
  return poly.flatMap(([ax, az], i) => {
    const [bx, bz] = poly[(i + 1) % poly.length], L = Math.hypot(bx - ax, bz - az), t: P = [(bx - ax) / L, (bz - az) / L];
    let n: P = [-t[1], t[0]];
    if (!inPoly((ax + bx) / 2 + n[0] * 0.05, (az + bz) / 2 + n[1] * 0.05, poly)) n = [-n[0], -n[1]];
    const at = (door.x - ax) * t[0] + (door.z - az) * t[1], away = Math.abs((door.x - ax) * n[0] + (door.z - az) * n[1]);
    const piece = (u: number, v: number): P[] => [[ax + t[0] * u, az + t[1] * u], [ax + t[0] * v, az + t[1] * v], [ax + t[0] * v + n[0] * 0.14, az + t[1] * v + n[1] * 0.14], [ax + t[0] * u + n[0] * 0.14, az + t[1] * u + n[1] * 0.14]];
    return away < 0.01 && at > 0 && at < L ? [piece(0, at - door.w / 2), piece(at + door.w / 2, L)] : [piece(0, L)];
  });
}

const walls = [
  ...buildings.filter((b) => !(b.id in rooms)).map((b) => b.poly),
  ...shops.flatMap((b) => thin(b.poly, b.door!)),
  ...Object.values(rooms).flatMap((r) => Object.values(r.pieces).filter((p) => p.h > 2).map((p) => rect(p.rect))),
  rect(exit6.body), rect(exit6.stairs), ...stalls.map((s) => rect(s.rect)),
  rect([gate.postL[0], z1, gate.postL[1], z2]), rect([gate.postR[0], z1, gate.postR[1], z2]),
];
// Đồ đạc thấp chặn nhân vật nhưng không chặn camera
const low = Object.values(rooms).flatMap((r) => Object.values(r.pieces).filter((p) => p.h <= 2).map((p) => rect(p.rect)));
const boxed = (poly: P[]) => ({
  poly,
  box: [Math.min(...poly.map((p) => p[0])), Math.min(...poly.map((p) => p[1])), Math.max(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[1]))],
});
const solids = [...walls, ...low].map(boxed);
const rounds: [number, number, number][] = [
  ...poles.map((p): [number, number, number] => [p.x, p.z, 0.2]),
  ...pillars.map((p): [number, number, number] => [p[0], p[1], 0.62]),
  ...trees.map((p): [number, number, number] => [p[0], p[1], 0.25]),
  ...bollards.map((p): [number, number, number] => [p[0], p[1], 0.2]),
];

const tall = rounds.slice(0, poles.length + pillars.length + trees.length); // cọc thấp không che camera

// Đẩy nhân vật ra khỏi vật cản, nhờ vậy đi sát tường thì trượt dọc theo tường
export function resolve(x: number, z: number): [number, number] {
  for (let pass = 0; pass < 3; pass++) {
    for (const { poly, box } of solids) {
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
    for (const p of crowd.values()) { // không đi xuyên qua người khác
      const d = Math.hypot(x - p.x, z - p.z), min = 0.26 + RADIUS;
      if (p.shown && d < min && d > 1e-6) { x = p.x + ((x - p.x) / d) * min; z = p.z + ((z - p.z) / d) * min; }
    }
    x = Math.max(bounds.x1 + RADIUS, Math.min(bounds.x2 - RADIUS, x));
    z = Math.max(bounds.z1 + RADIUS, Math.min(bounds.z2 - RADIUS, z));
  }
  return [x, z];
}

// Camera lùi ra sau tới đâu thì chạm vật cản? Trả về 0..1
export function sight(ax: number, az: number, bx: number, bz: number): number {
  let t = 1;
  const dx = bx - ax, dz = bz - az;
  for (const poly of walls)
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [px, pz] = poly[j], ex = poly[i][0] - px, ez = poly[i][1] - pz;
      const det = dx * ez - dz * ex;
      if (Math.abs(det) < 1e-9) continue;
      const u = ((px - ax) * ez - (pz - az) * ex) / det, v = ((px - ax) * dz - (pz - az) * dx) / det;
      if (u > 0 && u < t && v >= 0 && v <= 1) t = u;
    }
  // Thân cây, cột đèn nằm ngay trước ống kính: đưa camera lên phía trước nó
  const L = Math.hypot(dx, dz) || 1;
  for (const [ox, oz, r] of tall) {
    const along = ((ox - ax) * dx + (oz - az) * dz) / L, off = Math.abs((ox - ax) * dz - (oz - az) * dx) / L, u = (along - r - 0.15) / L;
    if (off < r + 0.12 && u > 0.5 && u < t) t = u;
  }
  return t;
}
