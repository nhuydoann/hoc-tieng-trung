// Tầng một ký túc xá, vào được: phòng 103 của người chơi, hành lang và sảnh có quầy quản lý.
// Tọa độ thế giới: x đông, y bắc. Mặt tiền ở y = −36, cửa chính ở x = 2.
import type { Seat } from "./campus";
import { wall, type Rect } from "./architecture";
import { Kit, rgb, type Tint } from "./kit";
import { random, signTexture } from "./textures";
import type * as THREE from "three";

const H = 3.25, N0 = -36.3, S0 = -41.5, S1 = -43.4; // trần, tường ngoài, tường phòng, tường nam hành lang
export const ROOM = { x0: -9.85, x1: -3.2, y0: S0, y1: N0, door: { x: -4.2, y: S0 } };
export const HALL = { x0: -3.05, x1: 7 };
export const BED = { x: -9.12, y: -38.62, h: 0.56, out: { x: -8.02, y: -37.6 } }; // chỗ gót chân khi nằm, mép giường để ngồi dậy
export const DESK: Seat = { x: -4.85, y: -37.62, h: 0.46, a: Math.PI };
export const COUNTER = { x: 5.75, y: -40.35 };
export const inRoom = (x: number, y: number) => x > ROOM.x0 && x < ROOM.x1 && y > ROOM.y0 - 0.1 && y < ROOM.y1 + 0.2;
export const inHall = (x: number, y: number) => x > ROOM.x0 && x < HALL.x1 + 0.2 && y > S1 - 0.2 && y < N0 + 0.2;

type Hole = [number, number, number, number]; // từ, đến (theo trục), thấp, cao
const cream = rgb("#efe7d8"), mint = rgb("#a9bfae"), pale = rgb("#f1eee7"), white = rgb("#f4f2ec"), oak = rgb("#d8b98d"), dark = rgb("#3a3f42");

