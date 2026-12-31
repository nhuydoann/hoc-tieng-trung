// Tô màu và vẽ nét mặt (các lớp mỏng ôm sát bề mặt đầu). Dùng chung cho Mini và Super.
import { faceZ, gradient, type Field } from "./sdf";
import type { Group, Mesh, Vec3 } from "./types";

export type Surface = { positions: ArrayLike<number>; normals: ArrayLike<number>; indices: ArrayLike<number>; rig?: ArrayLike<number> };

/* ---------- Màu ---------- */

export const rgb = (hex: string): Vec3 => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Vec3;
export const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export type Spot = { at: Vec3; radius: number; amount: number };

export function paint(s: Surface, group: Group, color: Vec3, shade: Vec3, occluder: Field | null, spots: Spot[] = [], tint?: Vec3): Mesh {
  const colors = new Float32Array(s.positions.length);
  for (let i = 0; i < s.positions.length; i += 3) {
    const [x, y, z] = [s.positions[i], s.positions[i + 1], s.positions[i + 2]];
    let c = color;
    if (tint)
      for (const spot of spots) {
        const d2 = (x - spot.at[0]) ** 2 + (y - spot.at[1]) ** 2 + (z - spot.at[2]) ** 2;
        const w = spot.amount * Math.exp(-d2 / (spot.radius * spot.radius));
        if (w > 0.01) c = mix(c, tint, w);
      }
    if (occluder) {
      // Đổ bóng nhẹ ở chỗ lõm và chỗ tiếp giáp (ambient occlusion)
      let ao = 0;
      for (const [step, weight] of [[0.03, 0.45], [0.07, 0.35], [0.14, 0.2]]) {
        const free = occluder(x + s.normals[i] * step, y + s.normals[i + 1] * step, z + s.normals[i + 2] * step);
        ao += weight * Math.max(0, Math.min(1, (step - free) / step));
      }
      c = mix(c, shade, Math.min(1, ao) * 0.55);
    }
    colors.set(c, i);
  }
  return {
    group,
    positions: new Float32Array(s.positions),
    normals: new Float32Array(s.normals),
    colors,
    indices: new Uint32Array(s.indices),
  };
}

/* ---------- Mắt, mày, miệng: các lớp mỏng ôm sát mặt ---------- */

type Point = [number, number];
type Lift = (x: number, y: number) => number; // độ nổi lên khỏi da
type Ink = string | ((x: number, y: number) => Vec3);

function decal(head: Field, grid: Point[][], lift: Lift, ink: Ink, finish?: Mesh["finish"]): Mesh {
  const positions: number[] = [], normals: number[] = [], colors: number[] = [], indices: number[] = [];
  const cols = grid[0].length;
  const e = 0.006;
  const solid = typeof ink === "string" ? rgb(ink) : null;
  for (const row of grid)
    for (const [x, y] of row) {
      const z = faceZ(head, x, y);
      const g = gradient(head, x, y, z);
      const h = lift(x, y);
      positions.push(x + g[0] * h, y + g[1] * h, z + g[2] * h);
      // pháp tuyến nghiêng theo độ lồi để mắt bắt sáng như một mặt cong
      const nx = g[0] - (lift(x + e, y) - lift(x - e, y)) / (2 * e);
      const ny = g[1] - (lift(x, y + e) - lift(x, y - e)) / (2 * e);
      const n = Math.hypot(nx, ny, g[2]);
      normals.push(nx / n, ny / n, g[2] / n);
      colors.push(...(solid ?? (ink as (x: number, y: number) => Vec3)(x, y)));
    }
  for (let r = 0; r < grid.length - 1; r++)
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, k = d + 1;
      indices.push(a, d, k, a, k, b);
    }
  return {
    group: "face",
    finish,
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(colors),
    indices: new Uint32Array(indices),
  };
}

// Hình bầu dục: các vòng tròn từ tâm ra ngoài
function oval(head: Field, x: number, y: number, rx: number, ry: number, lift: Lift, ink: Ink, finish?: Mesh["finish"]): Mesh {
  const grid: Point[][] = [];
  for (let r = 0; r <= 8; r++)
    grid.push(Array.from({ length: 41 }, (_, i): Point => {
      const a = (i / 40) * Math.PI * 2;
      return [x + Math.cos(a) * rx * (r / 8), y + Math.sin(a) * ry * (r / 8)];
    }));
  return decal(head, grid, lift, ink, finish);
}

