// Bộ "xếp gạch": gom mọi chi tiết mặt tiền thành vài khối lớn để iPad vẽ nhanh.
import * as THREE from "three";

export type V3 = [number, number, number];
type UV4 = [number, number, number, number, number, number, number, number];

// Một khối hình: gom đỉnh, màu, tọa độ hoa văn
export class Pile {
  pos: number[] = []; nor: number[] = []; col: number[] = []; uv: number[] = [];
  // Bốn góc theo thứ tự trái dưới, phải dưới, phải trên, trái trên
  quad(a: V3, b: V3, c: V3, d: V3, n: V3, colors: THREE.Color | [THREE.Color, THREE.Color], uv: UV4 = [0, 0, 1, 0, 1, 1, 0, 1]) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const facing = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
    const p = [a, b, c, d], low = Array.isArray(colors) ? colors[0] : colors, high = Array.isArray(colors) ? colors[1] : colors;
    for (const i of facing >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
      this.pos.push(...p[i]); this.nor.push(...n); this.uv.push(uv[i * 2], uv[i * 2 + 1]);
      const k = i < 2 ? low : high; this.col.push(k.r, k.g, k.b);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}

const memo = new Map<string, THREE.Color>();
export const tone = (hex: string, k = 1) => {
  const key = hex + k;
  if (!memo.has(key)) memo.set(key, new THREE.Color(hex).multiplyScalar(k));
  return memo.get(key)!;
};

// Một mặt tường nhìn từ ngoài phố: u chạy từ trái sang phải, y lên cao, o nhô ra phố
export class Face {
  constructor(public a: [number, number], public t: [number, number], public n: [number, number], public L: number, public H: number) {}
  at(u: number, y: number, o: number): V3 { return [this.a[0] + this.t[0] * u + this.n[0] * o, y, this.a[1] + this.t[1] * u + this.n[1] * o]; }
  get out(): V3 { return [this.n[0], 0, this.n[1]]; }
  flat(p: Pile, u1: number, u2: number, y1: number, y2: number, o: number, c: THREE.Color | [THREE.Color, THREE.Color], uv?: UV4) {
    p.quad(this.at(u1, y1, o), this.at(u2, y1, o), this.at(u2, y2, o), this.at(u1, y2, o), this.out, c, uv);
  }
  box(p: Pile, u1: number, u2: number, y1: number, y2: number, o1: number, o2: number, c: THREE.Color, front = true) {
    const { t } = this, A = (u: number, y: number, o: number) => this.at(u, y, o);
    if (front) this.flat(p, u1, u2, y1, y2, o2, c);
    p.quad(A(u1, y1, o1), A(u1, y1, o2), A(u1, y2, o2), A(u1, y2, o1), [-t[0], 0, -t[1]], c);
    p.quad(A(u2, y1, o2), A(u2, y1, o1), A(u2, y2, o1), A(u2, y2, o2), [t[0], 0, t[1]], c);
    p.quad(A(u1, y2, o2), A(u2, y2, o2), A(u2, y2, o1), A(u1, y2, o1), [0, 1, 0], c);
    p.quad(A(u1, y1, o1), A(u2, y1, o1), A(u2, y1, o2), A(u1, y1, o2), [0, -1, 0], c);
  }
}

// Xếp nhiều bức vẽ vào một tấm ảnh lớn, mỗi bức cỡ tính bằng mét
type Paint = (c: CanvasRenderingContext2D, w: number, h: number) => void;
export class Sheet {
  jobs: { key: string; w: number; h: number; draw: Paint; use: ((uv: [number, number, number, number]) => void)[] }[] = [];
  add(key: string, w: number, h: number, draw: Paint, use: (uv: [number, number, number, number]) => void) {
    const old = this.jobs.find((j) => j.key === key);
    if (old) old.use.push(use); else this.jobs.push({ key, w, h, draw, use: [use] });
  }
  finish(W: number, H: number, density: number) {
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const c = canvas.getContext("2d")!;
    const list = [...this.jobs].sort((a, b) => b.h - a.h);
    const pack = (k: number) => {
      let x = 2, y = 2, row = 0;
      const spots = [];
      for (const j of list) {
        const w = Math.ceil(j.w * k), h = Math.ceil(j.h * k);
        if (x + w + 2 > W) { x = 2; y += row + 4; row = 0; }
        if (w + 4 > W || y + h + 2 > H) return null;
        spots.push([x, y, w, h]); x += w + 4; row = Math.max(row, h);
      }
      return spots;
    };
    let k = density, spots = pack(k);
    while (!spots) { k *= 0.94; spots = pack(k); }
    list.forEach((j, i) => {
      const [x, y, w, h] = spots![i];
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); j.draw(c, w, h); c.restore();
      for (const use of j.use) use([(x + 0.5) / W, 1 - (y + h - 0.5) / H, (x + w - 0.5) / W, 1 - (y + 0.5) / H]);
    });
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
}
