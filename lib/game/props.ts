// Đồ vật đời thường trong khuôn viên
import * as THREE from "three";
import { Kit, rgb } from "./kit";
import { railing } from "./architecture";

const steel = 0.42, pale = rgb("#dcdad3"), black = rgb("#2b2e30");

export function lamp(k: Kit, x: number, y: number) {
  k.lamps.push([x, y]);
  k.place(x, y).pole("metal", 0, 0, 0, 0.5, 0.13, 0.09, 12, 0.3).pole("metal", 0, 0, 0.5, 4.3, 0.055, 0.04, 10, 0.3);
  k.rod("metal", [-0.55, 4.3, 0], [0.55, 4.3, 0], 0.03, 0.3);
  for (const s of [-0.55, 0.55]) k.pole("metal", s, 0, 4.18, 4.3, 0.2, 0.05, 12, 0.3).pole("lit", s, 0, 4.0, 4.18, 0.12, 0.18, 12, rgb("#fff3dc"));
  k.round(0, 0, 0.13, 0, 4);
}

export function bench(k: Kit, x: number, y: number, a: number, seats?: { x: number; y: number; h: number; a: number }[]) {
  k.place(x, y, 0, a);
  for (let i = 0; i < 4; i++) k.box("wood", -0.95, 0.95, 0.42, 0.46, -0.2 + i * 0.12, -0.1 + i * 0.12);
  for (let i = 0; i < 3; i++) k.box("wood", -0.95, 0.95, 0.58 + i * 0.13, 0.68 + i * 0.13, -0.3 - i * 0.03, -0.265 - i * 0.03);
  for (const s of [-0.75, 0.75]) k.box("metal", s - 0.03, s + 0.03, 0, 0.42, -0.24, -0.18, { tint: steel }).box("metal", s - 0.03, s + 0.03, 0, 0.42, 0.14, 0.2, { tint: steel }).rod("metal", [s, 0.4, -0.22], [s, 1.0, -0.38], 0.025, steel).rod("metal", [s, 0.62, -0.24], [s, 0.62, 0.2], 0.022, steel);
  k.solid(-0.95, 0.95, 0, 0.46, -0.25, 0.22, false).solid(-0.95, 0.95, 0.46, 0.95, -0.38, -0.25, false);
  if (seats) for (const s of [-0.45, 0.45]) seats.push({ x: x + Math.cos(a) * s, y: y + Math.sin(a) * s, h: 0.46, a });
}

export function bin(k: Kit, x: number, y: number, a: number) {
  k.place(x, y, 0, a);
  for (const [s, c, m] of [[-0.24, "#3e6f9e", "bin1"], [0.24, "#5d6264", "bin2"]] as const) {
    k.box("paint", x ? s - 0.21 : s, s + 0.21, 0.08, 0.9, -0.2, 0.2, { tint: rgb(c), low: 0.8 }).box("paint", s - 0.23, s + 0.23, 0.9, 1.02, -0.22, 0.22, { tint: rgb(c) }).box("paint", s - 0.13, s + 0.13, 0.74, 0.86, 0.2, 0.205, { tint: black, skip: "k" });
    k.decal(m, s - 0.19, s + 0.19, 0.3, 0.6, 0.206);
  }
  k.solid(-0.46, 0.46, 0, 1, -0.22, 0.22, false);
}

export function bollard(k: Kit, x: number, y: number) { k.place(x, y).pole("stone", 0, 0, 0, 0.55, 0.16, 0.14, 14).pole("stone", 0, 0, 0.55, 0.68, 0.14, 0.05, 14).round(0, 0, 0.16, 0, 0.7); }

export function parasol(k: Kit, x: number, y: number, color: string, seats: { x: number; y: number; h: number; a: number }[]) {
  k.place(x, y).pole("metal", 0, 0, 0, 2.6, 0.03, 0.03, 8, 0.6);
  const n = 8, c = rgb(color);
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, t = i % 2 ? c : rgb("#f1ece2"); k.quad("paint", [[Math.cos(b) * 1.5, 2.25, Math.sin(b) * 1.5], [Math.cos(a) * 1.5, 2.25, Math.sin(a) * 1.5], [0, 2.75, 0]], t).quad("paint", [[Math.cos(a) * 1.5, 2.25, Math.sin(a) * 1.5], [Math.cos(b) * 1.5, 2.25, Math.sin(b) * 1.5], [0, 2.7, 0]], [t[0] * 0.6, t[1] * 0.6, t[2] * 0.6]); }
  table(k, x, y, seats, 2);
}

