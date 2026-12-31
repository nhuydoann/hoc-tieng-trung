// Nhà cửa: mặt tiền dựng từng ô (cửa sổ lõm, khung, bệ đá, ban công, điều hòa), không dán ảnh cửa sổ lên hộp.
// Quy ước: trong một mặt tiền, x chạy ngang, y lên cao, +z hướng ra ngoài phố.
import { Kit, rgb, type Tint } from "./kit";
import { random } from "./textures";

export type Rect = { x0: number; x1: number; y0: number; y1: number };
export type Side = "S" | "E" | "N" | "W";
const TURN: Record<Side, number> = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 };

export function face(k: Kit, r: Rect, side: Side, h = 0) {
  const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
  if (side === "S") k.place(cx, r.y0, h, 0); else if (side === "N") k.place(cx, r.y1, h, Math.PI);
  else if (side === "E") k.place(r.x1, cy, h, TURN.E); else k.place(r.x0, cy, h, TURN.W);
  return side === "S" || side === "N" ? r.x1 - r.x0 : r.y1 - r.y0;
}

const white = rgb("#e9e6df"), dark = rgb("#33383b"), alu = rgb("#b9bfc1");
let seed = 1;
const rnd = random(4711);

export type Win = { w: number; h: number; sill: number };
type WallOptions = {
  x0: number; x1: number; y0: number; floors: number; fh: number; bay: number; mat: string; win: Win;
  frame?: Tint; trim?: string; tint?: Tint; ac?: number; balcony?: number; lintel?: boolean; skip?: (bay: number, floor: number) => boolean; open?: (bay: number, floor: number) => boolean; simple?: boolean; pilaster?: boolean;
};

export function windowUnit(k: Kit, x0: number, x1: number, y0: number, y1: number, frame: Tint, simple = false, z = -0.24) {
  k.room(x0, x1, y0, y1, z, ++seed);
  const t = 0.06, f = z + 0.07;
  k.box("paint", x0, x0 + t, y0, y1, z, f, { tint: frame, skip: "wkb" }).box("paint", x1 - t, x1, y0, y1, z, f, { tint: frame, skip: "ekb" })
    .box("paint", x0, x1, y0, y0 + t, z, f, { tint: frame, skip: "ewkb" }).box("paint", x0, x1, y1 - t, y1, z, f, { tint: frame, skip: "ewkt" });
  if (simple) return;
  const w = x1 - x0, n = w > 2.2 ? 3 : 2;
  for (let i = 1; i < n; i++) k.box("paint", x0 + (w * i) / n - 0.03, x0 + (w * i) / n + 0.03, y0, y1, z, f - 0.01, { tint: frame, skip: "tbk" });
  const bar = y0 + (y1 - y0) * 0.68;
  k.box("paint", x0, x1, bar - 0.025, bar + 0.025, z, f - 0.015, { tint: frame, skip: "ewk" });
}

export function acUnit(k: Kit, x: number, y: number, z: number) {
  k.box("paint", x - 0.42, x + 0.42, y, y + 0.58, z, z + 0.32, { tint: rgb("#d8d6cf"), low: 0.8 });
  k.box("paint", x - 0.36, x + 0.1, y + 0.06, y + 0.52, z + 0.32, z + 0.335, { tint: rgb("#53585a"), skip: "k" });
  for (let i = 0; i < 4; i++) k.box("paint", x - 0.36, x + 0.1, y + 0.12 + i * 0.1, y + 0.14 + i * 0.1, z + 0.335, z + 0.345, { tint: rgb("#c9c8c2"), skip: "ewk" });
  for (const s of [-0.34, 0.34]) k.box("metal", x + s - 0.02, x + s + 0.02, y - 0.22, y, z, z + 0.3, { tint: 0.6 });
  k.rod("paint", [x + 0.42, y + 0.3, z + 0.1], [x + 0.62, y + 1.5, z + 0.02], 0.025, white, 5);
}

