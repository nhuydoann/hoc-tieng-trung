// Bộ dựng hình: gom mọi chi tiết cùng chất liệu vào một lưới để iPad chỉ phải vẽ ít lần.
import * as THREE from "three";
import type { Physics } from "./physics";

type Bucket = { p: number[]; n: number[]; u: number[]; c: number[]; i: number[]; room: number[]; seed: number[] };
export type Tint = number | [number, number, number];

// Mét cho mỗi lần lặp vân
const TILE: Record<string, number> = { asphalt: 5, paving: 3, plaza: 6, brick: 2.4, greyBrick: 2.4, stone: 2.4, concrete: 4, grass: 7, turf: 8, rubber: 5, court: 5, bark: 1.2, wood: 1.2, hedge: 1.3, roof: 2, parquet: 1.2 };

const FACES: [number[], number[], number, number, number][] = [
  // pháp tuyến, 4 góc (chỉ số bit x y z), trục u, trục v, dấu u
  [[1, 0, 0], [5, 1, 3, 7], 2, 1, -1], [[-1, 0, 0], [0, 4, 6, 2], 2, 1, 1],
  [[0, 1, 0], [6, 7, 3, 2], 0, 2, 1], [[0, -1, 0], [0, 1, 5, 4], 0, 2, 1],
  [[0, 0, 1], [4, 5, 7, 6], 0, 1, 1], [[0, 0, -1], [1, 0, 2, 3], 0, 1, -1],
];

export class Kit {
  buckets = new Map<string, Bucket>();
  m = new THREE.Matrix4();
  lamps: [number, number][] = []; // để ban đêm biết chỗ nào có đèn
  private q = new THREE.Matrix3();
  private v = new THREE.Vector3();
  private yaw = 0;
  private at = { x: 0, y: 0, z: 0 };
  constructor(public physics: Physics) {}

  // Đặt gốc toạ độ: x đông, y bắc, h cao; góc quay quanh trục đứng (0 = mặt tiền nhìn về nam)
  place(x: number, y: number, h = 0, angle = 0) {
    this.at = { x, y: h, z: -y }; this.yaw = angle;
    this.m.makeRotationY(angle).setPosition(x, h, -y);
    this.q.setFromMatrix4(this.m);
    return this;
  }

  bucket(mat: string) {
    let b = this.buckets.get(mat);
    if (!b) this.buckets.set(mat, (b = { p: [], n: [], u: [], c: [], i: [], room: [], seed: [] }));
    return b;
  }

  private vertex(b: Bucket, x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, t: Tint, k = 1) {
    this.v.set(x, y, z).applyMatrix4(this.m); b.p.push(this.v.x, this.v.y, this.v.z);
    this.v.set(nx, ny, nz).applyMatrix3(this.q).normalize(); b.n.push(this.v.x, this.v.y, this.v.z);
    b.u.push(u, v);
    if (typeof t === "number") b.c.push(t * k, t * k, t * k); else b.c.push(t[0] * k, t[1] * k, t[2] * k);
    return b.p.length / 3 - 1;
  }

  // Hộp: x0..x1 ngang, y0..y1 cao, z0..z1 sâu. low/high làm tối chân hoặc đỉnh (bóng góc khuất)
  box(mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, o: { tint?: Tint; low?: number; high?: number; skip?: string; solid?: boolean; camera?: boolean } = {}) {
    const b = this.bucket(mat), s = TILE[mat] ?? 1, lo = [x0, y0, z0], hi = [x1, y1, z1], tint = o.tint ?? 1;
    const names = ["e", "w", "t", "b", "f", "k"];
    FACES.forEach(([n, corners, ua, va, sign], f) => {
      if (o.skip?.includes(names[f])) return;
      const id = corners.map((c) => {
        const p = [c & 1 ? hi[0] : lo[0], c & 2 ? hi[1] : lo[1], c & 4 ? hi[2] : lo[2]];
        const k = n[1] ? (n[1] < 0 ? 0.62 : 1) : c & 2 ? o.high ?? 1 : o.low ?? 1;
        const off = ua === 0 ? this.at.x + this.at.z : 0;
        return this.vertex(b, p[0], p[1], p[2], n[0], n[1], n[2], (sign * p[ua] + off) / s, (va === 2 ? -p[va] : p[va] + this.at.y) / s, tint, k);
      });
      b.i.push(id[0], id[1], id[2], id[0], id[2], id[3]);
    });
    if (o.solid) this.solid(x0, x1, y0, y1, z0, z1, o.camera ?? y1 - y0 > 1.2);
    return this;
  }

  solid(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, camera = true) {
    const xs: number[] = [], zs: number[] = [];
    for (const x of [x0, x1]) for (const z of [z0, z1]) { this.v.set(x, 0, z).applyMatrix4(this.m); xs.push(this.v.x); zs.push(this.v.z); }
    this.physics.add({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y0: y0 + this.at.y, y1: y1 + this.at.y, camera });
    return this;
  }

  round(x: number, z: number, r: number, y0: number, y1: number, camera = false) {
    this.v.set(x, 0, z).applyMatrix4(this.m);
    this.physics.add({ x0: this.v.x - r, x1: this.v.x + r, z0: this.v.z - r, z1: this.v.z + r, y0, y1, round: { x: this.v.x, z: this.v.z, r }, camera });
    return this;
  }

