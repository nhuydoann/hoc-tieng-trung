// Bộ dựng nội thất: hộp, trụ, cầu, nhãn chữ. Gom lại thành vài khối để iPad vẽ nhanh.
// Ánh sáng trong quán được tính sẵn vào màu, nên quán luôn sáng ấm dù ngoài phố đã tối.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Building, P } from "../../data/mapLayout";
import { Pile, Sheet, tone, type V3 } from "../world/facade/build";
import { signboard } from "../world/facade/draw";

type Bin = "matte" | "glow" | "glass";
const SMALL = 0.24; // món nhỏ hơn mức này (mét) chỉ vẽ khi đứng gần quán
type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

class Heap {
  pos: number[] = []; col: number[] = []; idx: number[] = [];
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    return g;
  }
}

export class Kit {
  heaps: Record<Bin | "fine", Heap> = { matte: new Heap(), fine: new Heap(), glow: new Heap(), glass: new Heap() };
  labels = new Pile(); sheet = new Sheet(); top = "#ffffff"; // màu trần
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler();

  add(g: THREE.BufferGeometry, color: string, at: V3, turn: V3 = [0, 0, 0], bin: Bin = "matte") {
    g.applyMatrix4(this.m.compose(new THREE.Vector3(...at), this.q.setFromEuler(this.e.set(...turn)), new THREE.Vector3(1, 1, 1)));
    g.computeBoundingBox();
    const size = g.boundingBox!.getSize(new THREE.Vector3()), fine = bin === "matte" && Math.max(size.x, size.y, size.z) < SMALL;
    const heap = this.heaps[fine ? "fine" : bin], base = heap.pos.length / 3, c = tone(color);
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      heap.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      const ny = n.getY(i), s = bin === "matte" ? 0.64 + 0.26 * Math.max(0, ny) - 0.16 * Math.max(0, -ny) + 0.12 * Math.max(0, n.getX(i) * -0.5 + n.getZ(i) * 0.85) + 0.05 * Math.abs(n.getX(i)) : 1;
      heap.col.push(c.r * s, c.g * s, c.b * s);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) heap.idx.push(base + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) heap.idx.push(base + i);
    g.dispose();
  }
  // y là mặt đáy; r là độ bo góc
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, o: { r?: number; turn?: number; bin?: Bin } = {}) {
    this.add(o.r ? new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) < 0.6 ? 1 : 2, Math.min(o.r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), color, [x, y + h / 2, z], [0, o.turn ?? 0, 0], o.bin);
  }
  // Hộp theo chỗ chiếm trên sàn
  slab([x1, z1, x2, z2]: readonly number[], y1: number, y2: number, color: string, grow = 0, r = 0, bin?: Bin) {
    this.box((x1 + x2) / 2, y1, (z1 + z2) / 2, x2 - x1 + grow * 2, y2 - y1, z2 - z1 + grow * 2, color, { r, bin });
  }
  tube(x: number, y: number, z: number, top: number, bottom: number, h: number, color: string, seg = 16, bin?: Bin) {
    this.add(new THREE.CylinderGeometry(top, bottom, h, seg), color, [x, y + h / 2, z], undefined, bin);
  }
  ball(x: number, y: number, z: number, r: number, color: string, flat = 1, seg = 14, bin?: Bin) {
    this.add(new THREE.SphereGeometry(r, seg, Math.max(4, Math.round(seg * 0.7))).scale(1, flat, 1), color, [x, y, z], undefined, bin);
  }
  ring(x: number, y: number, z: number, r: number, thick: number, color: string, turn: V3 = [Math.PI / 2, 0, 0]) {
    this.add(new THREE.TorusGeometry(r, thick, 8, 24), color, [x, y, z], turn);
  }
  // Nhãn chữ hoặc hình, n là hướng quay ra (x, z); tilt ngả về sau
  label(key: string, c: V3, n: P, w: number, h: number, draw: Draw, tilt = 0) {
    const rx = (n[1] * w) / 2, rz = (-n[0] * w) / 2, uy = (Math.cos(tilt) * h) / 2, back = (Math.sin(tilt) * h) / 2;
    this.sheet.add(`${key}|${w}|${h}`, w, h, draw, ([u1, v1, u2, v2]) => {
      const at = (sx: number, sy: number): V3 => [c[0] + rx * sx - n[0] * back * sy, c[1] + uy * sy, c[2] + rz * sx - n[1] * back * sy];
      this.labels.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), [n[0], Math.sin(tilt), n[1]], tone("#ffffff"), [u1, v1, u2, v1, u2, v2, u1, v2]);
    });
  }
  text(t: string, c: V3, n: P, w: number, h: number, bg: string, fg: string, tilt = 0) { this.label(`${t}${bg}`, c, n, w, h, signboard({ t, bg, fg }, false), tilt); }
  // Nhãn treo hai mặt
  hang(t: string, c: V3, n: P, w: number, h: number, bg: string, fg: string, ceiling: number) {
    for (const s of [1, -1]) this.text(t, [c[0] + n[0] * 0.03 * s, c[1], c[2] + n[1] * 0.03 * s], [n[0] * s, n[1] * s], w, h, bg, fg);
    for (const s of [-0.38, 0.38]) this.tube(c[0] + n[1] * w * s, c[1] + h / 2, c[2] - n[0] * w * s, 0.01, 0.01, ceiling - c[1] - h / 2, "#8a8690", 6);
    this.box(c[0], c[1] - h / 2, c[2], n[1] ? w : 0.05, h, n[1] ? 0.05 : w, bg);
  }

  // Sàn, tường trong và trần theo đúng hình tòa nhà
  shell(b: Building, ceiling: number, floor: [string, string], tile: number, wall: string, foot: string, top: string) {
    this.top = top;
    const poly = b.poly, xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
    const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
    const flat = (y: number, color: string, up: boolean) => { const g = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2); if (!up) { const i = g.index!; for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); } g.attributes.normal.array.fill(0); for (let k = 0; k < g.attributes.normal.count; k++) g.attributes.normal.setY(k, -1); } this.add(g, color, [0, y, 0]); };
    flat(0.012, floor[0], true); flat(ceiling, top, false);
    const inside = (x: number, z: number) => poly.every((a, i) => { const q = poly[(i + 1) % poly.length], m: P = [xs.reduce((s, v) => s + v, 0) / xs.length, zs.reduce((s, v) => s + v, 0) / zs.length]; const side = (u: number, v: number) => (q[0] - a[0]) * (v - a[1]) - (q[1] - a[1]) * (u - a[0]); return side(x, z) * side(m[0], m[1]) > 0; });
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), gap = 0.012;
    for (let i = 0; x0 + i * tile < x1; i++) for (let j = 0; z0 + j * tile < z1; j++) {
      const ax = x0 + i * tile + gap, az = z0 + j * tile + gap, bx = Math.min(x1, ax + tile) - gap, bz = Math.min(z1, az + tile) - gap;
      if (![[ax, az], [bx, az], [bx, bz], [ax, bz]].every(([x, z]) => inside(x, z))) continue;
      this.add(new THREE.PlaneGeometry(bx - ax, bz - az).rotateX(-Math.PI / 2), floor[1], [(ax + bx) / 2, 0.02, (az + bz) / 2]);
    }
    poly.forEach(([ax, az], i) => {
      const [bx, bz] = poly[(i + 1) % poly.length], L = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      let n: P = [-(bz - az) / L, (bx - ax) / L]; // hướng vào trong quán
      if (!inside(mx + n[0] * 0.1, mz + n[1] * 0.1)) n = [-n[0], -n[1]];
      const turn = Math.atan2(n[0], n[1]), front = this.glassSides(b).some(([gx, gz]) => Math.hypot(gx + n[0], gz + n[1]) < 0.01);
      const put = (y: number, h: number, off: number, color: string) => this.add(new THREE.PlaneGeometry(L, h), color, [mx + n[0] * off, y + h / 2, mz + n[1] * off], [0, turn, 0]);
      if (front) put(2.78, ceiling - 2.78, 0.06, wall);
      else { put(0, ceiling, 0.1, wall); put(0, 0.9, 0.112, foot); this.add(new THREE.BoxGeometry(L, 0.05, 0.04), top, [mx + n[0] * 0.12, 0.9, mz + n[1] * 0.12], [0, turn, 0]); }
    });
  }
  // Các mặt có tủ kính nhìn ra phố
  glassSides(b: Building): P[] {
    if (b.id === "xingfutang") return [[0, -1], [-1, 0], b.door!.out];
    if (b.id === "popmart") return [[0, -1], [1, 0], b.door!.out];
    return [b.door!.out];
  }

  finish(size: number) {
    const map = this.sheet.finish(size, size, 320);
    return { matte: this.heaps.matte.geometry(), fine: this.heaps.fine.geometry(), glow: this.heaps.glow.geometry(), glass: this.heaps.glass.geometry(), labels: this.labels.geometry(), map, top: this.top };
  }
}
export type Built = ReturnType<Kit["finish"]>;
// see: những kệ đứng giữa quán, tự mờ đi khi che mất nhân vật
export type Interior = { base: Built; see: { rect: readonly [number, number, number, number]; built: Built }[] };
