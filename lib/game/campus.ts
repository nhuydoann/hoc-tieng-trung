// Khuôn viên 京华大学, khu mẫu. x = đông, y = bắc, mét. Vị trí tương đối giữa các nơi theo bản thiết kế U1–U8,
// khoảng cách được thu lại để người chơi luôn có thứ để nhìn và để làm.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { dormWall, downpipe, face, flatRoof, glassDoor, hipRoof, railing, steps, wall, windowUnit, type Rect } from "./architecture";
import { buildDorm } from "./dorm";
import { Kit, rgb } from "./kit";
import { bakeAo, foliage, leafMaterials, makeMaterials } from "./materials";
import { Physics } from "./physics";
import { plant, type Forest } from "./plants";
import { bench, bicycle, bin, board, bollard, extraMaterials, fence, goal, hedge, hoop, lamp, lockers, parasol, pavilion, pingpong, planter, table, vending } from "./props";
import { random, signTexture, type Hour } from "./textures";

export type Seat = { x: number; y: number; h: number; a: number };
export type Sign = { id: string; zh: string; pinyin: string; vi: string; note: string; x: number; y: number; r: number; label?: [number, number, number] };

export const B: Record<string, Rect> = {
  library: { x0: -62, x1: -32, y0: -17, y1: 17 },
  teach: { x0: -20, x1: 24, y0: 27, y1: 42 },
  center: { x0: 32, x1: 62, y0: 14, y1: 29 },
  dorm: { x0: -20, x1: 24, y0: -49, y1: -36 },
  canteen: { x0: 36, x1: 62, y0: -31, y1: -15 },
};
export const PITCH = { x: -53, y: 46, w: 26, h: 15 }; // sân bóng nhỏ
export const TRACK = { x: -53, y: 46, a: 11, r: 11.2 }; // nửa đoạn thẳng, bán kính giữa làn
export const COURT = { x: -53, y: 71 };

export const SIGNS: Sign[] = [
  { id: "gate", zh: "京华大学", pinyin: "Jīnghuá Dàxué", vi: "Đại học Kinh Hoa", note: "大学 dàxué: trường đại học", x: 73, y: 12.2, r: 3.4, label: [75, 0, 9] },
  { id: "library", zh: "图书馆", pinyin: "túshūguǎn", vi: "Thư viện", note: "书 shū: sách. Bên trong sẽ mở ở vòng sau.", x: -28.5, y: 9.5, r: 3, label: [-47, 0, 20] },
  { id: "teach", zh: "教学楼", pinyin: "jiàoxuélóu", vi: "Nhà học", note: "学 xué: học. Bên trong sẽ mở ở vòng sau.", x: 7.5, y: 23.6, r: 3, label: [2, 35, 23] },
  { id: "center", zh: "学生中心", pinyin: "xuéshēng zhōngxīn", vi: "Trung tâm sinh viên", note: "学生 xuéshēng: học sinh, sinh viên. Quán cà phê tầng một vào được.", x: 42.5, y: 12, r: 2.6, label: [47, 22, 15] },
  { id: "canteen", zh: "食堂", pinyin: "shítáng", vi: "Nhà ăn", note: "吃饭 chīfàn: ăn cơm. Bên trong sẽ mở ở vòng sau.", x: 55, y: -13, r: 2.8, label: [49, -23, 11] },
  { id: "dorm", zh: "宿舍", pinyin: "sùshè", vi: "Ký túc xá", note: "住 zhù: ở. Phòng của bạn là phòng 103.", x: 7, y: -34, r: 3, label: [2, -43, 21] },
  { id: "sport", zh: "体育场", pinyin: "tǐyùchǎng", vi: "Khu thể thao", note: "跑步 pǎobù: chạy bộ", x: -26, y: 48.6, r: 2.6, label: [-53, 50, 6] },
  { id: "motto", zh: "学而时习之", pinyin: "xué ér shí xí zhī", vi: "Học thì phải thường xuyên ôn tập", note: "Câu trong Luận Ngữ của Khổng Tử, chữ cổ nên khác tiếng Trung hằng ngày.", x: 16.6, y: 0, r: 3.4 },
];

// Vật thể đọc được: chỉ những gì khai báo ở đây mới có biểu tượng 文. Biển khác chỉ để trang trí.
export type Board = { x: number; y: number; h: number; w: number; tall: number; a: number }; // tâm mặt chữ, rộng, cao, hướng mặt (0 = nhìn về nam)
export type Learn = { id: string; zh: string; pinyin: string; vi: string; note: string; name: string; rows?: [string, string, string][]; icon: [number, number, number]; near: number; stand: [number, number]; boards: Board[] };
const EAST = Math.PI / 2, WEST = -Math.PI / 2;
export const POST = { x: 20.6, y: 4.9 };
export const LEARN: Learn[] = [
  { id: "gate", name: "Biển tên trường", zh: "京华大学", pinyin: "Jīnghuá Dàxué", vi: "Đại học Kinh Hoa", note: "大学 dàxué: trường đại học", icon: [75, 0, 9.5], near: 9, stand: [75, 0], boards: [{ x: 75.68, y: 0, h: 7.85, w: 9.2, tall: 1.6, a: EAST }, { x: 74.32, y: 0, h: 7.85, w: 9.2, tall: 1.6, a: WEST }] },
  { id: "post", name: "Biển chỉ đường", zh: "指路牌", pinyin: "zhǐlùpái", vi: "Biển chỉ đường", note: "Bốn nơi được ghi trên biển:", rows: [["图书馆", "túshūguǎn", "Thư viện"], ["教学楼", "jiàoxuélóu", "Nhà học"], ["宿舍", "sùshè", "Ký túc xá"], ["体育场", "tǐyùchǎng", "Khu thể thao"]], icon: [POST.x, POST.y, 3.55], near: 4.2, stand: [POST.x + 1.6, POST.y + 1.6], boards: [{ x: POST.x + 0.08, y: POST.y, h: 2.2, w: 1.8, tall: 1.75, a: EAST }, { x: POST.x - 0.08, y: POST.y, h: 2.2, w: 1.8, tall: 1.75, a: WEST }] },
  { id: "motto", name: "Bia đá", zh: "学而时习之", pinyin: "xué ér shí xí zhī", vi: "Học thì phải thường xuyên ôn tập", note: "Câu trong Luận Ngữ của Khổng Tử, chữ cổ nên khác tiếng Trung hằng ngày.", icon: [13.8, 0, 2.95], near: 6.5, stand: [17.4, 0], boards: [{ x: 14.42, y: 0, h: 1.38, w: 2.9, tall: 0.8, a: EAST }, { x: 13.18, y: 0, h: 1.38, w: 2.9, tall: 0.8, a: WEST }] },
  { id: "cafe", name: "Biển hiệu cửa hàng", zh: "咖啡", pinyin: "kāfēi", vi: "Cà phê", note: "喝咖啡 hē kāfēi: uống cà phê. Quán vào được, cửa ở bên trái biển.", icon: [55, 13.6, 4.75], near: 7, stand: [55, 10.6], boards: [{ x: 55, y: 13.82, h: 3.52, w: 4, tall: 0.95, a: 0 }] },
];

