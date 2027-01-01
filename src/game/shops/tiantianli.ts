// Nội thất quán cơm Đài Loan: bếp mở, bàn ghế, tô cơm thịt kho, đũa, tương ớt, bảng món giấy đỏ.
import * as THREE from "three";
import { rooms } from "../../data/interiors";
import { buildings } from "../../data/mapLayout";
import { FONT } from "../world/paint";
import { Kit, type Interior } from "./kit";

export const POTS = [{ x: -24.6, y: 1.25, z: -6.6 }, { x: -26.0, y: 1.2, z: -14.55 }]; // nồi thịt kho, nồi canh

export function buildTiantianli(): Interior {
  const k = new Kit(), { ceiling: C, pieces: p } = rooms.tiantianli, b = buildings.find((x) => x.id === "tiantianli")!;
  const STEEL = "#c9cdd5", DARKSTEEL = "#9a9fa9", RED = "#c22a1f", WOOD = "#b98150", CREAM = "#fff3d6", INK = "#2b1a14";

  k.shell(b, C, ["#8f9a90", "#b9c2b6"], 0.6, "#f4ead2", "#cfe0da", "#f5efe0");
  for (const x of [-25.4, -21.6, -19.4]) for (const z of [-12.6, -9.9, -7.2]) { k.box(x, C - 0.07, z, 0.16, 0.05, 1.25, "#ffffff"); k.box(x, C - 0.09, z, 0.08, 0.03, 1.15, "#fffbe8", { bin: "glow" }); }

  /* ---------- Món ăn ---------- */
  const bowl = (x: number, y: number, z: number, s = 1, c = "#fdfaf3") => { k.add(new THREE.CylinderGeometry(0.085 * s, 0.045 * s, 0.065 * s, 20), c, [x, y + 0.0325 * s, z]); k.ring(x, y + 0.064 * s, z, 0.083 * s, 0.005 * s, "#3b6fb5"); };
  const luroufan = (x: number, y: number, z: number, s = 1) => { // tô cơm thịt kho với nửa quả trứng
    bowl(x, y, z, s); k.ball(x, y + 0.06 * s, z, 0.076 * s, "#fffdf6", 0.45, 14);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, q = 0.014 * Math.sqrt(i) * s; k.box(x - 0.012 * s + Math.cos(a) * q, y + 0.088 * s - q * 0.22, z + Math.sin(a) * q, 0.022 * s, 0.014 * s, 0.018 * s, i % 3 ? "#7a3a18" : "#a85a28", { turn: a }); }
    k.ball(x + 0.045 * s, y + 0.08 * s, z + 0.03 * s, 0.027 * s, "#c98a52", 0.7, 10); k.ball(x + 0.045 * s, y + 0.094 * s, z + 0.03 * s, 0.013 * s, "#ffb52e", 0.6, 8);
    for (let i = 0; i < 4; i++) k.box(x - 0.04 * s + i * 0.008 * s, y + 0.085 * s, z - 0.03 * s + i * 0.012 * s, 0.03 * s, 0.006 * s, 0.006 * s, "#5fae4e", { turn: i });
  };
  const soup = (x: number, y: number, z: number, s = 1) => { bowl(x, y, z, s); k.tube(x, y + 0.05 * s, z, 0.076 * s, 0.074 * s, 0.006 * s, "#e9d3a0", 18); for (let i = 0; i < 3; i++) k.ball(x + Math.cos(i * 2.1) * 0.035 * s, y + 0.058 * s, z + Math.sin(i * 2.1) * 0.035 * s, 0.021 * s, "#d8bfa8", 1, 9); for (let i = 0; i < 4; i++) k.box(x + Math.cos(i * 1.6 + 1) * 0.05 * s, y + 0.055 * s, z + Math.sin(i * 1.6 + 1) * 0.05 * s, 0.012 * s, 0.005 * s, 0.012 * s, "#5fae4e"); };
  const greens = (x: number, y: number, z: number) => { k.tube(x, y, z, 0.1, 0.07, 0.022, "#fdfaf3", 20); for (let i = 0; i < 12; i++) k.add(new THREE.SphereGeometry(0.035, 8, 5).scale(1.5, 0.3, 0.6), i % 3 ? "#3f8f3a" : "#63b04e", [x + Math.cos(i * 2.4) * 0.035, y + 0.03 + (i % 3) * 0.01, z + Math.sin(i * 2.4) * 0.035], [0, i, 0.2]); };
  const chopsticks = (x: number, y: number, z: number, turn: number) => { for (const q of [-0.008, 0.008]) k.add(new THREE.CylinderGeometry(0.0035, 0.0045, 0.23, 6), "#c0392b", [x + Math.cos(turn) * q, y + 0.006, z - Math.sin(turn) * q], [Math.PI / 2, 0, turn]); };
  const holder = (x: number, y: number, z: number) => { k.tube(x, y, z, 0.042, 0.038, 0.13, STEEL, 16); for (let i = 0; i < 14; i++) k.add(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 5), i % 2 ? "#d9b27a" : "#c0392b", [x + Math.cos(i * 2.4) * 0.022, y + 0.13, z + Math.sin(i * 2.4) * 0.022], [Math.sin(i * 2.4) * 0.12, 0, -Math.cos(i * 2.4) * 0.12]); };
  const sauce = (x: number, y: number, z: number, c: string, t: string, n: [number, number] = [0, 1]) => { k.tube(x, y, z, 0.03, 0.033, 0.13, c, 14); k.tube(x, y + 0.13, z, 0.01, 0.028, 0.035, c, 12); k.tube(x, y + 0.165, z, 0.013, 0.013, 0.022, "#f4f4f0", 10); for (const s of [1, -1]) k.text(t, [x + n[0] * 0.035 * s, y + 0.07, z + n[1] * 0.035 * s], [n[0] * s, n[1] * s], 0.055, 0.05, "#fff6df", RED); };
  const tissue = (x: number, y: number, z: number) => { k.box(x, y, z, 0.13, 0.07, 0.1, "#3fae8f", { r: 0.012 }); k.add(new THREE.ConeGeometry(0.03, 0.05, 5), "#ffffff", [x, y + 0.09, z]); };

  /* ---------- Bàn ghế ---------- */
  ["A", "B", "C", "D"].forEach((t, i) => {
    const [x1, z1, x2, z2] = p[`table${t}`].rect, X = (x1 + x2) / 2, Z = (z1 + z2) / 2, H = 0.75;
    k.slab([x1, z1, x2, z2], H - 0.035, H, STEEL, 0, 0.012); k.slab([x1, z1, x2, z2], H - 0.07, H - 0.035, DARKSTEEL, -0.03);
    for (const x of [x1 + 0.07, x2 - 0.07]) for (const z of [z1 + 0.07, z2 - 0.07]) k.tube(x, 0.02, z, 0.018, 0.018, H - 0.08, DARKSTEEL, 8);
    for (let q = 0; q < 4; q++) { const s = p[`stool${t}${q}`].rect, sx = (s[0] + s[2]) / 2, sz = (s[1] + s[3]) / 2; k.tube(sx, 0.415, sz, 0.155, 0.15, 0.035, WOOD, 20); for (let f = 0; f < 4; f++) { const a = (f * Math.PI) / 2 + 0.78; k.add(new THREE.CylinderGeometry(0.013, 0.013, 0.42, 6), DARKSTEEL, [sx + Math.cos(a) * 0.115, 0.21, sz + Math.sin(a) * 0.115], [Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1]); } k.ring(sx, 0.16, sz, 0.125, 0.008, DARKSTEEL); }
    holder(X + 0.46, H, Z - 0.1); sauce(X + 0.46, H, Z + 0.03, "#c9281c", "辣"); sauce(X + 0.46, H, Z + 0.13, "#3a1c10", "醬"); tissue(X - 0.47, H, Z);
    if (i !== 2) { luroufan(X - 0.17, H, Z + 0.17, 1.15); chopsticks(X - 0.02, H, Z + 0.2, 0.2); soup(X + 0.14, H, Z - 0.16, 1.1); }
    if (i % 2 === 0) greens(X + 0.06, H, Z + 0.04);
  });

  /* ---------- Bếp mở ---------- */
  {
    const [x1, z1, x2, z2] = p.counter.rect, H = p.counter.h, X = (x1 + x2) / 2;
    k.slab([x1, z1, x2, z2], 0, H - 0.04, "#e9e2d2"); k.slab([x1, z1, x2, z2], H - 0.04, H, STEEL, 0.03, 0.012); k.slab(p.counterN.rect, 0, H - 0.04, "#e9e2d2"); k.slab(p.counterN.rect, H - 0.04, H, STEEL, 0.03, 0.012);
    for (let z = z1 + 0.14; z < z2; z += 0.28) for (let y = 0.1; y < 0.85; y += 0.14) k.box(x2 + 0.006, y, z, 0.012, 0.125, 0.262, (Math.round(z * 3.6) + Math.round(y * 7)) % 2 ? "#3f8f86" : "#57aaa0");
    k.hang("點餐", [X + 0.2, 2.4, -8.3], [1, 0], 0.95, 0.34, RED, "#fff3cf", C);
    // Nồi thịt kho
    const P = POTS[0]; k.tube(P.x, H, P.z, 0.27, 0.25, 0.26, STEEL, 28); k.ring(P.x, H + 0.26, P.z, 0.27, 0.014, "#e6e9ee"); k.tube(P.x, H + 0.2, P.z, 0.255, 0.255, 0.03, "#5a2810", 28);
    for (let i = 0; i < 46; i++) { const a = i * 2.4, q = 0.033 * Math.sqrt(i); k.box(P.x + Math.cos(a) * q, H + 0.222, P.z + Math.sin(a) * q, 0.045, 0.026, 0.036, ["#8a4520", "#b06430", "#6d3014"][i % 3], { turn: a }); } for (const q of [-1, 1]) k.ring(P.x, H + 0.19, P.z + q * 0.28, 0.045, 0.01, DARKSTEEL, [0, Math.PI / 2, 0]);
    k.add(new THREE.CylinderGeometry(0.009, 0.009, 0.4, 7), "#e6e9ee", [P.x - 0.12, H + 0.36, P.z - 0.08], [0.3, 0, 0.6]); k.text("滷肉", [x2 + 0.05, H + 0.13, P.z], [1, 0], 0.4, 0.17, CREAM, RED, 0.12);
    // Nồi cơm
    k.tube(X, H, -7.45, 0.23, 0.22, 0.26, "#e9ebee", 26); k.ball(X, H + 0.27, -7.45, 0.225, "#fffdf6", 0.35, 20); k.ring(X, H + 0.26, -7.45, 0.23, 0.014, "#c9281c"); k.add(new THREE.BoxGeometry(0.05, 0.012, 0.2), "#f4e3c0", [X + 0.06, H + 0.37, -7.42], [0.5, 0.4, 0]); k.text("白飯", [x2 + 0.05, H + 0.13, -7.45], [1, 0], 0.4, 0.17, CREAM, RED, 0.12);
    // Khay trứng kho và đậu phụ
    k.box(X, H, -8.3, 0.46, 0.08, 0.62, STEEL, { r: 0.015 }); k.box(X, H + 0.07, -8.3, 0.41, 0.012, 0.57, "#6b3216"); for (let i = 0; i < 12; i++) k.ball(X - 0.14 + (i % 3) * 0.1, H + 0.095, -8.52 + Math.floor(i / 3) * 0.085, 0.036, "#a5663a", 1.15, 10); for (let i = 0; i < 9; i++) k.box(X - 0.13 + (i % 3) * 0.12, H + 0.075, -8.16 + Math.floor(i / 3) * 0.075, 0.1, 0.04, 0.06, "#c98b4a"); k.text("滷蛋．豆腐", [x2 + 0.05, H + 0.1, -8.3], [1, 0], 0.56, 0.15, CREAM, RED, 0.12);
    // Chồng tô và tô cơm đã múc
    for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) bowl(X - 0.1 + (i % 2) * 0.2, H + j * 0.026, -9.05 - i * 0.14 + (i % 2) * 0.1, 1.05);
    luroufan(X + 0.16, H, -5.75, 1.2); luroufan(X - 0.1, H, -5.75, 1.2); greens(X + 0.02, H, -9.9); soup(X - 0.35, H, -9.85, 1.1);
    // Tủ kính món phụ trên quầy trong
    const q = p.counterN.rect, zc = (q[1] + q[3]) / 2; k.box(-26.0, H, zc, 1.3, 0.02, 0.5, DARKSTEEL); k.box(-26.0, H + 0.48, zc, 1.3, 0.03, 0.5, RED); k.box(-26.0, H + 0.24, zc, 1.26, 0.012, 0.46, STEEL); k.box(-26.0, H + 0.02, zc - 0.25, 1.3, 0.46, 0.01, "#eaf6ff", { bin: "glass" }); for (const s of [-1, 1]) k.box(-26.0 + s * 0.64, H, zc, 0.02, 0.5, 0.5, STEEL);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) { const x = -26.48 + i * 0.24, y = H + 0.02 + j * 0.235; k.tube(x, y, zc, 0.095, 0.07, 0.02, "#fdfaf3", 18); for (let c = 0; c < 9; c++) k.ball(x + Math.cos(c * 2.4) * 0.045, y + 0.03, zc + Math.sin(c * 2.4) * 0.045, 0.024, [["#63b04e", "#3f8f3a"], ["#e2503f", "#f2a12e"], ["#f4e3c0", "#d9b27a"], ["#7a4a2a", "#4a2618"], ["#f7d36b", "#e9b62e"]][(i + j) % 5][c % 2], 0.7, 7); }
    k.text("小菜", [-26.0, H + 0.56, zc - 0.26], [0, -1], 0.5, 0.17, RED, "#fff3cf");
  }
  {
    const [x1, z1, x2, z2] = p.stove.rect, H = p.stove.h, X = (x1 + x2) / 2;
    k.slab([x1, z1, x2, z2], 0, H, STEEL, 0, 0.02); k.slab([x1, z1, x1 + 0.03, z2], H, 1.7, "#dfe3e8");
    k.box(X + 0.03, 2.0, (z1 + z2) / 2, 0.75, 0.42, z2 - z1 - 0.5, DARKSTEEL, { r: 0.03 }); k.box(X + 0.1, 2.42, (z1 + z2) / 2, 0.3, C - 2.42, 0.5, DARKSTEEL); // máy hút khói
    for (const [z, c] of [[-6.3, "#2b2b30"], [-7.5, "#2b2b30"], [-8.7, STEEL]] as const) { k.ring(X, H + 0.02, z, 0.2, 0.022, "#2b2b30"); k.add(new THREE.SphereGeometry(0.28, 22, 8, 0, Math.PI * 2, Math.PI * 0.6, Math.PI * 0.4), c, [X, H + 0.3, z]); k.add(new THREE.CylinderGeometry(0.266, 0.2, 0.11, 22, 1, true), c, [X, H + 0.16, z]); }
    k.tube(X, H + 0.13, -6.3, 0.22, 0.2, 0.03, "#f0c25a", 20); for (let i = 0; i < 9; i++) k.ball(X + Math.cos(i * 2.4) * 0.1, H + 0.17, -6.3 + Math.sin(i * 2.4) * 0.1, 0.032, i % 2 ? "#8f958f" : "#5fae4e", 0.6, 8); // trứng chiên hàu
  }
  // Tủ nước
  {
    const [x1, z1, x2, z2] = p.fridge.rect, H = p.fridge.h, Z = (z1 + z2) / 2;
    k.slab([x1, z1, x1 + 0.08, z2], 0, H, "#e8eaee"); k.slab([x1, z1, x2, z2], 0, 0.28, "#d6453a", 0, 0.02); k.slab([x1, z1, x2, z2], H - 0.26, H, "#d6453a", 0, 0.02); for (const z of [z1, z2 - 0.05]) k.slab([x1, z, x2, z + 0.05], 0.2, H - 0.2, "#e8eaee"); k.slab([x1 + 0.08, z1 + 0.05, x1 + 0.1, z2 - 0.05], 0.28, H - 0.26, "#e4f5ff", 0, 0, "glow");
    k.text("飲料自取", [x2 + 0.012, H - 0.13, Z], [1, 0], 0.95, 0.2, "#d6453a", "#ffffff");
    for (let j = 0; j < 4; j++) { const y = 0.3 + j * 0.34; k.slab([x1 + 0.1, z1 + 0.05, x2 - 0.05, z2 - 0.05], y - 0.02, y, "#dfe8ee"); const c = ["#e2503f", "#7cbf4b", "#f2b134", "#8a5a33"][j]; for (let i = 0; i < 10; i++) { const z = z1 + 0.14 + i * 0.125; if (j % 2) k.tube(x2 - 0.18, y, z, 0.034, 0.036, 0.13, c, 10); else { k.tube(x2 - 0.18, y, z, 0.036, 0.038, 0.17, c, 10); k.tube(x2 - 0.18, y + 0.17, z, 0.016, 0.034, 0.045, c, 8); } } } k.slab([x2 - 0.02, z1 + 0.04, x2 - 0.01, z2 - 0.04], 0.28, H - 0.26, "#e4f5ff", 0, 0, "glass"); k.box(x2 + 0.02, 0.85, z2 - 0.12, 0.03, 0.4, 0.025, "#f3f5f7");
  }
  // Kệ canh và đũa muỗng
  {
    const [x1, z1, x2, z2] = p.side.rect, H = p.side.h, Z = (z1 + z2) / 2, P = POTS[1];
    k.slab([x1, z1, x2, z2], 0, H, WOOD, 0, 0.02); k.slab([x1, z1, x2, z2], H, H + 0.03, STEEL, 0.02);
    k.tube(P.x, H + 0.03, P.z, 0.23, 0.22, 0.3, STEEL, 26); k.ring(P.x, H + 0.33, P.z, 0.23, 0.013, "#e6e9ee"); k.tube(P.x, H + 0.27, P.z, 0.215, 0.215, 0.03, "#e9d3a0", 26); for (let i = 0; i < 9; i++) k.ball(P.x + Math.cos(i * 2.4) * 0.12, H + 0.3, P.z + Math.sin(i * 2.4) * 0.12, 0.033, "#d8bfa8", 0.9, 9); k.text("貢丸湯", [P.x, H + 0.17, P.z + 0.235], [0, 1], 0.32, 0.14, CREAM, RED);
    holder(-25.55, H + 0.03, Z); holder(-25.42, H + 0.03, Z + 0.03); for (let i = 0; i < 5; i++) bowl(-25.22, H + 0.03 + i * 0.026, Z, 1); k.text("筷子．湯匙", [-25.45, H - 0.2, z2 + 0.012], [0, 1], 0.72, 0.2, CREAM, INK); k.tube(-26.55, H + 0.03, Z, 0.06, 0.055, 0.14, STEEL, 16); for (let i = 0; i < 8; i++) k.add(new THREE.SphereGeometry(0.02, 8, 5).scale(1, 1.5, 0.4), "#f4f4f0", [-26.55 + Math.cos(i * 2.4) * 0.03, H + 0.21, Z + Math.sin(i * 2.4) * 0.03]);
  }

  /* ---------- Tường: bảng món giấy đỏ, quạt, tivi, lịch ---------- */
  const strip = (t: string, n: number, c: [number, number, number], d: [number, number]) => k.label(`m-${t}`, c, d, 0.34, 1.35, (g, w, h) => {
    g.fillStyle = "#d8321f"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ffd98a"; g.lineWidth = w * 0.035; g.strokeRect(w * 0.06, w * 0.06, w * 0.88, h - w * 0.12); g.fillStyle = "#fff6dc"; g.textAlign = "center"; g.textBaseline = "middle";
    const list = [...t], s = Math.min(w * 0.68, (h * 0.68) / list.length); g.font = `900 ${s}px ${FONT}`; list.forEach((ch, i) => g.fillText(ch, w / 2, h * 0.08 + s * 1.04 * (i + 0.5))); g.fillStyle = "#ffe08a"; g.font = `900 ${w * 0.34}px Arial,${FONT}`; g.fillText(`${n}元`, w / 2, h * 0.87);
  });
  const dishes: [string, number][] = [["滷肉飯", 35], ["雞肉飯", 40], ["蚵仔煎", 75], ["蘿蔔糕", 45], ["貢丸湯", 35], ["燙青菜", 40], ["滷蛋", 15], ["滷豆腐", 20], ["牛肉湯", 90], ["紅茶", 20]];
  dishes.forEach(([t, n], i) => strip(t, n, [-24.05 + i * 0.44, 2.2, -14.85], [0, 1]));
  ["滷肉飯", "蚵仔煎", "雞肉飯", "貢丸湯"].forEach((t, i) => strip(t, dishes.find((d) => d[0] === t)![1], [-18.16, 2.15, -6.5 - i * 0.44], [-1, 0]));
  k.hang("營業中", [-20.4, 2.0, -5.4], [0, 1], 0.7, 0.28, "#fff6df", "#c0301c", 2.6);
  for (const z of [-9.9, -12.9]) { k.add(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8), "#6b6f7a", [-18.25, 2.42, z], [0, 0, Math.PI / 2]); k.ring(-18.42, 2.42, z, 0.24, 0.012, "#6b6f7a", [0, Math.PI / 2, 0]); k.ring(-18.42, 2.42, z, 0.14, 0.006, "#6b6f7a", [0, Math.PI / 2, 0]); k.ball(-18.42, 2.42, z, 0.05, "#3f8fd6", 1, 10); for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; k.add(new THREE.BoxGeometry(0.01, 0.2, 0.1), "#8cc4f0", [-18.4, 2.42 + Math.cos(a) * 0.12, z + Math.sin(a) * 0.12], [a, 0.25, 0]); } } // quạt treo tường
  k.box(-18.24, 2.1, -11.4, 0.07, 0.56, 0.94, "#1d1d22", { r: 0.02 }); k.label("tv", [-18.28, 2.38, -11.4], [-1, 0], 0.88, 0.5, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#2b6cb0"); g.addColorStop(1, "#63c2b0"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = `900 ${h * 0.3}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("天氣預報", w / 2, h * 0.42); c.fillStyle = "#d8321f"; c.fillRect(0, h * 0.78, w, h * 0.22); c.fillStyle = "#fff"; c.font = `700 ${h * 0.13}px ${FONT}`; c.fillText("台北　晴天　25度", w / 2, h * 0.895); });
  return { base: k.finish(1024), see: [] };
}
