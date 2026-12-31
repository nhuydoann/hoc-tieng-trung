// NPC tự chủ. Mỗi người có hồ sơ (npcs.ts), nhu cầu, việc đang làm và chỗ của mình.
// Khi xong một việc, họ tự chọn việc tiếp theo; giữa hai lần chọn, máy chỉ phải tính bước chân hoặc đếm giờ.
//   Gần người chơi: đủ động tác, va chạm, trò chuyện. Xa hoặc trong nhà: vài lần mỗi giây, không vẽ, không va chạm.
import * as THREE from "three";
import { COURT, PITCH, TRACK, type Seat } from "./campus";
import { COUNTER, DESK } from "./dorm";
import * as A from "../character3d/moves";
import { SuperChibi, type Library, type Pose } from "../character3d/model";
import { DOORS, N, nearest, route } from "./nav";
import { GREET, lookFor, NAMED, NEEDS, PAIRS, SMALL, TYPES, type Act, type Need, type Outfit, type Profile, type Say } from "./npcs";
import type { Physics } from "./physics";
import { bicycle } from "./props";
import { random } from "./textures";

const S = Math.sin, C = Math.cos;
export const MINUTE = 5; // một phút trong game bằng năm giây thật
const turnTo = (yaw: number, want: number, k: number) => yaw + Math.atan2(S(want - yaw), C(want - yaw)) * Math.min(1, k);

export function period(minutes: number) {
  const h = minutes / 60;
  if (h < 8) return { zh: "早上", vi: "Buổi sáng" };
  if (h >= 11.5 && h < 13) return { zh: "午饭", vi: "Giờ ăn trưa" };
  if (h >= 18.5) return { zh: "晚上", vi: "Buổi tối" };
  if (h >= 17) return { zh: "下课", vi: "Tan học" };
  if (minutes % 60 >= 45) return { zh: "课间", vi: "Nghỉ giữa giờ" };
  return { zh: "上课", vi: "Đang giờ học" };
}

/* ---------- Việc có thể làm: đáp ứng nhu cầu nào, bao lâu (phút trong game) ---------- */
const ACTS: Record<Act, { need: Need; dur: [number, number] }> = {
  lophoc: { need: "hoc", dur: [22, 42] }, tuhoc: { need: "hoc", dur: [18, 40] }, doc: { need: "hoc", dur: [9, 20] }, dienthoai: { need: "nghi", dur: [5, 11] }, ngoinghi: { need: "nghi", dur: [4, 9] },
  an: { need: "an", dur: [14, 24] }, caphe: { need: "khat", dur: [9, 22] }, muanuoc: { need: "khat", dur: [1.6, 2.6] }, tangau: { need: "ban", dur: [5, 11] }, chupanh: { need: "ngam", dur: [1.8, 4] }, ngamcanh: { need: "ngam", dur: [2.5, 6] },
  chay: { need: "vandong", dur: [8, 16] }, dabong: { need: "vandong", dur: [9, 18] }, bongro: { need: "vandong", dur: [10, 22] }, bongban: { need: "vandong", dur: [8, 16] }, khoidong: { need: "vandong", dur: [2.5, 5] },
  vephong: { need: "nghi", dur: [14, 45] }, rangoai: { need: "ngam", dur: [14, 40] }, truc: { need: "nghi", dur: [12, 30] }, tuoicay: { need: "ngam", dur: [2, 4] },
};
const INSIDE = new Set<Act>(["lophoc", "tuhoc", "an", "vephong", "rangoai"]), SPORT = new Set<Act>(["chay", "dabong", "bongro", "bongban", "khoidong"]);
const GROW: Record<Need, number> = { hoc: 0.011, nghi: 0.009, an: 0.004, khat: 0.006, ban: 0.011, vandong: 0.007, ngam: 0.009 };
const between = (h: number, a: number, b: number) => h >= a && h < b;

// Giờ nào hợp việc nào
function fit(act: Act, h: number) {
  let v = 0;
  if (act === "an") v = between(h, 11.3, 13) || between(h, 17.3, 19) || between(h, 7, 8.3) ? 1 : -1.6;
  if (act === "lophoc") v = between(h, 7.8, 11.4) || between(h, 13.8, 16.6) ? 0.45 : -4;
  if (act === "tuhoc") v = between(h, 8, 21) ? 0 : -4;
  if (act === "vephong") v = h >= 22.2 ? 7 : h >= 21 ? 2.4 : between(h, 12.5, 14) ? 0.2 : -0.6;
  if (act === "rangoai") v = between(h, 16.5, 19.5) ? 0.3 : h > 21 ? -3 : -0.5;
  if (act === "caphe") v = between(h, 8.5, 21.3) ? 0 : -5;
  if (SPORT.has(act)) v = between(h, 15.5, 19) ? 0.5 : h > 20.6 ? -4 : between(h, 11.4, 13.4) ? -0.8 : 0;
  if ((act === "chupanh" || act === "doc") && h > 18.8) v -= 1.2;
  if (!INSIDE.has(act) && h >= 21.8) v -= 3;
  return v;
}

type Spot = { id: number; acts: Act[]; x: number; y: number; yaw: number; h?: number; out: [number, number]; node: string; door?: boolean; circle?: number; slot?: number; who: Agent | null };
type Point = { x: number; y: number; tight: boolean; door: boolean };
type Chat = { who: [Agent, Agent]; pair: [Say, Say][]; t: number; line: number };
export type Body = { chibi: SuperChibi; x: number; y: number; h: number; yaw: number; radius: number; hidden?: boolean };
export type Agent = Body & {
  p: Profile; need: Record<Need, number>; act: Act; spot: Spot | null; stage: "di" | "vao" | "lam" | "ra" | "trong"; path: Point[]; left: number; last: Act[]; chat: Chat | null; cool: number; hold: boolean; pose: { f: (t: number) => Pose; until: number } | null;
  speed: number; phase: number; stuck: number; ghost: number; side: number; seed: number; acc: number; run: number; things: Partial<Record<"phone" | "book" | "cup" | "can", THREE.Object3D>>; hello: number; doneAt: number;
};
export type Bark = { who: Agent; say: Say; until: number };

const TOPS = ["#c9d3dc", "#5f7690", "#d9c7a4", "#8b4a43", "#e6e1d6", "#64745c", "#3f4650", "#c58f9c", "#7a6f96", "#b98d4e", "#9fb3a8", "#2f4b63"], BOTTOMS = ["#4a5a78", "#2f343c", "#8d8069", "#5c6470", "#3d4a3f", "#a59a86"];
const HAIRS = ["#2a201c", "#1e1b1c", "#3a2a22", "#4b3327", "#5d4030"], SHOES = ["#f2efe8", "#dcd8cf", "#5a5e66", "#c9b9b0"], BAGS = ["#3c4a5c", "#8a6a4a", "#6d7f6a", "#a5545a", "#2e3136", "#c9a35a"];
// Nhóm đứng nói chuyện: tâm vòng tròn
const CIRCLES: [number, number][] = [[-17.6, 11.5], [6.4, 10.6], [30.6, 12.4], [7.2, 21.6], [79.4, 12], [-4.6, -26], [42, -9], [-28.8, -5], [16.6, -9]];
const HOOP = [COURT.x + 11.52, COURT.y] as const;
const COURTS: [number, number][] = [[HOOP[0] - 4.6, HOOP[1] + 0.6], [HOOP[0] - 3.4, HOOP[1] - 3.2], [HOOP[0] - 5.4, HOOP[1] + 2.8]], KICKS: [number, number][] = [[PITCH.x - 7.6, PITCH.y - 4.2], [PITCH.x - 2.4, PITCH.y + 4.4]];

