// Nội thất cửa hàng hộp mù: kệ hộp, bàn trưng bày, máy trứng đồ chơi, mô hình khổng lồ.
// Các nhân vật đồ chơi ở đây đều tự nghĩ ra, không phải nhân vật của hãng nào.
import * as THREE from "three";
import { rooms } from "../../data/interiors";
import { buildings } from "../../data/mapLayout";
import { FONT, seeded } from "../world/paint";
import { Kit, type Interior } from "./kit";

export type Kind = "bear" | "cat" | "bunny" | "sprout" | "boba";
export const KINDS: Kind[] = ["bear", "cat", "bunny", "sprout", "boba"];
export const COATS = ["#f6b8c8", "#9ed8cf", "#ffd76b", "#b9a4ea", "#f7f1e6", "#8cc4f0", "#f5a26a"];

// Một bé đồ chơi cao khoảng 1.75 × s mét, mặt quay theo hướng face (radian)
export function toy(k: Kit, x: number, y: number, z: number, s: number, kind: Kind, coat: string, shirt: string, face: number, seg = 10) {
  const tiny = s < 0.25, limb = tiny ? 6 : seg; // bé xíu trên kệ thì làm đơn giản
  const fx = Math.sin(face), fz = Math.cos(face), at = (r: number, f: number): [number, number] => [x + (fz * r + fx * f) * s, z + (-fx * r + fz * f) * s];
  const ball = (r: number, h: number, f: number, size: number, c: string, flat = 1, g = seg) => { const [a, b] = at(r, f); k.ball(a, y + h * s, b, size * s, c, flat, g); };
  for (const q of [-1, 1]) { ball(q * 0.17, 0.09, 0.05, 0.14, coat, 0.7, limb); ball(q * 0.36, 0.5, 0.06, 0.11, coat, 1, limb); }
  ball(0, 0.42, 0, 0.33, shirt, 1.08); ball(0, 1.12, 0, 0.5, coat, 0.92, seg + 2); ball(0, 0.98, 0.34, 0.17, "#fffaf2", 0.75, limb);
  for (const q of [-1, 1]) { ball(q * 0.2, 1.12, 0.43, 0.062, "#2a1c1c", 1.25, tiny ? 5 : 8); if (!tiny) ball(q * 0.215, 1.15, 0.485, 0.02, "#ffffff", 1, 6); if (!tiny) ball(q * 0.33, 0.99, 0.35, 0.06, "#ff9aa8", 0.6, 7); }
  ball(0, 1.03, 0.505, 0.035, "#6b3a34", 0.7, 5);
  if (kind === "bear") for (const q of [-1, 1]) ball(q * 0.34, 1.5, 0, 0.16, coat, 1, limb);
  if (kind === "cat") for (const q of [-1, 1]) { const [a, b] = at(q * 0.3, 0); k.add(new THREE.ConeGeometry(0.17 * s, 0.32 * s, 5), coat, [a, y + 1.58 * s, b], [0, face, -q * 0.3]); }
  if (kind === "bunny") for (const q of [-1, 1]) { const [a, b] = at(q * 0.2, 0); k.add(new THREE.SphereGeometry(0.13 * s, seg, 6).scale(1, 2.6, 0.6), coat, [a, y + 1.82 * s, b], [0, face, -q * 0.16]); }
  if (kind === "sprout") { k.tube(x, y + 1.55 * s, z, 0.022 * s, 0.03 * s, 0.2 * s, "#4f9a4a", 6); for (const q of [-1, 1]) { const [a, b] = at(q * 0.13, 0); k.add(new THREE.SphereGeometry(0.15 * s, seg, 6).scale(1, 0.3, 0.6), "#6fc25f", [a, y + 1.77 * s, b], [0, face, q * 0.4]); } }
  if (kind === "boba") { k.tube(x, y + 1.5 * s, z, 0.3 * s, 0.22 * s, 0.42 * s, "#f3dcc0", 14); k.tube(x, y + 1.5 * s, z, 0.25 * s, 0.225 * s, 0.1 * s, "#3a1a10", 14); k.tube(x, y + 1.92 * s, z, 0.32 * s, 0.32 * s, 0.03 * s, "#ffffff", 14); k.tube(x + 0.06 * s, y + 1.9 * s, z, 0.035 * s, 0.035 * s, 0.34 * s, "#e2402f", 7); }
}

