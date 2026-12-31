// Người trong trường: mỗi NPC có việc riêng. Người ở xa được cập nhật thưa hơn để nhẹ máy.
import * as THREE from "three";
import { COURT, PITCH, TRACK, type Seat } from "./campus";
import * as A from "./mini";
import { Mini, type Outfit } from "./mini";
import type { Physics } from "./physics";
import { bicycle } from "./props";
import { random } from "./textures";

const S = Math.sin;
export type Line = { zh: string; pinyin: string; vi: string };
const L = (zh: string, pinyin: string, vi: string): Line => ({ zh, pinyin, vi });
// Câu tự viết cho game, chỉ dùng từ cơ bản; không lấy từ sách giáo khoa
const LINES: Record<string, Line[]> = {
  noi: [L("你好！你也是学生吗？", "Nǐ hǎo! Nǐ yě shì xuéshēng ma?", "Chào bạn! Bạn cũng là sinh viên à?"), L("今天天气很好。", "Jīntiān tiānqì hěn hǎo.", "Hôm nay thời tiết rất đẹp."), L("我们下午去看书。", "Wǒmen xiàwǔ qù kàn shū.", "Chiều nay bọn mình đi đọc sách."), L("你是哪国人？", "Nǐ shì nǎ guó rén?", "Bạn là người nước nào?")],
  ngoi: [L("我在看手机。", "Wǒ zài kàn shǒujī.", "Mình đang xem điện thoại."), L("请坐！", "Qǐng zuò!", "Mời bạn ngồi!"), L("我在等朋友。", "Wǒ zài děng péngyou.", "Mình đang đợi bạn.")],
  quan: [L("你好，喝什么？", "Nǐ hǎo, hē shénme?", "Chào bạn, bạn uống gì?")],
  ban: [L("这个咖啡很好喝。", "Zhège kāfēi hěn hǎohē.", "Cà phê này ngon lắm."), L("我在写汉字。", "Wǒ zài xiě Hànzì.", "Mình đang viết chữ Hán.")],
  dabong: [L("我们一起玩儿吧！", "Wǒmen yìqǐ wánr ba!", "Cùng chơi đi!")],
  gym: [L("我每天都运动。", "Wǒ měi tiān dōu yùndòng.", "Ngày nào mình cũng tập thể thao.")],
};

/* ---------- Mạng đường đi ---------- */
const N: Record<string, [number, number]> = {
  st1: [79, 20], st2: [79, -20], g0: [79, 7.6], g1: [79, -7.6], a0: [72, 7.9], a1: [58, 8.6], a2: [47, 8.6], a3: [33, 8.4], a4: [24, 8.4], b0: [72, -7.9], b1: [60, -8.4], b2: [49, -8.4], b3: [33, -8.4], b4: [24, -8.4],
  p1: [18.4, 8], p2: [18.4, -8], p3: [3, 18.2], p4: [2, -18.4], p5: [-16.6, 6], p6: [-16.6, -6], p7: [2, 8], p8: [2, -8], p9: [-19, 18.2], p10: [-1, 0],
  t0: [2, 22.6], tD: [2, 27.4], l0: [-27, 0], lD: [-34.8, 0], c0: [47, 11.4], cA: [47, 15.2], cB: [42, 18.4], cC: [50.5, 18.2], e0: [49, -12.2], eD: [49, -16.4],
  d0: [2, -29], d1: [2, -33], dD: [2, -36.9], d2: [22, -33.4], r1: [27.5, -31], r2: [27.5, -13], n1: [-24.7, 22], n2: [-24.7, 43], n3: [-24.7, 74], s1: [-31.4, 43], s2: [-33.5, 32], q0: [27.5, 12], q1: [27.5, 36], q2: [27.5, 53.8], q3: [38, 53.8],
};
const E = "st1-g0 st2-g1 g0-g1 g0-a0 g1-b0 a0-a1 a1-a2 a2-a3 a3-a4 a4-p1 b0-b1 b1-b2 b2-b3 b3-b4 b4-p2 a4-b4 p1-p2 p1-p7 p2-p8 p7-p10 p8-p10 p7-p3 p8-p4 p3-t0 t0-tD p10-p5 p10-p6 p5-l0 p6-l0 p5-p6 l0-lD p3-p9 p9-p5 a2-c0 c0-cA cA-cB cA-cC b2-e0 e0-eD p4-d0 d0-d1 d1-dD d1-d2 d2-r1 r1-r2 r2-b3 p9-n1 n1-n2 n2-n3 n2-s1 s1-s2 a3-q0 q0-q1 q1-q2 q2-q3".split(" ").map((e) => e.split("-"));
const near: Record<string, string[]> = {};
for (const [a, b] of E) { (near[a] ??= []).push(b); (near[b] ??= []).push(a); }
const DOORS = new Set(["tD", "lD", "eD", "dD"]);
const gap = (a: string, b: string) => Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]);