export function wall(k: Kit, o: WallOptions) {
  const n = Math.max(1, Math.round((o.x1 - o.x0) / o.bay)), bay = (o.x1 - o.x0) / n, { w, h, sill } = o.win, frame = o.frame ?? white, trim = o.trim ?? "stone";
  for (let f = 0; f < o.floors; f++) {
    const y = o.y0 + f * o.fh, a = y + sill, b = a + h, top = y + o.fh;
    k.box(o.mat, o.x0, o.x1, y, a, -0.3, 0, { tint: o.tint, skip: "ewkb", low: f ? 1 : 0.72 });
    k.box(o.mat, o.x0, o.x1, b, top, -0.3, 0, { tint: o.tint, skip: "ewkt", high: f === o.floors - 1 ? 0.7 : 1 });
    for (let i = 0; i <= n; i++) {
      const l = i ? o.x0 + (i - 0.5) * bay + w / 2 : o.x0, r = i < n ? o.x0 + (i + 0.5) * bay - w / 2 : o.x1;
      k.box(o.mat, l, r, a, b, -0.3, 0, { tint: o.tint, skip: "tbk" });
    }
    for (let i = 0; i < n; i++) {
      const c = o.x0 + (i + 0.5) * bay;
      if (o.open?.(i, f)) continue; // cửa sổ thật, nhìn vào phòng thật
      if (o.skip?.(i, f)) { k.box(o.mat, c - w / 2, c + w / 2, a, b, -0.3, 0, { tint: o.tint, skip: "ewtbk" }); continue; }
      windowUnit(k, c - w / 2, c + w / 2, a, b, frame, o.simple);
      if (o.simple) continue;
      k.box(trim, c - w / 2 - 0.12, c + w / 2 + 0.12, a - 0.12, a, -0.2, 0.12, { skip: "k" });
      if (o.lintel) k.box(trim, c - w / 2 - 0.18, c + w / 2 + 0.18, b, b + 0.26, -0.2, 0.05, { skip: "k" });
      if (o.ac && rnd() < o.ac) acUnit(k, c + (rnd() - 0.5) * 0.5, a - 0.86, 0.02);
    }
    if (f && !o.simple) k.box(trim, o.x0, o.x1, y - 0.1, y + 0.08, 0, 0.09, { skip: "ewk" });
  }
  if (o.pilaster) for (let i = 0; i <= n; i++) { const c = o.x0 + i * bay; k.box(o.mat, Math.max(o.x0, c - 0.3), Math.min(o.x1, c + 0.3), o.y0, o.y0 + o.floors * o.fh, 0, 0.16, { tint: o.tint, low: 0.8, skip: "kb" }); }
}

// Mái ngói bốn dốc, có hiên
export function hipRoof(k: Kit, r: Rect, h: number, rise: number, eave = 1) {
  k.place(0, 0, 0);
  const x0 = r.x0 - eave, x1 = r.x1 + eave, z0 = -(r.y1 + eave), z1 = -(r.y0 - eave), d = (z1 - z0) / 2, w = (x1 - x0) / 2, zm = (z0 + z1) / 2;
  const along = w >= d, i = along ? d : w, slope = Math.hypot(i, rise);
  const A = along ? [x0 + d, h + rise, zm] : [(x0 + x1) / 2, h + rise, z0 + w], B = along ? [x1 - d, h + rise, zm] : [(x0 + x1) / 2, h + rise, z1 - w];
  const t = 2, W = x1 - x0, D = z1 - z0;
  if (along) {
    k.quad("roof", [[x0, h, z1], [x1, h, z1], B, A], 1, [[0, 0], [W / t, 0], [(W - d) / t, slope / t], [d / t, slope / t]]);
    k.quad("roof", [[x1, h, z0], [x0, h, z0], A, B], 1, [[0, 0], [W / t, 0], [(W - d) / t, slope / t], [d / t, slope / t]]);
    k.quad("roof", [[x1, h, z1], [x1, h, z0], B], 1, [[0, 0], [D / t, 0], [D / 2 / t, slope / t]]);
    k.quad("roof", [[x0, h, z0], [x0, h, z1], A], 1, [[0, 0], [D / t, 0], [D / 2 / t, slope / t]]);
  } else {
    k.quad("roof", [[x1, h, z1], [x1, h, z0], A, B], 1, [[0, 0], [D / t, 0], [(D - w) / t, slope / t], [w / t, slope / t]]);
    k.quad("roof", [[x0, h, z0], [x0, h, z1], B, A], 1, [[0, 0], [D / t, 0], [(D - w) / t, slope / t], [w / t, slope / t]]);
    k.quad("roof", [[x0, h, z1], [x1, h, z1], B], 1, [[0, 0], [W / t, 0], [W / 2 / t, slope / t]]);
    k.quad("roof", [[x1, h, z0], [x0, h, z0], A], 1, [[0, 0], [W / t, 0], [W / 2 / t, slope / t]]);
  }
  const line = rgb("#4a4f51");
  k.rod("paint", A, B, 0.14, line, 8);
  for (const [c, e] of along ? [[[x0, h, z0], A], [[x0, h, z1], A], [[x1, h, z0], B], [[x1, h, z1], B]] : [[[x0, h, z0], A], [[x1, h, z0], A], [[x0, h, z1], B], [[x1, h, z1], B]]) k.rod("paint", c, e, 0.1, line, 6);
  // mặt dưới hiên và máng nước
  k.box("concrete", x0, x1, h - 0.22, h, z0, z1, { tint: 0.95, skip: "t" });
  // con sơn đỡ hiên
  for (let x = x0 + 0.9; x < x1 - 0.5; x += 1.5) for (const z of [z0 + 0.15, z1 - eave]) k.box("paint", x - 0.06, x + 0.06, h - 0.4, h - 0.22, z, z + eave - 0.15, { tint: rgb("#8c867b"), skip: "t" });
}