export function table(k: Kit, x: number, y: number, seats: { x: number; y: number; h: number; a: number }[], chairs = 2, turn = 0) {
  k.place(x, y, 0, turn).pole("metal", 0, 0, 0, 0.03, 0.26, 0.24, 14, 0.4).pole("metal", 0, 0, 0.03, 0.7, 0.03, 0.03, 8, 0.4).pole("wood", 0, 0, 0.7, 0.74, 0.42, 0.42, 20);
  k.pole("paint", 0.16, 0.1, 0.74, 0.86, 0.035, 0.045, 10, rgb("#f4f1ea")).pole("paint", -0.17, -0.06, 0.74, 0.88, 0.04, 0.045, 10, rgb("#c78f6a"));
  k.round(0, 0, 0.4, 0, 0.74);
  for (let i = 0; i < chairs; i++) {
    const a = turn + (i / chairs) * Math.PI * 2 + Math.PI / 2, cx = x + Math.sin(a) * -0.72, cy = y + Math.cos(a) * 0.72; // ghế quay mặt vào bàn
    k.place(cx, cy, 0, a);
    k.box("wood", -0.2, 0.2, 0.42, 0.46, -0.2, 0.2).box("wood", -0.2, 0.2, 0.62, 0.86, -0.22, -0.19);
    for (const s of [-0.17, 0.17]) for (const z of [-0.18, 0.17]) k.rod("metal", [s, 0, z], [s, z < 0 ? 0.84 : 0.42, z], 0.014, 0.35, 4);
    k.solid(-0.2, 0.2, 0, 0.46, -0.2, 0.2, false);
    seats.push({ x: cx, y: cy, h: 0.46, a });
  }
}

export function planter(k: Kit, x: number, y: number, half: number, seats?: { x: number; y: number; h: number; a: number }[]) {
  k.place(x, y);
  for (let i = 0; i < 4; i++) {
    k.place(x, y, 0, (i * Math.PI) / 2);
    k.box("stone", -half, half, 0, 0.4, half - 0.4, half, { low: 0.75, skip: "b" }).box("wood", -half + 0.05, half - 0.05, 0.42, 0.47, half - 0.42, half + 0.06);
    if (seats) for (const s of [-half * 0.55, 0, half * 0.55]) { const a = (i * Math.PI) / 2; seats.push({ x: x + Math.cos(a) * s + Math.sin(a) * (half - 0.12), y: y + Math.sin(a) * s - Math.cos(a) * (half - 0.12), h: 0.47, a }); }
  }
  k.place(x, y).box("hedge", -half + 0.42, half - 0.42, 0, 0.62, -half + 0.42, half - 0.42, { skip: "b", low: 0.6 });
  k.solid(-half, half, 0, 0.47, -half, half, false).solid(-half + 0.45, half - 0.45, 0, 1.0, -half + 0.45, half - 0.45, false);
}

export function hedge(k: Kit, x0: number, x1: number, y0: number, y1: number, h = 0.75) {
  k.place(0, 0).box("hedge", x0, x1, 0, h, -y1, -y0, { skip: "b", low: 0.55, solid: true, camera: false });
}

export function board(k: Kit, x: number, y: number, a: number, w: number, posters: string[]) {
  k.place(x, y, 0, a);
  for (const s of [-w / 2, w / 2]) k.box("metal", s - 0.06, s + 0.06, 0, 2.45, -0.06, 0.06, { tint: steel });
  k.box("paint", -w / 2, w / 2, 0.75, 2.15, -0.05, 0.05, { tint: rgb("#7d2f2a") }).box("paint", -w / 2 + 0.08, w / 2 - 0.08, 0.83, 2.07, 0.05, 0.055, { tint: rgb("#e9e4d8"), skip: "k" });
  k.quad("roof", [[-w / 2 - 0.3, 2.4, 0.5], [w / 2 + 0.3, 2.4, 0.5], [w / 2 + 0.3, 2.65, 0], [-w / 2 - 0.3, 2.65, 0]]).quad("roof", [[w / 2 + 0.3, 2.4, -0.5], [-w / 2 - 0.3, 2.4, -0.5], [-w / 2 - 0.3, 2.65, 0], [w / 2 + 0.3, 2.65, 0]]).box("paint", -w / 2 - 0.3, w / 2 + 0.3, 2.34, 2.4, -0.5, 0.5, { tint: rgb("#6d6a62") });
  const pw = (w - 0.3) / posters.length;
  posters.forEach((p, i) => k.decal(p, -w / 2 + 0.15 + i * pw + 0.05, -w / 2 + 0.15 + (i + 1) * pw - 0.05, 0.92, 1.98, 0.06));
  k.solid(-w / 2, w / 2, 0, 2.2, -0.1, 0.1, false);
}