function route(from: string, to: string) {
  const cost: Record<string, number> = { [from]: 0 }, back: Record<string, string> = {}, open = new Set([from]);
  while (open.size) {
    let best = "", low = Infinity;
    for (const n of open) if (cost[n] < low) { low = cost[n]; best = n; }
    if (best === to) break;
    open.delete(best);
    for (const n of near[best]) { const c = low + gap(best, n); if (c < (cost[n] ?? Infinity)) { cost[n] = c; back[n] = best; open.add(n); } }
  }
  const path = [to];
  while (path[0] !== from && back[path[0]]) path.unshift(back[path[0]]);
  return path;
}

// Đường đi bộ cho người chơi: theo mạng đường, rồi bỏ bớt điểm ngoặt khi đi thẳng được
export function walkTo(from: [number, number], to: [number, number], open: (a: [number, number], b: [number, number]) => boolean): [number, number][] {
  if (open(from, to)) return [from, to];
  const close = (p: [number, number]) => Object.keys(N).filter((n) => !DOORS.has(n)).map((n) => ({ n, d: Math.hypot(N[n][0] - p[0], N[n][1] - p[1]) })).sort((a, b) => a.d - b.d).slice(0, 7).filter((q) => open(p, N[q.n]));
  const starts = close(from), ends = close(to);
  if (!starts.length || !ends.length) return [from, to];
  let best: [number, number][] = [from, to], low = Infinity;
  for (const s of starts.slice(0, 3)) for (const e of ends.slice(0, 2)) {
    const line: [number, number][] = [from, ...route(s.n, e.n).map((n) => N[n]), to];
    let d = 0; for (let i = 1; i < line.length; i++) d += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    if (d < low) { low = d; best = line; }
  }
  const out = [best[0]];
  for (let i = 0; i < best.length - 1;) { let j = best.length - 1; while (j > i + 1 && !open(best[i], best[j])) j--; out.push(best[j]); i = j; }
  return out;
}

/* ---------- Giờ giấc: tiết học, nghỉ giữa giờ, giờ ăn ---------- */
export function period(minutes: number) {
  const h = minutes / 60;
  if (h >= 11.5 && h < 13) return { zh: "午饭", vi: "Giờ ăn trưa", go: { eD: 6, cA: 3, cC: 2, dD: 3, tD: 1, lD: 1, st1: 1, p10: 1, q3: 1 } };
  if (h >= 17) return { zh: "下课", vi: "Tan học", go: { dD: 5, eD: 4, s2: 4, st1: 2, st2: 2, cB: 1, lD: 2, tD: 0.5, q3: 1 } };
  if (minutes % 60 >= 45) return { zh: "课间", vi: "Nghỉ giữa giờ", go: { tD: 4, p10: 2, cA: 3, lD: 2, dD: 1, eD: 1, a1: 1, p4: 1, q3: 1 } };
  return { zh: "上课", vi: "Đang giờ học", go: { lD: 4, tD: 2, s2: 2, cB: 2, dD: 2, st1: 1, st2: 1, q3: 1.5, n3: 1, p10: 1 } };
}

