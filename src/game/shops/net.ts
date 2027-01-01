// Nội thất shop quần áo: giá treo, bàn đồ gấp, kệ giày, gương, phòng thử đồ, ma-nơ-canh.
import * as THREE from "three";
import { rooms } from "../../data/interiors";
import { buildings } from "../../data/mapLayout";
import { FONT, seeded } from "../world/paint";
import { Kit, type Interior } from "./kit";

type Cloth = "tee" | "dress" | "pants" | "jacket";
// Nửa bên phải của mỗi kiểu áo quần, điểm treo ở (0, 0), đơn vị mét
const CUTS: Record<Cloth, [number, number][]> = {
  tee: [[0.07, 0], [0.19, -0.04], [0.33, -0.2], [0.25, -0.28], [0.195, -0.22], [0.2, -0.64]],
  dress: [[0.06, 0], [0.15, -0.03], [0.2, -0.16], [0.14, -0.2], [0.13, -0.38], [0.3, -0.98]],
  pants: [[0.16, 0], [0.19, -0.3], [0.18, -0.9], [0.05, -0.9], [0.01, -0.32]],
  jacket: [[0.07, 0], [0.2, -0.04], [0.31, -0.3], [0.33, -0.62], [0.24, -0.63], [0.215, -0.3], [0.22, -0.72]],
};
function cloth(kind: Cloth) {
  const right = CUTS[kind], s = new THREE.Shape();
  s.moveTo(-right[0][0], right[0][1]); s.lineTo(right[0][0], right[0][1]);
  for (const [x, y] of right.slice(1)) s.lineTo(x, y);
  for (const [x, y] of [...right].reverse().slice(0, -1)) s.lineTo(-x, y);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: false }).translate(0, 0, -0.0225);
}