export function pingpong(k: Kit, x: number, y: number, a: number) {
  k.place(x, y, 0, a).box("court", -1.37, 1.37, 0.7, 0.78, -0.76, 0.76, { tint: rgb("#8fb3d8") }).box("concrete", -0.95, -0.7, 0, 0.7, -0.5, 0.5, { low: 0.7 }).box("concrete", 0.7, 0.95, 0, 0.7, -0.5, 0.5, { low: 0.7 });
  k.box("paint", -1.37, 1.37, 0.781, 0.785, -0.01, 0.01, { tint: 1 }).box("metal", -0.012, 0.012, 0.78, 0.93, -0.8, 0.8, { tint: 0.7 }).solid(-1.37, 1.37, 0, 0.78, -0.76, 0.76, false);
}

export function hoop(k: Kit, x: number, y: number, a: number) {
  k.place(x, y, 0, a).box("paint", -0.3, 0.3, 0, 0.5, -1.5, -0.6, { tint: rgb("#3c5a78"), low: 0.7 }).rod("paint", [0, 0.4, -1.1], [0, 2.7, -0.95], 0.09, rgb("#3c5a78"), 10).rod("paint", [0, 2.6, -0.95], [0, 3.1, -0.05], 0.07, rgb("#3c5a78"), 8);
  k.box("paint", -0.9, 0.9, 2.9, 3.95, -0.04, 0, { tint: 0.95 }).box("paint", -0.3, 0.3, 3.08, 3.5, 0, 0.004, { tint: rgb("#c8442f"), skip: "k" }).box("paint", -0.25, 0.25, 3.13, 3.45, 0.004, 0.008, { tint: 0.95, skip: "k" });
  for (let i = 0; i < 16; i++) {
    const p = (r: number, h: number, j: number) => { const t = (j / 16) * 6.2832; return [Math.cos(t) * r, h, 0.38 + Math.sin(t) * r]; };
    k.rod("paint", p(0.23, 3.05, i), p(0.23, 3.05, i + 1), 0.014, rgb("#d8552f"), 5);
    if (i % 2 === 0) k.rod("paint", p(0.23, 3.05, i), p(0.14, 2.65, i + 1), 0.005, 0.95, 3).rod("paint", p(0.23, 3.05, i), p(0.14, 2.65, i - 1), 0.005, 0.95, 3);
  }
  k.solid(-0.3, 0.3, 0, 2.6, -1.5, -0.6, false);
}

export function goal(k: Kit, x: number, y: number, a: number, w = 3) {
  k.place(x, y, 0, a);
  const c = 0.96;
  k.rod("paint", [-w / 2, 0, 0], [-w / 2, 2, 0], 0.05, c, 8).rod("paint", [w / 2, 0, 0], [w / 2, 2, 0], 0.05, c, 8).rod("paint", [-w / 2, 2, 0], [w / 2, 2, 0], 0.05, c, 8);
  for (const s of [-w / 2, w / 2]) k.rod("paint", [s, 2, 0], [s, 0, -1], 0.03, c, 5).rod("paint", [s, 0, 0], [s, 0, -1], 0.03, c, 5);
  k.quad("net", [[-w / 2, 0, -1], [w / 2, 0, -1], [w / 2, 2, 0], [-w / 2, 2, 0]], 1, [[0, 0], [w * 3, 0], [w * 3, 6], [0, 6]]);
  k.round(-w / 2, 0, 0.06, 0, 2).round(w / 2, 0, 0.06, 0, 2);
}