export class People {
  group = new THREE.Group();
  all: Body[] = [];
  agents: Agent[] = [];
  barks: Bark[] = [];
  minutes = 7 * 60; // giờ trong game
  day = 1;
  player = { x: 0, y: 0, speed: 0 };
  readonly spots: Spot[] = [];
  private r = random(515);
  private roll = Math.random; // chọn việc: khác nhau mỗi lần chơi
  private extras: { body: Body; step(dt: number, t: number): void }[] = [];
  private balls: { mesh: THREE.Mesh; step(dt: number, t: number): void }[] = [];
  private props = { box: new THREE.BoxGeometry(1, 1, 1), dark: new THREE.MeshStandardMaterial({ color: "#23262b", roughness: 0.3 }), book: new THREE.MeshStandardMaterial({ color: "#a34d3f", roughness: 0.8 }), page: new THREE.MeshStandardMaterial({ color: "#efe9db", roughness: 0.9 }), cup: new THREE.CylinderGeometry(0.04, 0.032, 0.13, 10), can: new THREE.CylinderGeometry(0.09, 0.09, 0.17, 12), blue: new THREE.MeshStandardMaterial({ color: "#5fa3c4", roughness: 0.4 }) };
  private frame = 0;
  private scan = 0;
  private turns = CIRCLES.map((_, i) => ({ t: i, slot: 0, pair: null as [Say, Say] | null, k: 0 }));