export function flatRoof(k: Kit, r: Rect, h: number, o: { mat?: string; parapet?: number; gear?: boolean } = {}) {
  const p = o.parapet ?? 0.9, m = o.mat ?? "concrete";
  k.place(0, 0, 0).box("concrete", r.x0, r.x1, h - 0.05, h, -r.y1, -r.y0, { skip: "ewfkb", tint: 0.8 });
  for (const s of ["S", "E", "N", "W"] as Side[]) {
    const w = face(k, r, s, h) / 2;
    k.box(m, -w, w, -0.05, p, -0.24, 0.04, { skip: "ewb" }).box("stone", -w - 0.1, w + 0.1, p, p + 0.1, -0.32, 0.12, {});
  }
  if (!o.gear) return;
  k.place((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, h);
  const w = (r.x1 - r.x0) / 2 - 2, d = (r.y1 - r.y0) / 2 - 2;
  for (let i = 0; i < 5; i++) { const x = -w + rnd() * 2 * w, z = -d + rnd() * 2 * d; k.box("paint", x - 0.9, x + 0.9, 0.2, 1.5, z - 0.6, z + 0.6, { tint: alu, low: 0.7 }).pole("paint", x, z, 1.5, 1.62, 0.5, 0.5, 14, dark); }
  k.pole("metal", w * 0.5, 0, 0.6, 2.6, 0.8, 0.8, 16, 0.9);
}

export function downpipe(k: Kit, x: number, h: number) {
  k.pole("paint", x, 0.1, 0.1, h, 0.06, 0.06, 7, rgb("#c9c4b8"), false);
  for (let y = 1.5; y < h; y += 3) k.box("paint", x - 0.1, x + 0.1, y, y + 0.05, 0, 0.17, { tint: rgb("#a7a298") });
}

export function glassDoor(k: Kit, x: number, w: number, h: number, z = -0.2, y = 0) {
  k.room(x - w / 2, x + w / 2, y, y + h, z - 0.06, ++seed);
  const n = Math.round(w / 1.1);
  for (let i = 0; i <= n; i++) k.box("metal", x - w / 2 + (w * i) / n - 0.035, x - w / 2 + (w * i) / n + 0.035, y, y + h, z - 0.06, z + 0.04, { tint: 0.32 });
  for (const q of [0.02, 2.35, h - 0.06]) if (q < h) k.box("metal", x - w / 2, x + w / 2, y + q, y + q + 0.07, z - 0.06, z + 0.03, { tint: 0.32 });
  for (let i = 1; i < n; i += 2) for (const s of [-0.1, 0.1]) k.rod("metal", [x - w / 2 + (w * i) / n + s, y + 0.85, z + 0.09], [x - w / 2 + (w * i) / n + s, y + 1.45, z + 0.09], 0.018, 1.1);
}

export function steps(k: Kit, x0: number, x1: number, n: number, rise: number, run: number, mat = "stone") {
  for (let i = 0; i < n; i++) k.box(mat, x0, x1, 0, rise * (n - i), 0, run * (i + 1), { skip: "kb", low: 0.85, solid: true, camera: false });
}

export function railing(k: Kit, a: [number, number], b: [number, number], y: number, h = 1.05, gap = 0.14, tint: Tint = 0.5) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / gap));
  const at = (t: number, yy: number) => [a[0] + (b[0] - a[0]) * t, yy, a[1] + (b[1] - a[1]) * t];
  k.rod("metal", at(0, y + h), at(1, y + h), 0.028, tint, 6).rod("metal", at(0, y + 0.1), at(1, y + 0.1), 0.018, tint, 4);
  for (let i = 0; i <= n; i++) k.rod("metal", at(i / n, y + 0.1), at(i / n, y + h), i % 8 ? 0.009 : 0.022, tint, i % 8 ? 3 : 5);
}