export type Person = { mini: Mini; x: number; y: number; h: number; yaw: number; lines?: Line[]; busy?: number; radius: number; step(dt: number, t: number): void; hidden?: boolean; greet?: boolean };

const TOPS = ["#c9d3dc", "#5f7690", "#d9c7a4", "#8b4a43", "#e6e1d6", "#64745c", "#3f4650", "#c58f9c", "#7a6f96", "#b98d4e", "#9fb3a8", "#2f4b63"];
const BOTTOMS = ["#4a5a78", "#2f343c", "#8d8069", "#5c6470", "#3d4a3f", "#a59a86"];
const HAIRS = ["#2a201c", "#1e1b1c", "#3a2a22", "#4b3327", "#5d4030"];
const SHOES = ["#f2efe8", "#dcd8cf", "#5a5e66", "#c9b9b0"];
const BAGS = ["#3c4a5c", "#8a6a4a", "#6d7f6a", "#a5545a", "#2e3136", "#c9a35a"];

export class People {
  group = new THREE.Group();
  all: Person[] = [];
  minutes = 9 * 60 + 38; // giờ trong game
  private r = random(515);
  private kinds: THREE.Object3D[];
  private props = { box: new THREE.BoxGeometry(1, 1, 1), phone: new THREE.MeshStandardMaterial({ color: "#23262b", roughness: 0.3 }), book: new THREE.MeshStandardMaterial({ color: "#a34d3f", roughness: 0.8 }), page: new THREE.MeshStandardMaterial({ color: "#efe9db", roughness: 0.9 }) };
  private balls: { mesh: THREE.Mesh; step(dt: number, t: number): void }[] = [];
  private frame = 0;

  constructor(sources: THREE.Object3D[], private physics: Physics, seats: Seat[], cafe: Seat[], paint: THREE.Material, amount: number) {
    this.kinds = sources;
    const r = this.r, some = (n: number) => Math.max(1, Math.round(n * amount));
    for (let i = 0; i < some(15); i++) this.walker(i);
    // nhóm đứng nói chuyện
    const groups: [number, number, number][] = [[-17.6, 11.5, 3], [6.4, 11, 2], [30.6, 11.9, 2], [7.2, 21.4, 3], [79.4, 12, 2], [-4.6, -26, 3], [42, -10.4, 2], [-29.6, -4, 2]];
    groups.slice(0, Math.max(3, Math.round(groups.length * amount))).forEach(([x, y, n], g) => this.chat(x, y, n, g));
    // người ngồi: chọn ghế rải đều
    const used: Seat[] = [];
    const pick = seats.filter((s) => { if (r() > 0.36 || used.some((u) => Math.hypot(u.x - s.x, u.y - s.y) < 0.72)) return false; used.push(s); return true; }).slice(0, some(12));
    pick.forEach((s, i) => this.sitter(s, (["dienthoai", "sach", "dienthoai", "noi", "nghi"] as const)[i % 5], LINES.ngoi));
    cafe.filter((_, i) => i % 2 === 0 || i === 3).slice(0, some(7)).forEach((s, i) => this.sitter(s, (["noi", "sach", "dienthoai"] as const)[i % 3], LINES.ban));
    this.stand(50, 20.45, 0, 2, { top: "#4d6655", bottom: "#2f343c", hair: "#1e1b1c", shoes: "#5a5e66", bag: "#000" }, (t) => (S(t * 0.5) > 0.3 ? A.swing(t * 2.2) : A.idle(t)), LINES.quan);
    for (let i = 0; i < some(4); i++) this.cyclist(i, paint);
    for (let i = 0; i < some(4); i++) this.runner(i);
    this.football(); this.basketball(); if (amount > 0.6) this.pingpong();
    this.stand(-68, 30, 2.6, 3, undefined, (t) => A.stretch(t), LINES.gym);
  }