export function buildNet(): Interior {
  const { ceiling: C, pieces: p } = rooms.net, k = new Kit(), b = buildings.find((x) => x.id === "net")!, r = seeded(123);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(r() * list.length)];
  const DARK = "#2c2a30", STEEL = "#b8bcc5", WOOD = "#c99a68", WHITE = "#fbf9f5", RED = "#d0342c";
  const COLORS = ["#e9e4da", "#2f3b57", "#d0574a", "#7fa37a", "#e0b04a", "#8fb3cc", "#e3a5b0", "#4a4650", "#b98b62", "#9a86b8", "#3f8f86"];

  k.shell(b, C, ["#a98258", "#c9a173"], 0.9, "#f4f1ec", "#e7e2da", "#fdfcfa");
  for (const z of [28.6, 31.5, 34.2]) { k.box(10.6, C - 0.1, z, 7.6, 0.05, 0.06, DARK); for (let x = 7.4; x < 14.4; x += 1.15) { k.tube(x, C - 0.28, z, 0.05, 0.065, 0.16, DARK, 12); k.tube(x, C - 0.29, z, 0.05, 0.05, 0.012, "#fff6dc", 12, "glow"); } }

  const hanger = (x: number, y: number, z: number, turn: number) => { k.ring(x, y + 0.045, z, 0.022, 0.004, STEEL, [0, turn, 0]); k.add(new THREE.BoxGeometry(0.36, 0.014, 0.014), WOOD, [x, y - 0.005, z], [0, turn, 0]); };
  const hang = (kind: Cloth, x: number, y: number, z: number, turn: number, color: string) => { hanger(x, y, z, turn); k.add(cloth(kind), color, [x, y - 0.01, z], [0, turn, 0]); };

  // Giá treo sát tường: hai hàng, quay mặt ra
  {
    const [x1, z1, x2, z2] = p.wallRail.rect, Z = z2 - 0.14;
    for (const y of [2.2, 1.12]) { k.add(new THREE.CylinderGeometry(0.014, 0.014, x2 - x1, 8), DARK, [(x1 + x2) / 2, y + 0.07, Z], [0, 0, Math.PI / 2]); for (const x of [x1 + 0.05, (x1 + x2) / 2, x2 - 0.05]) k.box(x, y + 0.06, (z1 + Z) / 2, 0.02, 0.02, Z - z1, DARK); }
    for (let i = 0; i < 7; i++) { const x = x1 + 0.45 + i * 0.715, up = (["jacket", "tee", "dress", "tee", "jacket", "dress", "tee"] as const)[i]; hang(up, x, 2.2, Z, 0, COLORS[(i * 3) % 11]); hang(i % 3 === 2 ? "tee" : "pants", x, 1.12, Z, 0, COLORS[(i * 5 + 1) % 11]); if (up === "tee") k.label(`print${i}`, [x, 1.93, Z + 0.026], [0, 1], 0.2, 0.16, (c, w, h) => { c.fillStyle = COLORS[(i * 3) % 11]; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = `900 ${h * 0.56}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(["台北", "你好", "加油"][(i >> 1) % 3], w / 2, h * 0.54); }); }
    k.text("上衣．褲子", [(x1 + x2) / 2, 2.72, z1 + 0.13], [0, 1], 1.7, 0.34, DARK, "#ffffff");
  }
  // Giá treo giữa quán
  const see: Interior["see"] = [];
  for (const [id, kinds, sign] of [["rackA", ["tee", "jacket"], "新品"], ["rackB", ["dress", "tee"], "洋裝"]] as const) {
    const [x1, z1, x2, z2] = p[id].rect, X = (x1 + x2) / 2, q = new Kit(), Y = 1.36;
    q.add(new THREE.CylinderGeometry(0.016, 0.016, z2 - z1, 10), STEEL, [X, Y + 0.07, (z1 + z2) / 2], [Math.PI / 2, 0, 0]);
    for (const z of [z1 + 0.03, z2 - 0.03]) { q.box(X, 0.05, z, 0.03, Y + 0.02, 0.03, STEEL); q.box(X, 0.03, z, 0.56, 0.04, 0.04, STEEL); for (const s of [-0.24, 0.24]) q.ball(X + s, 0.03, z, 0.03, DARK, 1, 8); }
    for (let z = z1 + 0.14; z < z2 - 0.1; z += 0.098) { const c = pick(COLORS); q.ring(X, Y + 0.045, z, 0.022, 0.004, STEEL, [0, 0, 0]); q.add(cloth(kinds[Math.floor(r() * 2)]), c, [X, Y - 0.01, z], [0, (r() - 0.5) * 0.16, 0]); }
    for (const s of [1, -1]) q.text(sign, [X, Y + 0.3, z2 - 0.03 + s * 0.016], [0, s], 0.5, 0.26, RED, "#ffffff"); q.box(X, Y + 0.17, z2 - 0.03, 0.5, 0.26, 0.025, RED);
    see.push({ rect: p[id].rect, built: q.finish(256) });
  }
  // Bàn quần áo gấp, mũ, biển giảm giá
  {
    const [x1, z1, x2, z2] = p.table.rect, H = p.table.h; k.slab([x1, z1, x2, z2], H - 0.05, H, WOOD, 0, 0.015); k.slab([x1, z1, x2, z2], 0.3, 0.34, WOOD, -0.06); for (const x of [x1 + 0.06, x2 - 0.06]) for (const z of [z1 + 0.06, z2 - 0.06]) k.box(x, 0, z, 0.05, H - 0.05, 0.05, DARK);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const c = COLORS[(i * 2 + j * 5) % 11]; for (let h = 0; h < 4 + ((i + j) % 2); h++) k.box(x1 + 0.26 + i * 0.36, H + h * 0.042, z1 + 0.27 + j * 0.44, 0.29, 0.038, 0.34, h % 2 ? c : COLORS[(i * 2 + j * 5 + 1) % 11], { r: 0.014 }); }
    for (let i = 0; i < 3; i++) { const x = x2 - 0.28, z = z1 + 0.2 + i * 0.3, c = [RED, "#2f3b57", "#e0b04a"][i]; k.add(new THREE.SphereGeometry(0.105, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), c, [x, H, z]); k.add(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 16, 1, false, 0, Math.PI), c, [x - 0.07, H + 0.008, z], [0, Math.PI, 0]); k.ball(x, H + 0.105, z, 0.012, "#ffffff", 1, 6); }
    for (let i = 0; i < 4; i++) for (let h = 0; h < 3; h++) k.box(x1 + 0.35 + i * 0.44, 0.34 + h * 0.055, (z1 + z2) / 2, 0.34, 0.05, 0.4, COLORS[(i + h * 4) % 11], { r: 0.015 });
    k.tube(x1 + 1.0, H, (z1 + z2) / 2, 0.01, 0.01, 0.42, STEEL, 6); for (const s of [1, -1]) k.text("全面五折", [x1 + 1.0, H + 0.52, (z1 + z2) / 2 + s * 0.012], [0, s], 0.72, 0.28, RED, "#ffffff");
  }
  // Kệ giày
  {
    const [x1, z1, x2, z2] = p.shoes.rect; for (let j = 0; j < 5; j++) { const y = 0.12 + j * 0.37; k.slab([x1, z1, x2, z2], y, y + 0.03, WOOD); if (j === 4) break; for (let i = 0; i < 9; i++) { const x = x1 + 0.27 + i * 0.43, c = pick(COLORS), sole = r() < 0.7 ? "#ffffff" : DARK; for (const s of [-0.062, 0.062]) { const X = x + s, Z = z1 + 0.2; k.box(X, y + 0.03, Z, 0.085, 0.032, 0.27, sole, { r: 0.014 }); k.add(new THREE.SphereGeometry(0.05, 12, 8).scale(0.84, 0.95, 1.7), c, [X, y + 0.07, Z - 0.045]); k.add(new THREE.CylinderGeometry(0.036, 0.042, 0.075, 12), c, [X, y + 0.1, Z + 0.075]); k.box(X, y + 0.105, Z - 0.03, 0.045, 0.012, 0.07, "#ffffff"); } } } for (const x of [x1, (x1 + x2) / 2, x2]) k.box(x, 0, (z1 + z2) / 2, 0.03, 1.63, z2 - z1, DARK);
    k.text("鞋子", [(x1 + x2) / 2, 2.0, z2 - 0.13], [0, -1], 0.95, 0.34, DARK, "#ffffff");
  }
  // Gương toàn thân
  {
    const [x1, , x2, z2] = p.mirror.rect, X = (x1 + x2) / 2; k.box(X, 0.08, z2 - 0.05, x2 - x1, 1.87, 0.06, WOOD, { r: 0.02 });
    k.label("mirror", [X, 1.015, z2 - 0.085], [0, -1], 0.62, 1.72, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#dfeef5"); g.addColorStop(0.5, "#a9c6d4"); g.addColorStop(1, "#cfe2ea"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#c9a173"; c.fillRect(0, h * 0.8, w, h * 0.2); c.fillStyle = "rgba(255,255,255,.5)"; c.beginPath(); c.moveTo(w * 0.1, h * 0.62); c.lineTo(w * 0.72, h * 0.06); c.lineTo(w * 0.9, h * 0.06); c.lineTo(w * 0.1, h * 0.78); c.fill(); });
    k.text("鏡子", [X, 2.12, z2 - 0.13], [0, -1], 0.5, 0.2, "#ffffff", DARK);
  }
  // Phòng thử đồ: hai buồng có rèm
  {
    const [x1, z1, x2, z2] = p.fitting.rect, H = p.fitting.h, w = (x2 - x1) / 2; k.slab([x1, z1, x1 + 0.06, z2], 0, H, WHITE); k.slab([x1 + w - 0.03, z1, x1 + w + 0.03, z2], 0, H, WHITE); k.slab([x1, z1, x2, z1 + 0.06], H - 0.18, H, WHITE); k.slab([x1, z1 + 0.02, x2, z2], H, H + 0.03, WHITE);
    for (let i = 0; i < 2; i++) { const a = x1 + i * w + 0.08, c = i ? "#8fb3cc" : "#d98a7a"; k.add(new THREE.CylinderGeometry(0.014, 0.014, w - 0.1, 8), DARK, [x1 + (i + 0.5) * w, H - 0.22, z1 + 0.05], [0, 0, Math.PI / 2]); const n = i ? 9 : 14; for (let j = 0; j < n; j++) k.tube(a + 0.06 + j * 0.1, 0.12, z1 + 0.05 + (j % 2) * 0.025, 0.05, 0.062, H - 0.36, j % 2 ? c : i ? "#7ea5c0" : "#cc7c6c", 10); if (i) { k.box(a + 1.2, 0.02, z2 - 0.3, 0.45, 0.42, 0.35, WOOD, { r: 0.03 }); k.box(a + 0.9, 0, z2 - 0.03, 1.1, H, 0.02, "#efe6da"); } }
    k.hang("試衣間", [(x1 + x2) / 2, 2.62, z1 - 0.1], [0, -1], 1.25, 0.34, DARK, "#ffffff", C);
  }
  // Quầy tính tiền
  {
    const [x1, z1, x2, z2] = p.counter.rect, H = p.counter.h, X = (x1 + x2) / 2; k.slab([x1, z1, x2, z2], 0, H - 0.05, WHITE, 0, 0.02); k.slab([x1, z1, x2, z2], H - 0.05, H, WOOD, 0.03, 0.015); for (let z = z1 + 0.1; z < z2; z += 0.16) k.box(x1 - 0.01, 0.06, z, 0.02, H - 0.16, 0.09, "#e9e4dc"); for (const g of [p.gateN, p.gateS]) k.slab(g.rect, 0.25, g.h, WOOD, 0, 0.02);
    k.box(X + 0.08, H, 31.5, 0.34, 0.08, 0.36, DARK, { r: 0.02 }); k.box(X + 0.05, H + 0.08, 31.5, 0.04, 0.14, 0.05, DARK); k.box(X + 0.03, H + 0.18, 31.5, 0.04, 0.25, 0.36, DARK, { r: 0.012 }); k.text("$590", [X + 0.006, H + 0.305, 31.5], [-1, 0], 0.3, 0.19, "#123c5a", "#ffffff");
    for (let i = 0; i < 2; i++) { const z = 30.0 + i * 0.42; k.box(X, H, z, 0.14, 0.4, 0.32, i ? RED : WHITE); for (const s of [-0.05, 0.05]) k.add(new THREE.TorusGeometry(0.06, 0.006, 6, 14, Math.PI), DARK, [X + s, H + 0.4, z], [0, Math.PI / 2, 0]); k.text("衣服", [X - 0.076, H + 0.2, z], [-1, 0], 0.22, 0.13, i ? RED : WHITE, i ? "#ffffff" : DARK); }
    k.hang("結帳", [X - 0.1, 2.5, 30.9], [-1, 0], 1.0, 0.34, DARK, "#ffffff", C); const q = p.back.rect; k.slab(q, 0, p.back.h, WOOD); k.box(15.82, 1.35, 30.9, 0.04, 1.4, 2.7, DARK);
    k.label("wall", [15.795, 2.05, 30.9], [-1, 0], 2.6, 1.3, (c, w, h) => { const cols = ["#e0b04a", "#d0574a", "#3f8f86", "#8fb3cc"]; cols.forEach((v, i) => { c.fillStyle = v; c.fillRect((i * w) / 4, 0, w / 4 + 1, h); }); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${h * 0.3}px ${FONT}`; c.fillText("今天穿什麼？", w / 2, h * 0.5, w * 0.92); });
  }
  // Ma-nơ-canh bên cửa kính, quay mặt ra phố
  for (const [id, top, low, dress] of [["dummyA", "#d0574a", "#2f3b57", false], ["dummyB", "#e0b04a", "#3f8f86", true]] as const) {
    const q = p[id].rect, X = (q[0] + q[2]) / 2, Z = (q[1] + q[3]) / 2, SKIN = "#efe5da"; k.tube(X, 0, Z, 0.25, 0.26, 0.04, STEEL, 24);
    for (const s of [-1, 1]) { k.tube(X, 0.06, Z + s * 0.085, 0.07, 0.045, 0.82, dress ? SKIN : low, 12); k.add(new THREE.CylinderGeometry(0.045, 0.032, 0.58, 10), SKIN, [X, 1.13, Z + s * 0.235], [-s * 0.13, 0, 0]); k.add(new THREE.CylinderGeometry(0.062, 0.07, 0.24, 12), top, [X, 1.31, Z + s * 0.205], [-s * 0.16, 0, 0]); k.ball(X - 0.03, 0.06, Z + s * 0.085, 0.07, DARK, 0.6, 10); }
    k.add(new THREE.CylinderGeometry(0.2, 0.165, 0.5, 18).scale(0.68, 1, 1), top, [X, 1.17, Z]); k.add(new THREE.SphereGeometry(0.2, 16, 8).scale(0.68, 0.34, 1), top, [X, 1.42, Z]); if (dress) k.add(new THREE.CylinderGeometry(0.165, 0.34, 0.5, 20).scale(0.8, 1, 1), low, [X, 0.73, Z]); else k.add(new THREE.CylinderGeometry(0.17, 0.16, 0.14, 16).scale(0.72, 1, 1), low, [X, 0.89, Z]);
    k.tube(X, 1.44, Z, 0.045, 0.055, 0.14, SKIN, 12); k.ball(X, 1.68, Z, 0.105, SKIN, 1.25, 16);
  }
  k.hang("營業中", [6.45, 2.1, 29.3], [-1, 0], 0.7, 0.28, "#fff6df", "#c0301c", 2.65);
  return { base: k.finish(1024), see };
}