export function fence(k: Kit, a: [number, number], b: [number, number], h = 3) {
  k.place(0, 0);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / 3);
  k.quad("fence", [[a[0], 0.05, -a[1]], [b[0], 0.05, -b[1]], [b[0], h, -b[1]], [a[0], h, -a[1]]], 1, [[0, 0], [len * 5, 0], [len * 5, h * 5], [0, h * 5]]);
  for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = -(a[1] + ((b[1] - a[1]) * i) / n); k.rod("paint", [x, 0, z], [x, h + 0.05, z], 0.035, rgb("#4d6a5b"), 6); }
  for (const y of [0.08, h]) k.rod("paint", [a[0], y, -a[1]], [b[0], y, -b[1]], 0.025, rgb("#4d6a5b"), 5);
  k.solid(Math.min(a[0], b[0]) - 0.05, Math.max(a[0], b[0]) + 0.05, 0, h, -Math.max(a[1], b[1]) - 0.05, -Math.min(a[1], b[1]) + 0.05, false);
}

// Xe đạp: một mẫu, dùng lại nhiều lần
export function bicycle(color: string) {
  const k = new Kit({ add() {} } as never), c = rgb(color);
  const wheel = (z: number) => { for (let i = 0; i < 18; i++) { const p = (j: number, r: number) => [0, 0.33 + Math.sin((j / 18) * 6.2832) * r, z + Math.cos((j / 18) * 6.2832) * r]; k.rod("paint", p(i, 0.31), p(i + 1, 0.31), 0.022, rgb("#26282a"), 5); if (i % 2 === 0) k.rod("paint", p(i, 0.3), [0, 0.33, z], 0.003, 0.7, 3); } };
  wheel(-0.5); wheel(0.52);
  const t = 0.02;
  for (const [a, b] of [[[0, 0.33, -0.5], [0, 0.36, -0.02]], [[0, 0.36, -0.02], [0, 0.82, -0.2]], [[0, 0.33, -0.5], [0, 0.72, -0.17]], [[0, 0.36, -0.02], [0, 0.74, 0.36]], [[0, 0.72, -0.17], [0, 0.8, 0.34]], [[0, 0.33, 0.52], [0, 0.95, 0.32]]]) k.rod("paint", a, b, t, c, 7);
  k.rod("paint", [-0.24, 1.0, 0.24], [0.24, 1.0, 0.24], 0.014, black, 6).rod("paint", [0, 0.95, 0.32], [0, 1.0, 0.26], 0.016, black).box("paint", -0.07, 0.07, 0.82, 0.88, -0.34, -0.08, { tint: black });
  k.box("paint", -0.15, 0.15, 0.68, 0.9, 0.46, 0.72, { tint: rgb("#7f8486"), skip: "t" }).pole("paint", 0, 0, 0, 0.01, 0.01, 0.01, 4, black).box("paint", -0.05, 0.05, 0.6, 0.63, -0.72, -0.3, { tint: c });
  const g = k.geometry("paint")!; g.computeBoundingSphere();
  return g;
}

export function lockers(k: Kit, x: number, y: number, a: number) { // tủ nhận bưu kiện 快递柜
  k.place(x, y, 0, a).box("paint", -2.4, 2.4, 0.1, 2.1, -0.5, 0, { tint: rgb("#d9dedd"), low: 0.75, solid: true }).box("paint", -2.6, 2.6, 2.3, 2.42, -0.7, 0.9, { tint: rgb("#4f6f86") });
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { if (i === 3 && j > 1) continue; k.box("paint", -2.35 + i * 0.59, -2.35 + i * 0.59 + 0.55, 0.16 + j * 0.38, 0.16 + j * 0.38 + 0.34, 0, 0.02, { tint: rgb((i + j) % 5 ? "#c4cccd" : "#7fa3b5"), skip: "k" }).box("paint", -2.35 + i * 0.59 + 0.44, -2.35 + i * 0.59 + 0.5, 0.3 + j * 0.38, 0.38 + j * 0.38, 0.02, 0.04, { tint: black }); }
  k.box("lit", -0.5, -0.12, 1.25, 1.6, 0.0, 0.03, { tint: rgb("#8fc3e0"), skip: "k" }).decal("kuaidi", -1.2, 1.2, 1.72, 2.08, 0.045);
  for (const s of [-2.5, 2.5]) k.rod("metal", [s, 0, 0.8], [s, 2.3, 0.8], 0.04, 0.5);
}

