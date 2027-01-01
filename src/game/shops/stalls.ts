// Ba gian hàng rong: gà rán khổng lồ, trái cây và kẹo hồ lô, máy gắp thú.
import * as THREE from "three";
import { stalls, type P } from "../../data/mapLayout";
import { FONT, seeded } from "../world/paint";
import { Kit, type Built } from "./kit";
import { COATS, KINDS, toy } from "./popmart";

// Đặt đồ theo hướng quầy: u sang phải (nhìn từ phía khách), o ra phía khách
class Cart {
  k = new Kit(); cx: number; cz: number; n: P; W: number; D: number;
  constructor(id: string) {
    const s = stalls.find((x) => x.id === id)!, [x1, z1, x2, z2] = s.rect;
    this.n = s.face; this.cx = (x1 + x2) / 2; this.cz = (z1 + z2) / 2;
    [this.W, this.D] = this.n[0] ? [z2 - z1, x2 - x1] : [x2 - x1, z2 - z1];
  }
  at(u: number, o: number): [number, number] { return [this.cx + this.n[1] * u + this.n[0] * o, this.cz - this.n[0] * u + this.n[1] * o]; }
  get turn() { return Math.atan2(this.n[0], this.n[1]); }
  box(u: number, y: number, o: number, w: number, h: number, d: number, c: string, q: Parameters<Kit["box"]>[7] = {}) { const [x, z] = this.at(u, o); this.k.box(x, y, z, this.n[0] ? d : w, h, this.n[0] ? w : d, c, q); }
  tube(u: number, y: number, o: number, a: number, b: number, h: number, c: string, seg = 16) { const [x, z] = this.at(u, o); this.k.tube(x, y, z, a, b, h, c, seg); }
  ball(u: number, y: number, o: number, r: number, c: string, flat = 1, seg = 12, bin?: "glow") { const [x, z] = this.at(u, o); this.k.ball(x, y, z, r, c, flat, seg, bin); }
  mesh(g: THREE.BufferGeometry, c: string, u: number, y: number, o: number, turn: [number, number, number] = [0, 0, 0]) { const [x, z] = this.at(u, o); this.k.add(g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn))), c, [x, y, z], [0, this.turn, 0]); }
  text(t: string, u: number, y: number, o: number, w: number, h: number, bg: string, fg: string, tilt = 0) { const [x, z] = this.at(u, o); this.k.text(t, [x, y, z], this.n, w, h, bg, fg, tilt); }
  // Cột, mái sọc, bảng tên, dây bóng đèn
  roof(name: string, stripes: [string, string], bg: string, fg: string) {
    const { W, D } = this, n = Math.round(W / 0.3), w = W / n;
    for (const u of [-W / 2 + 0.05, W / 2 - 0.05]) for (const o of [-D / 2 + 0.05, D / 2 - 0.05]) this.box(u, 0, o, 0.06, 2.45, 0.06, "#d8d4dc");
    for (let i = 0; i < n; i++) { const u = -W / 2 + (i + 0.5) * w, c = stripes[i % 2]; this.mesh(new THREE.BoxGeometry(w, 0.03, D + 0.75), c, u, 2.55, 0.25, [0.12, 0, 0]); this.box(u, 2.24, D / 2 + 0.62, w, 0.22, 0.02, c); }
    this.box(0, 2.66, D / 2 + 0.2, Math.min(W, 3) - 0.1, 0.56, 0.1, bg, { r: 0.02 }); this.text(name, 0, 2.94, D / 2 + 0.256, Math.min(W, 3) - 0.14, 0.52, bg, fg);
    for (let i = 0; i <= 14; i++) { const t = i / 14; this.ball((t - 0.5) * (W + 0.1), 2.2 - Math.sin(((t * 3) % 1) * Math.PI) * 0.1, D / 2 + 0.66, 0.035, "#ffe3a0", 1.2, 8, "glow"); }
  }
}