export function buildCampus(physics: Physics) {
  const k = new Kit(physics), tower = new Kit(new Physics()), rnd = random(2027);
  const seats: Seat[] = [], cafeSeats: Seat[] = [], textures: Record<string, THREE.Texture> = {};
  const ao: Parameters<typeof bakeAo>[0] = [];
  const shade = (r: Rect, grow = 0.6, w = 1) => ao.push({ x0: r.x0 - grow, x1: r.x1 + grow, z0: -r.y1 - grow, z1: -r.y0 + grow, w });
  const white = rgb("#ebe8e0"), dark = rgb("#30353a");
  const inner = random(99);

  /* ---------- Mặt đất ---------- */
  k.floor("grass", -100, 76, -75, 100, 0);
  k.floor("paving", 76, 81, -75, 100, 0.03).floor("asphalt", 81, 93, -75, 100, 0.0).floor("paving", 93, 99, -75, 100, 0.03).floor("concrete", 99, 180, -75, 100, 0);
  k.place(0, 0).box("paint", -400, 500, -0.3, -0.06, -400, 400, { tint: rgb("#9aa08f"), skip: "bewfk" });
  k.floor("asphalt", 22, 76, -3.4, 3.4, 0.015);
  k.floor("paving", 22, 76, 6.2, 9.8, 0.03).floor("paving", 22, 76, -9.8, -6.2, 0.03);
  k.floor("plaza", -32, 22, -20, 20, 0.03);
  k.floor("paving", -27.5, -22, 20, 80, 0.03).floor("paving", -20, 24, 20, 27, 0.031).floor("paving", -22, 26, -36, -31, 0.03).floor("paving", -4, 6, -31, -20, 0.032);
  k.floor("plaza", 32, 62, 9.8, 14, 0.032).floor("paving", 34, 64, -15, -9.8, 0.032).floor("paving", 26, 29, -36, -9.8, 0.03).floor("paving", 26, 29, 9.8, 60, 0.03).floor("paving", 29, 41, 52.5, 55, 0.031);
  // bó vỉa, gạch dẫn hướng 盲道, vạch và nắp cống
  k.place(0, 0);
  for (const s of [-1, 1]) {
    k.box("stone", 22, 76, 0, 0.11, s * 3.5 - 0.1, s * 3.5 + 0.1, { skip: "b" }).box("stone", 22, 76, 0, 0.09, s * 6.1 - 0.06, s * 6.1 + 0.06, { skip: "b" });
    for (let x = 22.4; x < 75; x += 0.6) k.box("paint", x, x + 0.56, 0.03, 0.045, s * 8 - 0.16, s * 8 + 0.16, { tint: rgb("#c9a53f"), skip: "bewfk" });
  }
  for (const x of [81, 93]) k.box("stone", x - 0.1, x + 0.1, 0, 0.12, -100, 75, { skip: "b" });
  for (let y = -70; y < 96; y += 6) k.box("paint", 86.92, 87.08, 0.005, 0.012, -y - 3, -y, { tint: 0.85, skip: "bewfk" });
  for (let i = 0; i < 9; i++) k.box("paint", 81.8 + i * 1.25, 82.4 + i * 1.25, 0.005, 0.013, -3, 3, { tint: 0.88, skip: "bewfk" });
  for (const [x, y] of [[36, 1.4], [57, -1.8], [84, 12], [8, 12], [-25, 33], [12, -34]]) { k.place(x, y); k.pole("metal", 0, 0, 0.0, 0.042, 0.36, 0.36, 20, 0.35); }

  /* ---------- Cổng trường ---------- */
  const brick = (x0: number, x1: number, h: number, z0: number, z1: number) => {
    k.box("stone", x0 - 0.12, x1 + 0.12, 0, 0.7, z0 - 0.12, z1 + 0.12, { low: 0.7 }).box("brick", x0, x1, 0.7, h, z0, z1).box("stone", x0 - 0.18, x1 + 0.18, h, h + 0.28, z0 - 0.18, z1 + 0.18).box("stone", x0 - 0.06, x1 + 0.06, h + 0.28, h + 0.5, z0 - 0.06, z1 + 0.06);
    k.solid(x0 - 0.1, x1 + 0.1, 0, h, z0 - 0.1, z1 + 0.1);
  };
  k.place(75, 0, 0, Math.PI / 2); // nhìn về đông
  for (const s of [-1, 1]) { brick(s * 5.2 - 0.75, s * 5.2 + 0.75, 6.6, -0.8, 0.8); brick(s * 9.6 - 0.55, s * 9.6 + 0.55, 4.5, -0.6, 0.6); k.box("stone", Math.min(s * 5.9, s * 9.1), Math.max(s * 5.9, s * 9.1), 4.0, 4.5, -0.35, 0.35).box("brick", Math.min(s * 5.9, s * 9.1), Math.max(s * 5.9, s * 9.1), 3.75, 4.0, -0.28, 0.28); }
  k.box("stone", -6.3, 6.3, 6.6, 7.0, -0.95, 0.95).box("brick", -6.0, 6.0, 7.0, 8.7, -0.55, 0.55).box("stone", -6.3, 6.3, 8.7, 8.95, -0.8, 0.8).solid(-6, 6, 6.4, 9, -0.9, 0.9);
  k.box("stone", -4.6, 4.6, 7.12, 8.58, 0.55, 0.62, { tint: 0.95 }).box("stone", -4.6, 4.6, 7.12, 8.58, -0.62, -0.55, { tint: 0.95 });
  textures.gate = signTexture(1536, 236, null, [{ text: "京华大学", size: 200, y: 124, color: "#7b1d17", kai: true, space: 330 }]);
  k.decal("sign:gate", -4.5, 4.5, 7.16, 8.54, 0.64); k.place(75, 0, 0, -Math.PI / 2).decal("sign:gate", -4.5, 4.5, 7.16, 8.54, 0.64);
  hipRoof(k, { x0: 74.2, x1: 75.8, y0: -6.2, y1: 6.2 }, 9.1, 0.9, 0.5);
  // cổng xếp, thanh chắn, bốt bảo vệ
  k.place(75, 0, 0, Math.PI / 2);
  for (let i = 0; i < 9; i++) { const x = -4.3 + i * 0.16; k.rod("metal", [x, 0.08, -0.25], [x, 1.35, 0.25], 0.02, 1.0, 5).rod("metal", [x, 0.08, 0.25], [x, 1.35, -0.25], 0.02, 1.0, 5); }
  k.solid(-4.45, -2.9, 0, 1.4, -0.3, 0.3, false);
  k.box("paint", 3.7, 4.1, 0, 1.1, -0.2, 0.2, { tint: rgb("#d9822b"), low: 0.8, solid: true, camera: false });
  k.rod("paint", [3.9, 1.0, 0], [1.5, 3.1, 0], 0.045, rgb("#d84f3a"), 7);
  const booth = { x0: 69.4, x1: 72.2, y0: -13.4, y1: -10.4 };
  shade(booth);
  for (const s of ["S", "E", "N", "W"] as const) { const w = face(k, booth, s) / 2; k.box("greyBrick", -w, w, 0, 1, -0.2, 0, { skip: "ewk", low: 0.7 }).box("stone", -w, w, 2.5, 2.8, -0.2, 0.02, { skip: "ewk" }); windowUnit(k, -w + 0.1, w - 0.1, 1, 2.5, dark, false, -0.1); }
  hipRoof(k, booth, 2.8, 0.7, 0.55); k.place(0, 0).solid(booth.x0, booth.x1, 0, 3, -booth.y1, -booth.y0);
  // tường rào gạch và song sắt hai bên cổng
  for (const [a, b] of [[10.2, 80], [-52, -10.2]]) {
    k.place(75, 0, 0, Math.PI / 2);
    k.box("brick", a, b, 0, 0.7, -0.2, 0.2, { low: 0.7 }).box("stone", a, b, 0.7, 0.8, -0.25, 0.25).solid(a, b, 0, 2.6, -0.25, 0.25, false);
    for (let x = a; x <= b; x += 4.5) k.box("brick", x - 0.28, x + 0.28, 0, 2.45, -0.28, 0.28, { low: 0.75 }).box("stone", x - 0.36, x + 0.36, 2.45, 2.6, -0.36, 0.36);
    railing(k, [a, 0], [b, 0], 0.8, 1.45, 0.16, 0.22);
  }
  for (const r of [{ x0: -80, x1: 75, y0: 80, y1: 80.4 }, { x0: -80, x1: 75, y0: -52.4, y1: -52 }, { x0: -80.4, x1: -80, y0: -52, y1: 80 }]) { k.place(0, 0).box("greyBrick", r.x0, r.x1, 0, 2.5, -r.y1, -r.y0, { low: 0.7, solid: true }).box("roof", r.x0 - 0.15, r.x1 + 0.15, 2.5, 2.68, -r.y1 - 0.15, -r.y0 + 0.15); shade(r, 0.3, 0.8); }
  k.place(0, 0).solid(80.6, 82, 0, 9, -100, 75, false).solid(75, 82, 0, 9, 40, 42, false).solid(75, 82, 0, 9, -42, -40, false);

  /* ---------- Nhà học: gạch đỏ, khối giữa cao, mái ngói ---------- */
  {
    const r = B.teach, w = face(k, r, "S") / 2, fh = 3.7, win = { w: 1.75, h: 2.1, sill: 0.95 };
    shade(r); k.place(0, 0).solid(r.x0, r.x1, 0, 22, -r.y1, -r.y0);
    const mid = 5.2;
    face(k, r, "S");
    for (const s of [-1, 1]) wall(k, { x0: s < 0 ? -w : mid, x1: s < 0 ? -mid : w, y0: 0.6, floors: 4, fh, bay: 3.35, mat: "brick", win, lintel: true, ac: 0.28, pilaster: true });
    // khối giữa nhô ra 1,6 m
    k.place(2, r.y0 - 1.6, 0, 0);
    wall(k, { x0: -mid, x1: mid, y0: 4.6, floors: 3, fh, bay: 2.6, mat: "brick", win: { w: 1.5, h: 2.5, sill: 0.7 }, lintel: true });
    k.box("brick", -mid, mid, 15.7, 17.9, -0.3, 0, { skip: "kb" }).box("stone", -3.4, 3.4, 16.0, 17.5, 0, 0.08, { skip: "k" });
    textures.teach = signTexture(1024, 236, null, [{ text: "教学楼", size: 190, y: 124, color: "#6d1c16", kai: true, space: 280 }]);
    k.decal("sign:teach", -3, 3, 16.05, 17.45, 0.1);
    for (const s of [-1, 1]) k.box("brick", s < 0 ? -mid : mid - 0.3, s < 0 ? -mid + 0.3 : mid, 0, 17.9, -1.8, 0, { skip: "tb", low: 0.8 });
    k.box("stone", -mid, mid, 4.2, 4.6, -0.3, 0.2, { skip: "k" });
    // sảnh: cột đá, bậc thềm, cửa kính
    for (const x of [-4.4, -1.9, 1.9, 4.4]) k.pole("stone", x, 1.7, 0.6, 4.1, 0.3, 0.26, 18).box("stone", x - 0.4, x + 0.4, 0.45, 0.75, 1.3, 2.1).box("stone", x - 0.38, x + 0.38, 4.0, 4.2, 1.32, 2.08).round(x, 1.7, 0.36, 0, 4);
    k.box("stone", -mid - 0.3, mid + 0.3, 4.2, 4.75, -0.3, 2.5, { low: 0.8 }); railing(k, [-mid, 2.3], [mid, 2.3], 4.75, 0.8, 0.2, 0.3);
    k.box("concrete", -mid, mid, 0.6, 4.2, -0.3, -0.25, { skip: "ewtbk", low: 0.8 }); glassDoor(k, 0, 5.4, 3.1, -0.1, 0.6);
    k.box("stone", -mid - 0.6, mid + 0.6, 0, 0.6, -1.5, 2.5, { solid: true, camera: false }); k.place(2, r.y0 - 4.1, 0, 0); steps(k, -4.6, 4.6, 3, 0.15, 0.38);
    for (const s of [-1, 1]) k.box("stone", s * 5.2 - 0.35, s * 5.2 + 0.35, 0, 0.85, 0, 1.3, { solid: true, camera: false, low: 0.8 }).pole("hedge", s * 5.2, 0.65, 0.85, 1.75, 0.38, 0.12, 10);
    face(k, r, "S"); k.box("stone", -w, w, 0, 0.6, -0.3, 0.1, { skip: "kb", low: 0.62 }); for (const x of [-w + 0.4, w - 0.4]) downpipe(k, x, 15);
    for (const s of ["E", "N", "W"] as const) { const q = face(k, r, s) / 2; wall(k, { x0: -q, x1: q, y0: 0.6, floors: 4, fh, bay: 3.7, mat: "brick", win, ac: 0.5, lintel: s !== "N" }); k.box("stone", -q, q, 0, 0.6, -0.3, 0.1, { skip: "kb", low: 0.62 }); }
    hipRoof(k, r, 15.7, 3.6, 1); hipRoof(k, { x0: 2 - mid, x1: 2 + mid, y0: r.y0 - 1.6, y1: r.y0 + 7 }, 18, 2.3, 0.8);
    k.place(2, r.y0 + 2.7, 0).box("brick", -mid, mid, 15.4, 18, -4.3, 4.2, { skip: "tb" });
  }

  /* ---------- Thư viện: đá sáng, hàng cột cao, kính lớn ---------- */
  {
    const r = B.library; shade(r); k.place(0, 0).solid(r.x0, r.x1, 0, 18, -r.y1, -r.y0);
    const w = face(k, r, "E") / 2;
    const ends = 5.4;
    for (const s of [-1, 1]) wall(k, { x0: s < 0 ? -w : w - ends, x1: s < 0 ? -w + ends : w, y0: 1.2, floors: 4, fh: 3.7, bay: 2.7, mat: "stone", win: { w: 0.95, h: 2.4, sill: 0.8 }, frame: dark });
    k.box("stone", -w, w, 0, 1.2, -0.3, 0.15, { skip: "kb", low: 0.62 });
    // tường kính ba tầng lùi vào 2,2 m sau hàng cột
    const g = w - ends;
    for (let f = 0; f < 3; f++) for (let i = 0; i < 9; i++) { const a = -g + (i * 2 * g) / 9, b = a + (2 * g) / 9, y = 1.2 + f * 4.3; if (f === 0 && i > 2 && i < 6) continue; k.room(a, b, y, y + 4.0, -2.2, 700 + f * 9 + i); k.box("metal", a - 0.05, a + 0.05, y, y + 4.3, -2.2, -2.02, { tint: 0.3 }).box("metal", a, b, y + 1.3, y + 1.36, -2.2, -2.08, { tint: 0.3 }).box("concrete", a, b, y + 4, y + 4.3, -2.25, -1.95, { skip: "kew" }); }
    glassDoor(k, 0, (6 * g) / 9, 3.9, -2.1, 1.2);
    k.box("concrete", -g, g, 13.6, 14.1, -2.3, 0, { skip: "k", low: 0.7 }).box("stone", -g, g, 1.1, 1.2, -2.3, 0.1);
    for (const s of [-1, 1]) k.box("stone", s < 0 ? -g - 0.02 : g - 0.02, s < 0 ? -g + 0.02 : g + 0.02, 1.2, 14, -2.3, 0);
    for (let i = 0; i <= 6; i++) { const x = -g + 0.5 + (i * (2 * g - 1)) / 6; k.box("stone", x - 0.36, x + 0.36, 1.2, 13.7, -0.72, 0.05, { low: 0.85, high: 0.75 }).box("stone", x - 0.5, x + 0.5, 1.2, 1.5, -0.86, 0.18); }
    k.box("stone", -w, w, 14.0, 16.4, -0.3, 0.25, { skip: "k", low: 0.85 }).box("stone", -w - 0.6, w + 0.6, 16.4, 16.9, -1, 1.2, { low: 0.8 });
    textures.library = signTexture(1024, 256, null, [{ text: "图书馆", size: 220, y: 134, color: "#c9a24c", kai: true, space: 320 }]);
    k.decal("sign:library", -4, 4, 14.2, 16.2, 0.29);
    k.place(r.x1, 0, 0, Math.PI / 2); steps(k, -11.6, 11.6, 8, 0.15, 0.36);
    for (const x of [-11.9, 11.9]) k.box("stone", x - 0.4, x + 0.4, 0, 1.35, 0, 3.1, { solid: true, camera: false, low: 0.75 }).pole("stone", x, 2.4, 1.35, 1.55, 0.3, 0.5, 14).pole("hedge", x, 2.4, 1.55, 2.3, 0.55, 0.2, 10);
    for (const x of [-3.8, 3.8]) { k.rod("metal", [x, 2.05, 0.1], [x, 0.85, 3.0], 0.03, 0.8, 7); for (const t of [0.02, 0.5, 0.98]) k.rod("metal", [x, 1.2 - 1.2 * t, 0.1 + 2.9 * t], [x, 2.05 - 1.2 * t, 0.1 + 2.9 * t], 0.022, 0.8, 6); }
    for (const s of ["S", "N", "W"] as const) { const q = face(k, r, s) / 2; wall(k, { x0: -q, x1: q, y0: 1.2, floors: 4, fh: 3.7, bay: 3, mat: "stone", win: { w: 1.5, h: 2.4, sill: 0.8 }, frame: dark, simple: s === "W" }); k.box("stone", -q, q, 0, 1.2, -0.3, 0.12, { skip: "kb", low: 0.62 }).box("stone", -q, q, 16.0, 16.9, -0.4, 0.8, { skip: "k" }); }
    flatRoof(k, r, 16.9, { mat: "stone", parapet: 0.6, gear: true });
    k.place(-48, 0).box("stone", -8, 8, 16.9, 20.4, -8, 8, { skip: "b" }).box("stone", -8.7, 8.7, 20.4, 20.8, -8.7, 8.7);
  }

  /* ---------- Trung tâm sinh viên: tầng một là quán cà phê vào được ---------- */
  {
    const r = B.center, h1 = 4.3; shade({ ...r, y0: r.y0 + 8 });
    // sàn, tường trong và trần quán; phần sau nhà là khối kín
    const depth = 8, cx0 = 34, cx1 = 60;
    k.place(0, 0).solid(r.x0, r.x1, 0, 17, -r.y1, -(r.y0 + depth)).solid(r.x0, cx0, 0, h1, -(r.y0 + depth), -r.y0).solid(cx1, r.x1, 0, h1, -(r.y0 + depth), -r.y0).solid(r.x0, r.x1, h1 - 0.3, 17, -(r.y0 + depth), -r.y0);
    k.floor("wood", cx0, cx1, r.y0, r.y0 + depth, 0.04, 0.85);
    k.place(0, r.y0, 0, 0);
    const back = -depth + 0.02, cream = rgb("#e7dcc6"), sage = rgb("#7f9585");
    k.quad("inner", [[cx0, 0, back], [cx1, 0, back], [cx1, h1, back], [cx0, h1, back]], cream, undefined, [0.75, 0.75, 1, 1]);
    k.quad("inner", [[cx0, 0, 0], [cx0, 0, back], [cx0, h1, back], [cx0, h1, 0]], sage).quad("inner", [[cx1, 0, back], [cx1, 0, 0], [cx1, h1, 0], [cx1, h1, back]], sage);
    k.quad("inner", [[cx0, h1 - 0.35, back], [cx1, h1 - 0.35, back], [cx1, h1 - 0.35, 0], [cx0, h1 - 0.35, 0]], rgb("#cfc8ba"));
    // quầy, kệ, bảng thực đơn
    k.box("wood", 45, 55, 0, 1.02, -5.6, -4.9, { low: 0.7, solid: true, camera: false }).box("stone", 44.9, 55.1, 1.02, 1.1, -5.7, -4.8);
    k.box("paint", 46, 47.1, 1.1, 1.62, -5.6, -5.1, { tint: rgb("#8f9496") }).box("paint", 46.1, 47, 1.2, 1.35, -5.1, -5.08, { tint: dark }).box("glass", 49.5, 52.5, 1.1, 1.6, -5.55, -4.95);
    for (let i = 0; i < 11; i++) k.pole("paint", 49.8 + i * 0.25, -5.25, 1.1, 1.19, 0.08, 0.06, 9, rgb(["#d9a35e", "#b06f3c", "#e9c9a0", "#c65f5a"][i % 4]));
    for (let j = 0; j < 3; j++) { k.box("wood", 45.5, 48.4, 1.5 + j * 0.62, 1.55 + j * 0.62, back, back + 0.34); for (let i = 0; i < 14; i++) if (inner() < 0.85) k.pole("paint", 45.65 + i * 0.2, back + 0.17, 1.55 + j * 0.62, 1.7 + j * 0.62 + inner() * 0.2, 0.06, 0.05, 8, rgb(["#e8e2d4", "#7c5a45", "#a9b8a2", "#d5a26a", "#53433a"][Math.floor(inner() * 5)])); }
    textures.menu = signTexture(1024, 384, "#23302b", [{ text: "今日饮品", size: 74, y: 62, color: "#f0e3bd" }, { text: "咖啡 18元    牛奶 9元    茶 8元", size: 60, y: 180, color: "#fff" }, { text: "蛋糕 16元    面包 10元    水 2元", size: 60, y: 290, color: "#fff" }]);
    k.box("wood", 49.1, 55, 2.1, 4.0 - 0.1, back, back + 0.06).decal("sign:menu", 49.2, 54.9, 2.18, 3.82, back + 0.08);
    for (let i = 0; i < 6; i++) { const x = 36 + i * 4.3, z = -2.3 - (i % 2) * 1.5; k.rod("paint", [x, h1 - 0.4, z], [x, 2.75, z], 0.008, dark, 4).pole("paint", x, z, 2.55, 2.78, 0.24, 0.05, 14, rgb("#b98a52"), false).pole("lit", x, z, 2.5, 2.6, 0.08, 0.09, 10, rgb("#ffe2ab")); }
    for (let x = 35.5; x < 60; x += 3.5) for (const z of [-1.5, -4.2, -6.6]) k.box("lit", x, x + 1.2, h1 - 0.37, h1 - 0.355, z, z + 0.16, { tint: rgb("#fff0d6"), skip: "ewfkt" });
    k.box("wood", 35.2, 38, 0, 2.4, back, back + 0.36, { low: 0.7 }); // giá sách
    for (let j = 0; j < 5; j++) { let x = 35.3; while (x < 37.8) { const t = 0.04 + inner() * 0.05; k.box("paint", x, x + t, 0.14 + j * 0.46, 0.4 + j * 0.46 + inner() * 0.08, back + 0.3, back + 0.42, { tint: rgb(["#8a3b34", "#3f5f7a", "#cbb58b", "#55705a", "#d8d4c8", "#5c4a63"][Math.floor(inner() * 6)]) }); x += t + 0.008; } }
    for (const [x, y] of [[36.5, 16], [39.8, 17.6], [36.8, 19.4], [43, 16.2], [51.5, 16.4], [55.6, 16.2], [58.3, 18.4]]) table(k, x, y, cafeSeats, 2, inner() * 3);
    for (const [x, y] of [[34.6, 14.7], [59.4, 20.9], [44, 20.9]]) { k.place(x, y).pole("paint", 0, 0, 0, 0.5, 0.2, 0.26, 12, rgb("#d5cfc2")).pole("hedge", 0, 0, 0.5, 1.5, 0.45, 0.1, 9).round(0, 0, 0.28, 0, 1.4); }
    // mặt kính, khung, cửa mở sẵn ở giữa
    k.place(0, r.y0, 0, 0);
    for (let x = cx0; x < cx1; x += 2.6) {
      const door = Math.abs(x + 1.3 - 47) < 1.4;
      k.box("metal", x - 0.05, x + 0.05, 0, h1 - 0.3, -0.12, 0.04, { tint: 0.28 });
      if (door) { k.quad("glass", [[x, 2.6, -0.04], [x + 2.6, 2.6, -0.04], [x + 2.6, h1 - 0.3, -0.04], [x, h1 - 0.3, -0.04]]).box("metal", x, x + 2.6, 2.54, 2.62, -0.1, 0.02, { tint: 0.28 }); continue; }
      k.quad("glass", [[x, 0.1, -0.04], [x + 2.6, 0.1, -0.04], [x + 2.6, h1 - 0.3, -0.04], [x, h1 - 0.3, -0.04]]).box("metal", x, x + 2.6, 0, 0.12, -0.1, 0.02, { tint: 0.28 }).box("metal", x, x + 2.6, 2.56, 2.61, -0.08, 0.0, { tint: 0.28 }).solid(x, x + 2.6, 0, h1, -0.12, 0.05, false);
    }
    k.box("greyBrick", r.x0, cx0, 0, h1, -0.3, 0.05, { skip: "kb", low: 0.7 }).box("greyBrick", cx1, r.x1, 0, h1, -0.3, 0.05, { skip: "kb", low: 0.7 });
    k.box("concrete", r.x0 - 0.2, r.x1 + 0.2, h1 - 0.3, h1 + 0.25, -0.3, 2.2, { low: 0.75, skip: "k" });
    textures.center = signTexture(1024, 180, null, [{ text: "学生中心", size: 150, y: 94, color: "#3b3f42", space: 210 }]);
    k.box("metal", 38.5, 46.5, h1 + 0.28, h1 + 0.34, 1.9, 2.0, { tint: 0.4 }).decal("sign:center", 38.6, 46.4, h1 + 0.3, h1 + 1.65, 1.95);
    textures.cafe = signTexture(512, 160, "#50665a", [{ text: "咖啡", size: 104, y: 84, color: "#f4ead0", kai: true, space: 130 }]);
    k.box("wood", 53, 57, 3.05, 3.98, 0.03, 0.12).decal("sign:cafe", 53.1, 56.9, 3.1, 3.93, 0.13);
    // hai tầng trên: gạch xám, lam gỗ, ban công chung
    wall(k, { x0: r.x0, x1: r.x1, y0: h1 + 0.25, floors: 2, fh: 3.8, bay: 3.75, mat: "greyBrick", win: { w: 2.7, h: 2.5, sill: 0.6 }, frame: dark });
    for (let x = r.x0 + 0.2; x < r.x1; x += 0.42) if (Math.floor((x - r.x0) / 3.75) % 2 === 1) k.box("wood", x, x + 0.09, h1 + 0.3, h1 + 7.7, 0.12, 0.34, { skip: "k" });
    railing(k, [r.x0, 2.1], [r.x1, 2.1], h1 + 0.25, 1.05, 0.16, 0.35);
    for (const s of ["E", "N", "W"] as const) { const q = face(k, r, s) / 2; wall(k, { x0: -q, x1: q, y0: 0, floors: 3, fh: 4, bay: 3.7, mat: "greyBrick", win: { w: 1.8, h: 2.1, sill: 1 }, frame: dark, ac: 0.3 }); }
    flatRoof(k, r, h1 + 7.85, { mat: "greyBrick", gear: true });
    // sân hiên: bàn có dù
    parasol(k, 35.4, 11.6, "#8e3f38", seats); parasol(k, 51.4, 11.5, "#4e6b5c", seats); parasol(k, 58.6, 11.6, "#8e3f38", seats);
    for (const x of [33, 49.2, 61]) { k.place(x, 13.2).box("stone", -0.8, 0.8, 0, 0.45, -0.3, 0.3, { low: 0.75, solid: true, camera: false }).box("hedge", -0.72, 0.72, 0.4, 0.95, -0.24, 0.24, { skip: "b" }); }
  }

  /* ---------- Ký túc xá: ban công phơi đồ ---------- */
  {
    const r = B.dorm, fh = 3.15; shade(r); buildDorm(k, r, textures, cafeSeats);
    const w = face(k, r, "N") / 2, mid = (i: number) => i === 6;
    dormWall(k, -w, w, 5, fh, 3.385, 3.6, mid);
    k.box("stone", -w, -1.5, 0, 0.3, -0.3, 0.08, { skip: "kb", low: 0.62 }).box("stone", 1.5, w, 0, 0.3, -0.3, 0.08, { skip: "kb", low: 0.62 }).box("stone", -w, w, 3.5, 3.72, -0.2, 0.14, { skip: "k" });
    wall(k, { x0: -1.7, x1: 1.7, y0: 3.6, floors: 5, fh, bay: 3.4, mat: "brick", win: { w: 2, h: 1.9, sill: 0.7 }, frame: dark });
    k.box("concrete", -2.6, 2.6, 3.1, 3.4, 0, 2.6, { low: 0.75 }); for (const x of [-2.3, 2.3]) k.box("greyBrick", x - 0.2, x + 0.2, 0, 3.1, 2.1, 2.5, { low: 0.75, solid: true, camera: false });
    textures.dorm = signTexture(768, 170, "#7c211b", [{ text: "三号宿舍楼", size: 118, y: 90, color: "#f3dfae", space: 136 }]);
    k.decal("sign:dorm", -2.2, 2.2, 3.42, 4.4, 2.3); k.box("paint", -2.25, 2.25, 3.38, 4.44, 2.2, 2.29, { tint: rgb("#5d1a15") });
    for (const s of ["E", "S", "W"] as const) { const q = face(k, r, s) / 2; wall(k, { x0: -q, x1: q, y0: 0.4, floors: 6, fh, bay: 3.3, mat: "brick", win: { w: 1.4, h: 1.5, sill: 1 }, ac: 0.6, simple: s === "S" }); }
    flatRoof(k, r, 19.4, { gear: true });
    lockers(k, 17, -33.6, Math.PI);
  }

  /* ---------- Nhà ăn ---------- */
  {
    const r = B.canteen; shade(r); k.place(0, 0).solid(r.x0, r.x1, 0, 11, -r.y1, -r.y0);
    const w = face(k, r, "N") / 2;
    k.box("stone", -w, w, 0, 0.5, -0.3, 0.05, { skip: "kb", low: 0.65 });
    for (let i = 0; i < 7; i++) { const a = -w + (i * 2 * w) / 7, b = a + (2 * w) / 7; k.box("greyBrick", a, a + 0.5, 0.5, 4.2, -0.4, 0.1, { skip: "kb" }).box("greyBrick", b - 0.5, b, 0.5, 4.2, -0.4, 0.1, { skip: "kb" }); if (i === 3) glassDoor(k, (a + b) / 2, b - a - 1, 3.4, -0.12, 0.02); else { windowUnit(k, a + 0.5, b - 0.5, 0.5, 3.4, dark); } k.box("greyBrick", a + 0.5, b - 0.5, 3.4, 4.2, -0.3, 0, { skip: "ewkb" }); }
    k.box("stone", -w, w, 4.2, 4.5, -0.3, 0.16, { skip: "k" });
    wall(k, { x0: -w, x1: w, y0: 4.5, floors: 1, fh: 4, bay: 3.72, mat: "greyBrick", win: { w: 2.5, h: 2.4, sill: 0.8 }, frame: dark, pilaster: true });
    textures.canteen = signTexture(1024, 190, "#8d2a20", [{ text: "学生食堂", size: 140, y: 100, color: "#fbe7b4", kai: true, space: 200 }]);
    k.box("paint", -4.7, 4.7, 3.45, 5.05, 0.16, 0.3, { tint: rgb("#6d1f18") }).decal("sign:canteen", -4.6, 4.6, 3.5, 5.0, 0.31);
    for (const x of [-6.4, 6.4]) { k.rod("paint", [x, 3.9, 0.1], [x, 3.9, 0.7], 0.02, dark); k.pole("paint", x, 0.7, 3.2, 3.75, 0.2, 0.2, 12, rgb("#b5322a")).pole("paint", x, 0.7, 3.12, 3.2, 0.14, 0.2, 12, rgb("#d9b25c")).pole("paint", x, 0.7, 3.75, 3.82, 0.2, 0.12, 12, rgb("#d9b25c")); }
    for (const s of ["E", "S", "W"] as const) { const q = face(k, r, s) / 2; wall(k, { x0: -q, x1: q, y0: 0.5, floors: 2, fh: 4, bay: 3.7, mat: "greyBrick", win: { w: 1.8, h: 1.9, sill: 1.1 }, ac: 0.4 }); }
    hipRoof(k, r, 8.6, 3, 1);
  }

  /* ---------- Sân trường ---------- */
  for (const [x, y] of [[-12, 12.5], [12, 12.5], [-12, -12.5], [12, -12.5]]) { planter(k, x, y, 2.5, seats); ao.push({ x0: x - 2.7, x1: x + 2.7, z0: -y - 2.7, z1: -y + 2.7, w: 0.8 }); }
  // đá khắc chữ ở đầu trục đường
  k.place(13.8, 0).box("stone", -1.1, 1.1, 0, 0.32, -3.2, 3.2, { low: 0.75, solid: true, camera: false }).box("hedge", -0.9, 0.9, 0.3, 0.6, -3, 3, { skip: "b" });
  {
    const g = mergeVertices(new THREE.IcosahedronGeometry(1, 14).deleteAttribute("uv").deleteAttribute("normal")), p = g.attributes.position, b = k.bucket("stone"), start = b.p.length / 3, q = random(8);
    const bumps = Array.from({ length: 9 }, () => [q() * 6, q() * 6, q() * 6]);
    k.place(13.8, 0);
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); let d = 1; bumps.forEach((f, n) => (d += (Math.sin(v.x * (2 + n * 0.5) + f[0]) * Math.sin(v.y * (2 + n * 0.4) + f[1]) * Math.sin(v.z * (2 + n * 0.6) + f[2])) * 0.05)); v.multiplyScalar(d); v.x = Math.sign(v.x) * 0.42 * Math.min(1, Math.abs(v.x) * 2.1); v.y = v.y * 0.95 + 1.3; v.z *= 2.35; p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    for (let i = 0; i < p.count; i++) { const n = g.attributes.normal; b.p.push(p.getX(i) + 13.8, p.getY(i), p.getZ(i)); b.n.push(n.getX(i), n.getY(i), n.getZ(i)); b.u.push((p.getZ(i) + p.getX(i)) / 2.4, p.getY(i) / 2.4 + 0.2); const s = 0.72 + 0.2 * Math.min(1, p.getY(i) / 1.5); b.c.push(s, s, s * 0.97); }
    for (let i = 0; i < g.index!.count; i++) b.i.push(start + g.index!.getX(i));
    textures.motto = signTexture(1280, 300, null, [{ text: "学而时习之", size: 210, y: 156, color: "#a3271d", kai: true, space: 235 }]);
    k.place(13.8, 0, 0, Math.PI / 2).decal("sign:motto", -1.35, 1.35, 1.06, 1.69, 0.56).place(13.8, 0, 0, -Math.PI / 2).decal("sign:motto", -1.35, 1.35, 1.06, 1.69, 0.56);
    k.place(13.8, 0).solid(-0.45, 0.45, 0, 2.2, -2.3, 2.3, false);
  }
  // hồ phun nước thấp
  k.place(-8, 0);
  for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.2832, b = ((i + 1) / 40) * 6.2832, c = (r: number, h: number, t: number) => [Math.cos(t) * r, h, Math.sin(t) * r]; k.quad("stone", [c(4.2, 0.45, b), c(4.2, 0.45, a), c(3.75, 0.45, a), c(3.75, 0.45, b)]).quad("stone", [c(4.2, 0, b), c(4.2, 0, a), c(4.2, 0.45, a), c(4.2, 0.45, b)], 1, undefined, [0.7, 0.7, 1, 1]).quad("stone", [c(3.75, 0, a), c(3.75, 0, b), c(3.75, 0.45, b), c(3.75, 0.45, a)], 0.7); if (i % 4 === 1) { const t = (a + b) / 2; seats.push({ x: -8 + Math.cos(t) * 3.98, y: -Math.sin(t) * 3.98, h: 0.45, a: Math.PI / 2 - t }); } }
  k.round(0, 0, 4.2, 0, 0.45).round(0, 0, 3.7, 0, 1.3); ao.push({ x0: -12.4, x1: -3.6, z0: -4.4, z1: 4.4, round: true, w: 0.7 });
  // tuyến ghế, đèn, thùng rác, bảng tin
  bench(k, -3, 16.8, Math.PI, seats); bench(k, 4, -16.8, 0, seats); bench(k, -20.4, 6.5, Math.PI / 2, seats); bench(k, -20.4, -6.5, Math.PI / 2, seats); bench(k, 19.6, 15, -Math.PI / 2, seats);
  for (const [x, y] of [[-20, 18.6], [-6, 18.6], [18.6, 18.6], [-20, -18.6], [8, -18.6], [18.6, -18.6], [-29.5, 14.5], [-29.5, -14.5]]) lamp(k, x, y);
  bin(k, 0.6, 17.4, Math.PI); bin(k, -20.6, -9.4, Math.PI / 2); bin(k, 31, 10.6, 0); bin(k, 64, -10.4, Math.PI); bin(k, -28.6, 39, Math.PI / 2); bin(k, 28, -30, -Math.PI / 2);
  vending(k, -26.9, 40.6, Math.PI / 2);
  textures["bin1"] = signTexture(128, 100, null, [{ text: "可回收物", size: 28, y: 50, color: "#fff" }]); textures["bin2"] = signTexture(128, 100, null, [{ text: "其他垃圾", size: 28, y: 50, color: "#fff" }]);
  const poster = (id: string, back: string, a: string, b: string, c: string) => { textures[id] = signTexture(300, 420, back, [{ text: a, size: 54, y: 90, color: c }, { text: b, size: 32, y: 210, color: c }, { text: "京华大学学生会", size: 24, y: 370, color: c }]); };
  poster("p1", "#d8e4e8", "音乐会", "星期五 晚上七点", "#254a5e"); poster("p2", "#f0d9a8", "书法课", "星期三 下午两点", "#6b3a1c"); poster("p3", "#b9462f", "欢迎新同学", "我们一起学习", "#fff1d6"); poster("p4", "#dfe8d5", "羽毛球", "星期六 体育场", "#33563a");
  board(k, 24.6, 12.4, -Math.PI / 2, 5, ["sign:p1", "sign:p2", "sign:p3", "sign:p4"]); board(k, -13, -21.2, Math.PI, 5, ["sign:p3", "sign:p4", "sign:p2", "sign:p1"]);
  textures.map = signTexture(512, 400, "#e8efe2", [{ text: "校园地图", size: 62, y: 60, color: "#2f4a37" }, { text: "图书馆   教学楼", size: 38, y: 170, color: "#2f4a37" }, { text: "食堂   宿舍", size: 38, y: 240, color: "#2f4a37" }, { text: "您在这里", size: 36, y: 330, color: "#b13024" }]);
  board(k, 24.4, -12.6, -Math.PI / 2, 2.4, ["sign:map"]);
  // biểu ngữ đỏ căng ngang đường
  textures.banner = signTexture(2048, 150, "#b3231c", [{ text: "热烈欢迎新同学", size: 108, y: 78, color: "#ffe9a8", space: 200 }]);
  k.place(30, 0, 0, Math.PI / 2).decal("sign:banner", -5.4, 5.4, 4.9, 5.7, 0).place(30, 0, 0, -Math.PI / 2).decal("sign:banner", -5.4, 5.4, 4.9, 5.7, 0.01);
  k.place(30, 0); for (const z of [-5.5, 5.5]) k.pole("metal", 0, z, 0, 5.9, 0.05, 0.05, 8, 0.6).round(0, z, 0.08, 0, 5);

  /* ---------- Trục đường ---------- */
  const forest: Forest = { ginkgo: [], scholar: [], pine: [] };
  for (let x = 26; x < 73; x += 6.4) for (const s of [-1, 1]) {
    if (Math.abs(x - 30) < 1.5) continue;
    forest.ginkgo.push({ x, y: s * 4.85, s: 0.92 + rnd() * 0.28 });
    k.place(x, s * 4.85).box("metal", -0.6, 0.6, 0.02, 0.045, -0.6, 0.6, { tint: 0.28 });
    hedge(k, x + 1.3, Math.min(74, x + 5.1), s < 0 ? -5.35 : 4.35, s < 0 ? -4.35 : 5.35, 0.55);
  }
  for (let x = 29; x < 73; x += 12.8) { lamp(k, x + 0.1, 5.7); lamp(k, x + 6.5, -5.7); }
  bench(k, 38, -10.6, Math.PI, seats); bench(k, 65.5, 10.7, 0, seats); bench(k, 30.6, 10.8, 0, seats);
  for (const y of [-3, -1, 1, 3]) bollard(k, 22.6, y);
  // cây ở sân, bãi cỏ và dọc tường
  forest.scholar.push({ x: -12, y: 12.5, s: 0.95 }, { x: 12, y: 12.5, s: 1.02 }, { x: -12, y: -12.5, s: 1.05 }, { x: 12, y: -12.5, s: 0.92 });
  const occupied = (x: number, y: number, m: number) => Object.values(B).some((r) => x > r.x0 - m && x < r.x1 + m && y > r.y0 - m && y < r.y1 + m) || (x > -33 && x < 23 && Math.abs(y) < 21) || (x > 21 && Math.abs(y) < 11) || (x > 31 && Math.abs(y) < 16) || (x > -21 && x < 25 && y > 0 && y < 28) || (x < -26 && y > 24) || (x > -28.6 && x < -21) || (x > 25 && x < 30) || (y < -30 && y > -36.5 && x > -23 && x < 30) || (y > 51 && y < 57 && x > 24 && x < 58) || (x > -5 && x < 7 && y < -19 && y > -32) || Math.hypot(x - 45, y - 54) < 6.5;
  const spots: { x: number; y: number }[] = [];
  const scatter = (list: { x: number; y: number; s: number }[], n: number, box: number[], gap: number, lo: number, hi: number) => { for (let t = 0, m = 0; m < n && t < 900; t++) { const x = box[0] + rnd() * (box[1] - box[0]), y = box[2] + rnd() * (box[3] - box[2]); if (occupied(x, y, 2.6) || spots.some((q) => Math.hypot(q.x - x, q.y - y) < gap)) continue; spots.push({ x, y }); list.push({ x, y, s: lo + rnd() * (hi - lo) }); m++; } };
  scatter(forest.scholar, 11, [31, 73, 33, 78], 6.5, 0.65, 1.15); scatter(forest.ginkgo, 5, [31, 73, 33, 78], 4.5, 0.5, 0.9); scatter(forest.pine, 9, [31, 73, 33, 78], 3.6, 0.5, 1.15);
  scatter(forest.scholar, 7, [-20, 24, 45, 78], 6.5, 0.7, 1.1); scatter(forest.pine, 6, [-20, 24, 45, 78], 3.5, 0.6, 1); scatter(forest.scholar, 6, [-78, -25, -50, -20], 6.5, 0.7, 1.15); scatter(forest.pine, 7, [-78, -25, -50, -20], 3.5, 0.5, 1.1);
  scatter(forest.ginkgo, 4, [8, 25, -30, -21], 4, 0.55, 0.8); scatter(forest.ginkgo, 4, [-21, -5, -30, -21], 4, 0.55, 0.8); scatter(forest.pine, 7, [30, 73, -50, -33], 3.6, 0.6, 1.1); scatter(forest.scholar, 5, [30, 73, -50, -33], 6.5, 0.7, 1);
  scatter(forest.ginkgo, 3, [64, 73, 12, 30], 4, 0.7, 0.9); scatter(forest.ginkgo, 3, [64, 73, -30, -14], 4, 0.7, 0.9);
  for (let y = 24; y < 78; y += 7) forest.ginkgo.push({ x: -21.2, y, s: 0.75 + rnd() * 0.2 });
  for (let y = -70; y < 98; y += 8) { if (Math.abs(y) > 11) forest.scholar.push({ x: 77.2, y, s: 0.85 + rnd() * 0.2 }); forest.scholar.push({ x: 94.4, y: y + 3, s: 0.9 + rnd() * 0.25 }); }
  for (let x = -92; x < 72; x += 7) { forest.scholar.push({ x: x + rnd() * 2, y: 84 + rnd() * 5, s: 0.8 + rnd() * 0.45 }); forest.scholar.push({ x: x + rnd() * 2, y: -57 - rnd() * 5, s: 0.8 + rnd() * 0.45 }); }
  for (let y = -50; y < 82; y += 7) forest.scholar.push({ x: -85 - rnd() * 5, y: y + rnd() * 2, s: 0.85 + rnd() * 0.45 });
  for (const f of Object.values(forest)) for (const t of f) { if (t.x < 76) k.place(t.x, t.y).round(0, 0, 0.24 * t.s, 0, 4); ao.push({ x0: t.x - 0.8 * t.s, x1: t.x + 0.8 * t.s, z0: -t.y - 0.8 * t.s, z1: -t.y + 0.8 * t.s, round: true, w: 0.75 }); }
  // bụi thấp và luống hoa sát chân nhà
  hedge(k, -19.5, -4.6, 25.6, 26.8, 0.7); hedge(k, 8.6, 23.5, 25.6, 26.8, 0.7); hedge(k, -19.5, -1.6, -35.6, -34.7, 0.65); hedge(k, 30.8, 31.8, 14.5, 28.5, 0.7); hedge(k, -31.4, -30.4, 13.2, 16.8, 0.8); hedge(k, -31.4, -30.4, -16.8, -13.2, 0.8);
  const flower = (x0: number, x1: number, y0: number, y1: number, colors: string[]) => { k.place(0, 0).box("concrete", x0, x1, 0, 0.14, -y1, -y0, { tint: rgb("#5b4433") }); for (let i = 0, n = (x1 - x0) * (y1 - y0) * 16; i < n; i++) { const x = x0 + 0.1 + rnd() * (x1 - x0 - 0.2), z = -(y0 + 0.1 + rnd() * (y1 - y0 - 0.2)), h = 0.24 + rnd() * 0.16, c = rgb(colors[Math.floor(rnd() * colors.length)]); k.pole("hedge", x, z, 0.12, h, 0.09, 0.05, 5, 1, false).pole("paint", x, z, h, h + 0.05, 0.045, 0.06, 6, c); } };
  flower(11.9, 12.5, -3.2, 3.2, ["#c8452e", "#d7a02e", "#e2c04b"]); flower(33.8, 40.5, 10.1, 10.6, ["#b65b86", "#e2b3c6", "#efe6dc"]); flower(-4.4, -3.4, -33.8, -31.4, ["#d7a02e", "#efe6dc"]);

  /* ---------- Bãi xe đạp ---------- */
  const bikes: { x: number; y: number; a: number; c: number }[] = [];
  const rack = (x0: number, x1: number, y: number, a: number) => { k.place(0, 0).rod("metal", [x0, 0.5, -y - 0.75], [x1, 0.5, -y - 0.75], 0.025, 0.6); for (let x = x0; x < x1; x += 0.62) { if (rnd() < 0.86) bikes.push({ x, y: y + (rnd() - 0.5) * 0.15, a: a + (rnd() - 0.5) * 0.2, c: Math.floor(rnd() * 4) }); } k.solid(x0 - 0.2, x1 + 0.2, 0, 0.95, -y - 0.9, -y + 0.9, false); };
  rack(37, 46, -12.4, 0); rack(15.5, 23.5, 24.4, Math.PI); rack(-16, -6, -33.2, 0); rack(-26.5, -23, 81 - 3.2, 0);

  /* ---------- Khu thể thao ---------- */
  {
    const oval = (mat: string, a: number, r0: number, r1: number, h: number, tint: number | [number, number, number] = 1) => {
      const pts: [number, number, number, number][] = [];
      for (let i = 0; i <= 28; i++) { const t = -Math.PI / 2 + (i / 28) * Math.PI; pts.push([a, 0, Math.cos(t), Math.sin(t)]); }
      for (let i = 0; i <= 28; i++) { const t = Math.PI / 2 + (i / 28) * Math.PI; pts.push([-a, 0, Math.cos(t), Math.sin(t)]); }
      pts.push(pts[0]); k.place(TRACK.x, TRACK.y);
      for (let i = 0; i + 1 < pts.length; i++) { const [c, , x, y] = pts[i], [d, , u, v] = pts[i + 1], w = 5; const P = [[c + x * r0, h, -y * r0], [c + x * r1, h, -y * r1], [d + u * r1, h, -v * r1], [d + u * r0, h, -v * r0]]; k.quad(mat, P, tint, P.map((q) => [q[0] / w, q[2] / w])); }
    };
    k.floor("rubber", -78, -28.5, 26, 78, 0.02, 0.86);
    const { a, r } = TRACK;
    k.place(a, 0); oval("rubber", a, r - 2.4, r + 2.4, 0.035); for (let i = 0; i <= 4; i++) oval("paint", a, r - 2.4 + i * 1.2 - 0.03, r - 2.4 + i * 1.2 + 0.03, 0.042, 0.9);
    const { x, y, w, h } = PITCH; k.floor("turf", x - w / 2, x + w / 2, y - h / 2, y + h / 2, 0.045);
    const L = (x0: number, x1: number, y0: number, y1: number, hh = 0.052) => k.floor("paint", x0, x1, y0, y1, hh, 0.92);
    const lx = w / 2 - 0.6, ly = h / 2 - 0.6, t = 0.05;
    L(x - lx, x + lx, y - ly - t, y - ly + t); L(x - lx, x + lx, y + ly - t, y + ly + t); for (const s of [-1, 0, 1]) L(x + s * lx - t, x + s * lx + t, y - ly, y + ly);
    k.place(x, y); for (let i = 0; i < 32; i++) { const p = (j: number, q: number) => [Math.cos((j / 32) * 6.2832) * q, 0.052, -Math.sin((j / 32) * 6.2832) * q]; k.quad("paint", [p(i, 2), p(i, 2.1), p(i + 1, 2.1), p(i + 1, 2)], 0.92); }
    for (const s of [-1, 1]) { L(x + s * lx - (s > 0 ? 2.6 : 0), x + s * lx + (s < 0 ? 2.6 : 0), y - 3 - t, y - 3 + t); L(x + s * lx - (s > 0 ? 2.6 : 0), x + s * lx + (s < 0 ? 2.6 : 0), y + 3 - t, y + 3 + t); L(x + s * (lx - 2.6) - t, x + s * (lx - 2.6) + t, y - 3, y + 3); }
    goal(k, x - lx, y, -Math.PI / 2 + Math.PI, 3); goal(k, x + lx, y, -Math.PI / 2, 3);
    // sân bóng rổ
    const cx = COURT.x, cy = COURT.y; k.floor("court", cx - 14, cx + 14, cy - 6.4, cy + 6.4, 0.045);
    const M = (x0: number, x1: number, y0: number, y1: number) => L(cx + x0, cx + x1, cy + y0, cy + y1);
    M(-12.5, 12.5, -5.9, -5.8); M(-12.5, 12.5, 5.8, 5.9); for (const s of [-12.5, 0, 12.45]) M(s, s + 0.06, -5.8, 5.8);
    for (const s of [-1, 1]) { const q = (v: number) => (s > 0 ? v : -v); const X = (u: number, v: number, y0: number, y1: number) => M(Math.min(q(u), q(v)), Math.max(q(u), q(v)), y0, y1); X(8, 12.5, -2, -1.94); X(8, 12.5, 1.94, 2); X(8, 8.06, -2, 2); k.place(cx + s * 11.3, cy); for (let i = 0; i < 24; i++) { const p = (j: number, rr: number) => { const a2 = -Math.PI / 2 + (j / 24) * Math.PI; return [-s * Math.cos(a2) * rr, 0.052, Math.sin(a2) * rr]; }; const quad = [p(i, 5.4), p(i, 5.46), p(i + 1, 5.46), p(i + 1, 5.4)]; k.quad("paint", s > 0 ? quad.reverse() : quad, 0.92); } }
    hoop(k, cx - 11.9, cy, Math.PI / 2); hoop(k, cx + 11.9, cy, -Math.PI / 2);
    fence(k, [-28.5, 26], [-28.5, 41]); fence(k, [-28.5, 45], [-28.5, 78]); fence(k, [-78, 26], [-28.5, 26]); fence(k, [-78, 26], [-78, 78]); fence(k, [-78, 78], [-28.5, 78]);
    pingpong(k, -73.6, 66, 0.0); pingpong(k, -73.6, 72, 0.0);
    // khán đài bậc, leo bằng nhảy
    k.place(-53, 28.6, 0, Math.PI); for (let i = 0; i < 4; i++) { k.box("concrete", -13, 13, 0, 0.42 * (i + 1), -2.4 + (3 - i) * 0.8 - 0.8, -1.6 + (3 - i) * 0.8, { low: 0.7, solid: true, camera: false }); for (let x = -12.6; x < 12.6; x += 0.6) k.box("paint", x, x + 0.48, 0.42 * (i + 1), 0.42 * (i + 1) + 0.05, -2.4 + (3 - i) * 0.8 - 0.6, -1.7 + (3 - i) * 0.8 - 0.1, { tint: rgb(i % 2 ? "#3f6f96" : "#c9cfd0"), skip: "b" }); }
    textures.sport = signTexture(512, 170, "#2f4c63", [{ text: "体育场", size: 116, y: 90, color: "#fff", space: 140 }]);
    k.place(-28.2, 47.2, 0, Math.PI / 2).box("metal", -1.5, -1.4, 0, 2.5, -0.05, 0.05, { tint: 0.5 }).box("metal", 1.4, 1.5, 0, 2.5, -0.05, 0.05, { tint: 0.5 }).box("paint", -1.45, 1.45, 1.55, 2.5, 0, 0.06, { tint: rgb("#24394a") }).decal("sign:sport", -1.4, 1.4, 1.58, 2.46, 0.07);
  }

  /* ---------- Vườn yên tĩnh ---------- */
  pavilion(k, 45, 54, seats); ao.push({ x0: 41.6, x1: 48.4, z0: -57.4, z1: -50.6, round: true, w: 0.8 });
  bench(k, 31, 44, Math.PI / 2 * 3 + Math.PI, seats); bench(k, 34, 57.4, Math.PI, seats);
  for (const [x, y] of [[30.6, 34], [30.6, 50], [38, 57.6], [-29.4, 23], [30.4, -22]]) lamp(k, x, y);
  for (let i = 0; i < 9; i++) { const x = 52 + rnd() * 5, y = 49 + rnd() * 8, s = 0.4 + rnd() * 0.7; k.place(x, y, 0, rnd() * 3).box("stone", -s, s, -0.2, s * 0.8, -s * 0.6, s * 0.6, { tint: 0.75, low: 0.6 }).solid(-s, s, 0, s * 0.8, -s * 0.6, s * 0.6, false); }

  // biển chỉ đường 指路牌 ở cuối trục đường, hai mặt có mũi tên đúng hướng
  {
    const rows = [["↑", "图书馆", "↓"], ["→", "教学楼", "←"], ["←", "宿舍", "→"], ["↗", "体育场", "↙"]];
    [EAST, WEST].forEach((a, side) => {
      const c = document.createElement("canvas"); c.width = 720; c.height = 700; const g = c.getContext("2d")!;
      rows.forEach((row, i) => { const y = i * 175; g.fillStyle = i % 2 ? "#234f6d" : "#1c4460"; g.fillRect(0, y, 720, 164); g.fillStyle = "#fff"; g.textBaseline = "middle"; g.font = '700 100px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif'; g.textAlign = "center"; g.fillText(row[1], 410, y + 86); g.font = "700 104px system-ui,sans-serif"; g.fillText(row[side ? 2 : 0], 96, y + 80); });
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; textures["post" + side] = t;
      k.place(POST.x, POST.y, 0, a).decal("sign:post" + side, -0.9, 0.9, 1.33, 3.07, 0.075);
    });
    k.place(POST.x, POST.y, 0, EAST).pole("metal", 0, 0, 0, 3.25, 0.05, 0.05, 12, 0.35).pole("stone", 0, 0, 0, 0.1, 0.26, 0.24, 16).round(0, 0, 0.16, 0, 3);
    for (let i = 0; i < 4; i++) k.box("paint", -0.92, 0.92, 1.36 + i * 0.437, 1.36 + i * 0.437 + 0.41, -0.06, 0.06, { tint: rgb("#1a3d56") });
  }

  /* ---------- Phố bên ngoài cổng (phông nền có tầng trệt là cửa hàng) ---------- */
  {
    const names: [string, string, string][] = [["便利店", "#2f7a5b", "#fff"], ["奶茶店", "#c56a86", "#fff"], ["水果店", "#4c8a3c", "#fff6c8"], ["书店", "#51406a", "#f3e6c4"], ["面馆", "#9c2d22", "#ffe6a6"], ["理发店", "#33485c", "#fff"], ["药店", "#2c7f6c", "#fff"], ["饭店", "#8f3021", "#ffe6a6"]];
    let y = -72, n = 0;
    while (y < 92) {
      const w = 17 + rnd() * 6, floors = 4 + Math.floor(rnd() * 3), r = { x0: 100, x1: 113, y0: y, y1: y + w }, mat = ["brick", "greyBrick", "stone"][n % 3], fh = 3.3;
      const q = face(k, r, "W") / 2; shade(r);
      const shops = 2, sw = (2 * q) / shops;
      for (let i = 0; i < shops; i++) { const a = -q + i * sw, id = names[(n * shops + i) % names.length], key = "s" + (n * shops + i) % names.length; if (!textures[key]) textures[key] = signTexture(768, 110, id[1], [{ text: id[0], size: 84, y: 58, color: id[2], space: 120 }]); k.box(mat, a, a + 0.4, 0, 4.2, -0.3, 0.1, { skip: "kb", low: 0.75 }); windowUnit(k, a + 0.4, a + sw * 0.66, 0.4, 3, dark); glassDoor(k, a + sw * 0.82, sw * 0.28, 3, -0.18); k.box("stone", a + 0.4, a + sw * 0.68, 0, 0.4, -0.3, 0.05, { skip: "k" }).box("paint", a + 0.3, a + sw - 0.1, 3.05, 4.05, 0.05, 0.25, { tint: rgb(id[1]) }).decal("sign:" + key, a + 0.4, a + sw - 0.2, 3.1, 4.0, 0.26); if (i % 2) k.quad("paint", [[a + 0.4, 2.7, 1.5], [a + sw - 0.2, 2.7, 1.5], [a + sw - 0.2, 3.1, 0.25], [a + 0.4, 3.1, 0.25]], rgb(id[1])); }
      wall(k, { x0: -q, x1: q, y0: 4.2, floors, fh, bay: 3.1, mat, win: { w: 1.7, h: 1.6, sill: 0.9 }, ac: 0.55, tint: 0.95 });
      for (const s of ["S", "N"] as const) { const e = face(k, r, s) / 2; k.box(mat, -e, e, 0, 4.2 + floors * fh, -0.3, 0, { skip: "kbew", low: 0.8 }); }
      flatRoof(k, r, 4.2 + floors * fh, { mat, gear: true }); y += w + (n % 3 === 1 ? 5 : 0.4); n++;
    }
    // nhà cao tầng ở xa, chỉ có bóng dáng
    const far: [number, number, number, number, number][] = [[-105, 20, 18, 26, 42], [-112, -30, 20, 18, 54], [-96, 66, 16, 22, 36], [-50, 108, 28, 14, 48], [-6, 112, 22, 16, 60], [38, 106, 30, 14, 40], [-60, -84, 26, 14, 44], [-14, -88, 20, 16, 58], [34, -82, 30, 14, 38], [136, 46, 22, 24, 62], [142, -22, 24, 22, 74], [132, -66, 20, 20, 46]];
    for (const [x, yy, a, b, h] of far) { const r = { x0: x - a / 2, x1: x + a / 2, y0: yy - b / 2, y1: yy + b / 2 }; for (const s of ["S", "E", "N", "W"] as const) { const q = face(tower, r, s) / 2; tower.box("concrete", -q, q, 0, h, -0.3, 0, { skip: "kbew", tint: 0.9 }); for (let f = 3; f < h - 2; f += 3.2) { tower.box("far", -q + 0.8, q - 0.8, f, f + 1.6, 0, 0.05, { skip: "kbewt" }); } for (let i = 0; i <= 5; i++) tower.box("concrete", -q + (i * 2 * q) / 5 - 0.4, -q + (i * 2 * q) / 5 + 0.4, 0, h, 0, 0.35, { skip: "kb", tint: 0.86 }); } flatRoof(tower, r, h, { parapet: 1.4 }); }
  }

  /* ---------- Ráp cảnh ---------- */
  const scene = new THREE.Group();
  const mats = makeMaterials(bakeAo(ao, -110, -100, 220));
  Object.assign(mats, extraMaterials(), { far: new THREE.MeshStandardMaterial({ color: "#66777f", roughness: 0.25, metalness: 0.3, vertexColors: true }) });
  const noCast = new Set(["asphalt", "paving", "plaza", "grass", "turf", "rubber", "court", "glass", "lit", "net", "far", "fence", "inner"]);
  let triangles = 0;
  for (const name of k.buckets.keys()) {
    const g = k.geometry(name)!; triangles += g.index!.count / 3;
    let m = mats[name];
    if (name.startsWith("sign:") || name.startsWith("bin")) m = new THREE.MeshStandardMaterial({ map: textures[name.replace("sign:", "")], transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    if (name === "sign:kuaidi" || name === "kuaidi") m = new THREE.MeshBasicMaterial({ map: signTexture(512, 80, "#3f5f76", [{ text: "快递柜", size: 60, y: 42, color: "#fff", space: 80 }]) });
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = !noCast.has(name) && !name.startsWith("sign:") && !name.startsWith("bin"); mesh.receiveShadow = name !== "lit"; mesh.name = name;
    if (name === "glass") mesh.renderOrder = 2;
    scene.add(mesh);
  }
  // nhà cao tầng ở xa: chỉ làm nền khi nhìn ngang, ẩn đi trên bản đồ để không che trường
  const towers = new THREE.Group(); scene.add(towers);
  for (const name of tower.buckets.keys()) { const mesh = new THREE.Mesh(tower.geometry(name)!, mats[name]); mesh.receiveShadow = true; towers.add(mesh); }
  const leaf = leafMaterials(); scene.add(plant(forest, mats.bark, leaf));

  // xe đạp để ở bãi
  const o = new THREE.Object3D(), paints = ["#2f6f8f", "#d9a02f", "#59636a", "#8d3a34"];
  paints.forEach((c, i) => { const mine = bikes.filter((b) => b.c === i); if (!mine.length) return; const m = new THREE.InstancedMesh(bicycle(c), mats.paint, mine.length); mine.forEach((b, j) => { o.position.set(b.x, 0, -b.y); o.rotation.set(0, b.a, 0.06); o.updateMatrix(); m.setMatrixAt(j, o.matrix); }); m.castShadow = true; m.receiveShadow = true; scene.add(m); });

  // cỏ nhô lên và lá ngân hạnh rụng
  {
    const c = document.createElement("canvas"); c.width = 128; c.height = 64; const g = c.getContext("2d")!; const r = random(31);
    for (let i = 0; i < 70; i++) { g.strokeStyle = ["#5b7838", "#7a944a", "#93a65a", "#48632a"][i % 4]; g.lineWidth = 2.2; const x = 6 + r() * 116; g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x, 34, x + (r() - 0.5) * 26, 6 + r() * 26); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const blade = new THREE.BufferGeometry(), P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [];
    for (let i = 0; i < 2; i++) { const a = i * 1.57, dx = Math.cos(a) * 0.3, dz = Math.sin(a) * 0.3, s = P.length / 3; P.push(-dx, 0, -dz, dx, 0, dz, dx, 0.2, dz, -dx, 0.2, -dz); for (let j = 0; j < 4; j++) N.push(0, 1, 0); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(s, s + 1, s + 2, s, s + 2, s + 3); }
    blade.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); blade.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); blade.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); blade.setAttribute("color", new THREE.Float32BufferAttribute(new Array(24).fill(0).map((_, i) => (Math.floor(i / 3) % 4 < 2 ? 0.6 : 1.05)), 3)); blade.setIndex(I);
    const list: [number, number][] = []; for (let i = 0; i < 30000 && list.length < 9000; i++) { const x = -24 + rnd() * 98, y = -51 + rnd() * 130; if (!occupied(x, y, 0.3)) list.push([x, y]); }
    const m = new THREE.InstancedMesh(blade, foliage(t, 0.03, 0.4), list.length);
    list.forEach(([x, y], i) => { o.position.set(x, 0, -y); o.rotation.set(0, rnd() * 6.28, 0); o.scale.setScalar(0.6 + rnd() * 0.7); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.receiveShadow = true; m.name = "co"; scene.add(m);
    const drops: [number, number][] = []; for (const f of forest.ginkgo) for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 3.6; drops.push([f.x + Math.cos(a) * d, f.y + Math.sin(a) * d]); }
    const lg = new THREE.CircleGeometry(0.055, 5); lg.rotateX(-Math.PI / 2); const lm = new THREE.InstancedMesh(lg, new THREE.MeshLambertMaterial({ color: "#d8ac3a" }), drops.length);
    const col = new THREE.Color(); drops.forEach(([x, y], i) => { o.position.set(x, 0.05 + rnd() * 0.012, -y); o.rotation.set((rnd() - 0.5) * 0.5, rnd() * 6.28, (rnd() - 0.5) * 0.5); o.scale.setScalar(0.7 + rnd() * 0.7); o.updateMatrix(); lm.setMatrixAt(i, o.matrix); lm.setColorAt(i, col.set(["#ffffff", "#e8c26a", "#c79a3c"][i % 3])); }); lm.receiveShadow = true; scene.add(lm);
  }

  // nước hồ
  const water = new THREE.Mesh(new THREE.CircleGeometry(3.76, 40), mats.water); water.rotation.x = -Math.PI / 2; water.position.set(-8, 0.34, 0); water.receiveShadow = true; scene.add(water);
  const jets = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 5, 4), new THREE.MeshStandardMaterial({ color: "#eaf4f6", roughness: 0.1, transparent: true, opacity: 0.75 }), 260); jets.frustumCulled = false; scene.add(jets);
  const update = (t: number) => {
    for (let i = 0; i < 260; i++) { const arm = i % 10, p = (t * 0.75 + i * 0.0385) % 1, a = (arm / 10) * 6.2832, r = arm === 0 ? 0.25 * p : 2.5 - p * 2.0, h = arm === 0 ? 6 * p * (1 - p) * 1.25 : 4.4 * p * (1 - p); o.position.set(-8 + Math.cos(a) * r, 0.36 + h, Math.sin(a) * r); o.rotation.set(0, 0, 0); o.scale.setScalar(0.8 + (i % 7) * 0.12); o.updateMatrix(); jets.setMatrixAt(i, o.matrix); }
    jets.instanceMatrix.needsUpdate = true;
  };
  update(0);
  // Ban đêm: vũng sáng dưới cột đèn, biển hiệu và trong nhà sáng lên
  const lamps = [...k.lamps.map(([x, y]) => ({ x, y, h: 3.9, power: 26 })), { x: -6.5, y: -39, h: 2.9, power: 9 }, { x: 2, y: -39.2, h: 2.9, power: 12 }, { x: 47, y: 17.5, h: 3.3, power: 22 }];
  const spot = document.createElement("canvas"); spot.width = spot.height = 64; { const g = spot.getContext("2d")!, f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, "rgba(255,206,140,.62)"); f.addColorStop(0.5, "rgba(255,190,120,.2)"); f.addColorStop(1, "rgba(255,180,110,0)"); g.fillStyle = f; g.fillRect(0, 0, 64, 64); }
  const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(8.5, 8.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(spot), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, opacity: 0.5 }), k.lamps.length);
  k.lamps.forEach(([x, y], i) => { o.position.set(x, 0.05, -y); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); pool.setMatrixAt(i, o.matrix); }); pool.visible = false; scene.add(pool);
  const signs: THREE.MeshStandardMaterial[] = []; scene.traverse((x) => { if (x instanceof THREE.Mesh && x.name.startsWith("sign:")) signs.push(x.material as THREE.MeshStandardMaterial); });
  const hour = (h: Hour) => {
    const v = h === "toi" ? 1 : h === "chieu" ? 0.35 : 0;
    pool.visible = h === "toi"; (mats.inner as THREE.MeshStandardMaterial).emissiveIntensity = 0.16 + v * 0.22;
    const farM = mats.far as THREE.MeshStandardMaterial; farM.emissive.set("#ffcf8a"); farM.emissiveIntensity = v * 0.16;
    for (const m of signs) { if (!m.emissive) continue; m.emissiveMap = m.map; m.emissive.set("#ffffff"); m.emissiveIntensity = v * 0.55; }
    (mats.lit as THREE.MeshBasicMaterial).color.setScalar(1 + v * 0.8);
  };
  for (const m of signs) if (m.emissive) { m.emissiveMap = m.map; m.emissive.set("#ffffff"); m.emissiveIntensity = 0; }
  return { group: scene, lamps, hour, towers, seats, cafeSeats, update, triangles, paint: mats.paint as THREE.Material, dispose: () => scene.traverse((x) => { if (x instanceof THREE.Mesh) { x.geometry.dispose(); const m = x.material as THREE.MeshStandardMaterial; m.map?.dispose(); m.bumpMap?.dispose(); m.dispose(); } }) };
}