  // Trụ đứng hoặc nón cụt
  pole(mat: string, x: number, z: number, y0: number, y1: number, r0: number, r1 = r0, seg = 12, tint: Tint = 1, cap = true) {
    const b = this.bucket(mat), s = TILE[mat] ?? 1, slope = (r0 - r1) / (y1 - y0);
    const start = b.p.length / 3;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), u = (i / seg) * Math.max(1, Math.round((6.28 * r0) / s));
      this.vertex(b, x + c * r0, y0, z + d * r0, c, slope, d, u, y0 / s, tint, 0.82);
      this.vertex(b, x + c * r1, y1, z + d * r1, c, slope, d, u, y1 / s, tint);
      if (i) { const k = start + i * 2; b.i.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); }
    }
    if (cap && r1 > 0.001) {
      const mid = this.vertex(b, x, y1, z, 0, 1, 0, x / s, z / s, tint);
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const id = this.vertex(b, x + Math.cos(a) * r1, y1, z + Math.sin(a) * r1, 0, 1, 0, (x + Math.cos(a) * r1) / s, (z + Math.sin(a) * r1) / s, tint);
        if (i) b.i.push(mid, id, id - 1);
      }
    }
    return this;
  }

  // Ống nối hai điểm (lan can, khung xe, giằng)
  rod(mat: string, a: number[], c: number[], r: number, tint: Tint = 1, seg = 6) {
    const b = this.bucket(mat), d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize();
    const e = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const p = new THREE.Vector3().crossVectors(d, e).normalize(), q = new THREE.Vector3().crossVectors(d, p), start = b.p.length / 3;
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * Math.PI * 2, n = [0, 1, 2].map((k) => p.getComponent(k) * Math.cos(t) + q.getComponent(k) * Math.sin(t));
      for (const o of [a, c]) this.vertex(b, o[0] + n[0] * r, o[1] + n[1] * r, o[2] + n[2] * r, n[0], n[1], n[2], i / seg, 0, tint);
      if (i) { const k = start + i * 2; b.i.push(k - 2, k + 1, k - 1, k - 2, k, k + 1); }
    }
    return this;
  }

  // Tứ giác bất kỳ, ngược chiều kim đồng hồ
  quad(mat: string, p: number[][], tint: Tint = 1, uv?: number[][], shade: number[] = [1, 1, 1, 1]) {
    const b = this.bucket(mat), s = TILE[mat] ?? 1;
    const e1 = [0, 1, 2].map((k) => p[1][k] - p[0][k]), e2 = [0, 1, 2].map((k) => p[p.length - 1][k] - p[0][k]);
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const flat = Math.abs(n[1]) > Math.abs(n[0]) + Math.abs(n[2]);
    const id = p.map((v, k) => this.vertex(b, v[0], v[1], v[2], n[0], n[1], n[2], ...((uv?.[k] ?? (flat ? [v[0] / s, -v[2] / s] : [(v[0] + v[2]) / s, v[1] / s])) as [number, number]), tint, shade[k] ?? 1));
    for (let k = 1; k < id.length - 1; k++) b.i.push(id[0], id[k], id[k + 1]);
    return this;
  }

  // Mặt sàn; vân đặt theo toạ độ thế giới
  floor(mat: string, x0: number, x1: number, y0: number, y1: number, h: number, tint: Tint = 1) {
    this.place(0, 0, 0);
    const s = TILE[mat] ?? 1;
    return this.quad(mat, [[x0, h, -y0], [x1, h, -y0], [x1, h, -y1], [x0, h, -y1]], tint, [[x0 / s, y0 / s], [x1 / s, y0 / s], [x1 / s, y1 / s], [x0 / s, y1 / s]]);
  }

  // Ô kính có phòng bên trong (xem materials.ts), nhìn về +z
  room(x0: number, x1: number, y0: number, y1: number, z: number, seed: number) {
    const b = this.bucket("room"), w = x1 - x0, h = y1 - y0;
    const id = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => { const k = this.vertex(b, x0 + u * w, y0 + v * h, z, 0, 0, 1, u, v, 1); b.room.push(u * w, v * h, w, h); b.seed.push(seed); return k; });
    b.i.push(id[0], id[1], id[2], id[0], id[2], id[3]);
  }

  // Ảnh dán phẳng (biển chữ, áp phích) nhìn về +z
  decal(mat: string, x0: number, x1: number, y0: number, y1: number, z: number, tint: Tint = 1) {
    return this.quad(mat, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], tint, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }

  geometry(name: string) {
    const b = this.buckets.get(name);
    if (!b) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute("normal", new THREE.Int8BufferAttribute(b.n.map((v) => Math.round(v * 127)), 3, true));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(b.u, 2));
    g.setAttribute("color", new THREE.Uint8BufferAttribute(b.c.map((v) => Math.max(0, Math.min(255, Math.round(v * 255)))), 3, true));
    if (b.room.length) { g.setAttribute("aRoom", new THREE.Float32BufferAttribute(b.room, 4)); g.setAttribute("aSeed", new THREE.Float32BufferAttribute(b.seed, 1)); }
    g.setIndex(b.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(b.i, 1) : new THREE.Uint16BufferAttribute(b.i, 1));
    return g;
  }
}

export const rgb = (hex: string): [number, number, number] => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