export function buildDorm(k: Kit, r: Rect, textures: Record<string, THREE.Texture>, seats: Seat[]) {
  const rnd = random(103);
  const box = (m: string, x0: number, x1: number, y0: number, y1: number, h0: number, h1: number, tint: Tint = 1, o: Parameters<Kit["box"]>[7] = {}) => k.place(0, 0).box(m, x0, x1, h0, h1, -y1, -y0, { tint, ...o });
  // Mặt phẳng tường nhìn về bên phải hướng a→b, chừa lỗ cửa
  const plane = (a: [number, number], b: [number, number], tint: Tint, holes: Hole[] = [], m = "inner") => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (s: number, h: number) => [a[0] + ((b[0] - a[0]) * s) / len, h, -(a[1] + ((b[1] - a[1]) * s) / len)];
    const piece = (s0: number, s1: number, h0: number, h1: number) => { if (s1 - s0 > 0.01 && h1 - h0 > 0.01) k.quad(m, [at(s0, h0), at(s1, h0), at(s1, h1), at(s0, h1)], tint, undefined, [h0 ? 0.95 : 0.78, h0 ? 0.95 : 0.78, 1, 1]); };
    k.place(0, 0); let s = 0;
    for (const [p, q, lo, hi] of holes) { piece(s, p, 0, H); piece(p, q, 0, lo); piece(p, q, hi, H); s = q; }
    piece(s, len, 0, H);
  };

  /* ---------- Khối nhà: phần kín, tường, trần ---------- */
  const solid = (x0: number, x1: number, y0: number, y1: number, h0 = 0, h1 = H, cam = true) => k.place(0, 0).solid(x0, x1, h0, h1, -y1, -y0, cam);
  solid(r.x0, r.x1, r.y0, r.y1, H, 21); solid(r.x0, ROOM.x0, r.y0, r.y1); solid(HALL.x1, r.x1, r.y0, r.y1); solid(ROOM.x0, HALL.x1, r.y0, S1);
  solid(ROOM.x0, 1, N0, r.y1); solid(3, HALL.x1, N0, r.y1); solid(1, 3, N0, r.y1, 2.55, H);
  solid(ROOM.x1, HALL.x0, S0, N0); solid(ROOM.x0, ROOM.door.x - 0.5, S0 - 0.08, S0 + 0.08); solid(ROOM.door.x + 0.5, HALL.x0, S0 - 0.08, S0 + 0.08); solid(ROOM.door.x - 0.5, ROOM.door.x + 0.5, S0 - 0.08, S0 + 0.08, 2.15, H);
  // trần chặn nắng cho cả tầng, trần nhìn thấy trong phòng
  k.place(0, 0).quad("concrete", [[r.x0, H + 0.12, -r.y1], [r.x1, H + 0.12, -r.y1], [r.x1, H + 0.12, -r.y0], [r.x0, H + 0.12, -r.y0]]);
  k.quad("inner", [[ROOM.x0, H, -N0], [HALL.x1, H, -N0], [HALL.x1, H, -S1], [ROOM.x0, H, -S1]], rgb("#e9e6de"));
  k.floor("wood", ROOM.x0, ROOM.x1, S0, N0, 0.04, 0.98); k.floor("stone", ROOM.x0, HALL.x1, S1, S0, 0.04, 1); k.floor("stone", HALL.x0, HALL.x1, S0, r.y1, 0.042, 1); k.floor("wood", ROOM.door.x - 0.5, ROOM.door.x + 0.5, S0 - 0.08, S0 + 0.02, 0.046, 0.7);

  /* ---------- Mặt tiền tầng một ---------- */
  const open = [-8.155, -4.77, -1.385, 5.385]; // tâm các cửa sổ thật
  const fake = (seg: number) => (i: number) => open.some((x) => Math.abs(-(x - 2) - (seg + (i + 0.5) * 3.385)) < 0.6);
  for (const [x0, x1] of [[-22, -1.69], [1.69, 22]]) { k.place(2, r.y1, 0, Math.PI); wall(k, { x0, x1, y0: 0.3, floors: 1, fh: 3.3, bay: 3.385, mat: "greyBrick", win: { w: 1.7, h: 1.6, sill: 1 }, open: fake(x0) }); }
  for (const x of open) {
    k.place(x, r.y1, 0, Math.PI).quad("glass", [[-0.85, 1.3, -0.16], [0.85, 1.3, -0.16], [0.85, 2.9, -0.16], [-0.85, 2.9, -0.16]]);
    for (const [a, b, c, d] of [[-0.85, -0.79, 1.3, 2.9], [0.79, 0.85, 1.3, 2.9], [-0.03, 0.03, 1.3, 2.9], [-0.85, 0.85, 1.3, 1.36], [-0.85, 0.85, 2.84, 2.9]]) k.box("paint", a, b, c, d, -0.2, -0.12, { tint: white });
    k.box("stone", -0.95, 0.95, 1.18, 1.3, -0.2, 0.12).box("inner", -0.95, 0.95, 1.24, 1.3, -0.42, -0.18, { tint: white });
  }
  // cửa chính mở sẵn
  k.place(2, r.y1, 0, Math.PI).box("greyBrick", -1.7, 1.7, 2.9, 3.6, -0.3, 0, { skip: "k" });
  for (const s of [-1, 1]) k.box("greyBrick", s < 0 ? -1.7 : 1.5, s < 0 ? -1.5 : 1.7, 0, 2.9, -0.3, 0, { skip: "k" }).box("metal", s * 1.02 - 0.04, s * 1.02 + 0.04, 0, 2.9, -0.2, -0.1, { tint: 0.3 }).quad("glass", [[s < 0 ? -1.5 : 1.02, 0.05, -0.15], [s < 0 ? -1.02 : 1.5, 0.05, -0.15], [s < 0 ? -1.02 : 1.5, 2.9, -0.15], [s < 0 ? -1.5 : 1.02, 2.9, -0.15]]);
  k.box("metal", -1.5, 1.5, 2.5, 2.58, -0.2, -0.1, { tint: 0.3 }).quad("glass", [[-1.02, 2.58, -0.15], [1.02, 2.58, -0.15], [1.02, 2.9, -0.15], [-1.02, 2.9, -0.15]]);

  /* ---------- Tường trong ---------- */
  const win = (x: number, from: number): Hole => [x - 0.85 - from, x + 0.85 - from, 1.3, 2.9];
  plane([ROOM.x0, N0], [ROOM.x1, N0], cream, [win(-8.155, ROOM.x0), win(-4.77, ROOM.x0)]);
  plane([ROOM.x1, N0], [ROOM.x1, S0], cream); plane([ROOM.x0, S0], [ROOM.x0, N0], mint);
  const dr = ROOM.door.x; plane([ROOM.x1, S0 + 0.08], [ROOM.x0, S0 + 0.08], cream, [[ROOM.x1 - dr - 0.5, ROOM.x1 - dr + 0.5, 0, 2.15]]);
  plane([ROOM.x0, S0 - 0.08], [HALL.x0, S0 - 0.08], pale, [[dr - 0.5 - ROOM.x0, dr + 0.5 - ROOM.x0, 0, 2.15]]);
  plane([HALL.x0, S0 - 0.08], [HALL.x0, N0], pale); plane([HALL.x0, N0], [HALL.x1, N0], pale, [win(-1.385, HALL.x0), [2 - 1.5 - HALL.x0, 2 + 1.5 - HALL.x0, 0, 2.9], win(5.385, HALL.x0)]);
  plane([HALL.x1, N0], [HALL.x1, S1], pale); plane([HALL.x1, S1], [ROOM.x0, S1], pale); plane([ROOM.x0, S1], [ROOM.x0, S0 - 0.08], pale);
  for (const s of [-0.5, 0.5]) box("wood", dr + s - 0.06, dr + s + 0.06, S0 - 0.13, S0 + 0.13, 0, 2.2, 0.8); box("wood", dr - 0.56, dr + 0.56, S0 - 0.13, S0 + 0.13, 2.13, 2.24, 0.8);
  // chân tường
  box("wood", ROOM.x0, ROOM.x1, N0 - 0.03, N0, 0.04, 0.16, 0.75, { skip: "kb" }); box("wood", ROOM.x0, ROOM.x0 + 0.03, S0, N0, 0.04, 0.16, 0.75); box("wood", ROOM.x1 - 0.03, ROOM.x1, S0, N0, 0.04, 0.16, 0.75);
  box("inner", ROOM.x0, HALL.x1, S1, S1 + 0.02, 0.04, 1.05, rgb("#8fb09b")); box("inner", HALL.x1 - 0.02, HALL.x1, S1, N0, 0.04, 1.05, rgb("#8fb09b"));

  /* ---------- Phòng 103 ---------- */
  // giường
  { const x0 = -9.78, x1 = -8.52, y0 = -38.72, y1 = -36.42;
    box("wood", x0, x1, y0, y1, 0.16, 0.32, 0.9); for (const x of [x0 + 0.05, x1 - 0.05]) for (const y of [y0 + 0.05, y1 - 0.05]) box("wood", x - 0.05, x + 0.05, y - 0.05, y + 0.05, 0.04, 0.32, 0.8);
    box("wood", x0, x1, y1, y1 + 0.07, 0.16, 0.98, 0.9); box("wood", x0, x1, y0 - 0.06, y0, 0.16, 0.5, 0.9);
    box("inner", x0 + 0.03, x1 - 0.03, y0 + 0.02, y1 - 0.02, 0.32, 0.52, rgb("#f3f0ea")); box("inner", x0 + 0.02, x1 - 0.02, y0 + 0.01, y1 - 0.9, 0.42, 0.535, rgb("#dbe5ec"));
    box("inner", x0 + 0.24, x1 - 0.24, y1 - 0.46, y1 - 0.08, 0.52, 0.63, rgb("#ffffff"), { low: 0.85 });
    solid(x0, x1, y0 - 0.06, y1 + 0.07, 0, 0.5, false); }
  // tủ đầu giường, đèn, đồng hồ báo thức, cốc
  box("wood", -8.42, -7.94, -36.86, -36.4, 0.04, 0.5, 1, { solid: true, camera: false }); box("paint", -8.38, -7.98, -36.875, -36.86, 0.28, 0.46, oak);
  k.place(-8.3, -36.56).pole("paint", 0, 0, 0.5, 0.53, 0.07, 0.07, 12, dark).pole("paint", 0, 0, 0.53, 0.72, 0.012, 0.012, 6, dark).pole("inner", 0, 0, 0.7, 0.87, 0.11, 0.07, 14, rgb("#ffe9bd"));
  box("paint", -8.12, -8.0, -36.68, -36.62, 0.5, 0.6, rgb("#e26d6d")); box("lit", -8.11, -8.01, -36.684, -36.68, 0.52, 0.58, rgb("#f7ffe9"), { skip: "k" });
  // bàn học, ghế, đồ trên bàn
  box("wood", -5.65, -4.05, -37.0, -36.36, 0.7, 0.75, 1.05); for (const x of [-5.6, -4.1]) box("paint", x - 0.03, x + 0.03, -36.96, -36.4, 0.04, 0.7, white); box("paint", -4.55, -4.08, -36.95, -36.42, 0.28, 0.7, white); for (const h of [0.32, 0.51]) box("paint", -4.52, -4.11, -36.965, -36.95, h, h + 0.16, oak);
  solid(-5.65, -4.05, -37.0, -36.36, 0, 0.75, false);
  k.place(-4.9, -36.62, 0.75, 0).box("metal", -0.17, 0.17, 0, 0.012, -0.02, 0.22, { tint: 0.7 }).quad("metal", [[0.17, 0.012, -0.02], [-0.17, 0.012, -0.02], [-0.17, 0.23, -0.09], [0.17, 0.23, -0.09]], 0.7);
  k.quad("lit", [[-0.155, 0.025, -0.012], [0.155, 0.025, -0.012], [0.155, 0.215, -0.074], [-0.155, 0.215, -0.074]], rgb("#a9cfe6"));
  for (let i = 0; i < 6; i++) box("paint", -5.6 + i * 0.055, -5.555 + i * 0.055, -36.58, -36.4, 0.75, 0.95 + rnd() * 0.07, rgb(["#b9483c", "#3f6a8a", "#e2bd5d", "#5b8262", "#ece6d9", "#8a5f86"][i]));
  box("paint", -5.35, -5.13, -36.92, -36.76, 0.75, 0.765, rgb("#f7f3e8")); box("paint", -5.3, -5.12, -36.74, -36.6, 0.75, 0.79, rgb("#c95b6f"));
  k.place(-4.42, -36.78).pole("paint", 0, 0, 0.75, 0.86, 0.04, 0.045, 12, rgb("#f0a9bf")).place(-4.22, -36.55).pole("paint", 0, 0, 0.75, 0.86, 0.045, 0.045, 10, rgb("#6d8fa6")).rod("paint", [0.01, 0.85, 0], [0.04, 0.97, 0.01], 0.006, rgb("#e2bd5d")).rod("paint", [-0.01, 0.85, 0], [-0.03, 0.98, 0], 0.006, rgb("#b9483c"));
  { const { x, y } = DESK; box("wood", x - 0.21, x + 0.21, y - 0.21, y + 0.2, 0.42, 0.46, 0.95); box("wood", x - 0.21, x + 0.21, y - 0.24, y - 0.2, 0.6, 0.92, 0.95); for (const a of [-0.18, 0.18]) for (const b of [-0.21, 0.17]) box("wood", x + a - 0.02, x + a + 0.02, y + b - 0.02, y + b + 0.02, 0.04, b < 0 ? 0.6 : 0.42, 0.8); solid(x - 0.21, x + 0.21, y - 0.24, y + 0.2, 0, 0.46, false); seats.push(DESK); }
  // tủ quần áo, một cánh hé mở
  box("wood", -9.82, -9.22, -41.36, -39.72, 0.04, 2.12, 0.95, { solid: true }); for (const y of [-41.34, -40.53]) box("paint", -9.22, -9.2, y, y + 0.79, 0.12, 2.06, white); for (const y of [-40.6, -40.47]) box("metal", -9.2, -9.17, y - 0.015, y + 0.015, 0.95, 1.2, 0.6);
  box("paint", -9.75, -9.3, -41.0, -40.3, 2.12, 2.4, rgb("#7f98ab")); // hộp trên nóc tủ
  // giá sách và đồ cá nhân ở tường đông
  box("wood", -3.56, -3.22, -40.2, -38.7, 0.04, 0.1, 0.9); for (const h of [0.1, 0.52, 0.94, 1.36]) box("wood", -3.56, -3.22, -40.2, -38.7, h, h + 0.03, 0.95); for (const y of [-40.2, -38.73]) box("wood", -3.56, -3.22, y, y + 0.03, 0.04, 1.39, 0.9); solid(-3.56, -3.2, -40.2, -38.7, 0, 1.39, false);
  for (const h of [0.13, 0.55, 0.97]) { let y = -40.12; const end = h > 0.9 ? -39.5 : -39.0; while (y < end) { const t = 0.035 + rnd() * 0.04; box("paint", -3.5, -3.26, y, y + t, h, h + 0.24 + rnd() * 0.08, rgb(["#b9483c", "#3f6a8a", "#e2bd5d", "#5b8262", "#ece6d9", "#8a5f86", "#d98d5f"][Math.floor(rnd() * 7)])); y += t + 0.006; } }
  k.place(-3.4, -39.1).pole("paint", 0, 0, 0.97, 1.09, 0.07, 0.09, 10, rgb("#c9785a")).pole("hedge", 0, 0, 1.09, 1.3, 0.12, 0.03, 8); // chậu cây nhỏ
  k.place(-3.4, -40.0).pole("paint", 0, 0, 1.39, 1.62, 0.07, 0.07, 14, rgb("#d9556f")).pole("paint", 0, 0, 1.62, 1.69, 0.05, 0.05, 12, dark); // phích nước nóng 热水瓶
  k.place(-3.4, -39.5).pole("paint", 0, 0, 1.39, 1.46, 0.07, 0.08, 12, rgb("#e8d9b5")).pole("paint", 0, 0, 1.46, 1.58, 0.07, 0.05, 12, rgb("#e39a4b")); // gấu bông nhỏ
  // vali, dép, ba lô, thảm
  box("paint", -8.95, -8.5, -41.34, -41.04, 0.1, 0.78, rgb("#e08aa6"), { solid: true, camera: false }); box("metal", -8.82, -8.63, -41.22, -41.18, 0.78, 1.02, 0.6);
  for (const y of [-37.9, -37.72]) box("paint", -8.4, -8.16, y, y + 0.1, 0.045, 0.085, rgb("#8fb8cf")); k.place(0, 0);
  box("inner", -7.75, -5.75, -40.3, -38.6, 0.045, 0.058, rgb("#d98fa5"), { skip: "b" }); box("inner", -7.62, -5.88, -40.17, -38.73, 0.058, 0.062, rgb("#f4dfe5"), { skip: "b" });
  k.place(-5.62, -37.3).pole("paint", 0, 0, 0.04, 0.42, 0.15, 0.12, 12, rgb("#4f7f8f")).pole("paint", 0, 0, 0.42, 0.48, 0.12, 0.05, 12, rgb("#4f7f8f"));
  // rèm, đèn trần, điều hòa, tranh và lịch
  for (const x of [-8.155, -4.77]) { box("metal", x - 1.15, x + 1.15, N0 - 0.1, N0 - 0.07, 3.02, 3.05, 0.6); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const c = x + s * (0.84 + i * 0.065); box("inner", c - 0.035, c + 0.035, N0 - 0.12 - (i % 2) * 0.03, N0 - 0.06, 0.9, 3.03, i % 2 ? rgb("#e7b7c4") : rgb("#f0c9d3")); } }
  for (const [x, y] of [[-6.5, -39], [2, -39.2], [-6.5, -42.45], [0.5, -42.45]]) k.place(x, y).pole("lit", 0, 0, H - 0.09, H - 0.001, 0.2, 0.24, 20, rgb("#fff6e2")).quad("lit", Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * 6.283) * 0.2, H - 0.09, Math.sin((i / 12) * 6.283) * 0.2]), rgb("#fff6e2"));
  box("paint", ROOM.x0, ROOM.x0 + 0.2, -40.3, -39.3, 2.62, 2.92, white);
  textures.calendar = signTexture(300, 400, "#fbf6ea", [{ text: "九月", size: 84, y: 80, color: "#b13024" }, { text: "一 二 三 四 五", size: 34, y: 170, color: "#4a443c" }, { text: "今天", size: 76, y: 275, color: "#2f4a5c" }]);
  textures.study = signTexture(440, 320, "#2f5d52", [{ text: "好好学习", size: 84, y: 110, color: "#fff3cf", kai: true }, { text: "天天向上", size: 84, y: 220, color: "#fff3cf", kai: true }]);
  k.place(ROOM.x1, -37.6, 0, -Math.PI / 2).decal("sign:calendar", -0.22, 0.22, 1.4, 1.99, 0.012); k.place(ROOM.x0, -37.6, 0, Math.PI / 2).decal("sign:study", -0.55, 0.55, 1.5, 2.3, 0.012);
  for (const [i, c] of (["#e9c46a", "#8ab6d6", "#e8a0b4"] as const).entries()) { k.place(ROOM.x1, -39.05 - i * 0.42, 0, -Math.PI / 2).box("wood", -0.15, 0.15, 1.75 + (i % 2) * 0.1, 2.12 + (i % 2) * 0.1, 0, 0.02).box("inner", -0.12, 0.12, 1.78 + (i % 2) * 0.1, 2.09 + (i % 2) * 0.1, 0.02, 0.024, { tint: rgb(c), skip: "k" }); }
  // cánh cửa phòng mở áp vào tường
  box("wood", ROOM.door.x + 0.46, ROOM.door.x + 0.5, S0 + 0.08, S0 + 0.98, 0.05, 2.12, 1); box("metal", ROOM.door.x + 0.42, ROOM.door.x + 0.46, S0 + 0.85, S0 + 0.95, 0.98, 1.02, 0.7); solid(ROOM.door.x + 0.46, ROOM.x1, S0, S0 + 0.98, 0, 2.1, false);

  /* ---------- Hành lang ---------- */
  textures.r103 = signTexture(200, 110, "#2f5d52", [{ text: "103", size: 78, y: 58, color: "#fff" }]); k.place(ROOM.door.x - 0.85, S0 - 0.08, 0, 0).decal("sign:r103", -0.2, 0.2, 1.55, 1.77, 0.012);
  for (const [i, x] of [-8.2, -5.2, -2.2, 0.8].entries()) { const id = `r${[102, 104, 106, 108][i]}`; textures[id] = signTexture(200, 110, "#2f5d52", [{ text: id.slice(1), size: 78, y: 58, color: "#fff" }]); k.place(x, S1, 0, Math.PI).box("wood", -0.55, 0.55, 0.04, 2.2, 0, 0.05, { tint: 0.75 }).box("paint", -0.47, 0.47, 0.05, 2.12, 0.05, 0.07, { tint: oak }).box("metal", 0.32, 0.4, 1, 1.05, 0.07, 0.12, { tint: 0.7 }).decal("sign:" + id, -0.78 - 0.2, -0.78 + 0.2, 1.55, 1.77, 0.03); }
  // cầu thang lên các tầng: khoảng tối ở cuối hành lang
  textures.up = signTexture(420, 120, "#2f5d52", [{ text: "楼上宿舍", size: 72, y: 62, color: "#fff" }]); k.place(HALL.x1, -42.45, 0, -Math.PI / 2).box("wood", -0.75, 0.75, 0.04, 2.3, 0, 0.04, { tint: 0.75 }).box("inner", -0.65, 0.65, 0.04, 2.2, 0.04, 0.05, { tint: rgb("#4a4a48") }).decal("sign:up", -0.55, 0.55, 2.42, 2.73, 0.02); for (let i = 0; i < 6; i++) k.box("inner", -0.65, 0.65, 0.04 + i * 0.3, 0.2 + i * 0.3, 0.05, 0.055, { tint: rgb("#8b8b86"), skip: "k" });

  /* ---------- Sảnh ---------- */
  // quầy quản lý
  box("wood", 4.35, 6.98, -39.62, -39.12, 0.04, 1.0, 0.95, { solid: true, camera: false, low: 0.8 }); box("stone", 4.28, 6.98, -39.68, -39.04, 1.0, 1.06); box("wood", 4.35, 4.75, -41.35, -39.62, 0.04, 1.0, 0.95, { solid: true, camera: false, low: 0.8 }); box("stone", 4.28, 4.82, -41.38, -39.62, 1.0, 1.06);
  textures.desk = signTexture(520, 120, "#b9483c", [{ text: "宿管阿姨", size: 76, y: 62, color: "#fff3cf", space: 110 }]); k.place(5.65, -39.12, 0, Math.PI).decal("sign:desk", -0.75, 0.75, 0.42, 0.77, 0.015);
  box("paint", 6.2, 6.62, -39.5, -39.44, 1.12, 1.4, dark); box("lit", 6.22, 6.6, -39.52, -39.5, 1.14, 1.38, rgb("#a9cfe6")); box("paint", 6.36, 6.46, -39.5, -39.4, 1.06, 1.14, dark); k.place(4.9, -39.35).pole("paint", 0, 0, 1.06, 1.16, 0.05, 0.05, 10, rgb("#5b8262")); box("paint", 5.2, 5.5, -39.45, -39.25, 1.06, 1.08, rgb("#f7f3e8"));
  k.place(6.75, -39.3).pole("paint", 0, 0, 1.06, 1.2, 0.06, 0.08, 10, rgb("#c9785a")).pole("hedge", 0, 0, 1.2, 1.5, 0.16, 0.04, 8);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { box("paint", 6.94, 6.98, -41.3 + i * 0.3, -41.05 + i * 0.3, 1.25 + j * 0.3, 1.5 + j * 0.3, oak); } // ô chìa khóa
  // ghế dài chờ, bàn nhỏ, cây nước, cây xanh, bảng tin
  { const x = -2.62; box("inner", x - 0.36, x + 0.34, -39.9, -37.5, 0.1, 0.44, rgb("#6d8fa6"), { low: 0.7 }); box("inner", x - 0.4, x - 0.2, -39.9, -37.5, 0.44, 0.88, rgb("#7d9db3")); for (const y of [-40.02, -37.5]) box("inner", x - 0.4, x + 0.34, y, y + 0.12, 0.1, 0.62, rgb("#7d9db3")); solid(x - 0.4, x + 0.34, -40.02, -37.38, 0, 0.44, false); for (const y of [-39.45, -38.7, -37.95]) seats.push({ x: x + 0.12, y, h: 0.45, a: Math.PI / 2 }); }
  box("wood", -1.55, -0.95, -39.4, -38.1, 0.36, 0.41, 0.95, { solid: true, camera: false }); for (const y of [-39.3, -38.2]) box("wood", -1.3, -1.2, y - 0.04, y + 0.04, 0.04, 0.36, 0.8); box("paint", -1.4, -1.15, -38.9, -38.6, 0.41, 0.425, rgb("#e2bd5d"));
  k.place(6.6, -36.75).pole("paint", 0, 0, 0.04, 0.95, 0.17, 0.17, 14, white).pole("glass", 0, 0, 0.95, 1.32, 0.14, 0.12, 14).round(0, 0, 0.2, 0, 1.3);
  for (const [x, y] of [[-2.6, -36.8], [3.9, -36.75], [6.55, -38.3]]) k.place(x, y).pole("paint", 0, 0, 0.04, 0.5, 0.17, 0.23, 12, rgb("#d5cfc2")).pole("hedge", 0, 0, 0.5, 1.55, 0.36, 0.06, 9).round(0, 0, 0.24, 0, 1.4);
  textures.rules = signTexture(640, 400, "#f7f3e8", [{ text: "宿舍", size: 84, y: 76, color: "#b13024" }, { text: "晚上十一点关门", size: 60, y: 200, color: "#3c3934" }, { text: "请大家早点儿休息", size: 60, y: 300, color: "#3c3934" }]); k.place(HALL.x0, -40.75, 0, Math.PI / 2).box("wood", -0.6, 0.6, 1.2, 2.0, 0, 0.02).decal("sign:rules", -0.55, 0.55, 1.25, 1.95, 0.03);
  k.place(4.0, S1, 0, Math.PI).pole("paint", 0, 0.05, 2.35, 2.36, 0.01, 0.01, 4, dark); k.place(HALL.x1, -40.3, 0, -Math.PI / 2); for (let i = 0; i < 20; i++) { const p = (j: number, q: number) => [Math.cos((j / 20) * 6.283) * q, 2.55 + Math.sin((j / 20) * 6.283) * q, 0.03]; k.quad("paint", [p(i, 0), p(i, 0.2), p(i + 1, 0.2)], white).quad("paint", [p(i, 0.19), p(i, 0.22), p(i + 1, 0.22), p(i + 1, 0.19)], dark); } k.box("paint", -0.012, 0.012, 2.55, 2.7, 0.031, 0.04, { tint: dark }).box("paint", 0, 0.1, 2.54, 2.565, 0.031, 0.04, { tint: dark });
}