function chicken(): Built {
  const c = new Cart("chicken"), r = seeded(5), F = c.D / 2, H = 0.95, STEEL = "#c9cdd5", GOLD = ["#d98a2e", "#c9761f", "#e39a3c"];
  c.roof("豪大大雞排", ["#d8321f", "#fff3d6"], "#d8321f", "#ffe48a");
  c.box(0, 0, F - 0.36, c.W - 0.1, H - 0.04, 0.68, "#f2b134", { r: 0.02 }); c.box(0, H - 0.04, F - 0.36, c.W, 0.04, 0.74, STEEL); c.text("酥脆多汁！", 0, 0.5, F - 0.012, 1.9, 0.5, "#f2b134", "#a3160f");
  // Miếng gà rán to hơn mặt người
  const cutlet = (u: number, y: number, o: number, s: number, lean = 0) => { for (let i = 0; i < 9; i++) { const a = i * 0.7, q = i ? 0.075 * s : 0; c.mesh(new THREE.SphereGeometry(0.075 * s, 9, 6).scale(1 + r() * 0.3, 0.32, 1 + r() * 0.3), GOLD[i % 3], u + Math.cos(a) * q * 1.25, y + 0.015 + Math.sin(lean) * Math.sin(a) * q, o + Math.sin(a) * q, [lean, i, 0]); } };
  c.box(-0.75, H, F - 0.34, 1.15, 0.03, 0.56, "#8f949e"); for (let i = 0; i < 6; i++) cutlet(-1.1 + (i % 3) * 0.34, H + 0.03 + (i > 2 ? 0.02 : 0), F - 0.47 + Math.floor(i / 3) * 0.25, 1.15);
  c.box(-0.75, H + 0.5, F - 0.34, 1.2, 0.03, 0.6, STEEL); for (const u of [-1.33, -0.17]) c.box(u, H, F - 0.34, 0.02, 0.5, 0.6, STEEL); c.box(-0.75, H + 0.48, F - 0.34, 0.9, 0.02, 0.1, "#ffc46a", { bin: "glow" }); c.box(-0.75, H + 0.03, F - 0.04, 1.15, 0.3, 0.008, "#eaf6ff", { bin: "glass" });
  // Túi giấy đựng gà
  for (let i = 0; i < 3; i++) { const u = 0.12 + i * 0.27; c.box(u, H, F - 0.22, 0.22, 0.24, 0.07, "#fff6e0"); c.text("雞排", u, H + 0.11, F - 0.183, 0.17, 0.11, "#fff6e0", "#d8321f"); for (let j = 0; j < 4; j++) c.mesh(new THREE.SphereGeometry(0.07, 9, 6).scale(1, 1.15, 0.35), GOLD[(i + j) % 3], u + (j - 1.5) * 0.045, H + 0.27 + (j % 2) * 0.05, F - 0.22); }
  // Chảo dầu, gia vị, tương ớt
  c.box(1.1, H, F - 0.38, 0.62, 0.16, 0.54, "#aeb3bd", { r: 0.02 }); c.box(1.1, H + 0.15, F - 0.38, 0.54, 0.015, 0.46, "#e0a12e"); for (let i = 0; i < 22; i++) c.ball(0.88 + r() * 0.44, H + 0.17, F - 0.56 + r() * 0.36, 0.012 + r() * 0.01, "#fff0b8", 0.6, 6); cutlet(1.1, H + 0.155, F - 0.4, 1);
  for (const [i, [q, t]] of ([["#c9281c", "辣粉"], ["#f4f4f0", "胡椒"], ["#3f8f3a", "海苔"]] as const).entries()) { const u = 0.1 + i * 0.15; c.tube(u, H, F - 0.56, 0.045, 0.045, 0.13, q, 12); c.tube(u, H + 0.13, F - 0.56, 0.047, 0.047, 0.025, "#8f949e", 12); c.text(t, u, H + 0.07, F - 0.512, 0.08, 0.06, "#fff6df", "#7a1f1f"); }
  const menu: [string, number][] = [["原味雞排", 80], ["辣味雞排", 80], ["鹽酥雞", 60], ["甜不辣", 40]]; const [mx, mz] = c.at(0, -F + 0.07);
  c.box(0, 0, -F + 0.04, c.W, 2.3, 0.04, "#a3241a"); c.k.label("menu", [mx, 1.72, mz], c.n, 2.5, 0.95, (g, w, h) => { g.fillStyle = "#3a120c"; g.fillRect(0, 0, w, h); g.textBaseline = "middle"; menu.forEach(([t, n], i) => { const x = (i % 2) * w * 0.5, y = h * (0.28 + Math.floor(i / 2) * 0.42); g.textAlign = "left"; g.fillStyle = "#fff3da"; g.font = `900 ${h * 0.175}px ${FONT}`; g.fillText(t, x + w * 0.035, y, w * 0.28); g.textAlign = "right"; g.fillStyle = "#ffcf5e"; g.fillText(`${n}元`, x + w * 0.475, y, w * 0.14); }); });
  return c.k.finish(1024);
}