const cloths = ["#c9d6e4", "#e8d6d0", "#5b6d88", "#d8c08a", "#f0eee8", "#a5574f", "#7d9b86", "#d9a3b4", "#3e4552"].map(rgb);

// Ký túc xá: mỗi phòng một ban công, phơi đồ, chậu cây
export function dormWall(k: Kit, x0: number, x1: number, floors: number, fh: number, bay: number, y0: number, skip: (i: number) => boolean) {
  const n = Math.round((x1 - x0) / bay), w = (x1 - x0) / n;
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    const a = x0 + i * w, b = a + w, y = y0 + f * fh;
    if (skip(i)) continue;
    // tường lõm vào 1,4 m, sàn và vách ban công
    k.box("stone", a, b, y, y + 0.16, -1.4, 0.05, { skip: "k", tint: 0.95 });
    k.box("brick", a - 0.13, a + 0.13, y, y + fh, -1.4, 0, { skip: "k" });
    if (i === n - 1 || skip(i + 1)) k.box("brick", b - 0.13, b + 0.13, y, y + fh, -1.4, 0, { skip: "k" });
    k.quad("concrete", [[a, y, -1.4], [b, y, -1.4], [b, y + fh, -1.4], [a, y + fh, -1.4]], rgb("#d9d3c4"), undefined, [0.62, 0.62, 0.42, 0.42]);
    windowUnit(k, a + 0.35, a + 1.75, y + 1.0, y + 2.5, white, false, -1.37);
    k.room(a + 2.0, a + 2.9, y + 0.16, y + 2.5, -1.35, ++seed);
    k.box("paint", a + 1.94, a + 2.0, y + 0.16, y + 2.55, -1.4, -1.3, { tint: white }).box("paint", a + 2.9, a + 2.96, y + 0.16, y + 2.55, -1.4, -1.3, { tint: white });
    k.box("brick", a + 0.13, b - 0.13, y + 0.16, y + 0.5, -0.12, 0.02, { skip: "ewb" });
    railing(k, [a + 0.13, -0.05], [b - 0.13, -0.05], y + 0.42, 0.68, 0.17, 0.75);
    k.rod("metal", [a + 0.1, y + 2.62, -0.45], [b - 0.1, y + 2.62, -0.45], 0.014, 0.9, 4);
    if (rnd() < 0.72) for (let c = a + 0.35 + rnd() * 0.3; c < b - 0.5; c += 0.42 + rnd() * 0.35) {
      const col = cloths[Math.floor(rnd() * cloths.length)], t = 0.55 + rnd() * 0.45, q = 0.34 + rnd() * 0.12;
      k.box("paint", c, c + q, y + 2.58 - t, y + 2.58, -0.47, -0.43, { tint: col, low: 0.85 });
      if (rnd() < 0.5) k.box("paint", c - 0.1, c + q + 0.1, y + 2.36, y + 2.58, -0.465, -0.435, { tint: col });
    }
    if (rnd() < 0.4) { const x = a + 0.5 + rnd() * 2; k.pole("paint", x, -0.3, y + 0.16, y + 0.42, 0.1, 0.14, 8, rgb("#a4634a")).pole("hedge", x, -0.3, y + 0.42, y + 0.85, 0.2, 0.05, 6); }
    if (rnd() < 0.8) acUnit(k, b - 0.65, y + 0.5, -0.9);
  }
}
