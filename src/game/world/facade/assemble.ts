// Đọc mapLayout.ts (nhà ở đâu) và facades.ts (trông thế nào) rồi xếp thành mặt tiền 3D.
import * as THREE from "three";
import { buildings, FLOOR_H, poles, trees, type Building, type P } from "../../../data/mapLayout";
import { looks, type Look, type Sign } from "../../../data/facades";
import { rooms } from "../../../data/interiors";
import { seeded } from "../paint";
import { Face, Pile, Sheet, tone, type V3 } from "./build";
import { art, graffiti, inside, signboard, tag } from "./draw";

const WALLS = ["tile", "brick", "panel", "plain", "shutter"] as const;
type Wall = (typeof WALLS)[number];
type Hole = [number, number, number, number]; // vùng đã có bảng lớn, không đặt cửa sổ

const inPoly = (x: number, z: number, poly: P[]) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
  }
  return c;
};
function outside(x: number, z: number): "front" | "alley" | null {
  if (buildings.some((b) => inPoly(x, z, b.poly))) return null;
  if (x > 16 && x < 20 && z > 5 && z < 50) return "alley";
  const street = (Math.abs(x) < 6 && z > -31 && z < 50) || (Math.abs(x) < 34 && Math.abs(z) < 5) || (Math.abs(x) < 11 && Math.abs(z) < 10);
  return street || (x > -9 && x < 34 && z > 50 && z < 72) ? "front" : null;
}

