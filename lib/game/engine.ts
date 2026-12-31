// Vòng lặp game: người chơi, hai camera, chạm, tương tác, tự hạ chất lượng khi máy chậm.
import * as THREE from "three";
import { buildCampus, PITCH, SIGNS, type Learn, type Seat } from "./campus";
import { makeLight } from "./light";
import { BED, inHall, inRoom } from "./dorm";
import { Marks } from "./marks";
import { clock } from "./materials";
import { loadCharacter, SuperChibi, type Look, type Pose } from "../character3d/model";
import { idle, jump, kick, lying, sit, stride, talk as talking, wakeStretch, wave } from "../character3d/moves";
import { ACT_VI, SMALL, type Say } from "./npcs";
import { People, period, type Agent } from "./people";
import { Physics } from "./physics";
import { clearSave, loadSave, writeSave } from "./save";
import { beyond, bond, node, TALKS, type Choice, type Ctx, type Node, type Text } from "./talk";
import type { Hour } from "./textures";

export type Mode = "theo" | "toancanh"; // third-person | isometric
export type Quality = "nhe" | "vua" | "dep";
export type View = {
  mode: Mode; action: { zh: string; vi: string } | null; sitting: boolean; running: boolean; place: { zh: string; vi: string };
  time: string; period: { zh: string; vi: string }; read: string[]; card: Learn | null; guide: string | null; toast: { zh: string; pinyin: string; vi: string } | null; fps: number; quality: Quality;
  day: number; veil: boolean; busy: boolean; talk: TalkView | null; friends: { id: string; zh: string; vi: string; doing: string; bond: string }[];
};
export type TalkView = { zh: string; pinyin: string; vi: string; doing: [string, string]; bond: string; text: Text; said: Text | null; note: string | null; odd: boolean; choices: Text[]; ext: Text[]; end: boolean };
type Conv = { who: Agent; key: string; now: Node; ctx: Ctx; said: Text | null; note: string | null; odd: boolean; turns: number; end: boolean; dist: number; view?: number };

