// Vòng lặp game: người chơi, hai camera, chạm, tương tác, tự hạ chất lượng khi máy chậm.
import * as THREE from "three";
import { buildCampus, PITCH, SIGNS, type Learn, type Seat } from "./campus";
import { makeLight } from "./light";
import { Marks } from "./marks";
import { clock } from "./materials";
import { idle, jump, kick, loadMini, Mini, sit, stride, type Pose } from "./mini";
import { People, period, type Line, type Person } from "./people";
import { Physics } from "./physics";

export type Mode = "theo" | "toancanh"; // third-person | isometric
export type Quality = "nhe" | "vua" | "dep";
export type View = {
  mode: Mode; action: { zh: string; vi: string } | null; sitting: boolean; running: boolean; place: { zh: string; vi: string };
  time: string; period: { zh: string; vi: string }; read: string[]; card: Learn | null; guide: string | null; toast: { zh: string; pinyin: string; vi: string } | null; fps: number; quality: Quality;
};
type Talk = Line & { who: Person; until: number };

const WALK = 2.3, RUN = 5.4, JUMP = 4.9, GRAVITY = 13.5, RADIUS = 0.27;
const ZONES: [string, string, (x: number, y: number) => boolean][] = [
  ["咖啡店", "Quán cà phê", (x, y) => x > 34 && x < 60 && y > 14 && y < 22.2], ["学府街", "Phố Học Phủ", (x) => x > 76], ["校门", "Cổng trường", (x, y) => x > 66 && Math.abs(y) < 14],
  ["体育场", "Khu thể thao", (x, y) => x < -28 && y > 25], ["校园广场", "Sân trường", (x, y) => x < 23 && x > -33 && Math.abs(y) < 21], ["花园", "Vườn trường", (x, y) => x > 24 && y > 31], ["宿舍", "Khu ký túc xá", (_x, y) => y < -20], ["教学楼", "Khu nhà học", (x, y) => y > 21 && x < 26],
];
const lerpAngle = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export async function createGame(host: HTMLElement, labels: HTMLElement, onView: (v: View) => void, start: Quality, onStep: (percent: number) => void) {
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
  const names = ["mini-nu", "npc-nu-1", "npc-nu-2", "npc-nu-3", "npc-nam-1", "npc-nam-2"];
  let done = 0;
  const [hero, ...others] = await Promise.all(names.map(async (n) => { const m = await loadMini(n); onStep(8 + (++done / names.length) * 42); return m; }));
  await new Promise((r) => setTimeout(r, 20));

  const scene = new THREE.Scene(), physics = new Physics();
  const light = makeLight(renderer, scene, quality === "nhe" ? 1024 : 2048);
  const campus = buildCampus(physics);
  scene.add(campus.group);
  onStep(75);
  await new Promise((r) => setTimeout(r, 20));
  const people = new People(others, physics, campus.seats, campus.cafeSeats, campus.paint, amount);
  scene.add(people.group);
  const me = new Mini(hero);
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
  const pos = new THREE.Vector3(79, 0.03, 1.6), vel = new THREE.Vector3();
  let yaw = -Math.PI / 2, vy = 0, grounded = true, air = 0, buffered = 0, phase = 0, speed = 0, running = false, kicking = 0;
  let camYaw = Math.PI / 2, camPitch = 0.2, dist = 4.3, shownDist = 4.3, idleLook = 9;
  let isoTurn = 0, isoYaw = Math.PI / 4, isoSize = 46, isoShown = 46; const pan = new THREE.Vector3();
  let mode: Mode = "theo", seat: Seat | null = null, talkTo: Talk | null = null, toast: View["toast"] = null, toastUntil = 0, card: Learn | null = null;
  const read = new Set<string>();
  const marks = new Marks(host, labels, physics, read); scene.add(marks.group);
  let touchy = matchMedia("(pointer: coarse)").matches;
  const stick = { x: 0, y: 0 }, keys = new Set<string>(), eye = new THREE.Vector3(pos.x, 1.3, pos.z);
  let t = 0, fps = 60, slow = 0, lastView = "", action: { kind: string; zh: string; vi: string; run: () => void } | null = null;

  /* ---------- Nhãn chữ Hán trên bản đồ, bong bóng thoại ---------- */
  const tags = SIGNS.filter((s) => s.label).map((s) => { const el = document.createElement("div"); el.className = "g-tag"; const b = document.createElement("b"), i = document.createElement("span"); b.lang = "zh-CN"; b.textContent = s.zh; i.textContent = s.vi; el.append(b, i); labels.append(el); return { el, at: new THREE.Vector3(s.label![0], s.label![2], -s.label![1]) }; });
  const bubble = document.createElement("div"); bubble.className = "g-bubble"; const [bz, bp, bvv] = ["b", "i", "span"].map((k) => { const e = document.createElement(k); bubble.append(e); return e; }); bz.lang = "zh-CN"; labels.append(bubble);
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
  const openCard = (item: Learn) => { card = item; read.add(item.id); talkTo = null; };
  // Chạm vào biểu tượng hoặc vật thể: ở gần thì mở bảng, ở xa thì dẫn đường
  const tap = (cx: number, cy: number) => {
    const p = inside(cx, cy), m = marks.hit(p.x, p.y, seen()); if (!m) return false;
    if (m.near) openCard(m.item); else marks.select(marks.target === m ? null : m);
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
  const doJump = () => { if (seat) return stand(); buffered = 0.14; };
  const setMode = (m: Mode) => { if (m === mode) return; mode = m; pan.set(0, 0, 0); if (m === "toancanh") { isoTurn = Math.round((camYaw - Math.PI / 4) / (Math.PI / 2)); isoYaw = Math.PI / 4 + (isoTurn * Math.PI) / 2; isoShown = 24; } };
  const key = (e: KeyboardEvent) => {
    const on = e.type === "keydown", k = e.key.toLowerCase();
    if (e.metaKey || e.ctrlKey) return;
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
  const findAction = (): typeof action => {
    if (seat) return { kind: "dung", zh: "站", vi: "Đứng dậy", run: stand };
    const x = pos.x, y = -pos.z, fx = Math.sin(yaw), fy = -Math.cos(yaw);
    const bd = Math.hypot(ball.position.x - x, -ball.position.z - y);
    if (bd < 1.15 && Math.abs(ball.position.y - pos.y) < 0.8) return { kind: "da", zh: "踢", vi: "Sút bóng", run: () => { kicking = 0.42; setTimeout(() => { bv.set(Math.sin(yaw) * 10.5, 3.6, Math.cos(yaw) * 10.5); }, 130); } };
    let who: Person | null = null, best = 1.9;
    for (const p of people.all) { if (!p.lines || p.hidden) continue; const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); if (d < (p.y > 20 && p.x > 45 && p.x < 55 && p.y < 21 ? 2.6 : best) && (dx * fx + dy * fy) / (d || 1) > 0.1) { best = d; who = p; } }
    if (who) { const p = who; return { kind: "noi" + people.all.indexOf(p), zh: "聊", vi: "Nói chuyện", run: () => { const l = p.lines![Math.floor(Math.random() * p.lines!.length)]; talkTo = { ...l, who: p, until: t + 5.5 }; p.busy = 5.5; if (p.greet) p.yaw = Math.atan2(pos.x - p.x, p.y + pos.z); yaw = Math.atan2(p.x - pos.x, -p.y - pos.z); } }; }
    let chair: Seat | null = null, near = 0.95;
    for (const s of campus.seats.concat(campus.cafeSeats)) { const d = Math.hypot(s.x - x, s.y - y); if (d < near && pos.y < s.h && free(s)) { near = d; chair = s; } }
    if (chair) { const s = chair; return { kind: "ngoi", zh: "坐", vi: "Ngồi", run: () => { if (!free(s)) return; seat = s; vel.set(0, 0, 0); speed = 0; yaw = s.a; } }; }
    return null;
  };

  /* ---------- Vòng lặp ---------- */
  const step = (dt: number) => {
    let ix = stick.x, iy = stick.y;
    if (keys.has("a") || keys.has("arrowleft")) ix -= 1; if (keys.has("d") || keys.has("arrowright")) ix += 1; if (keys.has("w") || keys.has("arrowup")) iy += 1; if (keys.has("s") || keys.has("arrowdown")) iy -= 1;
    let push = Math.min(1, Math.hypot(ix, iy)); const fast = running || keys.has("shift");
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
    for (const p of people.all) { if (p.hidden) continue; const dx = pos.x - p.x, dz = pos.z + p.y, d = Math.hypot(dx, dz), m = RADIUS + p.radius * 0.8; if (d < m && d > 1e-3 && Math.abs(p.h - pos.y) < 1.2) { pos.x += (dx / d) * (m - d) * 0.6; pos.z += (dz / d) * (m - d) * 0.6; } }
    physics.resolve(pos, pos.y, 1.5, RADIUS);
    const floor = physics.ground(pos.x, pos.z, pos.y);
    vy -= GRAVITY * dt; pos.y += vy * dt;
    if (pos.y <= floor) { pos.y = grounded ? pos.y + (floor - pos.y) * Math.min(1, dt * 18) : floor; if (floor - pos.y < 0.002) pos.y = floor; vy = 0; grounded = true; }
    else if (grounded && pos.y - floor < 0.4 && vy <= 0) { pos.y += (floor - pos.y) * Math.min(1, dt * 16); vy = 0; }
    else grounded = false;
    const real = Math.hypot(pos.x - ox, pos.z - oz) / dt; speed += (real - speed) * Math.min(1, dt * 14);
    phase += (speed * dt * Math.PI) / (0.72 + 0.17 * speed);
    let p: Pose; kicking -= dt;
    if (kicking > 0) p = kick(1 - kicking / 0.42); else if (!grounded && air > 0.05) p = jump(vy > 0 ? 1 : 0.45); else if (speed > 0.25) { const g = stride(phase, Math.max(0, Math.min(1, (speed - WALK) / (RUN - WALK)))), i = idle(t), w = Math.min(1, speed / 1.1); p = {}; for (const k of Object.keys(g) as (keyof Pose)[]) { if (k === "lift") p.lift = g.lift! * w; else { const a = g[k] as number[], b = (i[k] as number[]) ?? [0, 0, 0]; (p as Record<string, number[]>)[k] = a.map((v, n) => v * w + b[n] * (1 - w)); } } } else p = idle(t);
    me.pose(p, dt, 24);

    // bóng
    const flat = Math.hypot(bv.x, bv.z);
    if (flat > 0.01 || ball.position.y > 0.21 || bv.y) { bv.y -= 9.8 * dt; ball.position.addScaledVector(bv, dt); const g = physics.ground(ball.position.x, ball.position.z, ball.position.y, 0.05) + 0.15 + 0.04; if (ball.position.y < g) { ball.position.y = g; bv.y = bv.y < -0.8 ? -bv.y * 0.55 : 0; const f = Math.exp(-dt * 0.75); bv.x *= f; bv.z *= f; } const hit = physics.resolve(ball.position, ball.position.y - 0.36, 0.3, 0.16); if (hit.hit) { const n = Math.hypot(hit.nx, hit.nz) || 1, nx = hit.nx / n, nz = hit.nz / n, d = bv.x * nx + bv.z * nz; if (d < 0) { bv.x -= 1.6 * d * nx; bv.z -= 1.6 * d * nz; } } if (flat > 0.05) ball.rotateOnWorldAxis(new THREE.Vector3(bv.z / flat, 0, -bv.x / flat), (flat * dt) / 0.15); else if (!bv.y) bv.set(0, 0, 0); }
    const kx = ball.position.x - pos.x, kz = ball.position.z - pos.z, kd = Math.hypot(kx, kz); if (kd < 0.42 && Math.abs(ball.position.y - pos.y) < 0.6 && kicking <= 0) { const v = Math.max(1.2, speed * 1.25); bv.x = (kx / (kd || 1)) * v; bv.z = (kz / (kd || 1)) * v; }
    const gx = Math.abs(ball.position.x - PITCH.x) - (PITCH.w / 2 - 0.6), gy = Math.abs(-ball.position.z - PITCH.y);
    if (gx > 0.1 && gx < 1 && gy < 1.45 && ball.position.y < 1.9) { say("进球了！", "Jìn qiú le!", "Vào rồi!"); ball.position.copy(home); bv.set(0, 0, 0); }
    else if (ball.position.x > -29.3 || ball.position.x < -77.5 || ball.position.z > -26.5 || ball.position.z < -77.5) { ball.position.copy(home); bv.set(0, 0, 0); }
  };

  const want = new THREE.Vector3(), focus = new THREE.Vector3();
  const look3 = (dt: number) => {
    idleLook += dt;
    const spin = (keys.has("q") ? 1 : 0) - (keys.has("r") ? 1 : 0); if (spin && mode === "theo") { camYaw += spin * dt * 2; idleLook = 0; }
    if (mode === "theo") {
      if (idleLook > 1.1 && speed > 0.6) { const turn = Math.atan2(Math.sin(yaw + Math.PI - camYaw), Math.cos(yaw + Math.PI - camYaw)); if (Math.abs(turn) < 2.5) camYaw += turn * Math.min(1, dt * 0.95); camPitch += (0.2 - camPitch) * Math.min(1, dt * 0.5); }
      const k = 1 - Math.exp(-dt * 14); want.set(pos.x, pos.y + (seat ? 0.95 : 1.2), pos.z); eye.lerp(want, k); if (eye.distanceTo(want) > 3) eye.copy(want);
      const cp = Math.cos(camPitch), dx = Math.sin(camYaw) * cp, dy = Math.sin(camPitch), dz = Math.cos(camYaw) * cp;
      const free = physics.clear(eye.x, eye.y, eye.z, eye.x + dx * dist, eye.y + dy * dist, eye.z + dz * dist, 0.2);
      const target = Math.max(0.55, dist * free); shownDist += (target - shownDist) * (target < shownDist ? 1 - Math.exp(-dt * 30) : 1 - Math.exp(-dt * 4)); // rút nhanh khi chạm tường, lùi ra từ từ
      third.position.set(eye.x + dx * shownDist, Math.max(0.22, eye.y + dy * shownDist), eye.z + dz * shownDist);
      third.lookAt(eye.x, eye.y + 0.2 + 0.09 * shownDist, eye.z); me.root.visible = shownDist > 0.75;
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
    people.player.x = pos.x; people.player.y = -pos.z; people.update(dt, t, focus, mode === "theo" ? 95 : 400); campus.update(t);
    me.root.position.copy(pos); if (seat) me.root.position.y = 0; me.root.rotation.y = yaw;
    look3(dt);
  };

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
    if (talkTo && (t > talkTo.until || Math.hypot(talkTo.who.x - pos.x, talkTo.who.y + pos.z) > 4.5)) { talkTo.who.busy = 0; talkTo = null; }
    if (talkTo) { if (bz.textContent !== talkTo.zh) { bz.textContent = talkTo.zh; bp.textContent = talkTo.pinyin; bvv.textContent = talkTo.vi; } want.set(talkTo.who.x, talkTo.who.h + (talkTo.who.greet || talkTo.who.y > 20.4 ? 1.75 : 1.5), -talkTo.who.y); putAt(bubble, want, cam, 150); } else bubble.style.opacity = "0";
    action = findAction();
    if (action?.kind.startsWith("noi") && !talkTo) { const p = people.all[+action.kind.slice(3)]; want.set(p.x, p.h + (p.greet ? 1.72 : 1.62), -p.y); putAt(hint, want, cam); } else hint.style.opacity = "0";
    if (card && Math.hypot(card.icon[0] - pos.x, card.icon[1] + pos.z) > card.near + 2) card = null;
    cam.updateMatrixWorld(); marks.update(dt, t, pos, cam, touchy, card?.id ?? null);
    if (toast && t > toastUntil) toast = null;
    const x = pos.x, y = -pos.z, zone = ZONES.find((z) => z[2](x, y)) ?? ["校园路", "Đường trong trường", () => true] as const, pd = period(people.minutes), m = Math.floor(people.minutes / 5) * 5;
    const v: View = { mode, action: action && { zh: action.zh, vi: action.vi }, sitting: !!seat, running, place: { zh: zone[0], vi: zone[1] }, time: `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`, period: { zh: pd.zh, vi: pd.vi }, read: [...read], card, guide: marks.target?.item.id ?? null, toast, fps: Math.round(fps / 2) * 2, quality };
    const sig = JSON.stringify(v); if (sig !== lastView) { lastView = sig; onView(v); }
  };

  // Dựng chương trình vẽ và bóng đổ trước khi mở màn, để không khựng lúc bắt đầu
  light.follow(pos, 27); people.update(0.016, 0, pos, 95); look3(0.016);
  renderer.compile(scene, third); renderer.render(scene, third);
  onStep(100);
  raf = requestAnimationFrame(frame);
  const lost = (e: Event) => { e.preventDefault(); host.dispatchEvent(new CustomEvent("game-lost")); };
  canvas.addEventListener("webglcontextlost", lost);

  return {
    stick: (x: number, y: number) => { stick.x = x; stick.y = y; },
    jump: doJump, act: () => action?.run(), run: () => { running = !running; }, mode: setMode, turn: () => { isoTurn++; }, center: () => pan.set(0, 0, 0), closeCard: () => { card = null; }, zoom, tap, guide: (id: string | null) => marks.find(id),
    quality: (q: Quality) => { quality = q; scale = 1; warm = 0; resize(); },
    // chỉ dùng khi chạy thử tự động
    debug: { draw: (on: boolean) => { draw = on; }, skip: (sec: number) => { const a = performance.now(), n = Math.round(sec * 60); for (let i = 0; i < n; i++) { t += 1 / 60; tick(1 / 60); } return (performance.now() - a) / n; }, at: () => ({ x: pos.x, y: -pos.z, h: pos.y, yaw, speed, grounded, seat: !!seat, fps, dist: shownDist, ball: [ball.position.x, -ball.position.z], calls: renderer.info.render.calls, tris: renderer.info.render.triangles, people: people.all.length }), go: (x: number, y: number, a?: number, p?: number, d?: number) => { stand(); pos.set(x, physics.ground(x, -y, 1), -y); vel.set(0, 0, 0); if (a !== undefined) { camYaw = a; yaw = a + Math.PI; } if (p !== undefined) camPitch = p; if (d !== undefined) dist = shownDist = d; idleLook = 0; }, people, iso: (s: number, x = 0, y = 0) => { isoSize = isoShown = s; pan.set(x - pos.x, 0, -y - pos.z); }, clock: (m: number) => { people.minutes = m; } },
    dispose: () => {
      dead = true; cancelAnimationFrame(raf); watch.disconnect(); blur();
      document.removeEventListener("gesturestart", stop); window.removeEventListener("keydown", key); window.removeEventListener("keyup", key); window.removeEventListener("blur", blur);
      canvas.removeEventListener("webglcontextlost", lost); people.dispose(); marks.dispose(); campus.dispose(); light.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); labels.replaceChildren();
    },
  };
}
export type Game = Awaited<ReturnType<typeof createGame>>;