export function pavilion(k: Kit, x: number, y: number, seats: { x: number; y: number; h: number; a: number }[]) { // đình lục giác 亭
  k.place(x, y);
  const R = 2.5, red = rgb("#8e2f25"), P = (r: number, i: number, h: number) => { const a = (i / 6) * 6.2832 + 0.5236; return [Math.cos(a) * r, h, Math.sin(a) * r]; };
  k.pole("stone", 0, 0, 0, 0.3, R + 0.7, R + 0.6, 6).round(0, 0, R + 0.5, 0, 0.3);
  for (let i = 0; i < 6; i++) {
    const a = P(R, i, 0.3), b = P(R, i + 1, 0.3);
    k.pole("paint", a[0], a[2], 0.3, 3.1, 0.12, 0.12, 12, red).round(a[0], a[2], 0.13, 0, 3);
    k.rod("paint", [a[0], 2.95, a[2]], [b[0], 2.95, b[2]], 0.1, rgb("#2f5a56"), 6).rod("paint", [a[0], 2.68, a[2]], [b[0], 2.68, b[2]], 0.05, red, 5);
    for (let j = 1; j < 6; j++) { const t = j / 6, q = [a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t]; k.rod("paint", [q[0], 2.68, q[2]], [q[0], 2.95, q[2]], 0.02, red, 4); if (i !== 1) k.rod("paint", [q[0], 0.3, q[2]], [q[0], 0.76, q[2]], 0.025, red, 4); }
    if (i !== 1) { k.rod("wood", [a[0], 0.78, a[2]], [b[0], 0.78, b[2]], 0.15, 1, 4); const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2; seats.push({ x: x + mx * 0.95, y: y - mz * 0.95, h: 0.86, a: Math.atan2(-mx, -mz) }); k.round(mx, mz, 0.3, 0, 0.86); }
    // mái cong: ba khúc dốc dần
    const ring = [[R + 1.35, 3.25], [R + 0.35, 3.45], [1.2, 4.15], [0.08, 5.1]];
    for (let j = 0; j < 3; j++) { const [r0, h0] = ring[j], [r1, h1] = ring[j + 1], lift = j ? 0 : 0.28; const p0 = P(r0, i, h0 + lift), p1 = P(r0, i + 1, h0 + lift), m = P(r0 * 0.88, i + 0.5, h0), p2 = P(r1, i + 1, h1), p3 = P(r1, i, h1); if (j) k.quad("roof", [p1, p0, p3, p2], 1, [[0, 0], [r0 / 2, 0], [r1 / 2, 1], [0, 1]]); else k.quad("roof", [m, p0, p3], 1, [[0, 0], [1, 0], [1, 0.6]]).quad("roof", [m, p3, p2], 1, [[0, 0], [1, 0.6], [0, 0.6]]).quad("roof", [p1, m, p2], 1, [[1, 0], [0, 0], [1, 0.6]]); k.rod("paint", p0, p3, 0.07, rgb("#4a4f51"), 5); }
  }
  k.quad("paint", [0, 1, 2, 3, 4, 5].map((i) => P(R + 1.2, i, 3.22)), rgb("#6b4a35")).pole("gold", 0, 0, 5.05, 5.5, 0.12, 0.02, 10);
}

export function extraMaterials() {
  const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d")!; g.strokeStyle = "#fff"; g.lineWidth = 3; g.strokeRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { net: new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }) };
}
export { railing, pale };

export function vending(k: Kit, x: number, y: number, a: number) { // máy bán nước tự động
  k.place(x, y, 0, a).box("paint", -0.55, 0.55, 0.05, 1.9, -0.4, 0.35, { tint: rgb("#c9474d"), low: 0.8, solid: true, camera: false }).box("paint", -0.48, 0.24, 0.62, 1.78, 0.35, 0.36, { tint: black, skip: "k" });
  const c = ["#e8f3f7", "#f2c14e", "#7fb069", "#e4572e", "#8fb8de"];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) k.box("lit", -0.45 + i * 0.115, -0.37 + i * 0.115, 0.68 + j * 0.28, 0.88 + j * 0.28, 0.36, 0.375, { tint: rgb(c[(i + j * 2) % 5]), skip: "k" });
  k.box("lit", 0.31, 0.47, 1.35, 1.55, 0.35, 0.36, { tint: rgb("#a9d8e6"), skip: "k" }).box("paint", -0.45, 0.2, 0.2, 0.45, 0.35, 0.36, { tint: black, skip: "k" });
}
