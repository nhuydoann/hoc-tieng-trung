// Nội thất quán trà sữa: quầy gọi món, bảng giá, chảo nấu trân châu, bình trà, máy dán nắp, bàn nhỏ.
import * as THREE from "three";
import { rooms } from "../../data/interiors";
import { buildings } from "../../data/mapLayout";
import { FONT, seeded } from "../world/paint";
import { Kit, type Interior } from "./kit";

export const WOK = { x: 13.3, y: 1.02, z: 11.45 }; // chỗ khói bốc lên

export function buildXingfutang(): Interior {
  const k = new Kit(), { ceiling: C, pieces: p } = rooms.xingfutang, b = buildings.find((x) => x.id === "xingfutang")!, r = seeded(33);
  const WOOD = "#8a5230", DEEP = "#4a2618", GOLD = "#e5b04a", RED = "#b5281c", STEEL = "#c6cad2", CREAM = "#fff3da";

  k.shell(b, C, ["#3f3735", "#6d625c"], 0.5, "#e9c892", DEEP, "#5b3322");
  for (let x = 7.5; x < 15.6; x += 1.15) k.box(x, C - 0.14, 9, 0.1, 0.13, 7.6, "#3d2116"); // xà gỗ trên trần
  for (const [x, z] of [[10.3, 6.0], [12.6, 6.0]]) { k.tube(x, C - 0.62, z, 0.008, 0.008, 0.5, "#2b1912", 6); k.ball(x, C - 0.78, z, 0.2, "#ff5a34", 0.84, 18, "glow"); k.tube(x, C - 0.64, z, 0.08, 0.08, 0.04, GOLD, 12); k.tube(x, C - 0.98, z, 0.08, 0.08, 0.04, GOLD, 12); k.tube(x, C - 1.16, z, 0.02, 0.035, 0.18, GOLD, 8); }
  for (const x of [8, 10, 12, 14]) k.box(x, C - 0.04, 11.3, 0.9, 0.03, 0.22, "#ffe9bd", { bin: "glow" });

  // Cốc trà sữa đường đen
  const cup = (x: number, y: number, z: number, tea: string, s = 1.15) => {
    k.tube(x, y, z, 0.046 * s, 0.036 * s, 0.14 * s, tea, 16); k.tube(x, y + 0.001, z, 0.0385 * s, 0.0365 * s, 0.045 * s, "#2c130b", 16);
    for (let i = 0; i < 5; i++) { const a = i * 1.256 + 0.3; k.box(x + Math.cos(a) * 0.0425 * s, y + 0.035 * s, z + Math.sin(a) * 0.0425 * s, 0.012, (0.05 + (i % 3) * 0.02) * s, 0.012, "#7a3b17"); }
    k.tube(x, y + 0.14 * s, z, 0.049 * s, 0.049 * s, 0.008, "#fffdf8", 16); k.tube(x + 0.012, y + 0.11 * s, z, 0.0065, 0.0065, 0.13 * s, RED, 8);
  };

  // Quầy gọi món
  {
    const [x1, z1, x2, z2] = p.counter.rect, H = p.counter.h, Z = (z1 + z2) / 2;
    k.slab([x1, z1, x2, z2], 0, H - 0.06, WOOD); k.slab([x1, z1, x2, z2], H - 0.06, H, DEEP, 0.05, 0.02);
    for (let x = x1 + 0.1; x < x2; x += 0.24) k.box(x, 0.08, z1 - 0.012, 0.16, H - 0.22, 0.02, "#a4663d");
    k.box((x1 + x2) / 2, 0.02, z1 - 0.02, x2 - x1, 0.07, 0.03, GOLD);
    k.label("brand", [11.7, 0.52, z1 - 0.03], [0, -1], 2.2, 0.56, (c, w, h) => { c.fillStyle = "#17100d"; c.fillRect(0, 0, w, h); c.strokeStyle = "#e9bb58"; c.lineWidth = h * 0.04; c.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84); c.fillStyle = "#e9bb58"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${h * 0.6}px ${FONT}`; c.fillText("幸福堂", w / 2, h * 0.54); });
    // Máy tính tiền, bảng món trên quầy
    k.box(9.1, H, Z + 0.06, 0.38, 0.1, 0.36, "#33313a", { r: 0.02 }); k.box(9.1, H + 0.1, Z + 0.12, 0.05, 0.14, 0.04, "#33313a"); k.box(9.1, H + 0.2, Z + 0.1, 0.36, 0.25, 0.04, "#26242c", { r: 0.012 });
    k.label("till", [9.1, H + 0.325, Z + 0.125], [0, 1], 0.32, 0.2, (c, w, h) => { c.fillStyle = "#123c5a"; c.fillRect(0, 0, w, h); c.fillStyle = "#ffd75e"; c.font = `800 ${h * 0.5}px Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$75", w / 2, h / 2); });
    k.text("點餐", [9.1, H + 0.325, Z + 0.075], [0, -1], 0.34, 0.2, RED, "#fff3cf");
    k.add(new THREE.BoxGeometry(0.62, 0.02, 0.42), DEEP, [10.1, H + 0.07, z1 + 0.24], [-0.32, 0, 0]);
    k.label("list", [10.1, H + 0.092, z1 + 0.235], [0, -1], 0.56, 0.37, (c, w, h) => { c.fillStyle = "#fff6e0"; c.fillRect(0, 0, w, h); c.fillStyle = "#b5281c"; c.font = `900 ${h * 0.2}px ${FONT}`; c.textAlign = "center"; c.fillText("菜單", w / 2, h * 0.24); c.fillStyle = "#4a2618"; c.font = `700 ${h * 0.13}px ${FONT}`; ["珍珠奶茶", "紅茶拿鐵", "冬瓜茶"].forEach((t, i) => c.fillText(t, w / 2, h * (0.46 + i * 0.2))); }, 1.25);
    [[11.0, "#f6e2c6"], [11.22, "#e9c39a"], [11.44, "#f6e2c6"], [11.66, "#cfe0b0"]].forEach(([x, c], i) => cup(x as number, H, z1 + 0.26 + (i % 2) * 0.1, c as string));
    k.box(11.33, H + 0.0, z1 + 0.31, 0.96, 0.012, 0.36, "#2b1912", { r: 0.005 });
    // Ống hút và khăn giấy
    k.tube(12.35, H, z1 + 0.3, 0.06, 0.05, 0.14, STEEL, 16); for (let i = 0; i < 12; i++) k.add(new THREE.CylinderGeometry(0.007, 0.007, 0.24, 6), ["#b5281c", "#f2b134", "#3fae8f", "#ffffff"][i % 4], [12.35 + Math.cos(i * 2.1) * 0.028, H + 0.17, z1 + 0.3 + Math.sin(i * 2.1) * 0.028], [Math.sin(i * 2.1) * 0.14, 0, -Math.cos(i * 2.1) * 0.14]);
    k.box(12.75, H, z1 + 0.3, 0.2, 0.1, 0.14, DEEP, { r: 0.015 }); k.box(12.75, H + 0.1, z1 + 0.3, 0.14, 0.02, 0.09, "#ffffff");
    k.hang("取餐", [14.3, 2.35, z1 + 0.1], [0, -1], 0.9, 0.34, RED, "#fff3cf", C); k.hang("點餐", [9.1, 2.35, z1 + 0.1], [0, -1], 0.9, 0.34, RED, "#fff3cf", C);
    // Khay lấy món
    k.box(14.3, H, Z - 0.05, 0.56, 0.02, 0.38, "#2b1912", { r: 0.008 }); cup(14.15, H + 0.02, Z - 0.05, "#f6e2c6"); cup(14.42, H + 0.02, Z - 0.02, "#e9c39a");
  }

  // Tủ kính bánh ngọt
  {
    const [x1, z1, x2, z2] = p.cabinet.rect, H = p.cabinet.h;
    k.slab([x1, z1, x2, z2], 0, 0.55, WOOD); k.slab([x1, z2 - 0.04, x2, z2], 0.55, H, DEEP); k.slab([x1, z1, x2, z2], H - 0.04, H, GOLD, 0.01);
    k.slab([x1 + 0.05, z2 - 0.06, x2 - 0.05, z2 - 0.045], 0.57, H - 0.06, "#ffe6b0", 0, 0, "glow");
    for (let j = 0; j < 2; j++) { const y = 0.56 + j * 0.32; k.slab([x1 + 0.03, z1 + 0.05, x2 - 0.03, z2 - 0.05], y, y + 0.015, CREAM); for (let i = 0; i < 6; i++) for (let q = 0; q < 2; q++) { const x = x1 + 0.18 + i * 0.235, z = z1 + 0.18 + q * 0.24; if (j) { k.tube(x, y + 0.015, z, 0.06, 0.055, 0.05, "#d98f3c", 14); k.tube(x, y + 0.062, z, 0.045, 0.045, 0.008, "#ffd873", 14); } else { k.ball(x, y + 0.05, z, 0.06, i % 2 ? "#c9773a" : "#8a4a2a", 0.7, 12); } } }
    k.slab([x1, z1, x2, z1 + 0.01], 0.55, H - 0.04, "#fff3d6", 0, 0, "glass"); k.text("蛋塔．麻糬", [(x1 + x2) / 2, 0.3, z1 - 0.01], [0, -1], 1.0, 0.24, CREAM, RED);
  }

  // Bếp và chảo nấu trân châu
  {
    const [x1, z1, x2, z2] = p.stove.rect, H = p.stove.h;
    k.slab([x1, z1, x2, z2], 0, H, STEEL, 0, 0.03); k.slab([x1, z1, x2, z1 + 0.01], 0.15, H - 0.12, "#8f939c", 0.002);
    for (let i = 0; i < 3; i++) k.add(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 12), DEEP, [x1 + 0.35 + i * 0.5, H - 0.12, z1 - 0.02], [Math.PI / 2, 0, 0]);
    k.ring(WOK.x, H + 0.03, WOK.z, 0.3, 0.03, "#3a3a40");
    k.add(new THREE.SphereGeometry(0.44, 28, 10, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), "#b0662e", [WOK.x, H + 0.48, WOK.z]); k.add(new THREE.CylinderGeometry(0.415, 0.3, 0.17, 28, 1, true), "#c4783a", [WOK.x, H + 0.22, WOK.z]); k.ring(WOK.x, H + 0.305, WOK.z, 0.415, 0.016, "#e0a060");
    k.tube(WOK.x, H + 0.2, WOK.z, 0.37, 0.35, 0.04, "#3a1708", 28);
    for (let i = 0; i < 90; i++) { const a = i * 2.39996, q = 0.036 * Math.sqrt(i); k.ball(WOK.x + Math.cos(a) * q, H + 0.243 + (1 - q / 0.36) * 0.03, WOK.z + Math.sin(a) * q, 0.021, i % 5 ? "#25100a" : "#6b3216", 1, 7); }
    for (const s of [-1, 1]) k.ring(WOK.x + s * 0.47, H + 0.3, WOK.z, 0.07, 0.014, "#3a3a40", [Math.PI / 2, 0, 0]);
    k.add(new THREE.CylinderGeometry(0.014, 0.014, 0.75, 8), "#c99255", [WOK.x + 0.3, H + 0.5, WOK.z - 0.1], [0.3, 0, -0.75]); k.add(new THREE.BoxGeometry(0.14, 0.02, 0.1), "#c99255", [WOK.x + 0.03, H + 0.25, WOK.z - 0.02], [0, 0.3, 0]);
    k.tube(x1 + 0.28, H, WOK.z, 0.17, 0.15, 0.22, "#8e939d", 20); k.tube(x1 + 0.28, H + 0.19, WOK.z, 0.155, 0.155, 0.02, "#4a1f0c", 20); // nồi đường đen
  }

  // Kệ pha chế phía sau: bình trà, máy dán nắp, chồng ly
  {
    const [x1, z1, x2, z2] = p.back.rect, H = p.back.h, Z = (z1 + z2) / 2;
    k.slab([x1, z1, x2, z2], 0, H, WOOD); k.slab([x1, z1, x2, z2], H, H + 0.04, STEEL, 0.02);
    ["紅茶", "綠茶", "烏龍茶", "冬瓜茶"].forEach((t, i) => { const x = 7.0 + i * 0.52; k.tube(x, H + 0.04, Z, 0.17, 0.17, 0.5, STEEL, 24); k.tube(x, H + 0.54, Z, 0.1, 0.18, 0.06, "#aab0ba", 24); k.ball(x, H + 0.62, Z, 0.03, "#2b2b31", 1, 8); k.add(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 8), "#2b2b31", [x, H + 0.14, Z - 0.2], [Math.PI / 2, 0, 0]); k.text(t, [x, H + 0.34, Z - 0.178], [0, -1], 0.28, 0.13, ["#8a2f14", "#3f7d3a", "#9a6a1c", "#6b4a2a"][i], "#ffffff"); });
    k.box(9.75, H + 0.04, Z, 0.4, 0.62, 0.42, "#e9ebef", { r: 0.03 }); k.box(9.75, H + 0.16, Z - 0.2, 0.3, 0.26, 0.06, "#2b2b31"); k.tube(9.75, H + 0.16, Z - 0.16, 0.05, 0.04, 0.15, CREAM, 14); k.text("封口機", [9.75, H + 0.56, Z - 0.215], [0, -1], 0.32, 0.12, "#2b2b31", "#ffffff");
    for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) k.tube(10.35 + i * 0.15, H + 0.04 + j * 0.035, Z, 0.056, 0.042, 0.13, j % 9 === 8 ? "#ffffff" : "#f4ead8", 14);
    [["#f2b134", "芒果"], ["#e2503f", "草莓"], ["#7cbf4b", "抹茶"], ["#8c5a33", "黑糖"]].forEach(([c, t], i) => { const x = 11.3 + i * 0.3; k.tube(x, H + 0.04, Z, 0.09, 0.09, 0.24, c, 16); k.tube(x, H + 0.28, Z, 0.07, 0.07, 0.03, "#ffffff", 14); k.tube(x, H + 0.31, Z, 0.012, 0.012, 0.07, "#ffffff", 8); k.box(x, H + 0.37, Z - 0.03, 0.03, 0.02, 0.1, "#ffffff"); k.text(t, [x, H + 0.16, Z - 0.095], [0, -1], 0.14, 0.09, CREAM, DEEP); });
    k.box(14.9, H + 0.04, Z, 0.7, 0.42, 0.44, STEEL, { r: 0.03 }); k.text("冰塊", [14.9, H + 0.26, Z - 0.225], [0, -1], 0.36, 0.17, "#3b8fc9", "#ffffff");
    // Bảng giá lớn trên tường
    const menu: [string, number][][] = [[["黑糖珍珠鮮奶", 90], ["珍珠奶茶", 65], ["紅茶拿鐵", 60], ["抹茶拿鐵", 75]], [["紅茶", 35], ["綠茶", 35], ["烏龍茶", 40], ["冬瓜茶", 40]], [["芒果冰沙", 85], ["草莓牛奶", 85], ["檸檬綠茶", 55], ["百香果茶", 60]]];
    menu.forEach((list, i) => {
      const x = 13.35 - i * 2.35, name = ["招牌", "原味茶", "水果"][i];
      k.box(x, 1.98, z2 + 0.02, 2.28, 1.08, 0.05, DEEP);
      k.label(`menu${i}`, [x, 2.52, z2 - 0.012], [0, -1], 2.16, 0.98, (c, w, h) => {
        c.fillStyle = "#1d120d"; c.fillRect(0, 0, w, h); c.fillStyle = "#b5281c"; c.fillRect(0, 0, w, h * 0.22); c.textBaseline = "middle"; c.fillStyle = "#ffe2a0"; c.textAlign = "center"; c.font = `900 ${h * 0.15}px ${FONT}`; c.fillText(name, w / 2, h * 0.12);
        list.forEach(([t, n], j) => { const y = h * (0.33 + j * 0.175); c.font = `700 ${h * 0.125}px ${FONT}`; c.fillStyle = "#fff3da"; c.textAlign = "left"; c.fillText(t, w * 0.06, y); c.textAlign = "right"; c.fillStyle = "#ffcf5e"; c.fillText(`${n}元`, w * 0.94, y); });
      });
      k.box(x, 3.07, z2 - 0.1, 1.9, 0.03, 0.06, "#ffe9bd", { bin: "glow" });
    });
  }

  // Bàn nhỏ, ghế đẩu, thùng gỗ trang trí
  {
    const [x1, z1, x2, z2] = p.table.rect, X = (x1 + x2) / 2, Z = (z1 + z2) / 2; k.tube(X, 0.71, Z, 0.4, 0.4, 0.04, WOOD, 28); k.tube(X, 0.03, Z, 0.045, 0.045, 0.69, "#2b1912", 12); k.tube(X, 0.02, Z, 0.2, 0.24, 0.03, "#2b1912", 20); cup(X - 0.12, 0.75, Z + 0.05, "#f6e2c6"); cup(X + 0.13, 0.75, Z - 0.08, "#cfe0b0");
    for (const id of ["stoolA", "stoolB"]) { const q = p[id].rect, sx = (q[0] + q[2]) / 2, sz = (q[1] + q[3]) / 2; k.tube(sx, 0.4, sz, 0.18, 0.17, 0.05, RED, 20); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.78; k.add(new THREE.CylinderGeometry(0.016, 0.016, 0.41, 8), "#2b1912", [sx + Math.cos(a) * 0.13, 0.205, sz + Math.sin(a) * 0.13], [Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1]); } }
    const q = p.barrel.rect, bx = (q[0] + q[2]) / 2, bz = (q[1] + q[3]) / 2; k.tube(bx, 0.02, bz, 0.33, 0.29, 0.45, "#a4663d", 22); k.tube(bx, 0.47, bz, 0.29, 0.33, 0.43, "#a4663d", 22); for (const y of [0.16, 0.47, 0.78]) k.ring(bx, y, bz, y === 0.47 ? 0.335 : 0.312, 0.014, "#3a3a40"); k.tube(bx, 0.88, bz, 0.27, 0.27, 0.03, "#2c130b", 22); for (let i = 0; i < 40; i++) { const a = i * 2.39996, s = 0.04 * Math.sqrt(i); k.ball(bx + Math.cos(a) * s, 0.925, bz + Math.sin(a) * s, 0.026, r() < 0.2 ? "#5a2c16" : "#1f0d07", 1, 7); }
    k.text("黑糖珍珠", [bx - 0.34, 0.5, bz], [-1, 0], 0.5, 0.2, CREAM, RED);
  }
  // Tranh tường phía đông
  k.box(15.86, 1.25, 6.95, 0.04, 1.25, 2.0, GOLD);
  k.label("art", [15.835, 1.875, 6.95], [-1, 0], 1.9, 1.15, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#c93a24"); g.addColorStop(1, "#7d1711"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(255,216,128,.45)"; c.lineWidth = h * 0.012; for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) for (const q of [0.11, 0.07, 0.035]) { c.beginPath(); c.arc(i * h * 0.22 + (j % 2) * h * 0.11, h - j * h * 0.11, h * q, Math.PI, 0); c.stroke(); } c.fillStyle = "#ffe2a0"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${h * 0.34}px ${FONT}`; c.fillText("喝杯幸福", w / 2, h * 0.34); });
  return { base: k.finish(1024), see: [] };
}