  private outfit(sport = false): Outfit {
    const r = this.r, p = (l: string[]) => l[Math.floor(r() * l.length)];
    return { top: sport ? p(["#c8473a", "#2f6fa3", "#e2dfd6", "#d9a02f", "#35795d"]) : p(TOPS), bottom: sport ? p(["#23272e", "#2c4569", "#d9d6cd"]) : p(BOTTOMS), hair: p(HAIRS), shoes: p(SHOES), bag: p(BAGS), skin: p(["#ffffff", "#fff4ea", "#f6e2d2", "#ecd2bd"]) };
  }

  private add(kind: number, p: Partial<Person> & { x: number; y: number }, step: (me: Person, dt: number, t: number) => void, outfit = this.outfit(kind === 4)) {
    const mini = new Mini(this.kinds[kind], outfit), size = 0.96 + this.r() * 0.1;
    mini.root.scale.setScalar(size);
    const me: Person = { mini, h: 0, yaw: 0, radius: 0.3, ...p, step: () => {} };
    me.step = (dt, t) => step(me, dt, t);
    this.group.add(mini.root); this.all.push(me);
    return me;
  }

  private thing(m: Mini, kind: "phone" | "book") {
    const { box, phone, book, page } = this.props;
    if (kind === "phone") { const a = new THREE.Mesh(box, phone); a.scale.set(0.055, 0.11, 0.01); a.position.set(-0.11, -0.21, 0.05); a.rotation.set(1.2, 0, 0); m.hold("foreR", a); return; }
    const g = new THREE.Group(), c = new THREE.Mesh(box, book), d = new THREE.Mesh(box, page); c.scale.set(0.3, 0.012, 0.2); d.scale.set(0.28, 0.02, 0.18); d.position.y = 0.012; g.add(c, d); g.position.set(0.05, -0.2, 0.06); g.rotation.set(1.75, 0, 0); m.hold("foreR", g);
  }