function tanghulu(): Built {
  const c = new Cart("tanghulu"), F = c.D / 2, H = 0.92, WOOD = "#a9693a";
  c.roof("水果．糖葫蘆", ["#3f9a52", "#fff8e2"], "#c22a1f", "#fff3cf");
  c.box(0, 0.12, F - 0.42, c.W - 0.1, H - 0.18, 0.78, WOOD, { r: 0.02 }); c.box(0, H - 0.06, F - 0.42, c.W, 0.06, 0.84, "#8a5230"); for (const u of [-1.1, 1.1]) { c.mesh(new THREE.TorusGeometry(0.27, 0.03, 8, 24), "#3a2a22", u, 0.3, F + 0.02); for (let i = 0; i < 4; i++) c.mesh(new THREE.BoxGeometry(0.5, 0.025, 0.02), "#7a4a2a", u, 0.3, F + 0.02, [0, 0, (i * Math.PI) / 4]); }
  c.text("新鮮現切", 0, 0.52, F - 0.018, 1.2, 0.34, "#fff3cf", "#3f7d3a");
  // Kẹo hồ lô cắm trên cột rơm
  const stick = (u: number, y: number, o: number, tx: number, tz: number, color: string, mixed = false) => { const g = (h: number): [number, number, number] => [u + Math.sin(tz) * h, y + Math.cos(tz) * Math.cos(tx) * h, o + Math.sin(tx) * h]; c.mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.42, 5).translate(0, 0.21, 0), "#e6cf9c", u, y, o, [tx, 0, -tz]); for (let i = 0; i < 5; i++) { const [a, b, d] = g(0.13 + i * 0.062); const f = mixed ? ["#d3202b", "#7cbf4b", "#f2a12e", "#d3202b", "#6b3fa0"][i] : color; c.ball(a, b, d, 0.033, f, 1, 10); c.ball(a - 0.009, b + 0.013, d + 0.024, 0.009, "#ffffff", 1, 5); } };
  for (const u of [-1.05, 1.05]) { c.tube(u, H, F - 0.45, 0.02, 0.02, 0.45, WOOD, 8); c.tube(u, H + 0.4, F - 0.45, 0.13, 0.13, 0.42, "#dcb765", 18); for (let y = 0; y < 4; y++) c.k.ring(...([c.at(u, F - 0.45)[0], H + 0.45 + y * 0.11, c.at(u, F - 0.45)[1]] as const), 0.131, 0.006, "#b8903f"); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, up = i % 2; stick(u + Math.cos(a) * 0.1, H + 0.5 + up * 0.18, F - 0.45 + Math.sin(a) * 0.1, Math.sin(a) * 0.75, Math.cos(a) * 0.75, "#d3202b", i % 3 === 0); } }
  // Khay kẹo nằm
  c.box(0, H, F - 0.66, 1.25, 0.05, 0.28, "#fff8e2", { r: 0.01 }); for (let i = 0; i < 7; i++) { const u = -0.5 + i * 0.165; for (let j = 0; j < 4; j++) { c.ball(u, H + 0.075, F - 0.76 + j * 0.06, 0.031, ["#d3202b", "#6b3fa0", "#e8452c", "#f2a12e"][i % 4], 1, 10); c.ball(u - 0.009, H + 0.1, F - 0.752 + j * 0.06, 0.008, "#ffffff", 1, 5); } c.mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.16, 5), "#e6cf9c", u, H + 0.07, F - 0.49, [Math.PI / 2, 0, 0]); }
  // Rổ trái cây
  const fruit: [string, string, number, number][] = [["草莓", "#e0303a", 0.028, 24], ["葡萄", "#6b3fa0", 0.025, 30], ["芒果", "#f2a12e", 0.055, 9], ["芭樂", "#8fc45a", 0.058, 8]];
  fruit.forEach(([t, color, s, n], i) => { const u = -0.57 + i * 0.38; c.tube(u, H, F - 0.25, 0.165, 0.13, 0.07, "#c9985a", 20); for (let j = 0; j < n; j++) { const q = (0.135 * Math.sqrt(j)) / Math.sqrt(n), a = j * 2.4; c.ball(u + Math.cos(a) * q, H + 0.085 + (1 - q / 0.135) * 0.05, F - 0.25 + Math.sin(a) * q, s, color, i === 2 ? 0.8 : 1, 8); if (i === 0) c.ball(u + Math.cos(a) * q, H + 0.085 + (1 - q / 0.135) * 0.05 + s * 0.85, F - 0.25 + Math.sin(a) * q, s * 0.45, "#4f9a4a", 0.5, 5); } c.text(t, u, H - 0.11, F + 0.006, 0.28, 0.14, "#fff8e2", "#a3241a"); });
  // Dưa hấu cắt miếng và ly trái cây ở quầy sau
  c.box(0, 0, -F + 0.22, c.W - 0.2, 1.05, 0.36, WOOD, { r: 0.02 }); for (let i = 0; i < 3; i++) c.ball(-0.9 + i * 0.36, 1.2, -F + 0.22, 0.16, i % 2 ? "#2f7d3a" : "#3f9a4a", 0.95, 16); for (let i = 0; i < 4; i++) { const u = 0.3 + i * 0.22; c.tube(u, 1.05, -F + 0.24, 0.055, 0.042, 0.15, "#eaf6ff", 14); for (let j = 0; j < 7; j++) c.box(u + Math.cos(j * 2.4) * 0.024, 1.14 + (j % 3) * 0.022, -F + 0.24 + Math.sin(j * 2.4) * 0.024, 0.032, 0.03, 0.032, ["#e8452c", "#f2a12e", "#8fc45a"][(i + j) % 3]); }
  c.box(0, 1.05, -F + 0.04, c.W, 1.3, 0.04, "#e9f2dc"); c.text("水果切盤．果汁", 0, 1.75, -F + 0.066, 2.1, 0.46, "#3f9a52", "#ffffff");
  return c.k.finish(1024);
}

