// Nội thất tiệm mỹ phẩm và thuốc: kệ dưỡng da, kệ dầu gội, quầy trang điểm, quầy thuốc, giỏ mua hàng.
import * as THREE from "three";
import { rooms } from "../../data/interiors";
import { buildings } from "../../data/mapLayout";
import { FONT, seeded } from "../world/paint";
import { Kit, type Interior } from "./kit";

type N = [number, number];
type Goods = "pump" | "tube" | "jar" | "box" | "roll" | "brush";

export function buildWatsons(): Interior {
  const { ceiling: C, pieces: p } = rooms.watsons, k = new Kit(), b = buildings.find((x) => x.id === "watsons")!, r = seeded(207);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(r() * list.length)];
  const TEAL = "#0e8a8c", PALE = "#eef5f4", WHITE = "#ffffff", PINK = "#f07aa5", ORANGE = "#f08a2c", DARK = "#33353d";
  const SOFT = ["#f6c3cf", "#cfe8dd", "#fff0c2", "#cfe0f5", "#e2d3f2", "#ffffff", "#f7d9b8", "#9fd6d2"], BOLD = ["#e2503f", "#3b78c9", "#3fae8f", "#f2b134", "#8c66d6", "#f07aa5", "#2f9a72", "#ef7d2d"];

  k.shell(b, C, ["#c5cdcc", "#f3f6f5"], 0.75, "#f2f8f7", "#cfe9e6", "#fdfefe");
  for (let x = 7.6; x < 15; x += 2.1) for (const z of [20.2, 22.5, 24.8]) k.box(x, C - 0.05, z, 1.25, 0.04, 0.3, "#ffffff", { bin: "glow" });

  // Một món hàng trên kệ, n là hướng quay ra
  const item = (q: Kit, kind: Goods, x: number, y: number, z: number, n: N, c: string, cap: string) => {
    const tag = (h: number, w: number, o: number) => q.box(x + n[0] * o, y + h, z + n[1] * o, n[0] ? 0.004 : w, 0.05, n[0] ? w : 0.004, cap === "#ffffff" ? "#fff8e8" : "#ffffff");
    if (kind === "pump") { q.tube(x, y, z, 0.038, 0.04, 0.17, c, 8); q.tube(x, y + 0.17, z, 0.012, 0.03, 0.03, cap, 6); q.box(x + n[0] * 0.018, y + 0.2, z + n[1] * 0.018, n[0] ? 0.06 : 0.022, 0.014, n[0] ? 0.022 : 0.06, cap); tag(0.06, 0.05, 0.04); }
    else if (kind === "tube") { q.tube(x, y, z, 0.03, 0.022, 0.03, cap, 8); q.add(new THREE.CylinderGeometry(0.034, 0.03, 0.13, 8).scale(n[0] ? 0.5 : 1, 1, n[0] ? 1 : 0.5), c, [x, y + 0.095, z]); }
    else if (kind === "jar") { q.tube(x, y, z, 0.042, 0.042, 0.05, c, 9); q.tube(x, y + 0.05, z, 0.044, 0.044, 0.024, cap, 9); }
    else if (kind === "box") { q.box(x, y, z, n[0] ? 0.05 : 0.085, 0.15, n[0] ? 0.085 : 0.05, c); tag(0.05, 0.06, 0.027); }
    else if (kind === "roll") { q.box(x, y, z, 0.17, 0.2, 0.17, c, { r: 0.03 }); tag(0.08, 0.1, 0.086); }
    else { q.box(x, y, z, n[0] ? 0.012 : 0.06, 0.2, n[0] ? 0.06 : 0.012, "#f4f8fb"); q.box(x + n[0] * 0.012, y + 0.03, z + n[1] * 0.012, 0.012, 0.14, 0.012, c); q.box(x + n[0] * 0.014, y + 0.15, z + n[1] * 0.014, 0.016, 0.028, 0.016, cap); }
  };
  // Một tầng kệ: từng cụm hàng cùng loại xếp cạnh nhau
  const row = (q: Kit, a: number, e: number, fixed: number, y: number, n: N, kinds: readonly Goods[], colors: readonly string[]) => {
    for (let u = a + 0.08; u < e - 0.05; ) { const kind = pick(kinds), c = pick(colors), cap = pick(["#ffffff", "#ffffff", "#e5b04a", "#33353d"]), count = 3 + Math.floor(r() * 3), step = kind === "roll" ? 0.19 : kind === "brush" ? 0.085 : 0.105; for (let i = 0; i < count && u < e - 0.05; i++, u += step) item(q, kind, n[0] ? fixed : u, y, n[0] ? u : fixed, n, c, cap); u += 0.035; }
  };
  // Kệ dài sát tường
  const long = (rect: readonly number[], n: N, sign: string, color: string, tiers: readonly (readonly Goods[])[], colors: readonly string[]) => {
    const [x1, z1, x2, z2] = rect, front = n[1] > 0 ? z2 : z1, back = n[1] > 0 ? z1 : z2; k.slab([x1, Math.min(back, back + n[1] * 0.05), x2, Math.max(back, back + n[1] * 0.05)], 0, 2.0, PALE); k.slab(rect, 0, 0.2, color); k.slab(rect, 2.0, 2.34, color, 0, 0.015);
    k.text(sign, [(x1 + x2) / 2, 2.17, front + n[1] * 0.012], n, 1.9, 0.3, color, "#ffffff");
    tiers.forEach((t, j) => { const y = 0.24 + j * 0.44; k.slab([x1, z1, x2, z2], y - 0.025, y, WHITE); k.box((x1 + x2) / 2, y - 0.055, front + n[1] * 0.005, x2 - x1, 0.06, 0.012, j % 2 ? "#ffe08a" : color); k.slab([x1, back + n[1] * 0.06 - 0.005, x2, back + n[1] * 0.06 + 0.005], y + 0.36, y + 0.39, "#eafcff", 0, 0, "glow"); row(k, x1, x2, front - n[1] * 0.1, y, n, t, colors); });
    for (let i = 0; i <= 5; i++) k.box(Math.min(x2 - 0.015, Math.max(x1 + 0.015, x1 + (i * (x2 - x1)) / 5)), 0.2, (z1 + z2) / 2, 0.03, 1.8, z2 - z1, WHITE);
  };
  long(p.skin.rect, [0, 1], "保養品．面膜", PINK, [["roll"], ["box", "box", "jar"], ["jar", "tube", "pump"], ["pump", "tube", "box"]], SOFT);
  long(p.hair.rect, [0, -1], "洗髮精．沐浴乳", TEAL, [["roll"], ["pump"], ["pump", "pump", "tube"], ["pump", "jar"]], BOLD);

  // Hai kệ giữa quán
  const see: Interior["see"] = [];
  for (const [id, sign, kinds, color] of [["shelfA", "牙膏．牙刷", [["roll"], ["box", "tube"], ["brush"]], "#3b78c9"], ["shelfB", "防曬乳．口罩", [["roll"], ["box"], ["tube", "pump"]], ORANGE]] as const) {
    const [x1, z1, x2, z2] = p[id].rect, H = p[id].h, Z = (z1 + z2) / 2, q = new Kit(); q.slab([x1, z1, x2, z2], 0, 0.16, color); q.slab([x1, Z - 0.02, x2, Z + 0.02], 0.16, H, PALE); for (const x of [x1, x2 - 0.04]) q.slab([x, z1 + 0.05, x + 0.04, z2 - 0.05], 0.1, H, PALE);
    for (const s of [-1, 1] as const) kinds.forEach((t, j) => { const y = 0.19 + j * 0.47, d = 0.38 - j * 0.03; q.box((x1 + x2) / 2, y - 0.025, Z + (s * d) / 2, x2 - x1 - 0.08, 0.025, d, WHITE); q.box((x1 + x2) / 2, y - 0.055, Z + s * (d + 0.005), x2 - x1 - 0.08, 0.06, 0.012, j % 2 ? "#ffe08a" : color); row(q, x1 + 0.05, x2 - 0.05, Z + s * (d - 0.09), y, [0, s], t, BOLD); if (j) row(q, x1 + 0.05, x2 - 0.05, Z + s * (d - 0.21), y, [0, s], t, BOLD); });
    q.hang(sign, [x1 + 0.25, 2.4, Z], [-1, 0], 1.3, 0.34, color, "#ffffff", C); see.push({ rect: p[id].rect, built: q.finish(512) });
  }
  // Bàn hàng giảm giá
  {
    const [x1, z1, x2, z2] = p.promo.rect, H = p.promo.h, X = (x1 + x2) / 2, Z = (z1 + z2) / 2; k.slab([x1, z1, x2, z2], 0, H - 0.04, "#ffdf57", 0, 0.03); k.slab([x1, z1, x2, z2], H - 0.04, H, WHITE, 0.02, 0.012);
    for (const n of [[-1, 0], [1, 0], [0, -1], [0, 1]] as N[]) k.text("買一送一", [X + n[0] * ((x2 - x1) / 2 + 0.012), 0.42, Z + n[1] * ((z2 - z1) / 2 + 0.012)], n, 0.85, 0.34, "#e2402f", "#ffffff");
    for (let j = 0; j < 4; j++) { const s = 1 - j * 0.24; for (let i = 0; i < Math.round(9 * s); i++) for (const q of [-1, 1]) item(k, "box", X + (i - (Math.round(9 * s) - 1) / 2) * 0.125, H + j * 0.155, Z + q * 0.36 * s, [0, q], BOLD[(i + j * 2) % 8], "#ffffff"); for (const q of [-1, 1]) for (let i = 0; i < Math.round(5 * s); i++) item(k, "box", X + q * 0.56 * s, H + j * 0.155, Z + (i - (Math.round(5 * s) - 1) / 2) * 0.12, [q, 0], BOLD[(i * 3 + j) % 8], "#ffffff"); k.box(X, H + j * 0.155, Z, 1.06 * s, 0.15, 0.66 * s, "#e2402f"); }
    k.hang("特價", [X, 2.35, Z], [-1, 0], 0.9, 0.4, "#e2402f", "#fff3cf", C);
  }
  // Quầy trang điểm: gương, son môi, phấn
  {
    const [x1, z1, x2, z2] = p.makeup.rect, H = 0.92, X = (x1 + x2) / 2; k.slab([x1, z1, x2, z2], 0, H - 0.04, "#2f2a33", 0, 0.03); k.slab([x1, z1, x2, z2], H - 0.04, H, WHITE, 0.01, 0.012); k.text("彩妝", [x2 + 0.012, 0.55, (z1 + z2) / 2], [1, 0], 0.8, 0.3, "#2f2a33", "#ffb8d0");
    for (const z of [19.25, 20.1]) { k.tube(X - 0.1, H, z, 0.07, 0.08, 0.02, "#e5b04a", 18); k.tube(X - 0.1, H + 0.02, z, 0.01, 0.01, 0.14, "#e5b04a", 8); k.ring(X - 0.1, H + 0.3, z, 0.14, 0.014, "#e5b04a", [0, Math.PI / 2, 0]); k.add(new THREE.CircleGeometry(0.135, 24), "#cfe3ec", [X - 0.095, H + 0.3, z], [0, Math.PI / 2, 0], "glow"); }
    const reds = ["#c2183a", "#e2405f", "#f2788a", "#a8324a", "#d9534a", "#8c2340"]; for (let i = 0; i < 18; i++) { const x = X + 0.05 + (i % 3) * 0.075, z = 19.05 + Math.floor(i / 3) * 0.07; k.tube(x, H, z, 0.012, 0.012, 0.045, "#2f2a33", 8); k.tube(x, H + 0.045, z, 0.01, 0.01, 0.018, "#e5b04a", 8); k.tube(x, H + 0.063, z, 0.005, 0.009, 0.025, reds[i % 6], 8); }
    for (let i = 0; i < 6; i++) { k.tube(X + 0.06 + (i % 2) * 0.13, H, 19.72 + Math.floor(i / 2) * 0.13, 0.05, 0.05, 0.018, "#2f2a33", 16); k.tube(X + 0.06 + (i % 2) * 0.13, H + 0.018, 19.72 + Math.floor(i / 2) * 0.13, 0.04, 0.04, 0.004, ["#f5b8a8", "#f0a0a0", "#e8c2a0"][i % 3], 16); } k.box(X + 0.1, H, 20.42, 0.26, 0.016, 0.34, "#2f2a33", { r: 0.005 }); for (let i = 0; i < 12; i++) k.box(X + 0.02 + (i % 3) * 0.075, H + 0.014, 20.3 + Math.floor(i / 3) * 0.08, 0.055, 0.006, 0.06, ["#e8b7a4", "#c98d78", "#8f5a4a", "#f2d5c0", "#b0698a", "#6d4560"][i % 6]);
    k.tube(X + 0.1, H, 20.74, 0.045, 0.04, 0.1, PINK, 14); for (let i = 0; i < 6; i++) { const a = i * 1.05; k.add(new THREE.CylinderGeometry(0.005, 0.005, 0.15, 6), "#2f2a33", [X + 0.1 + Math.cos(a) * 0.022, H + 0.14, 20.74 + Math.sin(a) * 0.022], [Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14]); k.ball(X + 0.1 + Math.cos(a) * 0.034, H + 0.225, 20.74 + Math.sin(a) * 0.034, 0.014, "#c98d78", 1.4, 7); }
  }
  // Giỏ mua hàng
  { const [x1, z1, x2, z2] = p.baskets.rect, X = (x1 + x2) / 2, Z = (z1 + z2) / 2; for (let i = 0; i < 5; i++) k.box(X, 0.03 + i * 0.07, Z, 0.34 + i * 0.012, 0.2, 0.48 + i * 0.012, TEAL, { r: 0.03 }); k.box(X, 0.52, Z, 0.34, 0.02, 0.48, "#0a6668"); for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.16, 0.01, 6, 16, Math.PI), DARK, [X + s * 0.06, 0.5, Z], [0, Math.PI / 2, s * 0.5]); k.text("購物籃", [x2 + 0.03, 0.26, Z], [1, 0], 0.42, 0.18, WHITE, TEAL); }
  // Quầy thuốc và tủ thuốc
  {
    const [x1, z1, x2, z2] = p.counter.rect, H = p.counter.h, X = (x1 + x2) / 2; k.slab([x1, z1, x2, z2], 0, H - 0.05, WHITE, 0, 0.03); k.slab([x1, z1, x2, z2], H - 0.05, H, TEAL, 0.03, 0.015); for (const g of [p.gateN, p.gateS]) k.slab(g.rect, 0.25, g.h, PALE, 0, 0.02);
    k.text("藥師諮詢", [x1 - 0.012, 0.55, 21.5], [-1, 0], 1.3, 0.34, "#2f9a52", "#ffffff"); k.text("結帳", [x1 - 0.012, 0.55, 23.6], [-1, 0], 0.8, 0.34, "#e2502c", "#ffffff");
    k.hang("藥局", [X, 2.5, 21.5], [-1, 0], 1.0, 0.36, "#2f9a52", "#ffffff", C); k.hang("結帳", [X, 2.5, 23.6], [-1, 0], 1.0, 0.36, "#e2502c", "#ffffff", C);
    k.box(X + 0.08, H, 23.6, 0.34, 0.08, 0.36, DARK, { r: 0.02 }); k.box(X + 0.05, H + 0.08, 23.6, 0.04, 0.14, 0.05, DARK); k.box(X + 0.03, H + 0.18, 23.6, 0.04, 0.25, 0.36, DARK, { r: 0.012 }); k.text("$129", [X + 0.006, H + 0.305, 23.6], [-1, 0], 0.3, 0.19, "#123c5a", "#ffffff");
    for (let i = 0; i < 10; i++) { const z = 22.35 + i * 0.07; k.box(X - 0.2, H, z, 0.07, 0.1, 0.05, BOLD[i % 8]); } k.box(X - 0.05, H, 21.15, 0.22, 0.09, 0.12, "#8cc4f0", { r: 0.01 }); k.box(X - 0.05, H + 0.088, 21.15, 0.12, 0.02, 0.05, WHITE); k.text("口罩", [X - 0.163, H + 0.046, 21.15], [-1, 0], 0.11, 0.07, WHITE, "#3b78c9");
    k.tube(X, H, 20.8, 0.035, 0.038, 0.13, "#eafcff", 12); k.tube(X, H + 0.13, 20.8, 0.01, 0.026, 0.03, WHITE, 8); k.box(X - 0.02, H + 0.16, 20.8, 0.06, 0.014, 0.022, WHITE);
    const q = p.back.rect; k.slab([q[2] - 0.05, q[1], q[2], q[3]], 0, 2.0, PALE); k.slab(q, 0, 0.5, WHITE, 0, 0.02); k.slab(q, 2.0, 2.3, "#2f9a52", 0, 0.015); k.text("感冒藥．止痛藥", [q[0] - 0.012, 2.15, 21.7], [-1, 0], 1.9, 0.26, "#2f9a52", "#ffffff");
    for (let j = 0; j < 4; j++) { const y = 0.54 + j * 0.37; k.slab(q, y - 0.025, y, WHITE); for (let z = q[1] + 0.1; z < q[3] - 0.08; ) { const c = pick(BOLD), n = 3 + Math.floor(r() * 3), tall = 0.09 + r() * 0.12, bottle = r() < 0.3; for (let i = 0; i < n && z < q[3] - 0.08; i++, z += 0.092) { if (bottle) { k.tube(q[0] + 0.12, y, z, 0.034, 0.034, 0.1, i % 2 ? "#a8632c" : "#ffffff", 10); k.tube(q[0] + 0.12, y + 0.1, z, 0.03, 0.03, 0.03, WHITE, 10); } else { k.box(q[0] + 0.12, y, z, 0.08, tall, 0.08, WHITE); k.box(q[0] + 0.078, y + tall * 0.45, z, 0.004, tall * 0.4, 0.08, c); } } z += 0.04; } }
    k.box(15.8, 2.45, 23.6, 0.05, 0.62, 0.2, "#35c26a", { bin: "glow" }); k.box(15.8, 2.66, 23.6, 0.05, 0.2, 0.62, "#35c26a", { bin: "glow" });
  }
  k.label("ad", [15.83, 1.9, 19.4], [-1, 0], 1.3, 1.6, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#ffd9e4"); g.addColorStop(1, "#9fe0dc"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.beginPath(); c.roundRect(w * 0.34, h * 0.46, w * 0.32, h * 0.42, w * 0.05); c.fill(); c.fillStyle = "#f07aa5"; c.fillRect(w * 0.42, h * 0.38, w * 0.16, h * 0.08); c.fillRect(w * 0.34, h * 0.6, w * 0.32, h * 0.13); c.fillStyle = "#0e8a8c"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${w * 0.17}px ${FONT}`; c.fillText("水水嫩嫩", w / 2, h * 0.2); c.fillStyle = "#fff"; c.font = `900 ${w * 0.1}px ${FONT}`; c.fillText("面膜", w / 2, h * 0.667); });
  k.hang("營業中", [6.45, 2.1, 25.6], [-1, 0], 0.7, 0.28, "#fff6df", "#c0301c", 2.65);
  return { base: k.finish(1024), see };
}
