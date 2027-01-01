"use client";

// Giai đoạn này nhà chỉ là khối tạm để kiểm tra tỷ lệ và va chạm.
// Mặt tiền, biển neon và nội thất sẽ thay vào sau.
import { useMemo } from "react";
import * as THREE from "three";
import { buildings, FLOOR_H, type P } from "../../data/mapLayout";
import { painted, seeded } from "./paint";

const TINT: Record<string, string> = {
  "mall-a": "#d9d3df", "mall-b": "#d9d3df", popmart: "#6f6a74", xingfutang: "#a98c7e", living: "#c9b8a2", watsons: "#8fb0b5", net: "#a9a4ac",
  glasses: "#d2cbd4", shoes: "#7c8fb0", apollo: "#9a8478", sports: "#a58e88", clock: "#6d6a80", ktv: "#8f6f9a", cinema: "#8a7480",
};
const OTHERS = ["#a08c94", "#8f8a9e", "#b09a8c", "#7f8796", "#a3909e"];
const box = (x1: number, z1: number, x2: number, z2: number): P[] => [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];

// Nhà phía xa để đường phố không bị cụt
const FAR: { poly: P[]; floors: number }[] = [
  { poly: box(-18, -52, -6, -31), floors: 4 }, { poly: box(6, -52, 18, -31), floors: 5 }, { poly: box(-10, -66, 12, -54), floors: 8 },
  { poly: box(-52, -17, -34, -5), floors: 4 }, { poly: box(-52, 5, -34, 17), floors: 5 }, { poly: box(-68, -8, -56, 9), floors: 8 },
  { poly: box(34, -17, 52, -5), floors: 5 }, { poly: box(34, 5, 52, 17), floors: 4 }, { poly: box(56, -8, 68, 9), floors: 9 },
  { poly: box(34, 20, 50, 46), floors: 6 }, { poly: box(66, 30, 82, 66), floors: 11 }, { poly: box(-60, 52, -26, 71), floors: 6 },
  { poly: box(-72, 98, -44, 112), floors: 7 }, { poly: box(-42, 97, -20, 112), floors: 9 }, { poly: box(-18, 99, 4, 112), floors: 6 },
  { poly: box(6, 97, 24, 112), floors: 10 }, { poly: box(26, 99, 52, 112), floors: 7 }, { poly: box(54, 97, 80, 112), floors: 12 },
];

const BAYS = 5, WIDE = 16, TALL = FLOOR_H * 4;

function walls() {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [];
  const roofs: number[] = [], roofCol: number[] = [];
  const all = [...buildings.map((b, i) => ({ poly: b.poly, h: b.floors * FLOOR_H, tint: TINT[b.id] ?? OTHERS[i % OTHERS.length] })), ...FAR.map((b, i) => ({ poly: b.poly, h: b.floors * FLOOR_H, tint: OTHERS[(i * 3) % OTHERS.length] }))];
  all.forEach(({ poly, h, tint }, n) => {
    const c = new THREE.Color(tint);
    let area = 0;
    poly.forEach(([x, z], i) => { const [a, b] = poly[(i + 1) % poly.length]; area += x * b - a * z; });
    const ring = area > 0 ? [...poly].reverse() : poly;
    let along = n * 3.2;
    ring.forEach(([ax, az], i) => {
      const [bx, bz] = ring[(i + 1) % ring.length], len = Math.hypot(bx - ax, bz - az);
      const nx = -(bz - az) / len, nz = (bx - ax) / len, u1 = along / WIDE, u2 = (along + len) / WIDE, v = h / TALL;
      along += len;
      pos.push(ax, 0, az, bx, 0, bz, bx, h, bz, ax, 0, az, bx, h, bz, ax, h, az);
      uv.push(u1, 0, u2, 0, u2, v, u1, 0, u2, v, u1, v);
      for (let k = 0; k < 6; k++) { nor.push(nx, 0, nz); col.push(c.r, c.g, c.b); }
    });
    const flat = poly.map(([x, z]) => new THREE.Vector2(x, -z));
    for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) for (const i of t) { roofs.push(poly[i][0], h, poly[i][1]); roofCol.push(c.r * 0.5, c.g * 0.5, c.b * 0.5); }
  });
  const make = (p: number[], c: number[]) => new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3)).setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  const wall = make(pos, col).setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)).setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const roof = make(roofs, roofCol);
  return { wall, roof };
}

// Bốn tầng, mỗi tầng năm ô cửa. lights = chỉ vẽ phần phát sáng
function facade(lights: boolean) {
  const W = 1280, H = 1024, fh = H / 4, bw = W / BAYS;
  return painted(W, H, (c) => {
    const r = seeded(41);
    c.fillStyle = lights ? "#000" : "#fff"; c.fillRect(0, 0, W, H);
    for (let f = 0; f < 4; f++)
      for (let b = 0; b < BAYS; b++) {
        const x = b * bw, y = H - (f + 1) * fh, lit = r() < 0.5, warm = r() < 0.72, k = r();
        if (f === 0) { // tầng trệt: cửa cuốn đóng
          if (!lights) {
            c.fillStyle = "#6f6b78"; c.fillRect(x + 14, y + 74, bw - 28, fh - 74);
            for (let s = 0; s < 15; s++) { c.fillStyle = s % 2 ? "#8d8996" : "#7d7986"; c.fillRect(x + 20, y + 80 + s * 11.6, bw - 40, 9); }
            c.fillStyle = "#57536a"; c.fillRect(x, y + 20, bw, 46);
          }
          continue;
        }
        const wx = x + 34, wy = y + 62, ww = bw - 68, wh = 132;
        c.fillStyle = lights ? (lit ? (warm ? `rgba(255,${176 + k * 40},104,1)` : "rgba(150,205,235,.8)") : "#000") : (lit ? "#ffe9c4" : "#3d3a52");
        c.fillRect(wx, wy, ww, wh);
        c.fillStyle = lights ? "#000" : "#d8d2dc";
        c.fillRect(wx + ww / 2 - 3, wy, 6, wh); c.fillRect(wx, wy + 42, ww, 5);
        if (!lights) { c.fillStyle = "rgba(0,0,0,.22)"; c.fillRect(wx - 6, wy + wh, ww + 12, 8); c.fillRect(x, y + fh - 8, bw, 6); if (k > 0.55) { c.fillStyle = "#c9c4cf"; c.fillRect(wx + 8, wy + wh + 12, 62, 34); c.fillStyle = "#8b8792"; c.beginPath(); c.arc(wx + 52, wy + wh + 29, 12, 0, 7); c.fill(); } }
        else if (lit) { c.globalCompositeOperation = "multiply"; const g = c.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, "#fff"); g.addColorStop(1, "#777"); c.fillStyle = g; c.fillRect(wx, wy, ww, wh); c.globalCompositeOperation = "source-over"; }
      }
  }, [1, 1]);
}

export default function Buildings() {
  const g = useMemo(walls, []);
  const t = useMemo(() => ({ map: facade(false), glow: facade(true) }), []);
  return (
    <group>
      <mesh geometry={g.wall}><meshLambertMaterial map={t.map} emissiveMap={t.glow} emissive="#ffffff" emissiveIntensity={0.95} vertexColors /></mesh>
      <mesh geometry={g.roof}><meshBasicMaterial vertexColors side={THREE.DoubleSide} /></mesh>
    </group>
  );
}