const WALK = 2.3, RUN = 5.4, JUMP = 4.9, GRAVITY = 13.5, RADIUS = 0.27;
const ZONES: [string, string, (x: number, y: number) => boolean][] = [
  ["我的房间", "Phòng 103 của bạn", inRoom], ["三号宿舍楼", "Tầng một ký túc xá", inHall],
  ["咖啡店", "Quán cà phê", (x, y) => x > 34 && x < 60 && y > 14 && y < 22.2], ["学府街", "Phố Học Phủ", (x) => x > 76], ["校门", "Cổng trường", (x, y) => x > 66 && Math.abs(y) < 14],
  ["体育场", "Khu thể thao", (x, y) => x < -28 && y > 25], ["校园广场", "Sân trường", (x, y) => x < 23 && x > -33 && Math.abs(y) < 21], ["花园", "Vườn trường", (x, y) => x > 24 && y > 31], ["宿舍", "Khu ký túc xá", (_x, y) => y < -20], ["教学楼", "Khu nhà học", (x, y) => y > 21 && x < 26],
];
const lerpAngle = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export async function createGame(host: HTMLElement, labels: HTMLElement, onView: (v: View) => void, start: Quality, worn: Look, onStep: (percent: number) => void) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  host.append(renderer.domElement);
  const canvas = renderer.domElement;
  let quality = start, dead = false;
  const amount = { nhe: 0.55, vua: 0.85, dep: 1 }[start];
  // Độ nét tính theo số điểm ảnh máy phải vẽ, nên điện thoại vẫn nét mà màn hình lớn không bị quá tải
  const budget = { nhe: 1.2e6, vua: 2.4e6, dep: 4e6 };
  let scale = 1;
  const ratio = () => Math.max(0.75, scale * Math.max(0.8, Math.min(devicePixelRatio, 2, Math.sqrt(budget[quality] / Math.max(1, host.clientWidth * host.clientHeight)))));

  onStep(8);
  let done = 0;
  const [mine, crowd] = await Promise.all([false, true].map(async (lite) => { const m = await loadCharacter(lite); onStep(8 + ++done * 21); return m; }));
  await new Promise((r) => setTimeout(r, 20));

  const scene = new THREE.Scene(), physics = new Physics();
  const light = makeLight(renderer, scene, quality === "nhe" ? 1024 : 2048);
  const campus = buildCampus(physics);
  scene.add(campus.group);
  onStep(75);
  await new Promise((r) => setTimeout(r, 20));
  const people = new People(crowd, physics, campus.seats, campus.cafeSeats, campus.paint, amount);
  scene.add(people.group);
  const saved = loadSave(), named = people.agents.filter((a) => a.p.zh && TALKS[a.p.id]), flags = new Set(saved?.flags), rel = saved?.rel ?? {}, times = saved?.times ?? {};
  if (saved) people.load(saved.world); for (const f of flags) if (f.endsWith(".quen")) people.known.add(f.slice(0, -5));
  const me = new SuperChibi(mine, worn);
  scene.add(me.root);

  // vòng đánh dấu người chơi khi nhìn từ trên cao
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 40), new THREE.MeshBasicMaterial({ color: "#ff6f9f", depthTest: false, transparent: true, opacity: 0.95 }));
  ring.rotation.x = -Math.PI / 2; ring.renderOrder = 9; ring.visible = false;
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.7, 4), new THREE.MeshBasicMaterial({ color: "#ff6f9f", depthTest: false, transparent: true }));
  arrow.rotation.x = Math.PI; arrow.renderOrder = 9; arrow.visible = false;
  scene.add(ring, arrow);

  // bóng của người chơi
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), new THREE.MeshStandardMaterial({ color: "#f4f2ec", roughness: 0.55 }));
  ball.castShadow = true; scene.add(ball);
  const bv = new THREE.Vector3(), home = new THREE.Vector3(PITCH.x + 6.5, 0.2, -(PITCH.y - 1));
  ball.position.copy(home);

  const third = new THREE.PerspectiveCamera(52, 1, 0.1, 700), iso = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 700);
  const pos = new THREE.Vector3(BED.x, 0, -BED.y), vel = new THREE.Vector3();
  let yaw = -Math.PI / 2, vy = 0, grounded = true, air = 0, buffered = 0, phase = 0, speed = 0, running = false, kicking = 0;
  let camYaw = Math.PI / 2, camPitch = 0.2, dist = 4.3, shownDist = 4.3, idleLook = 9;
  let isoTurn = 0, isoYaw = Math.PI / 4, isoSize = 46, isoShown = 46; const pan = new THREE.Vector3();
  let mode: Mode = "theo", seat: Seat | null = null, conv: Conv | null = null, wake: { t: number } | null = null, veil = false, toast: View["toast"] = null, toastUntil = 0, card: Learn | null = null;
  const read = new Set<string>(saved?.read);
  const marks = new Marks(host, labels, physics, read, named); scene.add(marks.group);
  let touchy = matchMedia("(pointer: coarse)").matches;
  const stick = { x: 0, y: 0 }, keys = new Set<string>(), eye = new THREE.Vector3(pos.x, 1.3, pos.z);
  let t = 0, fps = 60, slow = 0, lastView = "", action: { kind: string; zh: string; vi: string; run: () => void } | null = null;

  /* ---------- Nhãn chữ Hán trên bản đồ, bong bóng thoại ---------- */
  const tags = SIGNS.filter((s) => s.label).map((s) => { const el = document.createElement("div"); el.className = "g-tag"; const b = document.createElement("b"), i = document.createElement("span"); b.lang = "zh-CN"; b.textContent = s.zh; i.textContent = s.vi; el.append(b, i); labels.append(el); return { el, at: new THREE.Vector3(s.label![0], s.label![2], -s.label![1]) }; });
  const bubbles = [0, 1].map(() => { const el = document.createElement("div"); el.className = "g-bubble"; const [zh, py, vi] = ["b", "i", "span"].map((k) => { const e = document.createElement(k); el.append(e); return e; }); zh.lang = "zh-CN"; labels.append(el); return { el, zh, py, vi }; });
  const hint = document.createElement("div"); hint.className = "g-dot"; labels.append(hint);
  const screen = new THREE.Vector3();
  const putAt = (el: HTMLElement, p: THREE.Vector3, cam: THREE.Camera, edge = 0) => { screen.copy(p).project(cam); const w = host.clientWidth, h = host.clientHeight; let x = ((screen.x + 1) / 2) * w, y = ((1 - screen.y) / 2) * h; const on = screen.z < 1 && x > -60 && x < w + 60 && y > -40 && y < h + 40; if (edge) { x = Math.max(edge, Math.min(w - edge, x)); y = Math.max(130, y); } el.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; el.style.opacity = on ? "1" : "0"; };

  /* ---------- Điều khiển ---------- */
  const resize = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setPixelRatio(ratio()); renderer.setSize(w, h);
    third.aspect = w / h; third.fov = w < h * 0.62 ? 70 : w < h ? 62 : 52; third.updateProjectionMatrix();
  };
  const watch = new ResizeObserver(resize); watch.observe(host); resize();

  type Touch = { x: number; y: number; far?: boolean };
  // Khi game tự xoay ngang trên điện thoại đang cầm dọc, trục chạm phải xoay theo
  const spot = (e: PointerEvent): Touch => (host.closest(".turned") ? { x: e.clientY, y: -e.clientX } : { x: e.clientX, y: e.clientY });
  const touches = new Map<number, Touch>(); let pinch = 0, press = { x: 0, y: 0, ok: false };
  const SLOP = 10; // nhích dưới 10 px vẫn là chạm, camera đứng yên
  const seen = () => (mode === "toancanh" ? iso : third);
  const inside = (cx: number, cy: number) => { const r = host.getBoundingClientRect(); return host.closest(".turned") ? { x: cy - r.top, y: r.right - cx } : { x: cx - r.left, y: cy - r.top }; };
  const openCard = (item: Learn) => { card = item; read.add(item.id); };
  // Chạm vào biểu tượng hoặc vật thể: ở gần thì mở bảng, ở xa thì dẫn đường
  const tap = (cx: number, cy: number) => {
    const p = inside(cx, cy), m = marks.hit(p.x, p.y, seen()); if (!m) return false;
    if (conv || wake) return false; if (m.near) { if (m.who) greet(m.who); else openCard(m.item); } else marks.select(marks.target === m ? null : m);
    return true;
  };
  const look = (dx: number, dy: number) => {
    idleLook = 0;
    if (mode === "theo") { camYaw -= dx * 0.0052; camPitch = Math.max(-0.32, Math.min(1.1, camPitch + dy * 0.0042)); return; }
    const k = isoSize / host.clientHeight, s = Math.sin(isoYaw), c = Math.cos(isoYaw);
    pan.x += (-dx * c - dy * 1.7 * s) * k; pan.z += (dx * s - dy * 1.7 * c) * k;
    pan.x = Math.max(-90 - pos.x, Math.min(95 - pos.x, pan.x)); pan.z = Math.max(-85 - pos.z, Math.min(60 - pos.z, pan.z));
  };
  const zoom = (f: number) => { if (mode === "theo") dist = Math.max(1.7, Math.min(9, dist * f)); else isoSize = Math.max(16, Math.min(175, isoSize * f)); };
  const down = (e: PointerEvent) => { canvas.setPointerCapture(e.pointerId); touches.set(e.pointerId, spot(e)); pinch = 0; touchy = e.pointerType !== "mouse"; press = { x: e.clientX, y: e.clientY, ok: touches.size === 1 }; };
  const move = (e: PointerEvent) => {
    const p = touches.get(e.pointerId);
    if (!p) { if (e.pointerType === "mouse") { const q = inside(e.clientX, e.clientY); canvas.style.cursor = marks.hit(q.x, q.y, seen()) ? "pointer" : ""; } return; }
    if (touches.size === 1 && press.ok) { if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < SLOP) return; press.ok = false; const s = spot(e); p.x = s.x; p.y = s.y; return; }
    const at = spot(e), dx = at.x - p.x, dy = at.y - p.y; p.x = at.x; p.y = at.y;
    if (touches.size === 1) return look(dx, dy);
    const [a, b] = [...touches.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoom(pinch / Math.max(1, d)); pinch = d;
  };
  const lift = (e: PointerEvent) => { if (touches.delete(e.pointerId) && press.ok && e.type === "pointerup") tap(e.clientX, e.clientY); press.ok = false; pinch = 0; };
  const wheel = (e: WheelEvent) => { e.preventDefault(); zoom(Math.exp(e.deltaY * (e.deltaMode ? 20 : 1) * (e.ctrlKey ? 0.009 : 0.0011))); };
  const stop = (e: Event) => e.preventDefault();
  const doJump = () => { if (conv) return; if (wake) { skipWake(); return; } if (seat) return stand(); buffered = 0.14; };
  const setMode = (m: Mode) => { if (m === mode) return; mode = m; pan.set(0, 0, 0); if (m === "toancanh") { isoTurn = Math.round((camYaw - Math.PI / 4) / (Math.PI / 2)); isoYaw = Math.PI / 4 + (isoTurn * Math.PI) / 2; isoShown = 24; } };
  const key = (e: KeyboardEvent) => {
    const on = e.type === "keydown", k = e.key.toLowerCase();
    if (e.metaKey || e.ctrlKey) return;
    if (conv) { if (on && !e.repeat) { const c = conv.now.choices ?? [], i = Number(k) - 1; if (i >= 0 && i < c.length) answer(i); else if (k === "escape") leave(); else if ((k === "e" || k === "enter") && conv.end && !(e.target instanceof HTMLButtonElement)) leave(); } if (k === " " || k.startsWith("arrow")) e.preventDefault(); if (!on) keys.delete(k); return; }
    if (on && !e.repeat) { if (k === " ") doJump(); if (k !== "shift") touchy = false; if (k === "e" || (k === "enter" && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement))) { const m = marks.nearest(); if (action) action.run(); else if (m && !card) openCard(m.item); } if (k === "escape") card = null; if (k === "=" || k === "+") zoom(0.8); if (k === "-") zoom(1.25); if (k === "m") setMode(mode === "theo" ? "toancanh" : "theo"); if (mode === "toancanh") { if (k === "q") isoTurn++; if (k === "r") isoTurn--; } }
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", "q", "r", "shift"].includes(k)) { if (on) keys.add(k); else keys.delete(k); }
    if (k === " " || k.startsWith("arrow")) e.preventDefault();
  };
  const blur = () => { keys.clear(); touches.clear(); stick.x = stick.y = 0; };
  canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", lift); canvas.addEventListener("pointercancel", lift);
  canvas.addEventListener("wheel", wheel, { passive: false }); canvas.addEventListener("contextmenu", stop);
  document.addEventListener("gesturestart", stop); window.addEventListener("keydown", key); window.addEventListener("keyup", key); window.addEventListener("blur", blur);

  /* ---------- Tương tác ---------- */
  const say = (zh: string, pinyin: string, vi: string, long = 2.6) => { toast = { zh, pinyin, vi }; toastUntil = t + long; };
  const stand = () => { if (!seat) return; const s = seat; seat = null; pos.set(s.x + Math.sin(s.a) * 0.62, 0, -s.y + Math.cos(s.a) * 0.62); pos.y = physics.ground(pos.x, pos.z, 0.5); vy = 0; };
  const free = (s: Seat) => !people.all.some((p) => !p.hidden && Math.hypot(p.x - s.x, p.y - s.y) < 0.4);

  /* ---------- Hội thoại hai chiều ---------- */
  const context = (a: Agent): Ctx => ({ hour: people.minutes / 60, act: a.act, flags, rel: rel[a.p.id] ?? 0, times: times[a.p.id] ?? 0, sunny: true });
  const mix = (n: Node): Node => { if (!n.choices) return n; const list = [...n.choices]; for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return { ...n, choices: list }; }; // câu đúng không nằm mãi một chỗ
  const turn = (key: string, said: Text | null, note: string | null, odd: boolean) => { const c = conv!; c.key = key; c.now = mix(node(c.who.p.id, key, c.ctx)); c.said = said; c.note = note; c.odd = odd; c.end = !!c.now.end; c.turns++; if (c.who.pose) c.who.pose = null; if (odd) c.who.pose = { f: idle, until: t + 0.8 }; };
  const greet = (a: Agent) => {
    if (conv || a.hidden) return;
    const script = TALKS[a.p.id], yours = Math.atan2(a.x - pos.x, -a.y - pos.z); yaw = yours; a.hello = t + 90;
    if (!script) { // NPC nền: chào và nói một câu ngắn hợp với việc đang làm
      const list = SMALL[a.p.id === "quay" ? "quay" : a.stage === "di" ? "di" : a.act] ?? SMALL.di, line = list[Math.floor(Math.random() * list.length)] as Say; a.pose = { f: wave, until: t + 1.6 }; waving = 1.2; if (a.spot?.h === undefined) a.yaw = yours + Math.PI; people.say(a, line, 3.6, t); return;
    }
    const ctx = context(a), key = script.start(ctx); if (script.once?.[key]) flags.delete(script.once[key]);
    if (a.chat) { for (const q of a.chat.who) { q.cool = 60; if (q !== a) q.chat = null; } a.chat = null; }
    people.barks = people.barks.filter((b) => b.who !== a); a.hold = true; vel.set(0, 0, 0); stick.x = stick.y = 0; keys.clear(); card = null; mode = "theo"; marks.select(null);
    conv = { who: a, key, now: mix(node(a.p.id, key, ctx)), ctx, said: null, note: null, odd: false, turns: 0, end: false, dist }; conv.end = !!conv.now.end; waving = 1;
  };
  const answer = (i: number) => {
    const c = conv, pick: Choice | undefined = c?.now.choices?.[i]; if (!c || !pick) return; const id = c.who.p.id;
    rel[id] = (rel[id] ?? 0) + (pick.rel ?? 0); if (pick.set) flags.add(pick.set); c.ctx = { ...c.ctx, rel: rel[id] };
    if (pick.to) turn(pick.to, pick.text, pick.note ?? null, !!pick.odd); else leave();
  };
  // Người chơi kết thúc: đang dở thì NPC chào lại một câu rồi mới đóng
  const leave = () => {
    const c = conv; if (!c) return; const id = c.who.p.id;
    if (!c.end) { c.now = { text: TALKS[id].bye, end: true }; c.said = ["再见！", "Zàijiàn!", "Tạm biệt!"]; c.note = null; c.odd = false; c.end = true; return; }
    if (c.turns > 0) { flags.add(id + ".quen"); people.known.add(id); times[id] = (times[id] ?? 0) + 1; }
    c.who.hold = false; c.who.cool = 40; c.who.hello = t + 60; c.who.pose = { f: wave, until: t + 1.4 }; waving = 1.4; dist = c.dist; conv = null; keep();
  };
  const drop = () => { if (conv) { conv.who.hold = false; dist = conv.dist; conv = null; } };

  /* ---------- Phòng ngủ, ngày mới, lưu vị trí ---------- */
  let waving = 0, stay = true, beat = 0, hourNow: Hour | "" = "";
  const keep = () => { if (!stay || wake || veil) return; const p = seat ? { x: seat.x + Math.sin(seat.a) * 0.62, y: seat.y - Math.cos(seat.a) * 0.62 } : { x: pos.x, y: -pos.z }; writeSave({ at: { ...p, h: seat ? 0 : pos.y, yaw, cam: camYaw }, world: people.save(), read: [...read], flags: [...flags], rel, times }); };
  const toRoom = () => { drop(); seat = null; pos.set(BED.out.x, 0, -BED.out.y); vel.set(0, 0, 0); speed = 0; vy = 0; grounded = true; yaw = Math.PI / 2; camYaw = Math.PI / 4; camPitch = 0.3; idleLook = 0; mode = "theo"; eye.set(pos.x, 1.2, pos.z); marks.select(null); };
  const bedtime = () => { toRoom(); wake = { t: 0 }; };
  const skipWake = () => { if (wake && wake.t > 0.4) { wake = null; me.root.rotation.set(0, 0, 0); toRoom(); keep(); } };
  const behind = (run: () => void) => { if (veil) return; veil = true; setTimeout(() => { if (dead) return; run(); setTimeout(() => { veil = false; }, 260); }, 420); };
  const goRoom = () => behind(() => { toRoom(); setTimeout(keep, 400); });
  const newDay = () => behind(() => { people.morning(people.day + 1); shine(true); bedtime(); });
  const shine = (now = false) => { // sáng, chiều, tối
    const h = people.minutes / 60, want: Hour = h >= 18.5 || h < 5.5 ? "toi" : h >= 17 ? "chieu" : "sang"; if (want === hourNow) return;
    const set = () => { hourNow = want; light.set(want); campus.hour(want); }; if (now) set(); else behind(set);
  };
  const findAction = (): typeof action => {
    if (seat) return { kind: "dung", zh: "站", vi: "Đứng dậy", run: stand };
    const x = pos.x, y = -pos.z, fx = Math.sin(yaw), fy = -Math.cos(yaw);
    const bd = Math.hypot(ball.position.x - x, -ball.position.z - y);
    if (bd < 1.15 && Math.abs(ball.position.y - pos.y) < 0.8) return { kind: "da", zh: "踢", vi: "Sút bóng", run: () => { kicking = 0.42; setTimeout(() => { bv.set(Math.sin(yaw) * 10.5, 3.6, Math.cos(yaw) * 10.5); }, 130); } };
    let who: Agent | null = null, best = 1.9;
    for (const p of [...people.agents, people.barman!]) { if (p.hidden || p.act === "chay") continue; const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) - (p.p.zh ? 0.25 : 0); if (d < (p === people.barman || p.act === "truc" ? 2.6 : best) && (dx * fx + dy * fy) / (Math.hypot(dx, dy) || 1) > 0.1) { best = d; who = p; } }
    if (who) { const p = who, deep = !!TALKS[p.p.id]; return { kind: (deep ? "noi" : "chao") + people.all.indexOf(p), zh: deep ? "聊" : "你好", vi: deep ? "Nói chuyện" : "Chào", run: () => greet(p) }; }
    if (Math.hypot(BED.out.x - x, BED.out.y - y) < 1.15 && fx < 0.5) return { kind: "ngu", zh: "睡", vi: "Ngủ tới sáng mai", run: newDay };
    let chair: Seat | null = null, near = 0.95;
    for (const s of campus.seats.concat(campus.cafeSeats)) { const d = Math.hypot(s.x - x, s.y - y); if (d < near && pos.y < s.h && free(s)) { near = d; chair = s; } }
    if (chair) { const s = chair; return { kind: "ngoi", zh: "坐", vi: "Ngồi", run: () => { if (!free(s)) return; seat = s; vel.set(0, 0, 0); speed = 0; yaw = s.a; } }; }
    return null;
  };

  /* ---------- Vòng lặp ---------- */
  const step = (dt: number) => {
    let ix = stick.x, iy = stick.y;
    if (keys.has("a") || keys.has("arrowleft")) ix -= 1; if (keys.has("d") || keys.has("arrowright")) ix += 1; if (keys.has("w") || keys.has("arrowup")) iy += 1; if (keys.has("s") || keys.has("arrowdown")) iy -= 1;
    if (conv || wake || veil) ix = iy = 0;
    let push = Math.min(1, Math.hypot(ix, iy)); const fast = running || keys.has("shift");
    if (wake) { rise(dt); return; }
    if (seat && push > 0.4) stand();
    if (seat) { pos.set(seat.x, 0, -seat.y); me.pose(sit(t, seat.h), dt, 9); return; }
    if (push > 0.02) { const n = Math.hypot(ix, iy); ix /= n; iy /= n; } else push = 0;
    if (push && mode === "toancanh") pan.multiplyScalar(Math.exp(-dt * 5));
    const face = mode === "theo" ? camYaw : isoYaw, s = Math.sin(face), c = Math.cos(face); // camera ở phía (sin, cos) của nhân vật
    const wx = ix * c - iy * s, wz = -ix * s - iy * c, top = (fast ? RUN : WALK) * (fast ? Math.max(0.55, push) : 0.35 + 0.65 * push) * (push ? 1 : 0), grip = 1 - Math.exp(-dt * (grounded ? 11 : 3.5));
    vel.x += (wx * top - vel.x) * grip; vel.z += (wz * top - vel.z) * grip;
    if (push) yaw = lerpAngle(yaw, Math.atan2(wx, wz), 1 - Math.exp(-dt * 13));
    air = grounded ? 0 : air + dt; buffered -= dt;
    if (buffered > 0 && air < 0.1) { vy = JUMP; grounded = false; air = 1; buffered = 0; }
    const ox = pos.x, oz = pos.z; pos.x += vel.x * dt; pos.z += vel.z * dt;
    for (const p of people.all) { if (p.hidden) continue; const dx = pos.x - p.x, dz = pos.z + p.y, d = Math.hypot(dx, dz), m = RADIUS + p.radius * 0.8; if (d < m && d > 1e-3 && Math.abs(p.h - pos.y) < 1.2) { pos.x += (dx / d) * (m - d) * 0.6; pos.z += (dz / d) * (m - d) * 0.6; if (speed > 3.4 && d < m - 0.05 && "p" in p) people.event("bump", pos.x, -pos.z, p as Agent); } }
    physics.resolve(pos, pos.y, 1.5, RADIUS);
    const floor = physics.ground(pos.x, pos.z, pos.y);
    vy -= GRAVITY * dt; pos.y += vy * dt;
    if (pos.y <= floor) { pos.y = grounded ? pos.y + (floor - pos.y) * Math.min(1, dt * 18) : floor; if (floor - pos.y < 0.002) pos.y = floor; vy = 0; grounded = true; }
    else if (grounded && pos.y - floor < 0.4 && vy <= 0) { pos.y += (floor - pos.y) * Math.min(1, dt * 16); vy = 0; }
    else grounded = false;
    const real = Math.hypot(pos.x - ox, pos.z - oz) / dt; speed += (real - speed) * Math.min(1, dt * 14);
    phase += (speed * dt * Math.PI) / (0.72 + 0.17 * speed);
    let p: Pose; kicking -= dt; waving -= dt;
    if (waving > 0 && speed < 0.4) p = wave(t); else if (conv) p = talking(t, 0.25); else if (kicking > 0) p = kick(1 - kicking / 0.42); else if (!grounded && air > 0.05) p = jump(vy > 0 ? 1 : 0.45); else if (speed > 0.25) { const g = stride(phase, Math.max(0, Math.min(1, (speed - WALK) / (RUN - WALK)))), i = idle(t), w = Math.min(1, speed / 1.1); p = {}; for (const k of Object.keys(g) as (keyof Pose)[]) { if (k === "lift") p.lift = g.lift! * w; else { const a = g[k] as number[], b = (i[k] as number[]) ?? [0, 0, 0]; (p as Record<string, number[]>)[k] = a.map((v, n) => v * w + b[n] * (1 - w)); } } } else p = idle(t);
    me.pose(p, dt, 24);

    // bóng
    const flat = Math.hypot(bv.x, bv.z);
    if (flat > 0.01 || ball.position.y > 0.21 || bv.y) { bv.y -= 9.8 * dt; ball.position.addScaledVector(bv, dt); const g = physics.ground(ball.position.x, ball.position.z, ball.position.y, 0.05) + 0.15 + 0.04; if (ball.position.y < g) { ball.position.y = g; bv.y = bv.y < -0.8 ? -bv.y * 0.55 : 0; const f = Math.exp(-dt * 0.75); bv.x *= f; bv.z *= f; } const hit = physics.resolve(ball.position, ball.position.y - 0.36, 0.3, 0.16); if (hit.hit) { const n = Math.hypot(hit.nx, hit.nz) || 1, nx = hit.nx / n, nz = hit.nz / n, d = bv.x * nx + bv.z * nz; if (d < 0) { bv.x -= 1.6 * d * nx; bv.z -= 1.6 * d * nz; } } if (flat > 0.05) ball.rotateOnWorldAxis(new THREE.Vector3(bv.z / flat, 0, -bv.x / flat), (flat * dt) / 0.15); else if (!bv.y) bv.set(0, 0, 0); }
    if (flat > 3.5) for (const a of people.agents) { if (a.hidden || a.pose || Math.abs(ball.position.y - a.h - 0.7) > 0.9) continue; const dx = ball.position.x - a.x, dz = ball.position.z + a.y, d = Math.hypot(dx, dz); if (d < 0.5) { people.event("ball", ball.position.x, -ball.position.z, a); bv.x = (dx / (d || 1)) * flat * 0.35; bv.z = (dz / (d || 1)) * flat * 0.35; } }
    const kx = ball.position.x - pos.x, kz = ball.position.z - pos.z, kd = Math.hypot(kx, kz); if (kd < 0.42 && Math.abs(ball.position.y - pos.y) < 0.6 && kicking <= 0) { const v = Math.max(1.2, speed * 1.25); bv.x = (kx / (kd || 1)) * v; bv.z = (kz / (kd || 1)) * v; }
    const gx = Math.abs(ball.position.x - PITCH.x) - (PITCH.w / 2 - 0.6), gy = Math.abs(-ball.position.z - PITCH.y);
    if (gx > 0.1 && gx < 1 && gy < 1.45 && ball.position.y < 1.9) { say("进球了！", "Jìn qiú le!", "Vào rồi!"); people.event("goal", ball.position.x, -ball.position.z); ball.position.copy(home); bv.set(0, 0, 0); }
    else if (ball.position.x > -29.3 || ball.position.x < -77.5 || ball.position.z > -26.5 || ball.position.z < -77.5) { ball.position.copy(home); bv.set(0, 0, 0); }
  };

  // Thức dậy: nằm, ngồi dậy ở mép giường, vươn vai, đứng lên
  const rise = (dt: number) => {
    const w = wake!; w.t += dt; const k = Math.max(0, Math.min(1, (w.t - 1.5) / 1.0)), e = k * k * (3 - 2 * k), up = Math.max(0, Math.min(1, (w.t - 4.0) / 0.6)), edge = -8.62;
    if (up > 0) { const u = up * up * (3 - 2 * up); pos.set(edge + (BED.out.x - edge) * u, 0, -BED.out.y); me.root.rotation.set(0, Math.PI / 2, 0); me.pose(idle(t), dt, 9); if (up >= 1) { wake = null; yaw = Math.PI / 2; const h = people.minutes / 60; say(h < 11 ? "早上好！" : "你好！", h < 11 ? "Zǎoshang hǎo!" : "Nǐ hǎo!", `Ngày ${people.day}. ${h < 11 ? "Chào buổi sáng!" : "Chào bạn!"}`, 3.4); keep(); } return; }
    pos.set(BED.x + (edge - BED.x) * e, (BED.h + 0.17) * (1 - e), -(BED.y + (BED.out.y - BED.y) * e)); me.sleep(w.t < 1.2); me.root.rotation.set((-Math.PI / 2 + 0.16) * (1 - e), (Math.PI / 2) * e, 0);
    me.pose(k < 0.35 ? lying(t) : k < 1 ? sit(t, 0.56) : wakeStretch(Math.min(1, (w.t - 2.5) / 1.5)), dt, k < 0.35 ? 30 : 8);
  };

  const want = new THREE.Vector3(), focus = new THREE.Vector3();
  let cardLook = 0, panelPart = 0.4, raised = 0;
  const look3 = (dt: number) => {
    idleLook += dt;
    if (conv) { // camera nhìn chéo để thấy cả hai người
      const a = conv.who, face = Math.atan2(a.x - pos.x, -a.y - pos.z), mx = (pos.x + a.x) / 2, mz = (pos.z - a.y) / 2, my = pos.y + 1.05;
      if (conv.view === undefined) { // chọn góc nhìn ngang thoáng nhất, ít phải xoay nhất
        let top = -9; for (const o of [1.15, -1.15, 1.6, -1.6, 0.8, -0.8, 2.1, -2.1]) { const q = face + Math.PI + o, sx = Math.sin(q), cz = Math.cos(q), people2 = people.all.some((n) => { if (n === a || n.hidden) return false; const rx = n.x - mx, rz = -n.y - mz, along = rx * sx + rz * cz; return along > 0.5 && along < 4.4 && Math.abs(rx * cz - rz * sx) < 0.55; }); const score = physics.clear(mx, my, mz, mx + sx * 3.9, my + 0.5, mz + cz * 3.9, 0.25) * 2 - (people2 ? 0.9 : 0) - Math.abs(Math.atan2(Math.sin(q - camYaw), Math.cos(q - camYaw))) * 0.22; if (score > top) { top = score; conv.view = q; } }
      }
      if (t > cardLook) { cardLook = t + 0.2; panelPart = Math.min(0.7, (document.querySelector<HTMLElement>(".g-talk")?.offsetHeight ?? 0) / (host.clientHeight || 1)); }
      camYaw = lerpAngle(camYaw, conv.view!, 1 - Math.exp(-dt * 3)); camPitch += (0.13 - camPitch) * Math.min(1, dt * 3); dist += (Math.min(6.4, 3 / (1 - panelPart)) - dist) * Math.min(1, dt * 3); yaw = lerpAngle(yaw, face, 1 - Math.exp(-dt * 9)); idleLook = 0;
    }
    const up = conv ? panelPart * 0.5 : 0; if (Math.abs(up - raised) > 0.002) { raised += (up - raised) * Math.min(1, dt * 5); const w = host.clientWidth || 1, h = host.clientHeight || 1; third.setViewOffset(w, h, 0, raised * h, w, h); } else if (!up && raised) { raised = 0; third.clearViewOffset(); }
    if (wake) { camYaw = Math.PI / 4 + 0.35 * Math.sin(wake.t * 0.25); camPitch = 0.42; idleLook = 0; }
    const spin = (keys.has("q") ? 1 : 0) - (keys.has("r") ? 1 : 0); if (spin && mode === "theo") { camYaw += spin * dt * 2; idleLook = 0; }
    if (mode === "theo") {
      if (idleLook > 1.1 && speed > 0.6) { const turn = Math.atan2(Math.sin(yaw + Math.PI - camYaw), Math.cos(yaw + Math.PI - camYaw)); if (Math.abs(turn) < 2.5) camYaw += turn * Math.min(1, dt * 0.95); camPitch += (0.2 - camPitch) * Math.min(1, dt * 0.5); }
      const k = 1 - Math.exp(-dt * 14); want.set(wake ? -8.5 : pos.x, wake ? 0.9 : pos.y + (seat ? 0.95 : 1.2), wake ? 37.6 : pos.z); if (conv) want.set((pos.x + conv.who.x) / 2, pos.y + (seat ? 0.8 : 0.95), (pos.z - conv.who.y) / 2); eye.lerp(want, conv ? 1 - Math.exp(-dt * 5) : k); if (eye.distanceTo(want) > 3) eye.copy(want);
      const cp = Math.cos(camPitch), dx = Math.sin(camYaw) * cp, dy = Math.sin(camPitch), dz = Math.cos(camYaw) * cp;
      const free = physics.clear(eye.x, eye.y, eye.z, eye.x + dx * dist, eye.y + dy * dist, eye.z + dz * dist, 0.2);
      const target = Math.max(0.55, dist * free); shownDist += (target - shownDist) * (target < shownDist ? 1 - Math.exp(-dt * 30) : 1 - Math.exp(-dt * 4)); // rút nhanh khi chạm tường, lùi ra từ từ
      third.position.set(eye.x + dx * shownDist, Math.max(0.22, eye.y + dy * shownDist), eye.z + dz * shownDist);
      third.lookAt(eye.x, eye.y + 0.2 + 0.09 * shownDist, eye.z); me.root.visible = shownDist > 1.15;
      if (conv && !conv.who.hidden) { conv.who.chibi.root.visible = true; }
      focus.copy(pos).addScaledVector(want.set(-dx, 0, -dz).normalize(), 11); light.follow(focus, 27); light.fog.near = 55; light.fog.far = 330;
    } else {
      isoYaw = lerpAngle(isoYaw, Math.PI / 4 + (isoTurn * Math.PI) / 2, 1 - Math.exp(-dt * 9)); isoShown += (isoSize - isoShown) * (1 - Math.exp(-dt * 7));
      const h = isoShown / 2, w = (h * host.clientWidth) / (host.clientHeight || 1); iso.left = -w; iso.right = w; iso.top = h; iso.bottom = -h; iso.updateProjectionMatrix();
      focus.copy(pos).add(pan); iso.position.set(focus.x + Math.sin(isoYaw) * 163, focus.y + 115 + 1, focus.z + Math.cos(isoYaw) * 163); iso.lookAt(focus.x, focus.y + 1, focus.z);
      light.follow(focus, Math.min(112, Math.max(24, w * 1.25))); light.fog.near = 900; light.fog.far = 2000; me.root.visible = true;
    }
  };

  const tick = (dt: number) => {
    const n = dt > 0.024 ? 2 : 1; for (let i = 0; i < n; i++) step(dt / n);
    people.player.x = pos.x; people.player.y = -pos.z; people.player.speed = speed; people.update(dt, t, focus, mode === "theo" ? 95 : 400); campus.update(t);
    me.root.position.copy(pos); if (seat) me.root.position.y = 0; if (!wake) me.root.rotation.set(0, yaw, 0); light.glow(pos.x, pos.z, campus.lamps);
    beat += dt; if (beat > 4) { beat = 0; keep(); if (!conv && !wake) shine(); }
    look3(dt);
  };

  const speak = (c: Conv): TalkView => ({ zh: c.who.p.zh!, pinyin: c.who.p.pinyin!, vi: c.who.p.vi!, doing: ACT_VI[c.who.act], bond: bond(rel[c.who.p.id] ?? 0), text: c.now.text, said: c.said, note: c.note, odd: c.odd, choices: (c.now.choices ?? []).map((q) => q.text), ext: beyond([c.now.text[0], ...(c.now.choices ?? []).map((q) => q.text[0])]), end: c.end });

  let draw = true, last = performance.now(), raf = 0, warm = 0;
  const frame = (now: number) => {
    if (dead) return; raf = requestAnimationFrame(frame);
    const raw = (now - last) / 1000; last = now; if (document.hidden || raw <= 0) return;
    const dt = Math.min(0.05, raw); t += dt; clock.value = t;
    if (raw < 0.5) fps += (1 / raw - fps) * 0.05;
    // máy chậm thì hạ độ phân giải trước, không bỏ nhân vật
    warm += raw; if (warm > 4) { slow = fps < 40 ? slow + raw : Math.max(0, slow - raw * 0.5); if (slow > 2.5 && ratio() > 0.76) { scale *= 0.85; slow = 0; warm = 2; resize(); } }
    tick(dt);
    campus.towers.visible = mode === "theo"; const top = mode === "toancanh", cam = top ? iso : third;
    ring.visible = arrow.visible = top; if (top) { const k = Math.max(1, isoShown / 34); ring.position.set(pos.x, pos.y + 0.06, pos.z); ring.scale.setScalar(k); arrow.position.set(pos.x, pos.y + 1.75 + 0.55 * k + 0.12 * Math.sin(t * 4), pos.z); arrow.scale.setScalar(k * 0.8); }
    if (draw) renderer.render(scene, cam);
    // nhãn
    for (const l of tags) { if (top) putAt(l.el, l.at, cam); else l.el.style.opacity = "0"; }
    if (conv && Math.hypot(conv.who.x - pos.x, conv.who.y + pos.z) > 6) drop();
    const near = conv || wake ? [] : people.barks.filter((b) => Math.hypot(b.who.x - pos.x, b.who.y + pos.z) < 9).sort((p, q) => Math.hypot(p.who.x - pos.x, p.who.y + pos.z) - Math.hypot(q.who.x - pos.x, q.who.y + pos.z));
    bubbles.forEach((b, i) => { const k = near[i]; if (!k) { b.el.style.opacity = "0"; return; } if (b.zh.textContent !== k.say[0]) { b.zh.textContent = k.say[0]; b.py.textContent = k.say[1]; b.vi.textContent = k.say[2]; } const a = k.who; want.set(a.x, a.h + (a.stage === "lam" && a.spot?.h !== undefined ? 1.5 : 1.75), -a.y); putAt(b.el, want, cam, 130); });
    action = conv || wake || veil ? null : findAction(); if (action?.kind.startsWith("chao") && marks.nearest()) action = null;
    if (action?.kind.startsWith("chao") && !near.length) { const p = people.all[+action.kind.slice(4)]; want.set(p.x, p.h + 1.72, -p.y); putAt(hint, want, cam); } else hint.style.opacity = "0";
    if (card && Math.hypot(card.icon[0] - pos.x, card.icon[1] + pos.z) > card.near + 2) card = null;
    cam.updateMatrixWorld(); marks.update(dt, t, pos, cam, touchy, card?.id ?? near[0]?.who.p.id ?? null);
    if (toast && t > toastUntil) toast = null;
    const x = pos.x, y = -pos.z, zone = ZONES.find((z) => z[2](x, y)) ?? ["校园路", "Đường trong trường", () => true] as const, pd = period(people.minutes), m = Math.floor(people.minutes / 5) * 5;
    const v: View = { mode, action: action && { zh: action.zh, vi: action.vi }, sitting: !!seat, day: people.day, veil, busy: !!wake, talk: conv && speak(conv), friends: named.map((a) => ({ id: a.p.id, zh: a.p.zh!, vi: a.p.vi!, doing: a.stage === "di" && a.path.length ? "đang đi" : ACT_VI[a.act][1], bond: bond(rel[a.p.id] ?? 0) })), running, place: { zh: zone[0], vi: zone[1] }, time: `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`, period: { zh: pd.zh, vi: pd.vi }, read: [...read], card, guide: marks.target?.item.id ?? null, toast, fps: Math.round(fps / 2) * 2, quality };
    const sig = JSON.stringify(v); if (sig !== lastView) { lastView = sig; onView(v); }
  };

  // Dựng chương trình vẽ và bóng đổ trước khi mở màn, để không khựng lúc bắt đầu
  shine(true);
  if (saved) { pos.set(saved.at.x, saved.at.h, -saved.at.y); yaw = saved.at.yaw; camYaw = saved.at.cam; physics.resolve(pos, pos.y, 1.5, RADIUS); pos.y = physics.ground(pos.x, pos.z, pos.y + 0.1); eye.set(pos.x, pos.y + 1.2, pos.z); } else bedtime();
  me.pose(wake ? lying(0) : idle(0), 1, 99); if (wake) rise(0);
  light.follow(pos, 27); people.update(0.016, 0, pos, 95); look3(0.016);
  renderer.compile(scene, third); renderer.render(scene, third);
  onStep(100);
  raf = requestAnimationFrame(frame);
  const lost = (e: Event) => { e.preventDefault(); host.dispatchEvent(new CustomEvent("game-lost")); };
  canvas.addEventListener("webglcontextlost", lost);
  const hide = () => keep(); window.addEventListener("pagehide", hide); document.addEventListener("visibilitychange", hide);

  return {
    stick: (x: number, y: number) => { stick.x = x; stick.y = y; },
    jump: doJump, act: () => action?.run(), run: () => { running = !running; }, mode: setMode, turn: () => { isoTurn++; }, center: () => pan.set(0, 0, 0), closeCard: () => { card = null; }, zoom, tap, dress: (l: Look) => me.dress(l), guide: (id: string | null) => marks.find(id), answer, leave, goRoom, newDay, skipWake, reset: () => { stay = false; clearSave(); },
    quality: (q: Quality) => { quality = q; scale = 1; warm = 0; resize(); },
    // chỉ dùng khi chạy thử tự động
    debug: { look: (a: number) => { camYaw = a; idleLook = 0; }, press: () => action?.run(), draw: (on: boolean) => { draw = on; }, skip: (sec: number) => { const a = performance.now(), n = Math.round(sec * 60); for (let i = 0; i < n; i++) { t += 1 / 60; tick(1 / 60); } return (performance.now() - a) / n; }, at: () => ({ x: pos.x, y: -pos.z, h: pos.y, yaw, speed, grounded, seat: !!seat, fps, dist: shownDist, ball: [ball.position.x, -ball.position.z], calls: renderer.info.render.calls, tris: renderer.info.render.triangles, people: people.all.length }), talk: (id: string) => { const a = people.nameOf(id)!; greet(a); return !!conv; }, conv: () => conv && { key: conv.key, end: conv.end }, state: () => ({ flags: [...flags], rel, times, wake: !!wake, veil }), go: (x: number, y: number, a?: number, p?: number, d?: number) => { wake = null; stand(); pos.set(x, physics.ground(x, -y, 1), -y); vel.set(0, 0, 0); if (a !== undefined) { camYaw = a; yaw = a + Math.PI; } if (p !== undefined) camPitch = p; if (d !== undefined) dist = shownDist = d; idleLook = 0; }, people, iso: (s: number, x = 0, y = 0) => { isoSize = isoShown = s; pan.set(x - pos.x, 0, -y - pos.z); }, clock: (m: number) => { people.minutes = m; } },
    dispose: () => {
      keep(); dead = true; window.removeEventListener("pagehide", hide); document.removeEventListener("visibilitychange", hide); cancelAnimationFrame(raf); watch.disconnect(); blur();
      document.removeEventListener("gesturestart", stop); window.removeEventListener("keydown", key); window.removeEventListener("keyup", key); window.removeEventListener("blur", blur);
      canvas.removeEventListener("webglcontextlost", lost); people.dispose(); me.dispose(); marks.dispose(); campus.dispose(); light.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); labels.replaceChildren();
    },
  };
}
export type Game = Awaited<ReturnType<typeof createGame>>;