  private walker(i: number) {
    const r = this.r, names = Object.keys(N).filter((n) => !DOORS.has(n));
    let at = names[Math.floor(r() * names.length)], path: string[] = [], wait = r() * 2, stuck = 0, phase = r() * 6, still = 0;
    const speed = 1.15 + r() * 0.45, side = (r() - 0.5) * 1.1, texting = i % 5 === 2;
    const me = this.add([0, 1, 2, 3, 0, 1, 3][i % 7], { x: N[at][0] + side, y: N[at][1] + (r() - 0.5) }, (me, dt, t) => {
      if (wait > 0) { wait -= dt; if (wait > 0) { if (!me.hidden) me.mini.pose(texting ? A.phone(t) : A.idle(t + i), dt); return; } }
      if (!path.length) {
        const go = Object.entries(period(this.minutes).go).filter(([n]) => n !== at); let x = r() * go.reduce((a, b) => a + b[1], 0), to = go[0][0];
        for (const [n, w] of go) { x -= w; if (x <= 0) { to = n; break; } }
        path = route(at, to).slice(1); me.hidden = false; return;
      }
      const next = path[0], [nx, ny] = N[next], tight = DOORS.has(next) || next[0] === "c" || DOORS.has(at) ? 0.25 : 1;
      const dx = nx + side * tight - me.x, dy = ny + side * tight - me.y, d = Math.hypot(dx, dy);
      if (d < 0.45) { at = next; path.shift(); if (!path.length) { me.hidden = DOORS.has(at); wait = me.hidden ? 4 + r() * 14 : 2 + r() * 7; } return; }
      const want = Math.atan2(dx, -dy); me.yaw += Math.atan2(S(want - me.yaw), Math.cos(want - me.yaw)) * Math.min(1, dt * 6);
      // nhường đường người chơi và người khác
      let push = 0, slow = 1;
      for (const o of [this.player, ...this.all]) { if (o === me || o.hidden) continue; const ox = o.x - me.x, oy = o.y - me.y, q = Math.hypot(ox, oy); if (q > 1.25 || q < 0.01) continue; const ahead = (ox * S(me.yaw) - oy * Math.cos(me.yaw)) / q; if (ahead > 0.3) { push += (ox * Math.cos(me.yaw) + oy * S(me.yaw)) > 0 ? -1 : 1; if (q < 0.7) slow = 0.45; } }
      const v = speed * slow, ox = me.x, oy = me.y, lateral = Math.max(-1, Math.min(1, push)) * 0.7;
      const p = { x: me.x + (S(me.yaw) * v + Math.cos(me.yaw) * lateral) * dt, z: -(me.y + (-Math.cos(me.yaw) * v + S(me.yaw) * lateral) * dt) };
      if (!DOORS.has(next) && !DOORS.has(at)) this.physics.resolve(p, me.h, 1.5, 0.24);
      me.x = p.x; me.y = -p.z; const floor = this.physics.ground(p.x, p.z, me.h + 0.1); me.h += ((DOORS.has(next) || DOORS.has(at) ? Math.max(floor > 2 ? 0 : floor, next === "lD" || at === "lD" ? Math.min(1.2, Math.max(0, (-29.1 - me.x) * 0.42)) : next === "tD" || at === "tD" ? Math.min(0.6, Math.max(0, me.y - 22.6) * 0.5) : 0) : floor) - me.h) * Math.min(1, dt * 10);
      const moved = Math.hypot(me.x - ox, me.y - oy); phase += (moved / 0.64) * Math.PI / 1.45; stuck = moved < speed * dt * 0.25 ? stuck + dt : 0; still = stuck;
      if (stuck > 2.5) { stuck = 0; path = route(near[next][0], next); at = near[next][0]; me.yaw += 1.2; me.x += S(me.yaw) * 0.5; me.y -= Math.cos(me.yaw) * 0.5; }
      const pose = still > 0.3 ? A.idle(t) : A.stride(phase, 0); if (texting) { pose.armR = [-0.35, 0, 0.42]; pose.foreR = [-1.5, 0, 0.1]; pose.head = [0.26, 0, 0]; }
      me.mini.pose(pose, dt, 22);
    });
    if (texting) this.thing(me.mini, "phone");
  }

