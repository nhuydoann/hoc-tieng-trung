// Nội thất cửa hàng tiện lợi: tủ đồ uống, kệ hàng, tủ cơm nắm, quầy tính tiền, trứng trà, máy ATM, máy ibon.
import * as THREE from "three";
import { rooms } from "../../data/interiors";
import { buildings } from "../../data/mapLayout";
import { seeded } from "../world/paint";
import { Kit, type Interior } from "./kit";

export function buildSeven(): Interior {
  const k = new Kit(), { ceiling: C, pieces: p } = rooms.seven, b = buildings.find((x) => x.id === "seven")!, r = seeded(71);
  const pick = (list: string[]) => list[Math.floor(r() * list.length)];
  const BRIGHT = ["#e2503f", "#f2b134", "#3fae8f", "#3b78c9", "#f48fb5", "#8c66d6", "#f4efe6", "#ef7d2d", "#7cbf4b"];
  const GREEN = "#2f9a72", PALE = "#eef1f3", STEEL = "#b9c0c9", DARK = "#3b3d47";

  k.shell(b, C, ["#b9bcc2", "#eceae6"], 0.6, "#f6f3ec", "#dfe7e4", "#fbfaf6");
  for (let x = 19.6; x < 26.5; x += 2.2) for (const z of [-13, -10.2, -7.4]) k.box(x, C - 0.05, z, 1.3, 0.04, 0.32, "#ffffff", { bin: "glow" });

  // Tủ đồ uống phát sáng
  {
    const [x1, z1, x2, z2] = p.fridge.rect, H = p.fridge.h, n = 6, w = (x2 - x1) / n;
    k.slab([x1, z1, x2, z1 + 0.1], 0, H, DARK); k.slab([x1, z1, x2, z2], 0, 0.22, DARK); k.slab([x1, z1, x2, z2], H - 0.3, H, GREEN);
    k.slab([x1 + 0.02, z1 + 0.1, x2 - 0.02, z1 + 0.13], 0.22, H - 0.3, "#e6f6ff", 0, 0, "glow");
    k.text("冰涼飲料", [(x1 + x2) / 2, H - 0.15, z2 + 0.012], [0, 1], 2.2, 0.26, GREEN, "#ffffff");
    for (let i = 0; i <= n; i++) k.box(x1 + i * w, 0.22, z2 - 0.03, 0.06, H - 0.52, 0.06, STEEL);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 5; j++) {
        const y = 0.24 + j * 0.325; k.box(x1 + (i + 0.5) * w, y - 0.02, z1 + 0.4, w - 0.06, 0.02, 0.56, "#dfe8ee");
        const color = pick(BRIGHT), cap = pick(["#ffffff", "#e2503f", "#2f6fc0", "#3a3a3a"]), can = r() < 0.3, paper = !can && r() < 0.25;
        for (let c = 0; c < 7; c++) { // mỗi ngăn một loại nước
          const x = x1 + i * w + 0.13 + (c * (w - 0.26)) / 6, z = z2 - 0.17;
          if (paper) k.box(x, y, z, 0.085, 0.2, 0.085, color);
          else if (can) k.tube(x, y, z, 0.036, 0.038, 0.14, color, 10);
          else { k.tube(x, y, z, 0.038, 0.04, 0.17, color, 10); k.tube(x, y + 0.17, z, 0.016, 0.036, 0.045, color, 8); k.tube(x, y + 0.215, z, 0.019, 0.019, 0.025, cap, 8); }
        }
      }
      k.box(x1 + (i + 0.82) * w, 0.85, z2 + 0.035, 0.025, 0.55, 0.03, "#f3f5f7"); // tay nắm
      k.box(x1 + (i + 0.5) * w, 0.24, z2 - 0.01, w - 0.07, H - 0.56, 0.008, "#d8f0ff", { bin: "glass" });
    }
  }

  // Tủ mát mở: cơm nắm, cơm hộp, sữa
  {
    const [x1, z1, x2, z2] = p.chiller.rect, H = p.chiller.h;
    k.slab([x1, z1, x1 + 0.12, z2], 0, H, PALE); k.slab([x1, z1, x2, z2], 0, 0.42, PALE, 0, 0.03); k.slab([x1, z1, x2 - 0.25, z2], H - 0.1, H, GREEN);
    for (const z of [z1, z2 - 0.05]) k.slab([x1, z, x2 - 0.1, z + 0.05], 0.4, H, PALE);
    k.slab([x1 + 0.12, z1 + 0.05, x1 + 0.13, z2 - 0.05], 0.42, H - 0.1, "#dff3f7", 0, 0, "glow");
    k.text("飯糰．便當", [x2 - 0.245, H - 0.05 + 0.14, (z1 + z2) / 2], [1, 0], 1.7, 0.28, GREEN, "#ffffff");
    for (let j = 0; j < 3; j++) {
      const y = 0.44 + j * 0.36, d = 0.56 - j * 0.1; k.box(x1 + 0.12 + d / 2, y - 0.02, (z1 + z2) / 2, d, 0.02, z2 - z1 - 0.1, "#ffffff");
      k.box(x1 + 0.13 + d, y - 0.05, (z1 + z2) / 2, 0.015, 0.06, z2 - z1 - 0.1, "#f2c230");
      for (let z = z1 + 0.2; z < z2 - 0.15; z += j === 1 ? 0.15 : 0.27) for (let q = 0; q < 2; q++) {
        const x = x1 + 0.1 + d - 0.1 - q * 0.19;
        if (x < x1 + 0.2) continue;
        if (j === 1) { k.tube(x, y, z, 0.012, 0.072, 0.115, "#fdfbf4", 3); k.box(x, y, z, 0.065, 0.05, 0.05, "#22302a"); } // cơm nắm tam giác
        else if (j === 0) { k.box(x, y, z, 0.17, 0.05, 0.22, "#26242b", { r: 0.015 }); k.box(x, y + 0.045, z - 0.05, 0.14, 0.02, 0.09, "#fffdf3"); k.box(x, y + 0.045, z + 0.05, 0.14, 0.025, 0.09, pick(["#c9743a", "#7cae4c", "#d9a441"])); }
        else { k.box(x, y, z, 0.085, 0.17, 0.085, pick(["#ffffff", "#f7e3c4", "#cfe6f7"])); k.box(x, y + 0.06, z, 0.088, 0.05, 0.088, pick(["#3b78c9", "#e2503f", "#8a5a33"])); }
      }
    }
  }

  // Kệ hàng hai mặt
  const see: Interior["see"] = [];
  for (const [id, sign, kind] of [["shelfA", "零食", 0], ["shelfB", "泡麵．日用品", 1]] as const) {
    const [x1, z1, x2, z2] = p[id].rect, H = p[id].h, mx = (x1 + x2) / 2, s0 = new Kit();
    s0.slab([x1, z1, x2, z2], 0, 0.16, "#d3d6da"); s0.slab([mx - 0.025, z1, mx + 0.025, z2], 0.16, H, PALE);
    for (const z of [z1, z2 - 0.04]) s0.slab([x1 + 0.06, z, x2 - 0.06, z + 0.04], 0.1, H, PALE);
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) {
      const y = 0.18 + j * 0.41, d = 0.4 - j * 0.035; s0.box(mx + (s * (d + 0.02)) / 2 + s * 0.02, y - 0.025, (z1 + z2) / 2, d, 0.025, z2 - z1 - 0.08, "#ffffff");
      s0.box(mx + s * (d + 0.045), y - 0.055, (z1 + z2) / 2, 0.012, 0.06, z2 - z1 - 0.08, kind ? "#f08a2c" : "#e2503f");
      for (let z = z1 + 0.16; z < z2 - 0.12; ) {
        const color = pick(BRIGHT), n = 2 + Math.floor(r() * 2), x = mx + s * (d - 0.07), bowl = kind === 1 && j < 2, bag = kind === 0 && j % 2 === 0;
        for (let c = 0; c < n && z < z2 - 0.12; c++) {
          if (bowl) { s0.tube(x, y, z, 0.085, 0.062, 0.1, color, 12); s0.tube(x, y + 0.1, z, 0.088, 0.088, 0.012, "#fff6e0", 12); z += 0.2; }
          else if (bag) { s0.add(pillow(0.17, 0.23), color, [x, y + 0.125, z], [0, (s * Math.PI) / 2, 0]); s0.box(x + s * 0.045, y + 0.08, z, 0.004, 0.07, 0.1, "#fff6e0"); z += 0.19; }
          else { const h = 0.13 + r() * 0.1; s0.box(x, y, z, 0.13, h, 0.12, color); s0.box(x + s * 0.066, y + h * 0.3, z, 0.004, h * 0.35, 0.09, "#fff6e0"); z += 0.145; }
        }
        z += 0.03;
      }
    }
    s0.hang(sign, [mx, 2.45, z2 - 0.3], [0, 1], 1.25, 0.34, GREEN, "#ffffff", C);
    see.push({ rect: p[id].rect, built: s0.finish(512) });
  }

  // Quầy tính tiền
  {
    const [x1, z1, x2, z2] = p.counter.rect, H = p.counter.h, X = (x1 + x2) / 2;
    k.slab([x1, z1, x2, z2], 0, H - 0.05, "#f2efe8", 0, 0.03); k.slab([x1, z1, x2, z2], H - 0.05, H, "#4c4a50", 0.04, 0.02);
    k.box(x1 - 0.012, 0.35, (z1 + z2) / 2, 0.01, 0.2, z2 - z1 - 0.1, GREEN);
    k.hang("結帳", [X - 0.5, 2.5, -7.6], [-1, 0], 1.0, 0.36, "#e2502c", "#ffffff", C);
    for (const z of [-7.3, -8.6]) { // máy tính tiền
      k.box(X + 0.1, H, z, 0.36, 0.09, 0.38, DARK, { r: 0.02 }); k.box(X + 0.05, H + 0.09, z, 0.04, 0.16, 0.05, DARK); k.box(X + 0.03, H + 0.2, z, 0.045, 0.25, 0.34, "#2a2b33", { r: 0.015 });
      k.label("pay", [X + 0.006, H + 0.325, z], [-1, 0], 0.3, 0.2, (c, w, h) => { c.fillStyle = "#123c5a"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = `800 ${h * 0.24}px Arial,"PingFang TC","Noto Sans TC",sans-serif`; c.fillText("總計", w * 0.08, h * 0.34); c.fillStyle = "#ffd75e"; c.textAlign = "right"; c.font = `800 ${h * 0.34}px Arial`; c.fillText("$65", w * 0.92, h * 0.8); });
    }
    // Nồi trứng trà
    const ez = -9.75; k.tube(X - 0.05, H, ez, 0.23, 0.21, 0.24, "#c9ccd3", 24); k.ring(X - 0.05, H + 0.24, ez, 0.23, 0.016, "#e9ebef"); k.tube(X - 0.05, H + 0.2, ez, 0.215, 0.215, 0.012, "#5a2f18", 24);
    for (let i = 0; i < 13; i++) { const a = i * 2.4, q = 0.05 + (i % 4) * 0.045; k.ball(X - 0.05 + Math.cos(a) * q, H + 0.215, ez + Math.sin(a) * q, 0.034, i % 3 ? "#a8683c" : "#8a4f2b", 1.2, 10); }
    k.add(ladle(), "#dfe2e8", [X + 0.06, H + 0.3, ez + 0.06], [0.5, 0.4, 0.3]);
    k.text("茶葉蛋", [x1 + 0.03, H + 0.13, ez], [-1, 0], 0.42, 0.17, "#fff1c9", "#8a2f14", 0.15);
    // Lẩu xiên Oden
    const oz = -10.6; k.box(X, H, oz, 0.5, 0.2, 0.72, "#c9ccd3", { r: 0.03 }); k.box(X, H + 0.19, oz, 0.43, 0.012, 0.65, "#c98d45");
    for (let i = 0; i < 4; i++) k.box(X, H + 0.19, oz - 0.24 + i * 0.16, 0.43, 0.03, 0.014, "#e9ebef");
    for (let i = 0; i < 16; i++) { const x = X - 0.15 + (i % 4) * 0.1, z = oz - 0.24 + Math.floor(i / 4) * 0.155; if (i % 3 === 0) k.tube(x, H + 0.19, z, 0.034, 0.034, 0.03, "#f3e7cf", 12); else if (i % 3 === 1) k.ball(x, H + 0.21, z, 0.032, "#e8c38a", 1, 10); else k.box(x, H + 0.19, z, 0.055, 0.035, 0.055, "#b86a35"); k.tube(x, H + 0.21, z, 0.004, 0.004, 0.14, "#d9b27a", 5); }
    k.text("關東煮", [x1 + 0.03, H + 0.13, oz], [-1, 0], 0.42, 0.17, "#fff1c9", "#8a2f14", 0.15);
    for (let i = 0; i < 3; i++) k.box(X - 0.16, H, -6.85 - i * 0.14, 0.12, 0.12 + (i % 2) * 0.04, 0.1, BRIGHT[i * 2]);
  }

  for (const g of [p.gateN, p.gateS]) k.slab(g.rect, 0.25, g.h, "#d9d5cd", 0, 0.02);

  // Kệ sau quầy: máy cà phê, ly, bánh bao hấp
  {
    const [x1, z1, x2, z2] = p.back.rect, H = p.back.h, X = (x1 + x2) / 2;
    k.slab([x1, z1, x2, z2], 0, H, "#d9d5cd", 0, 0.02); k.slab([x1, z1, x2, z2], H, H + 0.03, "#4c4a50", 0.02);
    for (const y of [1.75, 2.15]) { k.slab([x1 + 0.15, z1, x2, z2], y, y + 0.03, "#ffffff"); for (let z = z1 + 0.15; z < z2 - 0.1; z += 0.155) k.box(X + 0.1, y + 0.03, z, 0.12, 0.1 + r() * 0.13, 0.12, pick(BRIGHT)); }
    const cz = -7.5; k.box(X, H + 0.03, cz, 0.45, 0.62, 0.5, "#2b2b31", { r: 0.03 }); k.box(X - 0.19, H + 0.1, cz, 0.12, 0.28, 0.36, "#17171b"); k.box(X - 0.16, H + 0.1, cz, 0.16, 0.015, 0.36, STEEL); k.tube(X - 0.19, H + 0.12, cz, 0.042, 0.032, 0.11, "#fffaf0", 14);
    k.label("coffee", [X - 0.228, H + 0.53, cz], [-1, 0], 0.4, 0.17, (c, w, h) => { c.fillStyle = "#5a2f18"; c.fillRect(0, 0, w, h); c.fillStyle = "#ffe7c2"; c.font = `800 ${h * 0.62}px "PingFang TC","Noto Sans TC",sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("現煮咖啡", w / 2, h * 0.54); });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) k.tube(X, H + 0.03 + j * 0.035, cz - 0.42 - i * 0.12, 0.045, 0.034, 0.09, "#fffaf0", 12);
    const bz = -9.6; k.box(X, H + 0.03, bz, 0.42, 0.6, 0.62, "#e7e9ed", { r: 0.02 }); k.box(X - 0.215, H + 0.09, bz, 0.006, 0.46, 0.54, "#fff0cc", { bin: "glow" });
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) k.ball(X - 0.225, H + 0.15 + j * 0.22, bz - 0.19 + i * 0.126, 0.055, "#fffaf1", 0.75, 12);
    k.text("包子", [X - 0.23, H + 0.68, bz], [-1, 0], 0.42, 0.17, "#e2502c", "#ffffff");
  }

  // Máy ATM và máy ibon
  {
    const [x1, z1, x2, z2] = p.atm.rect, H = p.atm.h, z = (z1 + z2) / 2;
    k.slab([x1, z1, x2, z2], 0, 0.9, "#2f6fb5", 0, 0.03); k.slab([x1, z1, x2 - 0.22, z2], 0.88, H, "#3a7ec6", 0, 0.03); k.box(x2 - 0.15, 0.9, z, 0.34, 0.04, 0.7, "#dfe5ec", { r: 0.01 });
    k.label("atm", [x2 - 0.215, 1.24, z], [1, 0], 0.52, 0.34, screen("#0d3157", "提款機", "請插入卡片"));
    for (let i = 0; i < 12; i++) k.box(x2 - 0.2 + (i % 4) * 0.055, 0.935, z - 0.1 + Math.floor(i / 4) * 0.06, 0.04, 0.018, 0.04, i === 11 ? "#3fae6a" : "#8f98a5"); k.box(x2 - 0.05, 0.935, z + 0.22, 0.03, 0.03, 0.16, "#22242b");
    k.text("ATM", [x2 - 0.215, H + 0.13, z], [1, 0], 0.62, 0.22, "#2f6fb5", "#ffffff"); k.box(x1 + 0.24, H, z, 0.44, 0.25, 0.68, "#2f6fb5");
  }
  {
    const [x1, z1, x2, z2] = p.ibon.rect, H = p.ibon.h, z = (z1 + z2) / 2;
    k.slab([x1, z1, x2, z2], 0, 0.95, "#f4f4f2", 0, 0.04); k.slab([x1, z1, x2 - 0.25, z2], 0.9, H, "#f4f4f2", 0, 0.04); k.box(x2 - 0.14, 0.94, z, 0.3, 0.03, 0.5, "#e9842c", { r: 0.01 });
    k.label("ibon", [x2 - 0.242, 1.2, z], [1, 0], 0.48, 0.36, screen("#e9842c", "ibon", "列印．買票．繳費")); k.box(x2 - 0.02, 0.5, z, 0.05, 0.06, 0.36, "#3a3b42"); k.box(x2 + 0.03, 0.53, z, 0.14, 0.006, 0.24, "#ffffff");
  }
  // Giá tạp chí cạnh cửa kính
  {
    const [x1, z1, x2, z2] = p.magazines.rect;
    k.slab([x1, z2 - 0.05, x2, z2], 0, p.magazines.h, "#c9ccd3");
    for (let j = 0; j < 3; j++) { k.slab([x1, z1 + j * 0.1, x2, z2], 0.2 + j * 0.3, 0.23 + j * 0.3, "#e5e7ea"); for (let x = x1 + 0.13; x < x2 - 0.08; x += 0.225) { const c = pick(BRIGHT); k.add(box(0.2, 0.27, 0.012), c, [x, 0.37 + j * 0.3, z1 + 0.06 + j * 0.1], [-0.28, 0, 0]); k.add(box(0.15, 0.05, 0.014), "#fffaf0", [x, 0.45 + j * 0.3, z1 + 0.04 + j * 0.1], [-0.28, 0, 0]); } }
  }
  k.hang("營業中", [24.2, 2.0, -5.35], [0, 1], 0.7, 0.28, "#fff6df", "#c0301c", 2.6);
  // Giỏ mua hàng cạnh cửa
  for (let i = 0; i < 4; i++) { k.box(24.6, 0.02 + i * 0.07, -5.75, 0.42, 0.2, 0.3, "#3fae8f", { r: 0.03 }); } k.box(24.6, 0.27, -5.75, 0.36, 0.17, 0.24, "#2a7c66");
  return { base: k.finish(1024), see };
}

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
// Gói bánh phồng ở giữa
function pillow(w: number, h: number) {
  const g = new THREE.SphereGeometry(0.5, 10, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const f = (v: number) => Math.sign(v) * Math.pow(Math.abs(v) * 2, 0.45) * 0.5; p.setXYZ(i, f(p.getX(i)) * w, f(p.getY(i)) * h, p.getZ(i) * 0.1); }
  g.computeVertexNormals(); return g;
}
function ladle() { return new THREE.CylinderGeometry(0.008, 0.008, 0.34, 6); }
const screen = (bg: string, big: string, small: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(255,255,255,.14)"; c.fillRect(0, h * 0.62, w, h * 0.38);
  const f = '"PingFang TC","Noto Sans TC",sans-serif'; c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${h * 0.34}px Arial,${f}`; c.fillText(big, w / 2, h * 0.34); c.font = `700 ${Math.min(h * 0.17, w / small.length * 0.88)}px ${f}`; c.fillText(small, w / 2, h * 0.8);
};