export function buildPopmart(): Interior {
  const k = new Kit(), { ceiling: C, pieces: p } = rooms.popmart, b = buildings.find((x) => x.id === "popmart")!, r = seeded(57);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(r() * list.length)];
  const RED = "#e0393e", YELLOW = "#ffd24a", WHITE = "#fdf9f2", WOOD = "#d9a871";
  const SERIES = [["#e0393e", "#ffe3c2"], ["#3f8fd6", "#fff1b8"], ["#f29ab5", "#fffaf0"], ["#3fae8f", "#ffe08a"], ["#8f74d8", "#ffd6e6"], ["#f2a12e", "#fff6e0"]] as const;

  k.shell(b, C, ["#cdbfae", "#f1e7d8"], 0.8, "#fbeadf", RED, WHITE);
  for (let x = -16.8; x < -7; x += 2.4) for (const z of [7.4, 10.4, 13.4]) { if (x - z > -16.9) continue; k.ring(x, C - 0.06, z, 0.42, 0.035, YELLOW); k.tube(x, C - 0.05, z, 0.4, 0.4, 0.03, "#fff3d6", 24, "glow"); }

  // Hộp mù: hộp giấy có ô cửa sổ và hình bé đồ chơi
  const blind = (x: number, y: number, z: number, n: [number, number], series: number, s = 1) => {
    const [c, w] = SERIES[series % SERIES.length], W = 0.1 * s, H = 0.15 * s, t = n[0] ? [0.008, W * 0.78] : [W * 0.78, 0.008];
    k.box(x, y, z, n[0] ? 0.08 * s : W, H, n[0] ? W : 0.08 * s, c); const o = 0.04 * s;
    k.box(x + n[0] * o, y + H * 0.14, z + n[1] * o, t[0], H * 0.5, t[1], w); k.ball(x + n[0] * o, y + H * 0.4, z + n[1] * o, 0.024 * s, COATS[series % COATS.length], 1, 6);
  };

  // Kệ hộp mù bên trái
  {
    const [x1, z1, x2, z2] = p.shelfW.rect, H = p.shelfW.h;
    k.slab([x1, z1, x1 + 0.05, z2], 0, H, WHITE); k.slab([x1, z1, x2, z2], 0, 0.3, RED); k.slab([x1, z1, x2, z2], H, H + 0.34, RED, 0, 0.02);
    k.text("盲盒", [x2 + 0.012, H + 0.17, (z1 + z2) / 2], [1, 0], 1.3, 0.3, RED, "#fff3cf");
    for (let z = z1; z <= z2 + 0.01; z += (z2 - z1) / 5) k.box((x1 + x2) / 2, 0.3, Math.min(z2 - 0.02, Math.max(z1 + 0.02, z)), x2 - x1, H - 0.3, 0.04, WOOD);
    for (let j = 0; j < 4; j++) { const y = 0.32 + j * 0.42; k.slab([x1, z1, x2, z2], y - 0.03, y, WOOD); k.slab([x1 + 0.06, z1, x1 + 0.07, z2], y + 0.38, y + 0.4, "#fff2cc", 0, 0, "glow"); for (let q = 0; q < 5; q++) { const a = z1 + (q * (z2 - z1)) / 5, set = q + j * 2; for (let i = 0; i < 11; i++) for (let h = 0; h < 2; h++) { if (h && i % 4 === 3) continue; blind(x2 - 0.09, y + h * 0.152, a + 0.17 + i * 0.154, [1, 0], set); } } }
  }
  // Kệ mô hình phía trong
  {
    const [x1, z1, x2, z2] = p.shelfS.rect, H = p.shelfS.h, n = 5, w = (x2 - x1) / n;
    k.slab([x1, z2 - 0.05, x2, z2], 0, H, "#3a2f4f"); k.slab([x1, z1, x2, z2], 0, 0.3, WOOD); k.slab([x1, z1, x2, z2], H, H + 0.34, YELLOW, 0, 0.02);
    k.text("公仔．模型", [(x1 + x2) / 2, H + 0.17, z1 - 0.012], [0, -1], 1.9, 0.3, YELLOW, "#7a1f1f");
    for (let i = 0; i <= n; i++) k.box(Math.min(x2 - 0.02, Math.max(x1 + 0.02, x1 + i * w)), 0.3, (z1 + z2) / 2, 0.04, H - 0.3, z2 - z1, WOOD);
    for (let j = 0; j < 3; j++) { const y = 0.32 + j * 0.56; k.slab([x1, z1, x2, z2], y - 0.03, y, WOOD); k.slab([x1, z1 + 0.04, x2, z1 + 0.06], y + 0.5, y + 0.52, "#fff2cc", 0, 0, "glow"); for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) toy(k, x1 + i * w + w * (0.2 + q * 0.3), y, (z1 + z2) / 2, 0.19 + (j === 0 ? 0.03 : 0), KINDS[(i + j + q) % 5], COATS[(i * 2 + q + j) % 7], pick(["#e0393e", "#3f8fd6", "#3fae8f", "#ffd24a", "#ffffff"]), Math.PI, 8); }
  }
  // Hai bàn hộp mù giữa quán
  for (const [id, sign, set] of [["islandA", "新品上市", 0], ["islandB", "限量版", 3]] as const) {
    const [x1, z1, x2, z2] = p[id].rect, H = p[id].h, X = (x1 + x2) / 2, Z = (z1 + z2) / 2;
    k.slab([x1, z1, x2, z2], 0.08, H - 0.05, WHITE, -0.06, 0.04); k.slab([x1, z1, x2, z2], H - 0.05, H, set ? YELLOW : RED, 0, 0.02);
    for (const s of [-1, 1]) for (let i = 0; i < Math.floor((z2 - z1 - 0.3) / 0.13); i++) for (let h = 0; h < 2; h++) blind(X + s * (0.4 - h * 0.12), H + h * 0.13, z1 + 0.2 + i * 0.13, [s, 0], set + (i >> 2), 1.1);
    k.box(X, H, Z, 0.3, 0.3, z2 - z1 - 0.3, WHITE, { r: 0.02 }); for (let i = 0; i < 4; i++) toy(k, X, H + 0.3, z1 + 0.42 + (i * (z2 - z1 - 0.84)) / 3, 0.17, KINDS[(i + set) % 5], COATS[(i * 2 + set) % 7], pick(["#e0393e", "#3f8fd6", "#3fae8f"]), i % 2 ? Math.PI / 2 : -Math.PI / 2, 8);
    for (const s of [-1, 1]) k.text(sign, [X, H - 0.42, s > 0 ? z2 - 0.05 : z1 + 0.05], [0, s], 0.85, 0.28, set ? YELLOW : RED, set ? "#7a1f1f" : "#fff3cf");
  }
  // Tủ kính nhìn ra phố
  {
    const [x1, z1, x2, z2] = p.window.rect, H = p.window.h; k.slab([x1, z1, x2, z2], 0, H, WHITE, 0, 0.03);
    for (let i = 0; i < 5; i++) { const z = z1 + 0.3 + i * 0.55; k.tube((x1 + x2) / 2, H, z, 0.17, 0.19, 0.08 + (i % 2) * 0.14, [RED, YELLOW][i % 2], 20); toy(k, (x1 + x2) / 2, H + 0.08 + (i % 2) * 0.14, z, 0.3, KINDS[i], COATS[(i * 3) % 7], pick(["#e0393e", "#3f8fd6", "#3fae8f"]), i % 2 ? Math.PI / 2 : -Math.PI / 2, 10); }
  }
  // Máy trứng đồ chơi
  {
    const [x1, z1, x2, z2] = p.gacha.rect, H = p.gacha.h, n = 7, w = (x2 - x1) / n, Z = (z1 + z2) / 2, colors = ["#e0393e", "#f2a12e", "#3fae8f", "#3f8fd6", "#8f74d8", "#f07aa5", "#ffd24a"];
    for (let i = 0; i < n; i++) {
      const x = x1 + (i + 0.5) * w, c = colors[i]; k.box(x, 0, Z, w - 0.03, 0.78, z2 - z1, c, { r: 0.03 }); k.box(x, H - 0.1, Z, w - 0.03, 0.1, z2 - z1, c, { r: 0.03 }); k.box(x, 0.78, z1 + 0.05, w - 0.05, H - 0.88, 0.08, c);
      for (let q = 0; q < 16; q++) k.ball(x - 0.16 + (q % 4) * 0.107, 0.84 + Math.floor(q / 4) * 0.095, Z + 0.05 + (q % 3) * 0.06, 0.05, pick(["#ffffff", "#ffd24a", "#8cc4f0", "#f6b8c8", "#9ed8cf"]), 1, 7);
      k.box(x, 0.78, z2 - 0.02, w - 0.06, H - 0.88, 0.01, "#eaf6ff", { bin: "glass" }); k.box(x, 0.48, z2 + 0.005, 0.3, 0.24, 0.02, WHITE); k.add(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), "#d9dce3", [x, 0.6, z2 + 0.035], [Math.PI / 2, 0, 0]); k.box(x, 0.585, z2 + 0.065, 0.025, 0.1, 0.02, "#6b6f7a"); k.box(x, 0.16, z2 - 0.005, 0.26, 0.2, 0.03, "#33303a");
    }
    k.hang("扭蛋機", [(x1 + x2) / 2, 2.45, z2 + 0.15], [0, 1], 1.35, 0.36, "#3f8fd6", "#ffffff", C);
  }
  // Quầy tính tiền
  {
    const [x1, z1, x2, z2] = p.counter.rect, H = p.counter.h, Z = (z1 + z2) / 2;
    k.slab([x1, z1, x2, z2], 0, H - 0.05, RED, 0, 0.04); k.slab([x1, z1, x2, z2], H - 0.05, H, WHITE, 0.04, 0.02); k.slab(p.gate.rect, 0.25, p.gate.h, WOOD, 0, 0.02);
    for (let x = x1 + 0.15; x < x2; x += 0.2) k.ball(x, H - 0.13, z1 - 0.01, 0.028, "#fff0b8", 1, 7, "glow");
    k.hang("收銀台", [-8.4, 2.45, z1 + 0.1], [0, -1], 1.35, 0.36, RED, "#fff3cf", C);
    k.box(-8.6, H, Z + 0.08, 0.36, 0.08, 0.34, "#3b3d47", { r: 0.02 }); k.box(-8.6, H + 0.08, Z + 0.12, 0.05, 0.14, 0.04, "#3b3d47"); k.box(-8.6, H + 0.18, Z + 0.1, 0.36, 0.25, 0.04, "#26242c", { r: 0.012 });
    k.label("till", [-8.6, H + 0.305, Z + 0.075], [0, -1], 0.32, 0.2, (c, w, h) => { c.fillStyle = "#e0393e"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = `900 ${h * 0.44}px Arial,${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$380", w / 2, h * 0.54); });
    for (let i = 0; i < 3; i++) { const x = -7.7 + i * 0.36, s = 1 - i * 0.14; k.box(x, H, Z, 0.27 * s, 0.34 * s, 0.13, [RED, YELLOW, "#9ed8cf"][i]); for (const q of [-1, 1]) k.add(new THREE.TorusGeometry(0.055 * s, 0.007, 6, 14, Math.PI), "#fffaf0", [x, H + 0.34 * s, Z + q * 0.05]); k.ball(x, H + 0.17 * s, Z - 0.066, 0.06 * s, WHITE, 1, 10); }
    k.text("購物袋", [-7.34, H - 0.32, z1 - 0.012], [0, -1], 0.7, 0.24, "#fff3cf", "#b3261a");
    const q = p.back.rect; k.slab(q, 0, p.back.h, WOOD); k.box(-7.7, 1.35, 16.83, 2.6, 1.3, 0.04, "#3a2f4f");
    k.label("mural", [-7.7, 2.0, 16.8], [0, -1], 2.5, 1.2, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#ffb3c7"); g.addColorStop(0.5, "#ffd98a"); g.addColorStop(1, "#9ee0d4"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(255,255,255,.7)"; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc((i * 97) % w, (i * 61) % h, 3 + (i % 5) * 3, 0, 7); c.fill(); } c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.font = `900 ${h * 0.34}px ${FONT}`; c.strokeStyle = "#fff"; c.lineWidth = h * 0.08; c.strokeText("猜猜看是誰？", w / 2, h / 2, w * 0.92); c.fillStyle = "#e0393e"; c.fillText("猜猜看是誰？", w / 2, h / 2, w * 0.92); });
    for (let i = 0; i < 5; i++) toy(k, -8.8 + i * 0.5, p.back.h, 16.64, 0.16, KINDS[i], COATS[i], "#ffffff", Math.PI, 8);
  }
  // Mô hình khổng lồ: bé mèo đội ly trà sữa
  const big = new Kit();
  {
    const [x1, z1, x2, z2] = p.statue.rect, X = (x1 + x2) / 2, Z = (z1 + z2) / 2;
    k.tube(X, 0.01, Z, 0.9, 0.92, 0.3, RED, 40); k.tube(X, 0.31, Z, 0.8, 0.8, 0.08, WHITE, 40); for (let i = 0; i < 26; i++) { const a = (i * Math.PI) / 13; k.ball(X + Math.cos(a) * 0.91, 0.17, Z + Math.sin(a) * 0.91, 0.035, "#fff0b8", 1, 7, "glow"); }
    toy(big, X, 0.39, Z, 0.98, "boba", "#ffd76b", "#3fb6a4", (3 * Math.PI) / 4, 22); // mặt quay ra cửa
    for (const q of [-1, 1]) big.add(new THREE.ConeGeometry(0.15, 0.3, 6), "#ffd76b", [X + q * 0.3 * Math.cos((3 * Math.PI) / 4) * 1.1, 0.39 + 1.5, Z - q * 0.3 * Math.sin((3 * Math.PI) / 4) * 1.1], [0, (3 * Math.PI) / 4, -q * 0.42]);
  }
  const g = 0.12;
  return { base: k.finish(1024), see: [{ rect: [p.statue.rect[0] + g, p.statue.rect[1] + g, p.statue.rect[2] - g, p.statue.rect[3] - g], built: big.finish(64) }] };
}