// Nét cong, nhọn dần ở hai đầu
function stroke(head: Field, a: Point, mid: Point, b: Point, width: number, lift: Lift, ink: Ink): Mesh {
  const steps = 24;
  const left: Point[] = [], right: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    const x = u * u * a[0] + 2 * u * t * mid[0] + t * t * b[0];
    const y = u * u * a[1] + 2 * u * t * mid[1] + t * t * b[1];
    let dx = 2 * u * (mid[0] - a[0]) + 2 * t * (b[0] - mid[0]);
    let dy = 2 * u * (mid[1] - a[1]) + 2 * t * (b[1] - mid[1]);
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    const w = (width / 2) * (0.25 + 0.75 * Math.sin(Math.PI * t) ** 0.6);
    left.push([x - dy * w, y + dx * w]);
    right.push([x + dy * w, y - dx * w]);
  }
  return decal(head, [left, right], lift, ink);
}

// Chỗ đặt mắt (ex, ey), cỡ mắt (er, et), má và miệng
export type FaceLayout = { ex: number; ey: number; er: number; et: number; cheekX: number; cheekY: number; mouthY: number };

export function drawFace(head: Field, layout: FaceLayout, male: boolean): Mesh[] {
  const { ex, ey, er, et, cheekX, cheekY, mouthY: my } = layout;
  const meshes: Mesh[] = [];
  const flatLift = (h: number): Lift => () => h;
  for (const side of [-1, 1]) {
    const x = side * ex;
    // cả con mắt hơi lồi lên như thủy tinh
    const dome = (h: number): Lift => (px, py) => h + 0.026 * Math.max(0, 1 - ((px - x) / (er * 1.3)) ** 2 - ((py - ey) / (et * 1.3)) ** 2);
    const ix = x - side * er * 0.08, iy = ey - et * 0.04;
    const irisRx = er * 0.76, irisRy = et * 0.84;
    const dark = rgb("#2A1712"), warm = rgb("#8D523C");
    const iris = (px: number, py: number) => {
      const down = Math.max(0, Math.min(1, (iy - py) / irisRy + 0.25)); // trên tối, dưới ấm
      const edge = Math.min(1, Math.hypot((px - ix) / irisRx, (py - iy) / irisRy));
      return mix(mix(dark, warm, down * down), dark, edge ** 6);
    };
    const eye: Mesh[] = [
      oval(head, x, ey, er, et, dome(0.004), "#FFF8F4", "gloss"),
      oval(head, ix, iy, irisRx, irisRy, dome(0.008), iris, "gloss"),
      oval(head, ix, iy + et * 0.06, irisRx * 0.55, irisRy * 0.55, dome(0.011), "#1E0F0B", "gloss"),
      oval(head, ix - er * 0.27, iy + et * 0.34, er * 0.2, et * 0.19, dome(0.015), "#FFFFFF", "flat"),
      oval(head, ix + er * 0.3, iy - et * 0.38, er * 0.085, et * 0.08, dome(0.015), "#FFFFFF", "flat"),
      // viền mi trên dày
      stroke(head, [x - side * er * 1.03, ey + et * 0.3], [x + side * er * 0.05, ey + et * 1.6], [x + side * er * 1.14, ey + et * 0.32], male ? 0.034 : 0.043, dome(0.017), "#2E1A16"),
    ];
    // chân mày ngắn, đậm
    meshes.push(
      stroke(head, [x - side * er * 0.62, ey + et * 1.62], [x + side * er * 0.08, ey + et * 1.93], [x + side * er * 0.86, ey + et * 1.62], male ? 0.036 : 0.026, flatLift(0.006), "#6B463A"),
    );
    if (!male)
      for (const [from, at, out, up] of [[0.8, 0.66, 1.26, 0.93], [1.0, 0.45, 1.36, 0.56]])
        eye.push(stroke(head, [x + side * er * from, ey + et * at], [x + side * er * (from + out) / 2, ey + et * (at + up) / 2], [x + side * er * out, ey + et * up], 0.017, dome(0.018), "#2E1A16"));
    meshes.push(...eye.map((m): Mesh => ({ ...m, eyes: "open" })));
    // đường mắt nhắm, chỉ hiện khi chớp mắt hoặc ngủ
    meshes.push({ ...stroke(head, [x - er * 0.85, ey], [x, ey - et * 0.6], [x + er * 0.85, ey], 0.022, flatLift(0.012), "#2E1A16"), eyes: "closed" });
    // ba vạch má hồng
    for (const n of [-1, 0, 1]) {
      const bx = side * cheekX + n * 0.038;
      meshes.push(stroke(head, [bx + 0.006, cheekY + 0.024], [bx, cheekY], [bx - 0.006, cheekY - 0.024], 0.008, flatLift(0.005), male ? "#F5A49E" : "#EE8C8C"));
    }
  }
  meshes.push(stroke(head, [-0.068, my + 0.014], [0, my - 0.03], [0.068, my + 0.014], 0.012, flatLift(0.006), "#B9605A"));
  return meshes;
}