  constructor(private library: Library, private physics: Physics, seats: Seat[], indoor: Seat[], paint: THREE.Material, amount: number) {
    this.places(seats, indoor);
    const r = this.r;
    for (const p of NAMED) this.join(p, p.outfit!);
    const n = Math.round(46 * amount);
    for (let i = 0; i < n; i++) {
      const type = TYPES[i % TYPES.length], sport = i % TYPES.length === 2, kind = sport ? [4, 7, 4][i % 3] : [0, 3, 1, 2, 6, 5, 3][i % 7], jitter = <T extends string>(o: Partial<Record<T, number>>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, (v as number) * (0.7 + r() * 0.6)])) as Partial<Record<T, number>>;
      this.join({ ...type, id: "s" + i, kind, likes: jitter(type.likes), loves: jitter(type.loves ?? {}), chatty: type.chatty * (0.7 + r() * 0.6), pace: type.pace * (0.88 + r() * 0.24) }, this.outfit(sport));
    }
    this.barista();
    for (let i = 0; i < Math.max(2, Math.round(4 * amount)); i++) this.cyclist(i, paint);
    this.football(); this.basketball(); this.pingpong();
    this.morning();
  }

  /* ---------- Chỗ để làm việc ---------- */
  private open = (a: [number, number], b: [number, number]) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.45); for (let i = 0; i < n; i++) { const p = { x: a[0] + ((b[0] - a[0]) * i) / n, z: -(a[1] + ((b[1] - a[1]) * i) / n) }; if (this.physics.resolve(p, 0.05, 1.5, 0.26).hit) return false; } return true; };

  private places(seats: Seat[], indoor: Seat[]) {
    const add = (acts: Act[], x: number, y: number, yaw: number, o: Partial<Spot> = {}) => {
      const out = o.out ?? [x, y], node = o.node ?? nearest(out, this.open);
      if (node) this.spots.push({ id: this.spots.length, acts, x, y, yaw, who: null, ...o, out, node });
    };
    const front = (s: Seat): [number, number] => [s.x + S(s.a) * 0.62, s.y - C(s.a) * 0.62];
    for (const s of seats) add(["doc", "dienthoai", "ngoinghi"], s.x, s.y, s.a, { h: s.h, out: front(s) });
    for (const s of indoor) if (s !== DESK) add(s.y > 0 ? ["caphe"] : ["ngoinghi", "dienthoai"], s.x, s.y, s.a, { h: s.h, out: front(s) });
    for (const [n, act] of [["lD", "tuhoc"], ["tD", "lophoc"], ["eD", "an"], ["dD", "vephong"], ["x1", "rangoai"], ["x2", "rangoai"]] as [string, Act][]) add([act], N[n][0], N[n][1], 0, { node: n, door: true });
    const face = (x: number, y: number, tx: number, ty: number) => Math.atan2(tx - x, y - ty);
    for (const [x, y, tx, ty] of [[18.2, 1.8, 13.8, 0], [-8, 6.2, -8, 0], [-2.2, -2.5, -8, 0], [68.6, 7.4, 75, 2], [36, 7.8, 30, 0], [-25.6, -2.6, -40, 0], [40, 51, 54, 53], [2.6, 19, 2, 30], [57, 8, 55, 14], [27.8, 40, 40, 48]]) add(["chupanh"], x, y, face(x, y, tx, ty));
    for (const [x, y, tx, ty] of [[-3.2, 3, -8, 0], [-13.2, -1.5, -8, 0], [18.6, -2.4, 13.8, 0], [33.2, 7.2, 34, 4], [59.6, -7.4, 60, -4], [28.4, 33, 40, 40], [36.4, 51.6, 45, 54], [-24, 1.8, -40, 3], [15.6, 7.2, 12, 12], [-24, 28, -30, 40]]) add(["ngamcanh"], x, y, face(x, y, tx, ty));
    CIRCLES.forEach(([x, y], c) => { for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.283 + c, px = x + S(a) * 0.62, py = y - C(a) * 0.62; add(["tangau"], px, py, face(px, py, x, y), { circle: c, slot: i }); } });
    add(["muanuoc"], -25.85, 40.6, -Math.PI / 2); add(["muanuoc"], 47.6, 19.3, Math.PI);
    add(["khoidong"], -68.4, 31, 2.6); add(["khoidong"], -31.2, 40.4, -1.4);
    add(["truc"], COUNTER.x, COUNTER.y, Math.PI, { out: [3.75, -41.95], node: "h3" }); add(["tuoicay"], -2.8, -32.5, -Math.PI / 2); add(["tuoicay"], 2.9, -37.6, 2.2);
    KICKS.forEach(([x, y], i) => { const o = KICKS[1 - i]; add(["dabong"], x, y, face(x, y, o[0], o[1]), { slot: i, node: "s8" }); }); add(["dabong"], PITCH.x - PITCH.w / 2 + 1.4, PITCH.y, Math.PI / 2, { slot: 2, node: "s8" });
    COURTS.forEach(([x, y], i) => add(["bongro"], x, y, face(x, y, HOOP[0], HOOP[1]), { slot: i, node: "s5" }));
    for (const s of [-1, 1]) add(["bongban"], -73.6 + s * 1.95, 66, s < 0 ? Math.PI / 2 : -Math.PI / 2, { slot: s < 0 ? 0 : 1, node: "s7", out: [-73.6 + s * 2.1, 64.2] });
    for (let i = 0; i < 5; i++) add(["chay"], TRACK.x + TRACK.a + TRACK.r - 1.8 + (i % 4) * 1.2, TRACK.y, 0, { slot: i, node: "s1" });
  }

  private outfit(sport = false): Outfit {
    const r = this.r, p = (l: string[]) => l[Math.floor(r() * l.length)];
    return { top: sport ? p(["#c8473a", "#2f6fa3", "#e2dfd6", "#d9a02f", "#35795d"]) : p(TOPS), bottom: sport ? p(["#23272e", "#2c4569", "#d9d6cd"]) : p(BOTTOMS), hair: p(HAIRS), shoes: p(SHOES), bag: p(BAGS), skin: p(["#ffffff", "#fff4ea", "#f6e2d2", "#ecd2bd"]) };
  }

  private body(kind: number, outfit: Outfit, size: number, radius = 0.3): Body {
    const chibi = new SuperChibi(this.library, lookFor(kind, outfit)); chibi.root.scale.setScalar(size); this.group.add(chibi.root);
    const b: Body = { chibi, x: 0, y: 0, h: 0, yaw: 0, radius }; this.all.push(b); return b;
  }

  private join(p: Profile, outfit: Outfit) {
    const r = this.r, need = Object.fromEntries(NEEDS.map((n) => [n, r() * 0.8])) as Record<Need, number>;
    const a = Object.assign(this.body(p.kind, outfit, p.size ?? 0.96 + r() * 0.1), { p, need, act: "ngamcanh" as Act, spot: null, stage: "di" as const, path: [], left: 0, last: [], chat: null, cool: r() * 40, hold: false, pose: null, speed: p.pace, phase: r() * 6, stuck: 0, ghost: 0, side: (r() - 0.5) * 1.1, seed: r() * 50, acc: 0, run: 0, things: {}, hello: 0, doneAt: 0 }) as Agent;
    this.agents.push(a);
  }

  /* ---------- Chọn việc ---------- */
  private choose(a: Agent) {
    const h = this.minutes / 60, busyInside = this.agents.filter((q) => q.stage === "trong").length / this.agents.length;
    const options: { act: Act; spot: Spot; score: number }[] = [];
    for (const act of (a.p.only ?? (Object.keys(ACTS) as Act[]))) {
      if ((act === "truc" || act === "tuoicay") && !a.p.only) continue;
      const need = ACTS[act].need;
      let score = a.need[need] * 1.7 * (a.p.likes[need] ?? 0.6) + (a.p.loves?.[act] ?? 0) + fit(act, h) + this.roll() * 0.7;
      for (const [from, to, what, pull] of a.p.plan) if (what === act && between(h, from, to)) score += pull;
      if (a.last[0] === act) score -= 1.1; else if (a.last.includes(act)) score -= 0.45;
      if (INSIDE.has(act) && !a.p.zh && busyInside > 0.36 && between(h, 7.3, 21)) score -= 1.6;
      if (SPORT.has(act) && a.need.khat > 0.75) score -= 0.8;
      const spot = this.free(a, act); if (!spot) continue;
      score -= Math.hypot(spot.x - a.x, spot.y - a.y) * 0.006;
      options.push({ act, spot, score });
    }
    options.sort((p, q) => q.score - p.score);
    return options[0];
  }

  private free(a: Agent, act: Act): Spot | null {
    const list = this.spots.filter((s) => s.acts.includes(act) && (s.door || !s.who) && Math.hypot(s.x - this.player.x, s.y - this.player.y) > 0.5); if (!list.length) return null;
    if (act === "tangau" || act === "dabong" || act === "bongban") { // tới chỗ đã có người, nhất là bạn mình
      const pull = (s: Spot) => { let v = this.roll() * 0.6 - Math.hypot(s.x - a.x, s.y - a.y) * 0.008; for (const q of this.spots) if (q.who && q.acts[0] === act && q.circle === s.circle) v += 0.8 + (a.p.friends?.[q.who.p.id] ?? 0); return v; };
      return list.map((s) => ({ s, v: pull(s) })).sort((p, q) => q.v - p.v)[0].s;
    }
    const near = list.map((s) => ({ s, d: Math.hypot(s.x - a.x, s.y - a.y) * (0.6 + this.roll() * 0.8) })).sort((p, q) => p.d - q.d);
    return near[0].s;
  }

  private release(a: Agent) { if (a.spot?.who === a) a.spot.who = null; }

  // Xong việc cũ, chọn việc mới rồi đứng dậy đi tới đó
  private next(a: Agent) {
    const from = a.spot, pick = this.choose(a); this.release(a);
    if (a.stage === "lam" || a.stage === "trong") { a.last = [a.act, ...a.last].slice(0, 3); a.doneAt = this.minutes; if (SPORT.has(a.act)) { a.need.khat += 0.7; a.need.nghi += 0.3; } }
    if (!pick) { a.left = 2; return; }
    const sitting = a.stage === "lam" && from?.h !== undefined, start: [number, number] = from && sitting ? from.out : [a.x, a.y];
    const inside = a.stage === "trong"; a.hidden = false; a.act = pick.act; a.spot = pick.spot; if (!pick.spot.door) pick.spot.who = a;
    a.path = this.plan(start, inside || (from && a.stage === "lam" && !SPORT.has(from.acts[0])) ? from!.node : null, pick.spot);
    a.stage = sitting ? "ra" : "di"; if (sitting) a.path.unshift({ x: start[0], y: start[1], tight: true, door: false });
    a.stuck = 0; a.side = (this.roll() - 0.5) * 1.1;
  }

  private plan(from: [number, number], node: string | null, to: Spot): Point[] {
    const n0 = node ?? nearest(from, this.open) ?? Object.keys(N).filter((n) => !DOORS.has(n)).sort((p, q) => Math.hypot(N[p][0] - from[0], N[p][1] - from[1]) - Math.hypot(N[q][0] - from[0], N[q][1] - from[1]))[0];
    const names = route(n0, to.node), pts: Point[] = names.map((n) => ({ x: N[n][0], y: N[n][1], tight: DOORS.has(n) || "chs".includes(n[0]) && n !== "st1" && n !== "st2", door: DOORS.has(n) }));
    if (!to.door) pts.push({ x: to.out[0], y: to.out[1], tight: true, door: false });
    while (pts.length > 1 && !pts[0].door && this.open(from, [pts[1].x, pts[1].y])) pts.shift(); // đi tắt khi thẳng được
    while (pts.length > 2 && !pts[pts.length - 1].door && !pts[pts.length - 2].door && this.open([pts[pts.length - 3].x, pts[pts.length - 3].y], [pts[pts.length - 1].x, pts[pts.length - 1].y])) pts.splice(pts.length - 2, 1);
    return pts;
  }

  private arrive(a: Agent) {
    const s = a.spot!; const [lo, hi] = ACTS[a.act].dur; a.left = lo + this.roll() * (hi - lo);
    if (s.door) { a.stage = "trong"; a.hidden = true; return; }
    if (Math.hypot(this.player.x - s.x, this.player.y - s.y) < 0.45) { this.release(a); a.spot = null; a.stage = "di"; this.next(a); return; } // người chơi vừa ngồi mất chỗ
    a.stage = "vao"; a.run = 0;
  }

  /* ---------- Bắt đầu ngày, lưu và mở lại ---------- */
  private put(a: Agent, act: Act, spot: Spot, part: number) {
    this.release(a); const [lo, hi] = ACTS[act].dur; a.act = act; a.spot = spot; if (!spot.door) spot.who = a; a.chat = null; a.pose = null; a.hold = false;
    a.x = spot.x; a.y = spot.y; a.yaw = spot.yaw; a.h = 0; a.path = []; a.left = (lo + this.roll() * (hi - lo)) * part; a.stage = spot.door ? "trong" : "lam"; a.hidden = !!spot.door;
  }

  morning(day = this.day) { // sáng ra: người còn trong phòng, người đã dậy tập hoặc đi học
    this.day = day; this.minutes = 7 * 60; this.barks = [];
    for (const a of this.agents) { this.release(a); a.spot = null; a.last = []; for (const n of NEEDS) a.need[n] = this.roll() * 0.55; a.need.an = 0.5; }
    const room = this.spots.find((s) => s.door && s.acts[0] === "vephong")!;
    for (const a of this.agents) {
      a.x = 2; a.y = -31; if (!a.p.zh && this.roll() < 0.4) { this.put(a, "vephong", room, this.roll()); continue; }
      const pick = this.choose(a); if (pick) this.put(a, pick.act, pick.spot, 0.2 + this.roll() * 0.8);
    }
  }

  save() { return { day: this.day, minutes: Math.round(this.minutes * 10) / 10, who: this.agents.map((a) => [a.act, a.spot?.id ?? -1, Math.round(a.left * 10) / 10, Math.round(a.x * 10) / 10, Math.round(a.y * 10) / 10, a.stage === "di" ? 1 : 0] as [Act, number, number, number, number, number]) }; }
  load(s: ReturnType<People["save"]>) {
    this.day = s.day; this.minutes = s.minutes; for (const a of this.agents) { this.release(a); a.spot = null; }
    this.agents.forEach((a, i) => {
      const w = s.who[i], spot = w && this.spots[w[1]];
      if (!spot || !spot.acts.includes(w[0]) || (!spot.door && spot.who)) { const pick = this.choose(a); if (pick) this.put(a, pick.act, pick.spot, this.roll()); return; }
      this.put(a, w[0], spot, 1); if (w[5]) { a.x = w[3]; a.y = w[4]; a.hidden = false; a.stage = "di"; a.path = this.plan([a.x, a.y], null, spot); } else a.left = w[2];
    });
  }

  /* ---------- Nói và phản ứng ---------- */
  say(who: Agent, say: Say, long = 3.2, t = this.now) { this.barks = this.barks.filter((b) => b.who !== who); this.barks.push({ who, say, until: t + long }); }
  private now = 0;

  // Việc vừa xảy ra: ai ở gần và rảnh mắt thì phản ứng theo tính cách
  event(kind: "goal" | "ball" | "bump", x: number, y: number, on?: Agent) {
    const t = this.now;
    if (on) { if (on.pose || on.hold) return; const calm = on.p.chatty > 0.6; on.pose = { f: kind === "ball" ? A.wave : A.idle, until: t + 1.4 }; if (on.stage !== "lam" || on.spot?.h === undefined) on.yaw = Math.atan2(x - on.x, on.y - y); this.say(on, kind === "ball" ? (calm ? ["没事儿！", "Méi shìr!", "Không sao!"] : ["哎，看球！", "Āi, kàn qiú!", "Ấy, bóng kìa!"]) : calm ? ["慢点儿！", "Màn diǎnr!", "Từ từ thôi!"] : ["对不起！", "Duìbuqǐ!", "Xin lỗi!"], 2.2); return; }
    let first = true;
    for (const a of this.agents) { const d = Math.hypot(a.x - x, a.y - y); if (a.hidden || a.hold || a.stage !== "lam" || d > 30 || this.roll() > 0.35 + a.p.chatty * 0.6) continue; if (a.spot?.h === undefined) a.pose = { f: A.cheer, until: t + 1.6 + this.roll() }; if (first && d < 22) { this.say(a, ["好球！", "Hǎo qiú!", "Bóng đẹp!"], 2.4); first = false; } }
  }

  nameOf(id: string) { return this.agents.find((a) => a.p.id === id); }

  /* ---------- Bước đi ---------- */
  private walk(a: Agent, dt: number, t: number, light: boolean) {
    let to = a.path[0]; if (!to) { this.arrive(a); return; }
    const speed = a.speed * (a.need.nghi > 0.9 ? 0.88 : 1);
    if (light) { let go = speed * dt; while (to && go > 0) { const dx = to.x - a.x, dy = to.y - a.y, d = Math.hypot(dx, dy); if (d <= go) { a.x = to.x; a.y = to.y; go -= d; a.path.shift(); to = a.path[0]; } else { a.x += (dx / d) * go; a.y += (dy / d) * go; a.yaw = Math.atan2(dx, -dy); go = 0; } } a.h = 0; if (!to) this.arrive(a); return; }
    const last = a.path.length === 1, off = to.tight || last ? 0 : a.side, dx = to.x + off - a.x, dy = to.y + off - a.y, d = Math.hypot(dx, dy);
    if (d < (last ? 0.14 : 0.45)) { a.path.shift(); if (!a.path.length) this.arrive(a); return; }
    const want = Math.atan2(dx, -dy); a.yaw = turnTo(a.yaw, want, dt * (last && d < 1 ? 14 : 6));
    let push = 0, slow = Math.abs(Math.atan2(S(want - a.yaw), C(want - a.yaw))) > 1.2 ? 0.35 : 1;
    if (a.ghost <= 0) for (const o of [this.player as { x: number; y: number }, ...this.all]) { if (o === a || (o as Body).hidden) continue; const ox = o.x - a.x, oy = o.y - a.y, q = Math.hypot(ox, oy); if (q > 1.25 || q < 0.01) continue; if ((ox * S(a.yaw) - oy * C(a.yaw)) / q > 0.3) { push += ox * C(a.yaw) + oy * S(a.yaw) > 0 ? -1 : 1; if (q < 0.7) slow = Math.min(slow, 0.45); } }
    const v = Math.min(speed * slow, last ? d / dt : 99), side = Math.max(-1, Math.min(1, push)) * 0.7, ox = a.x, oy = a.y, p = { x: a.x + (S(a.yaw) * v + C(a.yaw) * side) * dt, z: -(a.y + (-C(a.yaw) * v + S(a.yaw) * side) * dt) };
    const atDoor = to.door || (a.x < -30 && Math.abs(a.y) < 3 && a.x > -36) || (a.y > 23.5 && a.y < 29 && Math.abs(a.x - 2) < 2) || (a.y < -13 && a.y > -18 && Math.abs(a.x - 49) < 2);
    if (!atDoor && a.ghost <= 0) this.physics.resolve(p, a.h, 1.5, 0.22); a.ghost -= dt;
    a.x = p.x; a.y = -p.z;
    const ramp = a.x < -29.1 && Math.abs(a.y) < 4 && a.x > -38 ? Math.min(1.2, (-29.1 - a.x) * 0.42) : a.y > 22.6 && a.y < 30 && Math.abs(a.x - 2) < 3 ? Math.min(0.6, (a.y - 22.6) * 0.5) : 0, floor = this.physics.ground(p.x, p.z, a.h + 0.1);
    a.h += ((atDoor ? ramp : Math.min(floor, 1.3)) - a.h) * Math.min(1, dt * 10);
    const moved = Math.hypot(a.x - ox, a.y - oy); a.phase += ((moved / 0.64) * Math.PI) / 1.45; a.stuck = moved < speed * dt * 0.25 ? a.stuck + dt : Math.max(0, a.stuck - dt * 2);
    if (a.stuck > 1.8) { a.stuck = 0; a.ghost = 1.6; }
    const pose = a.stuck > 0.4 ? A.idle(t) : A.stride(a.phase, a.speed > 1.8 ? 0.2 : 0); if (a.act === "dienthoai" && a.p.chatty < 0.5) { pose.armR = [-0.35, 0, 0.42]; pose.foreR = [-1.5, 0, 0.1]; pose.head = [0.26, 0, 0]; }
    a.chibi.pose(a.pose && t < a.pose.until ? { ...pose, ...{ armR: a.pose.f(t).armR, foreR: a.pose.f(t).foreR } } : pose, dt, 22);
  }

  /* ---------- Một lượt của một người ---------- */
  private step(a: Agent, dt: number, t: number, light: boolean) {
    const min = dt / MINUTE; a.cool -= dt;
    if (a.pose && t > a.pose.until) a.pose = null;
    if (a.hold) { this.facePlayer(a, dt, t); return; }
    for (const n of NEEDS) a.need[n] = Math.min(1.4, a.need[n] + GROW[n] * min);
    if (a.chat) { this.chatPose(a, dt, t); return; }
    if (a.stage === "di") { this.walk(a, dt, t, light); this.show(a, a.act === "dienthoai" && a.p.chatty < 0.5 ? "phone" : null); return; }
    const s = a.spot!;
    if (a.stage === "ra") { const to = a.path[0], d = Math.hypot(to.x - a.x, to.y - a.y), k = Math.min(1, dt * 7); a.x += (to.x - a.x) * k; a.y += (to.y - a.y) * k; if (d < 0.08 || light) { a.path.shift(); a.stage = "di"; } a.chibi.pose(A.idle(t), dt, 10); this.show(a, null); return; }
    if (a.stage === "vao") { const k = Math.min(1, dt * 7), d = Math.hypot(s.x - a.x, s.y - a.y); a.x += (s.x - a.x) * k; a.y += (s.y - a.y) * k; a.yaw = turnTo(a.yaw, s.yaw, dt * 9); a.h += (0 - a.h) * k; if (d < 0.03 || light) { a.x = s.x; a.y = s.y; a.stage = "lam"; } a.chibi.pose(s.h !== undefined ? A.sit(t, s.h) : A.idle(t), dt, 10); return; }
    // đang làm
    const { need } = ACTS[a.act]; a.need[need] = Math.max(0, a.need[need] - 0.07 * min * (a.act === "muanuoc" ? 8 : 1)); if (a.act === "ngoinghi" || a.act === "vephong") a.need.nghi = Math.max(0, a.need.nghi - 0.04 * min);
    a.left -= min; if (a.left <= 0) { this.next(a); return; }
    if (a.stage === "trong") return;
    if (a.act === "chay") this.jog(a, dt, t);
    if (!light) this.perform(a, dt, t);
  }

  private facePlayer(a: Agent, dt: number, t: number) {
    const want = Math.atan2(this.player.x - a.x, a.y - this.player.y); this.show(a, null);
    if (a.stage === "lam" && a.spot?.h !== undefined) { const p = A.sit(t + a.seed, a.spot.h, "noi"), off = Math.atan2(S(want - a.yaw), C(want - a.yaw)); p.head = [-0.08, Math.max(-1, Math.min(1, off)) * 0.8, 0]; a.chibi.pose(p, dt, 8); return; }
    a.yaw = turnTo(a.yaw, want, dt * 8); a.chibi.pose(a.pose ? a.pose.f(t) : A.talk(t + a.seed, S(t * 0.8 + a.seed) > 0 ? 0.8 : 0.1), dt, 9);
  }

  private show(a: Agent, what: "phone" | "book" | "cup" | "can" | null) {
    for (const k of Object.keys(a.things) as (keyof Agent["things"])[]) a.things[k]!.visible = k === what;
    if (!what || a.things[what]) return;
    const { box, dark, book, page, cup, can, blue } = this.props; let o: THREE.Object3D;
    if (what === "book") { o = new THREE.Group(); const c = new THREE.Mesh(box, book), d = new THREE.Mesh(box, page); c.scale.set(0.3, 0.012, 0.2); d.scale.set(0.28, 0.02, 0.18); d.position.y = 0.012; o.add(c, d); o.position.set(0.05, -0.2, 0.06); o.rotation.set(1.75, 0, 0); }
    else if (what === "phone") { o = new THREE.Mesh(box, dark); o.scale.set(0.055, 0.11, 0.01); o.position.set(-0.11, -0.21, 0.05); o.rotation.set(1.2, 0, 0); }
    else if (what === "cup") { o = new THREE.Mesh(cup, page); o.position.set(-0.03, -0.23, 0.06); o.rotation.set(1.3, 0, 0); }
    else { o = new THREE.Group(); const b = new THREE.Mesh(can, blue), n = new THREE.Mesh(box, blue); n.scale.set(0.03, 0.03, 0.22); n.position.set(0, 0.03, 0.17); n.rotation.x = -0.5; o.add(b, n); o.position.set(0, -0.28, 0.08); o.rotation.set(1.0, 0, 0); }
    a.chibi.hold("foreR", o); a.things[what] = o;
  }

  private perform(a: Agent, dt: number, t: number) {
    const s = a.spot!, u = t + a.seed, h = s.h; let p: Pose, hold: Parameters<People["show"]>[1] = null;
    if (a.pose) { a.chibi.pose(h !== undefined ? A.sit(t, h, "noi") : a.pose.f(t), dt, 9); return; }
    switch (a.act) {
      case "doc": p = A.sit(u, h!, "sach"); hold = "book"; if (S(u * 0.19) > 0.93) p.head = [-0.05, 0.5 * S(u * 0.4), 0]; break; // thỉnh thoảng ngẩng lên
      case "dienthoai": p = A.sit(u, h!, "dienthoai"); hold = "phone"; break;
      case "ngoinghi": p = A.sit(u, h!, S(u * 0.23) > 0.2 ? "nghi" : "noi"); if (S(u * 0.17) > 0.6) p.head = [-0.22, 0.3 * S(u * 0.3), 0]; break;
      case "caphe": { const k = S(u * 0.21); p = A.sit(u, h!, k > 0.45 ? "dienthoai" : "nghi"); hold = k > 0.45 ? "phone" : "cup"; if (k <= 0.45) { const d = A.drink(u); p.armR = d.armR; p.foreR = d.foreR; } break; }
      case "muanuoc": p = a.left > 0.9 ? A.reach(u) : A.drink(u * 1.4); hold = a.left > 0.9 ? null : "cup"; break;
      case "chupanh": p = A.photo(u); hold = "phone"; a.yaw = turnTo(a.yaw, s.yaw + 0.3 * S(u * 0.35), dt * 2); break;
      case "tangau": { const c = this.turns[s.circle!], mates = this.spots.filter((q) => q.circle === s.circle && q.who?.stage === "lam").length; if (mates < 2) { p = S(u * 0.2) > 0 ? A.phone(u) : A.gaze(u); hold = S(u * 0.2) > 0 ? "phone" : null; } else p = A.talk(u, c.slot === s.slot ? 1 : 0); break; }
      case "khoidong": p = A.stretch(u); break;
      case "truc": { const k = S(u * 0.13); p = k > 0.3 ? A.write(u) : k > -0.5 ? A.idle(u) : A.phone(u); hold = k <= -0.5 ? "phone" : null; a.yaw = turnTo(a.yaw, s.yaw + (k > 0.3 ? 0 : 0.5 * S(u * 0.2)), dt * 2); break; }
      case "tuoicay": p = A.water(u); hold = "can"; break;
      case "dabong": case "bongro": case "bongban": case "chay": return; // động tác do trận bóng hoặc đường chạy điều khiển
      default: p = S(u * 0.16) > -0.2 ? A.gaze(u) : A.idle(u);
    }
    this.show(a, hold); a.chibi.pose(p, dt, 8);
  }

  private jog(a: Agent, dt: number, t: number) { // chạy quanh sân, mệt dần rồi về đúng chỗ vào
    const { x, y, a: half2, r } = TRACK, R = r - 1.8 + ((a.spot!.slot ?? 0) % 4) * 1.2, half = 2 * half2, bend = Math.PI * R, total = 2 * (half + bend), speed = (2.5 + a.speed * 0.7) * (a.left < 3 ? 0.8 : 1);
    a.run += speed * dt; if (a.left <= dt / MINUTE + 0.02 && a.run % total > speed * dt * 1.5) a.left = 0.1; // còn dở vòng thì chạy nốt
    a.phase += speed * dt * 2.55; let d = (half + bend / 2 + a.run) % total;
    if (d < half) { a.x = x - half2 + d; a.y = y - R; a.yaw = Math.PI / 2; } else if ((d -= half) < bend) { const q = d / R - Math.PI / 2; a.x = x + half2 + C(q) * R; a.y = y + S(q) * R; a.yaw = Math.atan2(-S(q), -C(q)); } else if ((d -= bend) < half) { a.x = x + half2 - d; a.y = y + R; a.yaw = -Math.PI / 2; } else { d -= half; const q = d / R + Math.PI / 2; a.x = x - half2 + C(q) * R; a.y = y + S(q) * R; a.yaw = Math.atan2(-S(q), -C(q)); }
    a.chibi.pose(A.stride(a.phase, 0.75), dt, 30);
  }

  /* ---------- NPC nói chuyện với nhau ---------- */
  private pool(close: boolean): [Say, Say][] { const h = this.minutes / 60, extra = h < 9 ? PAIRS.sang : between(h, 11, 13) ? PAIRS.trua : h > 15.5 ? PAIRS.chieu : PAIRS.chung; return [...PAIRS.chung, ...extra, ...extra, ...(close ? PAIRS.than : [])]; }
  private some<T>(l: T[]) { return l[Math.floor(this.roll() * l.length)]; }

  private meet() {
    const near = this.agents.filter((a) => !a.hidden && !a.chat && !a.hold && a.cool <= 0 && (a.stage === "di" || (a.stage === "lam" && (a.act === "ngamcanh" || a.act === "chupanh"))) && Math.hypot(a.x - this.player.x, a.y - this.player.y) < 60);
    for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
      const a = near[i], b = near[j]; if (a.chat || b.chat || (a.stage !== "di" && b.stage !== "di") || Math.hypot(a.x - b.x, a.y - b.y) > 1.9 || Math.abs(a.h - b.h) > 0.3 || Math.hypot(a.x, a.y + 42) < 3 || (a.x > 80 || b.x > 80)) continue;
      const bond = Math.max(a.p.friends?.[b.p.id] ?? 0, b.p.friends?.[a.p.id] ?? 0, (a.p.id.charCodeAt(1) + b.p.id.charCodeAt(1)) % 3 === 0 ? 0.45 : 0.1);
      a.cool = b.cool = 14; if (this.roll() > bond * 0.6 + (a.p.chatty + b.p.chatty) * 0.22) { if (bond > 0.3 && this.roll() < 0.6) { a.pose = { f: A.wave, until: this.now + 1.3 }; this.say(a, this.some(GREET.slice(0, 2)), 1.8); } continue; }
      const one = this.some(this.pool(bond > 0.4)), two = this.some(this.pool(bond > 0.4)); a.chat = b.chat = { who: [a, b], pair: one === two ? [one] : [one, two], t: 0, line: -1 };
    }
  }

  private chatPose(a: Agent, dt: number, t: number) {
    const c = a.chat!, lead = c.who[0] === a, o = c.who[lead ? 1 : 0], want = Math.atan2(o.x - a.x, a.y - o.y), beat = 3.1, end = c.pair.length * 2 * beat;
    if (lead) { c.t += dt; const k = Math.floor(c.t / beat); if (k !== c.line && k < c.pair.length * 2) { c.line = k; this.say(c.who[k % 2], c.pair[k >> 1][k % 2], beat - 0.2, t); } if (c.t > end + 1.4) { for (const q of c.who) { q.chat = null; q.cool = 50 + this.roll() * 70; q.need.ban = Math.max(0, q.need.ban - 0.4); } return; } if (c.t > end && c.line < 99) { c.line = 99; this.say(a, ["再见！", "Zàijiàn!", "Chào nhé!"], 1.3, t); } }
    a.yaw = turnTo(a.yaw, want, dt * 6); const gap = Math.hypot(o.x - a.x, o.y - a.y); if (gap < 0.8) { a.x -= S(want) * dt * 0.4; a.y += C(want) * dt * 0.4; }
    a.chibi.pose(c.t > end ? A.wave(t) : A.talk(t + a.seed, (c.line % 2 === 0) === lead ? 1 : 0), dt, 8); this.show(a, null);
  }

  private circleTalk(dt: number) {
    this.turns.forEach((c, i) => {
      c.t += dt; if (c.t < 3.6) return; c.t = 0;
      const here = this.spots.filter((s) => s.circle === i && s.who?.stage === "lam" && !s.who.hold); if (here.length < 2) { c.pair = null; return; }
      if (!c.pair || c.k > 1) { c.pair = this.some(this.pool(true)); c.k = 0; }
      const s = here.find((q) => q.slot !== c.slot && (c.k === 0 || q.slot! > c.slot)) ?? here.find((q) => q.slot !== c.slot)!; c.slot = s.slot!; this.say(s.who!, c.pair[c.k++], 3.2);
    });
  }

  /* ---------- Người phục vụ quán, xe đạp ---------- */
  barman: Agent | null = null;
  private barista() {
    const p: Profile = { id: "quay", kind: 2, likes: {}, plan: [], chatty: 0.7, pace: 1 };
    this.join(p, { top: "#4d6655", bottom: "#2f343c", hair: "#1e1b1c", shoes: "#5a5e66", bag: "#000" }); const a = this.agents.pop()!; this.barman = a;
    const places: [number, number, (t: number) => Pose][] = [[50.8, 0, A.write], [47.2, Math.PI, (t) => A.swing(t * 1.4)], [52.6, 0, A.idle], [49.4, 0, A.reach]]; let k = 0, wait = 4; a.x = 50.8; a.y = 20.45; a.act = "truc"; a.stage = "lam";
    this.extras.push({ body: a, step: (dt, t) => { if (a.pose && t > a.pose.until) a.pose = null; if (a.hold) return this.facePlayer(a, dt, t); const [x, yaw, pose] = places[k], d = x - a.x; if (Math.abs(d) > 0.06) { a.x += Math.sign(d) * Math.min(Math.abs(d), dt); a.yaw = turnTo(a.yaw, Math.sign(d) * Math.PI / 2, dt * 8); a.phase += dt * 3.4; a.chibi.pose(A.stride(a.phase, 0), dt, 18); return; } a.yaw = turnTo(a.yaw, yaw, dt * 7); a.chibi.pose(a.pose ? a.pose.f(t) : pose(t), dt, 8); wait -= dt; if (wait < 0) { wait = 5 + this.roll() * 10; k = (k + 1 + Math.floor(this.roll() * 3)) % 4; } } });
  }

  private cyclist(i: number, paint: THREE.Material) { // đạp vài vòng rồi ra khỏi khu vực một lúc
    const loop: [number, number][] = i === 3 ? [[84, -68], [84, 92]] : [[83, 2.2], [72, 2], [28, 2], [25.4, 1.2], [25.4, -1.2], [28, -2], [74, -2], [83, -2.4], [84.6, -8], [84.6, -64]];
    const seg = loop.slice(1).map((q, k) => Math.hypot(q[0] - loop[k][0], q[1] - loop[k][1])), total = seg.reduce((a, b) => a + b, 0), me = this.body([0, 3, 1, 4][i], this.outfit(), 1, 0.5);
    let at = total * this.r(), phase = 0, speed = 3 + i * 0.35, wait = 0;
    const point = (d: number) => { d = Math.max(0, Math.min(total - 0.01, d)); let k = 0; while (d > seg[k]) d -= seg[k++]; const p = loop[k], q = loop[k + 1], f = d / seg[k]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
    const bike = new THREE.Mesh(bicycle(["#2f6f8f", "#d9a02f", "#8d3a34", "#59636a"][i]), paint); bike.castShadow = true; me.chibi.root.add(bike);
    this.extras.push({ body: me, step: (dt) => {
      if (wait > 0) { wait -= dt; me.hidden = true; if (wait <= 0) { at = 0; speed = 2.7 + this.roll() * 1.5; me.hidden = this.minutes > 21 * 60; if (me.hidden) wait = 30; } return; }
      const [ax, ay] = point(at + 2.2), v = Math.hypot(this.player.x - ax, this.player.y - ay) < 2 ? 0 : speed; at += v * dt; if (at > total - 3) { wait = 15 + this.roll() * 70; return; }
      phase += v * dt * 2.3; const [x, y] = point(at), [bx, by] = point(at + 0.9); me.x = x; me.y = y; me.yaw = turnTo(me.yaw, Math.atan2(bx - x, y - by), dt * 7); me.chibi.pose(A.ride(phase), dt, 30);
    } });
  }

  /* ---------- Trận bóng: chỉ chạy khi thật sự có người chơi ở đó ---------- */
  private playing(act: Act) { return this.spots.filter((s) => s.acts[0] === act && s.who?.stage === "lam" && !s.who.hold && !s.who.pose).map((s) => ({ s, a: s.who! })); }
  private ball(radius: number, color: string, step: (m: THREE.Mesh, dt: number, t: number) => void) { const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 12), new THREE.MeshStandardMaterial({ color, roughness: 0.6 })); mesh.castShadow = true; this.group.add(mesh); this.balls.push({ mesh, step: (dt, t) => step(mesh, dt, t) }); }

  private football() {
    const beat = 1.9, d = Math.hypot(KICKS[1][0] - KICKS[0][0], KICKS[1][1] - KICKS[0][1]);
    this.ball(0.14, "#f3f1ea", (m, dt, t) => {
      const on = this.playing("dabong"), two = [0, 1].map((i) => on.find((q) => q.s.slot === i)?.a), keep = on.find((q) => q.s.slot === 2)?.a, k = t / beat, i = Math.floor(k) % 2, f = k - Math.floor(k);
      if (keep) { this.show(keep, null); keep.y = PITCH.y + S(t * 0.8) * 0.9; keep.chibi.pose({ ...A.idle(t), legL: [-0.35, 0, 0.16], legR: [-0.35, 0, -0.16], shinL: [0.6, 0, 0], shinR: [0.6, 0, 0], armL: [-0.7, 0, -0.1], armR: [-0.7, 0, 0.1], foreL: [-0.7, 0, 0], foreR: [-0.7, 0, 0], spine: [0.2, 0, 0], lift: -0.05 + 0.02 * S(t * 5) }, dt, 10); }
      if (two[0] && two[1]) { two.forEach((a, j) => { this.show(a!, null); a!.chibi.pose(i === j && f < 0.2 ? A.kick(0.8) : i !== j && f > 0.85 ? A.kick(0.2) : A.stride(t * 8, 0.1), dt, 18); }); const a = KICKS[i], b = KICKS[1 - i], q = 0.05 + 0.9 * (1 - (1 - f) ** 1.7); m.position.set(a[0] + (b[0] - a[0]) * q, 0.19 + Math.abs(S(q * 9)) * 0.12 * (1 - q), -(a[1] + (b[1] - a[1]) * q)); m.rotation.x += (d / beat / 0.14) * dt; return; }
      const solo = two[0] ?? two[1]; if (solo) { const j = (t * 1.5) % 1, fx = solo.x + S(solo.yaw) * 0.42, fy = solo.y - C(solo.yaw) * 0.42; this.show(solo, null); solo.chibi.pose(j < 0.25 ? A.kick(0.8) : A.idle(t), dt, 20); m.position.set(fx, 0.32 + 2.6 * j * (1 - j), -fy); m.rotation.x += dt * 5; return; } // một mình thì tâng bóng
      m.position.y = 0.19;
    });
  }

  private basketball() {
    const [hx, hy] = HOOP, cycle = 5.2; let who: Agent | null = null;
    this.ball(0.125, "#c06a34", (m, dt, t) => {
      const on = this.playing("bongro").sort((p, q) => p.s.slot! - q.s.slot!), k = t / cycle, i = Math.floor(k), f = (k - i) * cycle, good = i % 4 !== 2; if (!on.length) { m.position.y = 0.17; return; }
      const next = on[i % on.length].a, spot = COURTS[i % 3], a = next; who = a;
      on.forEach(({ a: q, s }, j) => { this.show(q, null); if (q === a) return; const px = hx - 7 + (j % 2) * 0.6, py = hy + (s.slot! - 1) * 3.6, dx = px - q.x, dy = py - q.y, e = Math.hypot(dx, dy); if (e > 0.25) { q.x += (dx / e) * dt * 2.2; q.y += (dy / e) * dt * 2.2; q.yaw = turnTo(q.yaw, Math.atan2(dx, -dy), dt * 8); q.chibi.pose(A.stride(t * 8, 0.3), dt, 14); } else { q.yaw = turnTo(q.yaw, Math.atan2(a.x - q.x, q.y - a.y), dt * 6); q.chibi.pose(f > 3.9 && good && f < 4.8 ? A.cheer(t) : A.talk(t + q.seed, S(t * 0.6 + j) > 0.4 ? 1 : 0), dt, 10); } });
      const dx = spot[0] - a.x, dy = spot[1] - a.y, e = Math.hypot(dx, dy), q = Math.min(1, dt * 3.2); a.x += dx * q; a.y += dy * q; a.yaw = turnTo(a.yaw, Math.atan2(hx - a.x, a.y - hy), dt * 8); const up = f > 2.65 && f < 3.15 ? S(((f - 2.65) / 0.5) * Math.PI) * 0.3 : 0; a.h = up;
      a.chibi.pose(e > 0.5 ? A.stride(t * 11, 0.6) : f < 2.2 ? { ...A.idle(t), armR: [-0.55 + 0.28 * S(t * 9), 0, 0.3], foreR: [-0.85, 0, 0], spine: [0.15, 0, 0], shinL: [0.3, 0, 0], legL: [-0.2, 0, 0] } : f < 3.4 ? A.shoot((f - 2.2) / 1.1) : A.idle(t), dt, 14);
      const fx = a.x + S(a.yaw) * 0.32, fy = a.y - C(a.yaw) * 0.32;
      if (f < 2.2) m.position.set(fx + C(a.yaw) * -0.2, 0.17 + Math.abs(S(t * 4.5)) * 0.5, -(fy - S(a.yaw) * 0.2)); else if (f < 2.85) m.position.set(fx, 0.75 + (f - 2.2) * 1.4 + up, -fy);
      else if (f < 3.85) { const z = f - 2.85, ex = hx + (good ? 0 : -0.35), ey = hy + (good ? 0 : 0.25); m.position.set(fx + (ex - fx) * z, 1.66 + (3.1 - 1.66) * z + 5 * z * (1 - z), -(fy + (ey - fy) * z)); }
      else { const z = f - 3.85, b = Math.min(1, z / 0.62), n = COURTS[(i + 1) % 3]; if (b < 1) m.position.set(hx, 3.1 - 2.95 * b * b, -hy); else { const w = Math.min(1, (z - 0.62) / 0.72); m.position.set(hx + (n[0] - hx) * w, 0.17 + Math.abs(S(w * 9)) * 0.7 * (1 - w * 0.6), -(hy + (n[1] - hy) * w)); } }
      m.rotation.x += dt * 6; void who;
    });
  }

  private pingpong() {
    const x = -73.6, y = 66, beat = 0.72;
    this.ball(0.028, "#fff3d6", (m, dt, t) => {
      const on = this.playing("bongban"); m.visible = on.length > 0; for (const { a, s } of on) { const e = s.slot ? 1 : -1; this.show(a, null); if (on.length > 1) { a.y = y + S(t * 1.7 + e) * 0.25; a.chibi.pose(A.swing((t / beat) * Math.PI + (e < 0 ? 0 : Math.PI)), dt, 16); } else { const j = (t * 1.4) % 1; a.chibi.pose({ ...A.idle(t), armR: [-0.7, 0, 0.2], foreR: [-0.95 + 0.15 * S(t * 8.8), 0, 0] }, dt, 14); m.position.set(a.x + S(a.yaw) * 0.42, 0.95 + 1.6 * j * (1 - j), -(a.y - C(a.yaw) * 0.42)); } }
      if (on.length < 2) return; const k = t / beat, i = Math.floor(k), f = k - i, s = i % 2 ? 1 : -1, h = f < 0.7 ? 0.82 + 0.34 * (1 - (f / 0.7) ** 2) : 0.82 + 0.2 * S(((f - 0.7) / 0.3) * 1.57); m.position.set(x - s * 1.5 + s * 3 * f, h, -(y + 0.2 * S(i * 2.4 + f)));
    });
  }

  /* ---------- Cả thế giới tiến lên một khung hình ---------- */
  update(dt: number, t: number, focus: THREE.Vector3, far: number) {
    this.now = t; this.minutes = Math.min(23 * 60, this.minutes + dt / MINUTE); this.frame++;
    if (this.barks.length) this.barks = this.barks.filter((b) => b.until > t && !b.who.hidden);
    this.scan += dt; if (this.scan > 0.5) { this.scan = 0; this.meet(); } this.circleTalk(dt);
    const px = this.player.x, py = this.player.y;
    if (Math.hypot(COURT.x - focus.x, COURT.y + focus.z) < far + 30) for (const b of this.balls) b.step(dt, t);
    this.agents.forEach((a, i) => {
      const d = Math.min(Math.hypot(a.x - focus.x, a.y + focus.z), Math.hypot(a.x - px, a.y - py)), light = !!a.hidden || d > far, every = light ? 24 : d < 22 ? 1 : d < 45 ? 2 : 4;
      a.acc += dt; if ((this.frame + i) % every === 0 || a.hold) { this.step(a, light ? a.acc : Math.min(0.12, a.acc), t, light); a.acc = 0; }
      const root = a.chibi.root; root.visible = !a.hidden && !light; if (!root.visible) return;
      root.position.set(a.x, a.h, -a.y); root.rotation.y = a.yaw; if ((this.frame + i) % 20 === 0) a.chibi.shadow(d < 30);
      // chào người chơi khi đi ngang: người quen luôn chào, người lạ thỉnh thoảng
      if (!light && d < 4.2 && t > a.hello && !a.hold && !a.chat && !a.pose) { const known = this.known.has(a.p.id); a.hello = t + 70 + a.seed; if ((known || this.roll() < a.p.chatty * 0.3) && !SPORT.has(a.act)) { a.pose = { f: A.wave, until: t + 1.5 }; this.say(a, this.minutes < 9 * 60 ? this.some(GREET) : GREET[known ? 0 : 2], 2); if (a.spot?.h === undefined && a.stage === "lam") a.yaw = Math.atan2(px - a.x, a.y - py); } }
    });
    this.extras.forEach(({ body: b, step }, i) => { const d = Math.hypot(b.x - focus.x, b.y + focus.z), on = d < far, every = on ? (d < 45 ? 1 : 3) : 1; if (on || (this.frame + i) % 8 === 0) if ((this.frame + i) % every === 0) step(Math.min(0.2, dt * (on ? every : 8)), t); b.chibi.root.visible = !b.hidden && on; b.chibi.root.position.set(b.x, b.h, -b.y); b.chibi.root.rotation.y = b.yaw; if ((this.frame + i) % 20 === 0) b.chibi.shadow(d < 30); });
  }
  known = new Set<string>();

  dispose() { for (const p of this.all) p.chibi.dispose(); }
}
export { SMALL };
