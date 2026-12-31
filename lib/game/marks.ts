// Biểu tượng 文 trên vật thể đọc được: nhận ra từ xa, dẫn đường, và chạm để đọc khi ở gần.
// Biểu tượng chỉ để nhìn; mọi cú chạm đi qua hit() nên không tranh với cần đi và camera.
import * as THREE from "three";
import { LEARN, type Board, type Learn } from "./campus";
import { walkTo } from "./nav";
import { ACT_VI } from "./npcs";
import type { Agent } from "./people";
import type { Physics } from "./physics";

export type Mark = { item: Learn; who?: Agent; el: HTMLElement; tip: HTMLElement; arrow: HTMLElement; at: THREE.Vector3; glow: THREE.Mesh[]; sx: number; sy: number; shown: boolean; near: boolean; d: number };
const FAR = 85, DOTS = 90;

function glowTexture(b: Board) { // khung viền sáng mềm, vẽ đúng tỷ lệ của mặt chữ
  const pad = 0.35, W = b.w + pad * 2, H = b.tall + pad * 2, s = 512 / Math.max(W, H), c = document.createElement("canvas");
  c.width = Math.round(W * s); c.height = Math.round(H * s); const g = c.getContext("2d")!, p = pad * s * 0.62;
  g.strokeStyle = "#ffd58a"; g.shadowColor = "#ff9d4d"; g.lineJoin = "round";
  for (const [w, blur] of [[p * 0.5, p * 1.1], [p * 0.3, p * 0.5], [p * 0.16, 0]]) { g.lineWidth = Math.max(2, w); g.shadowBlur = blur; g.beginPath(); g.roundRect(p, p, c.width - 2 * p, c.height - 2 * p, p * 1.1); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { t, W, H };
}

export class Marks {
  group = new THREE.Group();
  target: Mark | null = null;
  private list: Mark[];
  private dots: THREE.InstancedMesh;
  private line: [number, number][] = [];
  private wait = 0;
  private v = new THREE.Vector3();
  private o = new THREE.Object3D();

  constructor(private host: HTMLElement, labels: HTMLElement, private physics: Physics, private read: Set<string>, people: Agent[]) {
    // Nhân vật có hội thoại dùng chung cơ chế, nhưng biểu tượng là 聊 và đi theo người
    const persons = people.map((a): Learn => ({ id: a.p.id, zh: a.p.zh!, pinyin: a.p.pinyin!, vi: a.p.vi!, name: a.p.zh!, note: "", icon: [a.x, a.y, 1.9], near: 2.4, stand: [a.x, a.y], boards: [] }));
    this.list = [...LEARN, ...persons].map((item, i) => {
      const el = document.createElement("div"), pin = document.createElement("div"), tip = document.createElement("div"), arrow = document.createElement("i");
      el.className = "g-mark"; pin.className = "g-pin"; pin.lang = "zh-CN"; pin.textContent = i < LEARN.length ? "文" : "聊"; tip.className = "g-tip"; arrow.className = "g-arrow"; el.append(arrow, pin, tip); el.dataset.id = item.id; labels.append(el);
      const glow = item.boards.map((b) => {
        const { t, W, H } = glowTexture(b), m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }));
        m.position.set(b.x + Math.sin(b.a) * 0.06, b.h, -b.y + Math.cos(b.a) * 0.06); m.rotation.y = b.a; m.renderOrder = 6; m.visible = false; this.group.add(m); return m;
      });
      return { item, who: people[i - LEARN.length], el, tip, arrow, at: new THREE.Vector3(item.icon[0], item.icon[2], -item.icon[1]), glow, sx: -999, sy: -999, shown: false, near: false, d: 999 };
    });
    this.dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.2, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ff7fa8", transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), DOTS);
    this.dots.frustumCulled = false; this.dots.count = 0; this.dots.renderOrder = 5; this.group.add(this.dots);
  }

  // Đi thẳng được không: dò từng nửa mét bằng đúng thân người chơi
  private open = (a: [number, number], b: [number, number]) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.5);
    for (let i = 1; i < n; i++) { const p = { x: a[0] + ((b[0] - a[0]) * i) / n, z: -(a[1] + ((b[1] - a[1]) * i) / n) }; if (this.physics.resolve(p, 0.05, 1.5, 0.3).hit) return false; }
    return true;
  };

  nearest() { let best: Mark | null = null; for (const m of this.list) if (!m.who && m.near && (!best || m.d < best.d)) best = m; return best; }
  find(id: string | null) { const m = this.list.find((q) => q.item.id === id) ?? null; this.select(m && !m.near ? m : null); }
  select(m: Mark | null) { this.target = m; this.wait = 0; if (!m) this.dots.count = 0; }

  // Chạm tại (x, y) của khung hình: ưu tiên biểu tượng, sau đó tới mặt chữ của vật thể
  hit(x: number, y: number, cam: THREE.Camera): Mark | null {
    let best: Mark | null = null, low = 34; // vòng chạm rộng 68 px, đủ cho ngón tay
    for (const m of this.list) { if (!m.shown) continue; const d = Math.hypot(m.sx - x, m.sy - y); if (d < low) { low = d; best = m; } }
    if (best) return best;
    const w = this.host.clientWidth, h = this.host.clientHeight, eye = cam.position;
    for (const m of this.list) { // chạm thẳng vào người
      if (!m.who || m.who.hidden || !m.shown) continue; const a = m.who;
      this.v.set(a.x, a.h + 0.1, -a.y).project(cam); if (this.v.z > 1) continue; const x0 = ((this.v.x + 1) / 2) * w, y0 = ((1 - this.v.y) / 2) * h;
      this.v.set(a.x, a.h + 1.65, -a.y).project(cam); const y1 = ((1 - this.v.y) / 2) * h, half = Math.max(16, (y0 - y1) * 0.26); if (Math.abs(x - x0) < half && y > y1 - 6 && y < y0 + 6) return m;
    }
    for (const m of this.list) for (const b of m.item.boards) {
      const nx = Math.sin(b.a), nz = Math.cos(b.a), cx = b.x, cz = -b.y;
      if (cam instanceof THREE.PerspectiveCamera && ((eye.x - cx) * nx + (eye.z - cz) * nz <= 0 || m.d > FAR)) continue; // đang ở mặt sau
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, front = true;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { this.v.set(cx + nz * sx * b.w * 0.5, b.h + sy * b.tall * 0.5, cz - nx * sx * b.w * 0.5).project(cam); if (this.v.z > 1) front = false; const px = ((this.v.x + 1) / 2) * w, py = ((1 - this.v.y) / 2) * h; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
      if (!front || x < x0 - 10 || x > x1 + 10 || y < y0 - 10 || y > y1 + 10) continue;
      if (this.physics.clear(eye.x, eye.y, eye.z, cx + nx * 0.4, b.h, cz + nz * 0.4, 0) < 0.97) continue; // bị nhà che
      return m;
    }
    return null;
  }

  update(dt: number, t: number, player: THREE.Vector3, cam: THREE.Camera, touch: boolean, open: string | null) {
    const w = this.host.clientWidth, h = this.host.clientHeight, small = h < 480, top = small ? 98 : 158, side = 60, low = small ? 78 : 120;
    for (const m of this.list) {
      const a = m.who; if (a) { const sit = a.stage === "lam" && a.spot?.h !== undefined; m.at.set(a.x, a.h + (a.hidden ? 2.6 : sit ? 1.62 : 1.86), -a.y); m.item.stand = [a.x, a.y]; }
      m.d = Math.hypot(player.x - m.at.x, player.z - m.at.z); m.near = m.d < m.item.near && !a?.hidden;
      const done = this.read.has(m.item.id), chosen = this.target === m;
      if (chosen && m.near) this.select(null);
      for (const g of m.glow) { const mat = g.material as THREE.MeshBasicMaterial, goal = m.near ? (done ? 0.4 : 0.72 + 0.28 * Math.sin(t * 3.4)) : chosen ? 0.55 : 0; mat.opacity += (goal - mat.opacity) * Math.min(1, dt * 7); g.visible = mat.opacity > 0.02; }

      this.v.copy(m.at).applyMatrix4(cam.matrixWorldInverse); const behind = this.v.z > -0.1, vx = this.v.x;
      this.v.copy(m.at).project(cam); let x = ((this.v.x + 1) / 2) * w, y = ((1 - this.v.y) / 2) * h;
      if (behind) { x = vx > 0 ? w * 2 : -w; y = h * 0.5; }
      const out = x < side || x > w - side || y < top || y > h - low, keep = m.near || this.target === m;
      const show = open !== m.item.id && (a ? this.target === m || (!a.hidden && !out && !behind && m.d < 17) : keep || (!out && !behind && m.d < FAR));
      m.shown = show; m.el.style.opacity = show ? "1" : "0"; if (!show) continue;
      let angle = 0;
      if (out) { angle = Math.atan2(y - Math.max(top, Math.min(h - low, y)), x - Math.max(side, Math.min(w - side, x))); x = Math.max(side, Math.min(w - side, x)); y = Math.max(top, Math.min(h - low, y)); }
      const veiled = !out && !keep && cam instanceof THREE.PerspectiveCamera && this.physics.clear(cam.position.x, cam.position.y, cam.position.z, m.at.x, m.at.y, m.at.z, 0) < 0.95;
      const size = keep || !(cam instanceof THREE.PerspectiveCamera) ? 1 : Math.max(0.68, 1.05 - m.d / 130);
      m.sx = x; m.sy = y - 19 * size;
      m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${size.toFixed(3)})`;
      const cls = `g-mark${a ? " who" : ""}${m.near ? " near" : ""}${done ? " done" : ""}${this.target === m ? " chosen" : ""}${out ? " out" : ""}${veiled ? " veiled" : ""}${!out && y < top + 62 ? " under" : ""}`; if (m.el.className !== cls) m.el.className = cls;
      if (out) m.arrow.style.transform = `rotate(${angle.toFixed(2)}rad)`;
      const text = a ? (m.near ? (touch ? `${a.p.zh} · Chạm để nói chuyện` : `${a.p.zh} · Nhấn E để nói chuyện`) : this.target === m ? `${a.p.zh} · ${a.hidden ? ACT_VI[a.act][1] : Math.round(m.d) + " m"}` : m.d < 9 ? `${a.p.zh}` : "") : m.near ? (touch ? (done ? "Chạm để đọc lại" : "Chạm để đọc") : done ? "Nhấn E để đọc lại" : "Bấm vào hoặc nhấn E") : this.target === m ? `${m.item.name} · ${Math.round(m.d)} m` : "";
      m.tip.style.setProperty('--tx', x < 130 ? '-26%' : x > w - 130 ? '-74%' : '-50%');
      if (m.tip.textContent !== text) m.tip.textContent = text;
    }
    this.path(dt, t, player);
  }

  private path(dt: number, t: number, player: THREE.Vector3) {
    if (!this.target) return;
    this.wait -= dt;
    if (this.wait <= 0) { this.wait = 0.4; this.line = walkTo([player.x, -player.z], this.target.item.stand, this.open); }
    let n = 0, skip = 1.1; const step = 1.05, slide = (t * 1.1) % step, line = this.line;
    if (line.length) line[0] = [player.x, -player.z];
    for (let i = 1; i < line.length && n < DOTS; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], d = Math.hypot(bx - ax, by - ay);
      let s = skip + (i === 1 ? slide : 0);
      for (; s < d && n < DOTS; s += step) { const x = ax + ((bx - ax) * s) / d, z = -(ay + ((by - ay) * s) / d); this.o.position.set(x, this.physics.ground(x, z, 0.3) + 0.09, z); this.o.scale.setScalar(Math.min(1, 0.45 + n * 0.2)); this.o.updateMatrix(); this.dots.setMatrixAt(n++, this.o.matrix); }
      skip = s - d;
    }
    this.dots.count = n; this.dots.instanceMatrix.needsUpdate = true;
  }

  dispose() { this.group.traverse((x) => { if (x instanceof THREE.Mesh) { x.geometry.dispose(); const m = x.material as THREE.MeshBasicMaterial; m.map?.dispose(); m.dispose(); } }); }
}