  private chat(x: number, y: number, n: number, g: number) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + g, d = n === 2 ? 0.48 : 0.62, px = x + S(a) * d, py = y - Math.cos(a) * d, home = Math.atan2(x - px, py - y);
      const me = this.add((g * 2 + i * 3) % 4, { x: px, y: py, yaw: home, lines: [LINES.noi[(g + i) % 4]], greet: true }, (me, dt, t) => { me.busy = Math.max(0, (me.busy ?? 0) - dt); if (!me.busy) me.yaw += Math.atan2(S(home - me.yaw), Math.cos(home - me.yaw)) * Math.min(1, dt * 4); const turn = Math.floor((t + g * 3) / 4.2) % n === i ? 1 : 0; me.mini.pose(me.busy ? A.wave(t) : i === 1 && g % 3 === 1 ? A.phone(t) : A.talk(t + i * 7 + g, turn), dt, 7); });
      if (i === 1 && g % 3 === 1) this.thing(me.mini, "phone");
    }
  }

  private sitter(s: Seat, kind: "nghi" | "dienthoai" | "sach" | "noi", lines: Line[]) {
    const shift = this.r() * 20, i = Math.floor(this.r() * 4), me = this.add(i, { x: s.x, y: s.y, h: 0, yaw: s.a, lines: [lines[Math.floor(this.r() * lines.length)]], radius: 0.28 }, (me, dt, t) => { me.busy = Math.max(0, (me.busy ?? 0) - dt); const p = A.sit(t + shift, s.h, me.busy ? "noi" : kind); if (me.busy) p.head = [-0.1, 0.2 * S(t), 0]; me.mini.pose(p, dt, 8); });
    if (kind === "dienthoai") this.thing(me.mini, "phone"); if (kind === "sach") this.thing(me.mini, "book");
  }

  private stand(x: number, y: number, yaw: number, kind: number, outfit: Outfit | undefined, pose: (t: number) => A.Pose, lines?: Line[]) { this.add(kind, { x, y, yaw, lines }, (me, dt, t) => { me.busy = Math.max(0, (me.busy ?? 0) - dt); me.mini.pose(me.busy ? A.wave(t) : pose(t), dt, 8); }, outfit); }

  private cyclist(i: number, paint: THREE.Material) {
    const loop: [number, number][] = i === 3 ? [[84, -68], [84, 92]] : [[72, 2], [28, 2], [25.4, 1.2], [25.4, -1.2], [28, -2], [74, -2], [83, -2.4], [85, 0], [83, 2.4]];
    const seg = loop.map((p, k) => { const q = loop[(k + 1) % loop.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), total = seg.reduce((a, b) => a + b, 0) - (i === 3 ? seg[1] : 0);
    let at = (total * (i + 0.3)) / 3.4, phase = 0; const speed = 3 + i * 0.35;
    const point = (d: number) => { d = ((d % total) + total) % total; let k = 0; while (d > seg[k]) d -= seg[k++]; const p = loop[k], q = loop[(k + 1) % loop.length], f = d / seg[k]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
    const me = this.add([0, 3, 1, 4][i], { x: 0, y: 0, radius: 0.5 }, (me, dt) => {
      let v = speed; const [ax, ay] = point(at + 2.2); if (Math.hypot(this.player.x - ax, this.player.y - ay) < 2) v = 0; // phanh khi có người chơi phía trước
      at += v * dt; phase += v * dt * 2.3; const [x, y] = point(at), [bx, by] = point(at + 0.9); me.x = x; me.y = y; const want = Math.atan2(bx - x, y - by); if (Math.hypot(bx - x, by - y) < 3) me.yaw += Math.atan2(S(want - me.yaw), Math.cos(want - me.yaw)) * Math.min(1, dt * 7); me.mini.pose(A.ride(phase), dt, 30);
    });
    const bike = new THREE.Mesh(bicycle(["#2f6f8f", "#d9a02f", "#8d3a34", "#59636a"][i]), paint); bike.castShadow = true; me.mini.root.add(bike);
  }

  private runner(i: number) {
    const { x, y, a, r } = TRACK, R = r - 1.8 + (i % 4) * 1.2, half = 2 * a, bend = Math.PI * R, total = 2 * (half + bend), speed = 2.7 + i * 0.32; let at = (total * i) / 3.7, phase = i;
    this.add([4, 2, 3, 4][i], { x, y }, (me, dt) => {
      at = (at + speed * dt) % total; phase += speed * dt * 2.55; let d = at;
      if (d < half) { me.x = x - a + d; me.y = y - R; me.yaw = Math.PI / 2; } else if ((d -= half) < bend) { const t = d / R - Math.PI / 2; me.x = x + a + Math.cos(t) * R; me.y = y + S(t) * R; me.yaw = Math.atan2(-S(t), -Math.cos(t)); } else if ((d -= bend) < half) { me.x = x + a - d; me.y = y + R; me.yaw = -Math.PI / 2; } else { d -= half; const t = d / R + Math.PI / 2; me.x = x - a + Math.cos(t) * R; me.y = y + S(t) * R; me.yaw = Math.atan2(-S(t), -Math.cos(t)); }
      me.mini.pose(A.stride(phase, 0.75), dt, 30);
    }, this.outfit(true));
  }

  private ball(radius: number, color: string, step: (m: THREE.Mesh, dt: number, t: number) => void) { const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 12), new THREE.MeshStandardMaterial({ color, roughness: 0.6 })); mesh.castShadow = true; this.group.add(mesh); this.balls.push({ mesh, step: (dt, t) => step(mesh, dt, t) }); }

  private football() { // hai người chuyền bóng, một thủ môn
    const x = PITCH.x - 4, y = PITCH.y, spots: [number, number][] = [[x - 3.6, y - 4.2], [x + 1.6, y + 4.4]]; const beat = 1.9, now = (t: number) => { const k = t / beat, i = Math.floor(k); return { i: ((i % 2) + 2) % 2, f: k - i }; };
    spots.forEach(([px, py], i) => { const o = spots[1 - i], yaw = Math.atan2(o[0] - px, py - o[1]); this.add(4, { x: px, y: py, yaw, lines: LINES.dabong }, (me, dt, t) => { const q = now(t); me.busy = Math.max(0, (me.busy ?? 0) - dt); me.mini.pose(q.i === i && q.f < 0.2 ? A.kick(0.8) : q.i !== i && q.f > 0.85 ? A.kick(0.2) : A.stride(t * 8, 0.1), dt, 18); }); });
    const d = Math.hypot(spots[1][0] - spots[0][0], spots[1][1] - spots[0][1]);
    this.ball(0.14, "#f3f1ea", (m, dt, t) => { const q = now(t), a = spots[q.i], b = spots[1 - q.i], f = 0.05 + 0.9 * (1 - (1 - q.f) ** 1.7); m.position.set(a[0] + (b[0] - a[0]) * f, 0.19 + Math.abs(S(f * 9)) * 0.12 * (1 - f), -(a[1] + (b[1] - a[1]) * f)); m.rotation.x += (d / beat / 0.14) * dt; });
    this.add(4, { x: PITCH.x - PITCH.w / 2 + 1.4, y, yaw: Math.PI / 2 }, (me, dt, t) => { me.y = y + S(t * 0.8) * 0.9; me.mini.pose({ ...A.idle(t), legL: [-0.35, 0, 0.16], legR: [-0.35, 0, -0.16], shinL: [0.6, 0, 0], shinR: [0.6, 0, 0], armL: [-0.7, 0, -0.1], armR: [-0.7, 0, 0.1], foreL: [-0.7, 0, 0], foreR: [-0.7, 0, 0], spine: [0.2, 0, 0], lift: -0.05 + 0.02 * S(t * 5) }, dt, 10); });
  }

  private basketball() { // một người đập bóng rồi ném rổ, hai người đứng chờ
    const hx = COURT.x + 11.52, hy = COURT.y, cycle = 5.2, spots: [number, number][] = [[hx - 4.6, hy + 0.6], [hx - 3.4, hy - 3.2], [hx - 5.4, hy + 2.8]]; const state = (t: number) => { const k = t / cycle, i = Math.floor(k); return { spot: spots[i % 3], f: (k - i) * cycle, good: i % 4 !== 2 }; };
    const me = this.add(4, { x: spots[0][0], y: spots[0][1], lines: LINES.dabong }, (me, dt, t) => { const s = state(t), d = Math.hypot(s.spot[0] - me.x, s.spot[1] - me.y), k = Math.min(1, dt * 3.2); me.x += (s.spot[0] - me.x) * k; me.y += (s.spot[1] - me.y) * k; const yaw = Math.atan2(hx - me.x, me.y - hy); me.yaw += Math.atan2(S(yaw - me.yaw), Math.cos(yaw - me.yaw)) * Math.min(1, dt * 8); me.h = s.f > 2.65 && s.f < 3.15 ? S(((s.f - 2.65) / 0.5) * Math.PI) * 0.3 : 0; const p = d > 0.5 ? A.stride(t * 11, 0.6) : s.f < 2.2 ? { ...A.idle(t), armR: [-0.55 + 0.28 * S(t * 9), 0, 0.3] as [number, number, number], foreR: [-0.85, 0, 0] as [number, number, number], spine: [0.15, 0, 0] as [number, number, number], shinL: [0.3, 0, 0] as [number, number, number], legL: [-0.2, 0, 0] as [number, number, number] } : s.f < 3.4 ? A.shoot((s.f - 2.2) / 1.1) : A.idle(t); me.mini.pose(p, dt, 14); });
    this.ball(0.125, "#c06a34", (m, _dt, t) => {
      const s = state(t), fx = me.x + S(me.yaw) * 0.32, fy = me.y - Math.cos(me.yaw) * 0.32;
      if (s.f < 2.2) m.position.set(fx + Math.cos(me.yaw) * -0.2, 0.17 + Math.abs(S(t * 4.5)) * 0.5, -(fy - S(me.yaw) * 0.2));
      else if (s.f < 2.85) m.position.set(fx, 0.75 + (s.f - 2.2) * 1.4 + me.h, -fy);
      else if (s.f < 3.85) { const k = s.f - 2.85, ex = hx + (s.good ? 0 : -0.35), ey = hy + (s.good ? 0 : 0.25); m.position.set(fx + (ex - fx) * k, 1.66 + (3.1 - 1.66) * k + 4 * 1.25 * k * (1 - k), -(fy + (ey - fy) * k)); }
      else { const k = s.f - 3.85, b = Math.min(1, k / 0.62), n = spots[(Math.floor(t / cycle) + 1) % 3]; if (b < 1) m.position.set(hx, 3.1 - 2.95 * b * b, -hy); else { const q = Math.min(1, (k - 0.62) / 0.72); m.position.set(hx + (n[0] - hx) * q, 0.17 + Math.abs(S(q * 9)) * 0.7 * (1 - q * 0.6), -(hy + (n[1] - hy) * q)); } }
      m.rotation.x += 0.1;
    });
    this.stand(hx - 7.2, hy - 1.4, 1.5, 3, this.outfit(true), (t) => A.talk(t, S(t * 0.6) > 0 ? 1 : 0), LINES.dabong); this.stand(hx - 7.4, hy + 0.2, 1.8, 4, undefined, (t) => A.idle(t + 3), LINES.gym);
  }

  private pingpong() {
    const x = -73.6, y = 66, beat = 0.72;
    [-1, 1].forEach((s) => this.add(s < 0 ? 4 : 2, { x: x + s * 1.95, y, yaw: s < 0 ? Math.PI / 2 : -Math.PI / 2, lines: LINES.dabong }, (me, dt, t) => { me.y = y + S(t * 1.7 + s) * 0.25; me.mini.pose(A.swing((t / beat) * Math.PI + (s < 0 ? 0 : Math.PI)), dt, 16); }));
    this.ball(0.028, "#fff3d6", (m, _dt, t) => { const k = t / beat, i = Math.floor(k), f = k - i, s = i % 2 ? 1 : -1; const h = f < 0.7 ? 0.82 + 0.34 * (1 - (f / 0.7) ** 2) : 0.82 + 0.2 * S(((f - 0.7) / 0.3) * 1.57); m.position.set(x - s * 1.5 + s * 3 * f, h, -(y + 0.2 * S(i * 2.4 + f))); });
  }

  player = { x: 0, y: 0 } as Person;

  update(dt: number, t: number, focus: THREE.Vector3, far: number) {
    this.minutes += dt / 5; if (this.minutes > 18 * 60) this.minutes = 8 * 60;
    this.frame++;
    for (const b of this.balls) b.step(dt, t);
    this.all.forEach((p, i) => {
      const d = Math.hypot(p.x - focus.x, p.y + focus.z), every = d < 22 ? 1 : d < 45 ? 2 : 4;
      const root = p.mini.root; root.visible = !p.hidden && d < far;
      if ((this.frame + i) % every === 0) p.step(Math.min(0.12, dt * every), t);
      root.position.set(p.x, p.h, -p.y); root.rotation.y = p.yaw;
      if ((this.frame + i) % 20 === 0) p.mini.shadow(d < 30);
    });
  }

  dispose() { for (const p of this.all) for (const m of p.mini.materials) m.dispose(); }
}