function claw(): Built {
  const c = new Cart("claw"), r = seeded(77), F = c.D / 2, n = 4, w = (c.W - 0.16) / n, colors = ["#f0468c", "#3f8fd6", "#f2b134", "#3fb68f"];
  c.roof("夾娃娃機", ["#6a3fb0", "#ffd0e6"], "#2a1550", "#ff9be0");
  for (let i = 0; i < n; i++) {
    const u = -c.W / 2 + 0.08 + (i + 0.5) * w, o = F - 0.46, W = w - 0.06, k = colors[i];
    c.box(u, 0, o, W, 0.82, 0.84, k, { r: 0.03 }); c.box(u, 1.72, o, W, 0.3, 0.84, k, { r: 0.03 }); for (const a of [-1, 1]) for (const d of [-1, 1]) c.box(u + a * (W / 2 - 0.02), 0.8, o + d * 0.4, 0.04, 0.94, 0.04, "#f4f1f8"); c.box(u, 0.82, o - 0.4, W - 0.06, 0.9, 0.02, "#ffe6f4"); c.box(u, 1.69, o, W - 0.14, 0.025, 0.6, "#ffffff", { bin: "glow" });
    for (const q of [[0, 0.415, W - 0.08, 0.008], [-W / 2 + 0.015, 0, 0.008, 0.76], [W / 2 - 0.015, 0, 0.008, 0.76]]) c.box(u + q[0], 0.83, o + q[1], q[2], 0.88, q[3], "#dff2ff", { bin: "glass" });
    // Thú bông bên trong
    for (let j = 0; j < 7; j++) { const [x, z] = c.at(u + (-0.25 + (j % 3) * 0.25) * 0.95 + (j > 2 ? 0.07 : 0), o + (j < 3 ? 0.18 : j < 6 ? -0.06 : -0.25)); toy(c.k, x, 0.82 + (j === 6 ? 0.12 : 0), z, 0.17, KINDS[(i + j) % 5], COATS[(i * 2 + j) % 7], "#ffffff", c.turn + (r() - 0.5) * 1.2, 8); }
    // Tay gắp
    c.box(u, 1.62, o, W - 0.12, 0.03, 0.03, "#9aa0ab"); const g = (r() - 0.5) * 0.3; c.tube(u + g, 1.4, o + 0.05, 0.008, 0.008, 0.24, "#9aa0ab", 6); c.tube(u + g, 1.34, o + 0.05, 0.05, 0.04, 0.07, "#c9cdd5", 14); for (let a = 0; a < 3; a++) { const t = (a * Math.PI * 2) / 3; c.mesh(new THREE.TorusGeometry(0.07, 0.008, 6, 10, Math.PI * 0.75), "#c9cdd5", u + g + Math.cos(t) * 0.035, 1.29, o + 0.05 + Math.sin(t) * 0.035, [0, -t, -1.2]); }
    // Bàn điều khiển
    c.box(u, 0.8, o + 0.47, W, 0.05, 0.16, "#2f2a3a", { r: 0.012 }); c.tube(u - 0.17, 0.85, o + 0.47, 0.01, 0.01, 0.09, "#c9cdd5", 7); c.ball(u - 0.17, 0.95, o + 0.47, 0.027, "#e2402f", 1, 10); c.tube(u + 0.06, 0.85, o + 0.47, 0.032, 0.032, 0.018, "#ffd24a", 14); c.box(u + 0.25, 0.85, o + 0.47, 0.07, 0.05, 0.05, "#c9cdd5"); c.box(u + 0.25, 0.9, o + 0.47, 0.035, 0.004, 0.008, "#22202a");
    c.box(u - 0.14, 0.18, o + 0.425, 0.34, 0.3, 0.02, "#22202a"); c.box(u - 0.14, 0.2, o + 0.437, 0.3, 0.26, 0.01, "#4a4458"); c.text("10元", u + 0.22, 0.34, o + 0.426, 0.26, 0.17, "#fff6df", "#a3160f"); c.text(["大獎", "保夾", "好運", "加油"][i], u, 1.87, o + 0.426, W - 0.16, 0.22, k, "#ffffff");
  }
  c.box(0, 0, -F + 0.3, c.W, 2.3, 0.5, "#3a2468"); return c.k.finish(1024);
}

export const builders = { chicken, tanghulu, claw };