export function assemble() {
  const wall = Object.fromEntries(WALLS.map((w) => [w, new Pile()])) as Record<Wall, Pile>;
  const solid = new Pile(), light = new Pile(), signs = new Pile(), pictures = new Pile(), halo = new Pile(), roof = new Pile(), clear = new Pile();
  const signSheet = new Sheet(), artSheet = new Sheet();
  let wallArt = 0;
  const bulbs: number[] = [], lanterns: V3[] = [], tanks: V3[] = [];
  const screens: { name: "mall" | "clock" | "tower"; at: V3; turn: number; w: number; h: number }[] = [];

  // Dán một bức vẽ lên tường; n là hướng mặt biển quay ra
  const paste = (pile: Pile, sheet: Sheet, key: string, c: V3, n: P, w: number, h: number, k: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) => {
    const rx = (n[1] * w) / 2, rz = (-n[0] * w) / 2;
    sheet.add(`${key}|${w.toFixed(1)}|${h.toFixed(1)}`, w, h, draw, ([u1, v1, u2, v2]) =>
      pile.quad([c[0] - rx, c[1] - h / 2, c[2] - rz], [c[0] + rx, c[1] - h / 2, c[2] + rz], [c[0] + rx, c[1] + h / 2, c[2] + rz], [c[0] - rx, c[1] + h / 2, c[2] - rz], [n[0], 0, n[1]], tone("#ffffff", k), [u1, v1, u2, v1, u2, v2, u1, v2]));
  };
  const aura = (f: Face, u: number, y: number, o: number, w: number, h: number, color: string, k: number) => f.flat(halo, u - w / 2, u + w / 2, y - h / 2, y + h / 2, o, tone(color, k));
  const pool = (x: number, z: number, s: number, color: string, k: number) => halo.quad([x - s, 0.045, z + s], [x + s, 0.045, z + s], [x + s, 0.045, z - s], [x - s, 0.045, z - s], [0, 1, 0], tone(color, k));

  const fascia = (f: Face, s: Sign, u: number, w: number, y1: number, y2: number, o: number) => {
    f.box(solid, u - w / 2, u + w / 2, y1, y2, 0, o, tone(s.bg, 0.8));
    paste(signs, signSheet, `${s.t}${s.bg}-`, f.at(u, (y1 + y2) / 2, o + 0.01), f.n, w, y2 - y1, s.neon ? 1 : 0.9, signboard(s, false));
    aura(f, u, (y1 + y2) / 2, o + 0.06, w * 1.25, (y2 - y1) * 3, s.neon ? s.fg : s.bg === "#ffffff" ? "#fff6e0" : s.bg, s.neon ? 0.3 : 0.13);
  };

  const blade = (f: Face, s: Sign & { at: number; y?: number; h?: number }) => {
    const h = Math.min(s.h ?? 3.2, f.H - (s.y ?? 4.3) - 0.2), w = Math.max(0.78, Math.min(1.15, (h / [...s.t].length) * 0.95)), y = (s.y ?? 4.3) + h / 2, o = 0.2 + w / 2;
    // nhích dọc tường để không đâm vào cột đèn hay tán cây
    let u = s.at * f.L, best = -9;
    for (let step = 0; step <= 8; step++) for (const side of [1, -1]) {
      const v = s.at * f.L + side * step * 0.35;
      if (v < 0.25 || v > f.L - 0.25) continue;
      const [x, , z] = f.at(v, 0, o);
      const room = Math.min(0, ...poles.map((p) => Math.hypot(p.x - x, p.z - z) - 1), ...trees.map((p) => Math.hypot(p[0] - x, p[1] - z) - 1.75)) - step * 0.05;
      if (room > best) { best = room; u = v; }
    }
    f.box(solid, u - 0.12, u + 0.12, y - h / 2, y + h / 2, 0.2, 0.2 + w, tone(s.bg, 0.7));
    f.box(solid, u - 0.03, u + 0.03, y + h / 2 - 0.35, y + h / 2 - 0.27, 0, 0.2, tone("#3a3742")); f.box(solid, u - 0.03, u + 0.03, y - h / 2 + 0.27, y - h / 2 + 0.35, 0, 0.2, tone("#3a3742"));
    for (const side of [-1, 1]) {
      const c = f.at(u + side * 0.135, y, o);
      paste(signs, signSheet, `${s.t}${s.bg}|`, c, [f.t[0] * side, f.t[1] * side], w, h, s.neon ? 1 : 0.92, signboard(s, true));
    }
    const [x, , z] = f.at(u, 0, o + 0.4);
    if (s.neon) { aura(f, u, y, 0.16, w * 3.4, h * 1.5, s.fg, 0.34); pool(x, z, 2.6, s.fg, 0.16); } else aura(f, u, y, 0.16, w * 2.6, h * 1.35, s.bg === "#ffffff" ? "#fff2d8" : s.bg, 0.12);
  };

  const frame = (f: Face, u1: number, u2: number, y1: number, y2: number, c: THREE.Color, t = 0.07, o = 0.11) => {
    f.box(solid, u1 - t, u1, y1 - t, y2 + t, 0, o, c); f.box(solid, u2, u2 + t, y1 - t, y2 + t, 0, o, c);
    f.box(solid, u1, u2, y2, y2 + t, 0, o, c); f.box(solid, u1, u2, y1 - t, y1, 0, o, c);
  };
  const glass = (f: Face, u1: number, u2: number, y1: number, y2: number, o: number, on: boolean, r: () => number, cool = 0.2) => {
    if (!on) return f.flat(light, u1, u2, y1, y2, o, [tone("#1d1d31"), tone("#3b3658")]);
    const c = r() < cool ? "#a9dcec" : r() < 0.5 ? "#ffcf86" : "#ffb560", k = 0.72 + r() * 0.3;
    f.flat(light, u1, u2, y1, y2, o, [tone(c, k * 0.72), tone(c, k)]);
    if (r() < 0.5) { const a = (u2 - u1) * (0.16 + r() * 0.16); const dark = tone(r() < 0.5 ? "#a4584a" : "#8f7a5c"); f.flat(light, u1, u1 + a, y1, y2, o + 0.01, dark); f.flat(light, u2 - a, u2, y1, y2, o + 0.01, dark); }
  };

  const hits = (holes: Hole[], u1: number, u2: number, y1: number, y2: number) => holes.some(([a, b, c, d]) => u1 < b && u2 > a && y1 < d && y2 > c);

  function windows(f: Face, look: Look, floors: number, holes: Hole[], r: () => number, lit = look.lit ?? 0.5) {
    const n = Math.max(1, Math.round(f.L / 2.7)), bay = f.L / n, w = Math.min(1.8, bay - 0.75), pale = tone("#cfcad3"), iron = tone("#8f8b97");
    for (let k = 1; k < floors; k++) for (let i = 0; i < n; i++) {
      const u1 = i * bay + (bay - w) / 2, u2 = u1 + w, y1 = k * FLOOR_H + 1.0, y2 = y1 + 1.6;
      if (hits(holes, u1, u2, y1 - 0.5, y2)) continue;
      const on = r() < lit;
      glass(f, u1, u2, y1, y2, 0.02, on, r);
      frame(f, u1, u2, y1, y2, pale);
      f.box(solid, (u1 + u2) / 2 - 0.03, (u1 + u2) / 2 + 0.03, y1, y2, 0.02, 0.09, pale);
      f.box(solid, u1 - 0.14, u2 + 0.14, y1 - 0.16, y1 - 0.07, 0, 0.2, tone(look.trim, 1.1));
      if (r() < (look.ac ?? 0)) { // máy lạnh treo ngoài cửa sổ
        const a = u1 + r() * (w - 0.85), y = y1 - 0.72;
        f.box(solid, a, a + 0.85, y, y + 0.52, 0.05, 0.42, tone("#d6d3da")); f.flat(solid, a + 0.38, a + 0.78, y + 0.06, y + 0.46, 0.425, tone("#77737f"));
      } else if (r() < 0.22) for (let b = 0; b <= 6; b++) { const u = u1 + (w * b) / 6; f.box(solid, u - 0.012, u + 0.012, y1 - 0.05, y2 + 0.02, 0.28, 0.305, iron); } // song sắt kiểu Đài Loan
      if (r() < 0.25) f.box(solid, u1 - 0.15, u2 + 0.15, y2 + 0.12, y2 + 0.17, 0, 0.62, tone(["#5f8f86", "#8a6a52", "#6d7690"][Math.floor(r() * 3)]));
    }
  }

  function curtain(f: Face, look: Look, y1: number, y2: number, holes: Hole[], r: () => number, tint: string) {
    const n = Math.max(2, Math.round(f.L / 1.5)), a = f.L / n, m = Math.max(1, Math.round((y2 - y1) / 1.9)), b = (y2 - y1) / m;
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const u = i * a, y = y1 + j * b;
      if (hits(holes, u + 0.1, u + a - 0.1, y + 0.1, y + b - 0.1)) continue;
      const on = r() < (look.lit ?? 0.5) * 0.75, k = 0.5 + r() * 0.35;
      f.flat(light, u, u + a, y, y + b, 0.03, on ? [tone("#ffcb86", k * 0.8), tone("#ffe2ae", k + 0.1)] : [tone(tint, 0.34), tone(tint, 0.62)]);
    }
    for (let i = 0; i <= n; i++) if (!hits(holes, i * a - 0.01, i * a + 0.01, y1 + 0.5, y2 - 0.5)) f.box(solid, i * a - 0.035, i * a + 0.035, y1, y2, 0.02, 0.12, tone(look.trim, 1.2));
    for (let j = 0; j <= m; j++) if (!holes.length) f.box(solid, 0, f.L, y1 + j * b - 0.035, y1 + j * b + 0.035, 0.02, 0.1, tone(look.trim, 1.2));
  }

  function shutters(f: Face, look: Look, id: string, main: boolean) {
    const n = Math.max(1, Math.round(f.L / 3.3)), bay = f.L / n, c = tone(look.shutter ?? "#8a8692", 1.15), trim = tone(look.trim, 1.15);
    for (let i = 0; i <= n; i++) { const u = Math.max(0.16, Math.min(f.L - 0.16, i * bay)); f.box(solid, u - 0.16, u + 0.16, 0, 2.85, 0, 0.18, trim); }
    for (let i = 0; i < n; i++) {
      const u1 = i * bay + 0.16, u2 = (i + 1) * bay - 0.16;
      f.flat(wall.shutter, u1, u2, 0, 2.6, 0.03, [tone(look.shutter ?? "#8a8692", 0.85), c], [u1, 0, u2, 0, u2, 2.6, u1, 2.6]);
      f.box(solid, u1, u2, 2.58, 2.86, 0.02, 0.16, tone(look.trim, 0.9)); // hộp cuốn cửa
      f.box(solid, u1, u2, 0, 0.07, 0.03, 0.09, tone("#55515e"));
    }
    if (look.sign.t) {
      const i = Math.floor((n - 1) / 2), u = (i + 0.5) * bay;
      paste(signs, signSheet, "rest", f.at(u, 1.55, 0.06), f.n, 1.05, 0.48, 0.9, tag("休息中", "#fbf3e2", "#b3261a"));
      if (main) aura(f, u, 1.55, 0.09, 2, 1.3, "#ffe0a8", 0.1);
    }
    if (id === "cinema") for (const [i, k] of [[0, "tea"], [n - 1, "travel"]] as const) {
      const u = (i + 0.5) * bay + (i ? 0.6 : -0.6);
      paste(pictures, artSheet, `poster-${k}`, f.at(u, 1.5, 0.11), f.n, 1.9, 1.3, 1, art[k]); frame(f, u - 0.95, u + 0.95, 0.85, 2.15, tone("#c99a3a"), 0.06, 0.13);
    }
  }

  function shop(f: Face, look: Look, b: Building, seed: number) {
    const d = b.door!, hasDoor = Math.hypot(d.out[0] - f.n[0], d.out[1] - f.n[1]) < 0.01, trim = tone(look.trim, 1.15);
    const mid = hasDoor ? (d.x - f.a[0]) * f.t[0] + (d.z - f.a[1]) * f.t[1] : 0;
    const parts: [number, number][] = hasDoor ? [[0.25, mid - d.w / 2 - 0.2], [mid + d.w / 2 + 0.2, f.L - 0.25]] : f.L > 5 ? [[0.25, f.L / 2 - 0.1], [f.L / 2 + 0.1, f.L - 0.25]] : [[0.25, f.L - 0.25]];
    const real = b.id in rooms; // quán vào được: chừa trống cửa và lắp kính trong suốt
    if (real) {
      const edges = [0, ...parts.flat(), f.L], gap = hasDoor ? [mid - d.w / 2, mid + d.w / 2] : [-1, -1];
      for (let i = 0; i < edges.length; i += 2) { // trụ tường ở những chỗ không có kính
        for (const [a, c] of hasDoor && edges[i] < gap[0] && edges[i + 1] > gap[1] ? [[edges[i], gap[0]], [gap[1], edges[i + 1]]] : [[edges[i], edges[i + 1]]]) if (c - a > 0.01) f.box(solid, a, c, 0, 2.86, -0.14, 0.02, trim);
      }
      f.box(solid, 0, f.L, 2.72, 2.9, -0.14, 0.02, trim);
      if (hasDoor) f.box(solid, gap[0], gap[1], d.h, 2.8, -0.14, 0.05, trim);
    } else f.box(solid, 0, f.L, 0, 0.14, 0, 0.1, tone(look.trim, 0.8));
    for (const [u1, u2] of parts) {
      if (u2 - u1 < 0.5) { f.box(solid, u1, u2, 0, 2.8, real ? -0.14 : 0, 0.12, trim); continue; }
      f.box(solid, u1 - 0.05, u2 + 0.05, 0, 0.42, real ? -0.14 : 0, 0.16, trim);
      if (real) f.flat(clear, u1, u2, 0.43, 2.73, 0.03, tone("#ffffff"));
      else paste(pictures, artSheet, `in-${b.id}-${u1.toFixed(1)}-${f.L.toFixed(1)}`, f.at((u1 + u2) / 2, 1.58, 0.03), f.n, u2 - u1, 2.3, 1, inside(look.inside ?? "shelves", seed + Math.round(u1 * 7)));
      frame(f, u1, u2, 0.43, 2.73, trim, 0.08, 0.14);
      const cuts = Math.round((u2 - u1) / 1.5);
      for (let i = 1; i < cuts; i++) { const u = u1 + ((u2 - u1) * i) / cuts; f.box(solid, u - 0.03, u + 0.03, 0.43, 2.73, 0.02, 0.1, trim); }
      const [x, , z] = f.at((u1 + u2) / 2, 0, 1.3); pool(x, z, 2.4, "#ffc47a", 0.2);
    }
    if (hasDoor) {
      const u1 = mid - d.w / 2, u2 = mid + d.w / 2;
      if (!real) paste(pictures, artSheet, `door-${b.id}`, f.at(mid, d.h / 2, 0.02), f.n, d.w, d.h, 1, inside(look.inside ?? "shelves", seed + 50));
      for (const u of [u1 - 0.12, u2]) f.box(solid, u, u + 0.12, 0, d.h + 0.12, 0, 0.2, trim);
      f.box(solid, u1, u2, d.h, d.h + 0.12, 0, 0.2, trim);
      if (!real) f.box(solid, mid - 0.04, mid + 0.04, 0, d.h, 0.02, 0.1, trim);
      if (!real) for (const s of [-0.14, 0.14]) f.box(solid, mid + s - 0.018, mid + s + 0.018, 0.85, 1.45, 0.1, 0.15, tone("#e8e4ea"));
      f.box(solid, u1 - 0.12, u2 + 0.12, d.h + 0.1, 2.85, 0, 0.14, trim);
      if (!real) paste(signs, signSheet, "soon", f.at(mid - d.w / 4, 1.75, 0.07), f.n, 0.8, 0.38, 0.95, tag("準備中", "#fbf3e2", "#1f6f8a"));
      const [x, , z] = f.at(mid, 0, 1.5); pool(x, z, 3.2, "#ffcf8a", 0.34);
    }
  }

  buildings.forEach((b, index) => {
    const look = looks[b.id], H = b.floors * FLOOR_H, r = seeded(index * 977 + 13), paint = tone(look.color, 1.08);
    const faces: { f: Face; side: "front" | "alley" | null }[] = b.poly.map(([ax, az], i) => {
      const [bx, bz] = b.poly[(i + 1) % b.poly.length], L = Math.hypot(bx - ax, bz - az);
      let n: P = [-(bz - az) / L, (bx - ax) / L];
      if (inPoly((ax + bx) / 2 + n[0] * 0.05, (az + bz) / 2 + n[1] * 0.05, b.poly)) n = [-n[0], -n[1]];
      const t: P = [n[1], -n[0]], along = (bx - ax) * t[0] + (bz - az) * t[1] > 0;
      const a: P = along ? [ax, az] : [bx, bz];
      return { f: new Face(a, t, n, L, H), side: outside((ax + bx) / 2 + n[0] * 1.2, (az + bz) / 2 + n[1] * 1.2) };
    });
    const fronts = faces.filter((x) => x.side === "front");
    const main = (b.door ? fronts.find((x) => Math.hypot(b.door!.out[0] - x.f.n[0], b.door!.out[1] - x.f.n[1]) < 0.01) : undefined) ?? [...fronts].sort((p, q) => q.f.L - p.f.L)[0];
    // biển dọc treo ở mặt dài nhất, không treo ở góc vát
    const hang = [...fronts].sort((p, q) => q.f.L - p.f.L)[0];

    for (const { f, side } of faces) {
      const isMain = f === main?.f, u0 = r() * 4;
      const from = b.id in rooms && side === "front" ? 2.8 : 0;
      f.flat(wall[look.wall], 0, f.L, from, H, 0, [tone(look.color, side ? 0.82 : 0.6), side ? paint : tone(look.color, 0.75)], [u0 / 4, from / 4, (u0 + f.L) / 4, from / 4, (u0 + f.L) / 4, H / 4, u0 / 4, H / 4]);
      f.box(solid, 0, f.L, H, H + 0.5, -0.22, 0.06, tone(look.color, 0.8));
      if (!side) continue;
      if (side === "alley") {
        windows(f, { ...look, ac: 0.9 }, b.floors, [], r, 0.35);
        for (let u = 2; u < f.L - 1.5; u += 6.5) { // cửa sau, ống nước, tranh phun sơn
          f.box(solid, u - 0.5, u + 0.5, 0, 2.15, 0, 0.08, tone(["#4f6d78", "#7a4b3d", "#5c5a68"][Math.floor(r() * 3)]));
          f.box(solid, u + 1.5, u + 1.62, 0, H, 0.02, 0.14, tone("#a9a5b0"));
          if (u + 5.6 < f.L && r() < 0.5) { const k = wallArt++ % 4; paste(signs, signSheet, `graf${k}`, f.at(u + 3.6, 1.35, 0.03), f.n, 2.9, 1.5, 0.6, graffiti(k)); }
        }
        continue;
      }

      const holes: Hole[] = [];
      f.box(solid, 0, f.L, 3.78, 3.92, 0, 0.2, tone(look.trim, 1.05));
      if (look.ground === "shop") shop(f, look, b, index * 31);
      else if (look.ground === "columns") {
        const n = Math.round(f.L / 3.6);
        for (let i = 0; i < n; i++) f.flat(light, (i * f.L) / n, ((i + 1) * f.L) / n, 0, 3.2, 0.02, [tone("#2b2836"), tone(i % 3 === 1 ? "#d9a870" : "#4a4658")]);
        for (let i = 0; i <= n; i++) { const u = Math.max(0.35, Math.min(f.L - 0.35, (i * f.L) / n)); f.box(solid, u - 0.35, u + 0.35, 0, 3.25, 0, 0.28, tone(look.trim)); }
        f.box(solid, 0, f.L, 3.2, 3.8, 0, 0.28, tone(look.trim, 0.95));
      } else shutters(f, look, b.id, isMain);

      // Biển ngang trên cửa
      const w = Math.min(7.4, f.L - 0.5);
      if (look.ground !== "columns" && look.sign.t && f.L > 3) fascia(f, look.sign, f.L / 2, w, 2.9, 3.74, 0.32);
      if (look.ground === "columns") { // tên tòa nhà là chữ nổi trên tường trắng
        const s = { t: look.sign.t, bg: look.color, fg: look.sign.fg }; paste(signs, signSheet, `${s.t}name`, f.at(f.L * (b.id === "mall-a" ? 0.27 : 0.5), 5.1, 0.03), f.n, 6.4, 1.25, 0.95, (c, ww, hh) => { c.fillStyle = "#d9d3de"; c.fillRect(0, 0, ww, hh); signboard({ ...s, bg: "#d9d3de" }, false)(c, ww, hh); });
      }
      if (look.awning && f.L > 3) {
        const n = Math.round(f.L / 0.45), a = f.L / n;
        for (let i = 0; i < n; i++) {
          const c = tone(look.awning[i % 2], 0.95), u1 = i * a, u2 = u1 + a;
          solid.quad(f.at(u1, 2.46, 1.15), f.at(u2, 2.46, 1.15), f.at(u2, 2.88, 0.3), f.at(u1, 2.88, 0.3), [f.n[0] * 0.44, 0.9, f.n[1] * 0.44], c);
          f.flat(solid, u1, u2, 2.28, 2.46, 1.15, tone(look.awning[i % 2], 0.85));
        }
      }

      // Màn hình LED
      if (b.id === "mall-a") { const s = { w: 11, h: 6.2 }, u = f.L * 0.5, y = 9.6; holes.push([u - 6, u + 6, 6, 13.2]); screens.push({ name: "mall", at: f.at(u, y, 0.32), turn: Math.atan2(f.n[0], f.n[1]), ...s }); f.box(solid, u - s.w / 2 - 0.25, u + s.w / 2 + 0.25, y - s.h / 2 - 0.25, y + s.h / 2 + 0.25, 0, 0.3, tone("#2c2a33")); aura(f, u, y, 0.4, s.w * 1.5, s.h * 1.7, "#c77bff", 0.2); const [x, , z] = f.at(u, 0, 5); pool(x, z, 7, "#b06bff", 0.16); }
      if (b.id === "clock" && f.L < 6) { const u = f.L / 2, y = 7.6; holes.push([0, f.L, 4, 11]); screens.push({ name: "clock", at: f.at(u, y, 0.36), turn: Math.atan2(f.n[0], f.n[1]), w: 4.8, h: 4.8 }); f.box(solid, 0.2, f.L - 0.2, 4.9, 10.3, 0, 0.34, tone("#17151c")); aura(f, u, y, 0.45, 9, 9, "#7fb6ff", 0.22); const [x, , z] = f.at(u, 0, 4); pool(x, z, 6, "#8fa8ff", 0.18); }
      if (b.id === "apollo" && f.n[1] > 0.9) { const u = 2.1, y = 9.5; holes.push([0.2, 4, 4, 15]); screens.push({ name: "tower", at: f.at(u, y, 0.36), turn: Math.atan2(f.n[0], f.n[1]), w: 3.2, h: 9.6 }); f.box(solid, u - 1.75, u + 1.75, 4.5, 14.5, 0, 0.34, tone("#1b1922")); aura(f, u, y, 0.45, 7, 14, "#ff8ac0", 0.2); const [x, , z] = f.at(u, 0, 3); pool(x, z, 5, "#ff8ac0", 0.16); }
      if (look.board && isMain) {
        const q = look.board, u1 = f.L * q.from, u2 = f.L * q.to, y = q.y + q.h / 2;
        holes.push([u1 - 0.2, u2 + 0.2, q.y - 0.3, q.y + q.h + 0.3]);
        f.box(solid, u1 - 0.1, u2 + 0.1, q.y - 0.1, q.y + q.h + 0.1, 0, 0.24, tone("#37343f"));
        paste(pictures, artSheet, `board-${q.art}`, f.at((u1 + u2) / 2, y, 0.25), f.n, u2 - u1, q.h, 0.95, art[q.art]);
        for (let i = 0; i < 4; i++) { const u = u1 + ((u2 - u1) * (i + 0.5)) / 4; f.box(solid, u - 0.03, u + 0.03, q.y + q.h + 0.3, q.y + q.h + 0.36, 0, 1.3, tone("#4a4652")); f.box(light, u - 0.2, u + 0.2, q.y + q.h + 0.24, q.y + q.h + 0.32, 1.1, 1.36, tone("#fff1cf")); aura(f, u, q.y + q.h - 0.4, 0.3, 3, 3.4, "#fff0cf", 0.16); }
      }

      // Tầng trên
      if (look.upper === "windows") windows(f, look, b.floors, holes, r);
      else if (look.upper === "glass") curtain(f, look, 4.1, H - 0.3, holes, r, b.id === "ktv" ? "#8a55d8" : b.id === "living" ? "#8fd6cf" : "#7c93b8");
      else if (look.upper === "slats") {
        const n = Math.round(f.L / 0.5), blue = ["#2456a8", "#4d8fe0", "#1b3566", "#7fb8f2"];
        for (let i = 0; i < n; i++) f.box(solid, i * 0.5 + 0.1, i * 0.5 + 0.38, 4.1, H - 0.2, 0, 0.3, tone(blue[Math.floor(r() * 4)], 1.05));
      } else if (look.upper === "arch") popmart(f, f.L > 7.03, H);
      if (b.id === "ktv") for (let k = 1; k < b.floors; k++) { const c = tone(k % 2 ? "#ff5fc8" : "#5fe6ff", 1.15); f.box(light, 0, f.L, k * FLOOR_H + 0.2, k * FLOOR_H + 0.28, 0.12, 0.2, c); aura(f, f.L / 2, k * FLOOR_H + 0.24, 0.22, f.L * 1.1, 1.8, k % 2 ? "#ff5fc8" : "#5fe6ff", 0.28); }
      if (b.id === "popmart" || b.id === "cinema") for (let u = f.L / 2 - w / 2; u <= f.L / 2 + w / 2 + 0.01; u += 0.27) { bulbs.push(...f.at(u, 2.86, 0.37), ...f.at(u, 3.79, 0.37)); }
      if (b.id === "xingfutang") {
        f.box(solid, 0, f.L, 2.82, 2.9, 0.1, 1.15, tone("#2a1712"));
        const n = Math.round(f.L / 0.62); for (let i = 0; i < n; i++) lanterns.push(f.at(((i + 0.5) * f.L) / n, 2.52, 0.95));
        aura(f, f.L / 2, 2.6, 1.0, f.L * 1.15, 2.4, "#ff5a2e", 0.28); const [x, , z] = f.at(f.L / 2, 0, 1.4); pool(x, z, f.L * 0.6, "#ff8a4a", 0.26);
      }
    }
    if (hang) for (const s of look.blades) blade(hang.f, s);

    // Mái và đồ trên mái
    const flat = b.poly.map(([x, z]) => new THREE.Vector2(x, -z)), dark = tone(look.color, 0.42);
    for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) { const [p, q, s] = t.map((i): V3 => [b.poly[i][0], H + 0.02, b.poly[i][1]]); roof.quad(p, q, s, s, [0, 1, 0], dark); }
    if (main) {
      const f = main.f;
      if (look.roof === "tank") for (const u of [0.25, 0.25 + 1.5 / f.L]) { const [x, y, z] = f.at(u * f.L, H, -1.6); tanks.push([x, y, z]); }
      if (look.roof === "shed") { const u = f.L * 0.5; f.box(solid, u, Math.min(f.L - 0.4, u + 3.4), H, H + 2.1, -4, -1.4, tone("#7f8f95")); f.box(solid, u - 0.2, Math.min(f.L - 0.2, u + 3.6), H + 2.1, H + 2.2, -4.2, -1.1, tone("#5d8a80")); f.flat(light, u + 0.5, u + 1.3, H + 0.8, H + 1.6, -1.39, tone("#ffc878", 0.8)); }
    }
  });

  // Mặt tiền cửa hàng hộp mù: gạch sẫm, cửa vòm vàng, đồng hồ tròn
  function popmart(f: Face, corner: boolean, H: number) {
    const gold = tone("#c08a4a", 1.1), hot = tone("#ffe65a", 1.05), low = tone("#e9b62e", 0.9), stone = tone("#8b858f");
    const pane = (u1: number, u2: number, y1: number, y2: number, arch: boolean) => {
      f.flat(light, u1, u2, y1, y2, 0.03, [low, hot]);
      const m = (u1 + u2) / 2, R = (u2 - u1) / 2;
      if (arch) for (let i = 0; i < 10; i++) {
        const p = (i * Math.PI) / 10, q = ((i + 1) * Math.PI) / 10;
        light.quad(f.at(m, y2, 0.03), f.at(m + Math.cos(p) * R, y2 + Math.sin(p) * R, 0.03), f.at(m + Math.cos(q) * R, y2 + Math.sin(q) * R, 0.03), f.at(m, y2, 0.03), f.out, hot);
        solid.quad(f.at(m + Math.cos(p) * R, y2 + Math.sin(p) * R, 0.12), f.at(m + Math.cos(p) * (R + 0.14), y2 + Math.sin(p) * (R + 0.14), 0.12), f.at(m + Math.cos(q) * (R + 0.14), y2 + Math.sin(q) * (R + 0.14), 0.12), f.at(m + Math.cos(q) * R, y2 + Math.sin(q) * R, 0.12), f.out, gold);
      }
      f.box(solid, u1 - 0.12, u1, y1, y2, 0, 0.12, gold); f.box(solid, u2, u2 + 0.12, y1, y2, 0, 0.12, gold); f.box(solid, u1 - 0.2, u2 + 0.2, y1 - 0.14, y1, 0, 0.3, stone);
      if (!arch) f.box(solid, u1 - 0.12, u2 + 0.12, y2, y2 + 0.12, 0, 0.12, gold);
      f.box(solid, m - 0.03, m + 0.03, y1, y2 + (arch ? R : 0), 0.03, 0.1, gold);
      for (let y = y1 + 0.85; y < y2; y += 0.85) f.box(solid, u1, u2, y - 0.025, y + 0.025, 0.03, 0.09, gold);
      for (let i = 0; i <= 9; i++) { const u = u1 + ((u2 - u1) * i) / 9; f.box(solid, u - 0.015, u + 0.015, y1, y1 + 0.55, 0.36, 0.39, tone("#26232b")); }
      f.box(solid, u1 - 0.05, u2 + 0.05, y1 + 0.55, y1 + 0.6, 0.35, 0.4, tone("#26232b"));
    };
    if (corner) {
      pane(1.3, 2.9, 5, 9.6, true); pane(f.L - 2.9, f.L - 1.3, 5, 9.6, true);
      const m = f.L / 2, y = 12.5, R = 1.05;
      for (let i = 0; i < 28; i++) { const p = (i * Math.PI) / 14, q = ((i + 1) * Math.PI) / 14; const at = (k: number, a: number, o: number) => f.at(m + Math.cos(a) * k, y + Math.sin(a) * k, o); light.quad(at(0, 0, 0.1), at(R, p, 0.1), at(R, q, 0.1), at(0, 0, 0.1), f.out, tone("#fff3d6", 0.95)); solid.quad(at(R, p, 0.16), at(R + 0.16, p, 0.16), at(R + 0.16, q, 0.16), at(R, q, 0.16), f.out, tone("#d7d2da")); }
      for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, u = m + Math.cos(a) * 0.86, v = y + Math.sin(a) * 0.86; f.box(solid, u - 0.045, u + 0.045, v - 0.045, v + 0.045, 0.1, 0.13, tone("#26232b")); }
      f.box(solid, m - 0.035, m + 0.035, y, y + 0.75, 0.1, 0.15, tone("#26232b")); f.box(solid, m, m + 0.52, y - 0.035, y + 0.035, 0.1, 0.16, tone("#26232b"));
      aura(f, m, y, 0.2, 4, 4, "#fff0c8", 0.24); aura(f, m, 7.6, 0.2, 7, 9, "#ffd23a", 0.16);
    } else for (const y of [5, 9.6]) { pane(f.L / 2 - 2.3, f.L / 2 - 0.5, y, y + 2.9, false); pane(f.L / 2 + 0.5, f.L / 2 + 2.3, y, y + 2.9, false); }
    for (const y of [8.9, H - 0.5]) if (!corner || y > 9) f.box(solid, 0, f.L, y - 0.1, y + 0.1, 0, 0.16, stone);
    for (const u of [0.16, f.L - 0.16]) f.box(solid, u - 0.16, u + 0.16, 3.9, H, 0, 0.18, stone);
  }

  const signMap = signSheet.finish(2048, 4096, 150), artMap = artSheet.finish(2048, 2048, 110);
  return {
    walls: WALLS.map((k) => ({ kind: k, geometry: wall[k].geometry() })),
    solid: solid.geometry(), light: light.geometry(), signs: signs.geometry(), pictures: pictures.geometry(), halo: halo.geometry(), roof: roof.geometry(), clear: clear.geometry(),
    signMap, artMap, bulbs, lanterns, tanks, screens,
  };
}
