// Super Chibi: dùng "Chibi Base Mesh" của Eswaran (CC BY 4.0, dữ liệu trong super-mesh.ts).
// Một thân và một đầu cố định cho cả nam và nữ; chỉ nét mặt khác nhau. Chỉ dùng lúc dựng file model.
import { drawFace, paint, type Spot } from "./face";
import { faceZ, type Field } from "./sdf";
import { POSITIONS, TRIANGLES } from "./super-mesh";
import type { Mesh, Vec3 } from "./types";

const bytes = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

// Số đo lấy từ model (cao 2.4)
export const NECK = 1.28; // trên mức này là đầu
const SHOULDER = { x: 0.19, y: 1.13 };
const ARM_DOWN = (60 * Math.PI) / 180; // model gốc dang tay ngang, hạ xuống cho tự nhiên

export const smooth = (from: number, to: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

// Xoay cánh tay quanh khớp vai; càng ra xa vai xoay càng đủ, nên không bị gãy
export function lowerArms(p: number[]) {
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1];
    if (y >= NECK || y < 0.96) continue;
    const side = Math.sign(x);
    // tăng dần theo cả chiều ngang lẫn chiều cao, để nách không bị gấp
    const angle = -side * ARM_DOWN * smooth(0.14, 0.33, Math.abs(x)) * smooth(0.96, 1.05, y);
    if (!angle) continue;
    const dx = x - side * SHOULDER.x, dy = y - SHOULDER.y;
    p[i] = side * SHOULDER.x + dx * Math.cos(angle) - dy * Math.sin(angle);
    p[i + 1] = SHOULDER.y + dx * Math.sin(angle) + dy * Math.cos(angle);
  }
}

export function normalsOf(p: number[], t: ArrayLike<number>) {
  const n = new Array<number>(p.length).fill(0);
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, c] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3];
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const cross = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const j of [a, b, c]) for (let k = 0; k < 3; k++) n[j + k] += cross[k];
  }
  for (let i = 0; i < n.length; i += 3) {
    const len = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= len; n[i + 1] /= len; n[i + 2] /= len;
  }
  return n;
}



// Bản đồ độ sâu mặt trước của đầu, để mắt mày miệng ôm sát đúng bề mặt model
function headDepth(p: number[], t: number[]): Field {
  const step = 0.005, x0 = -0.7, y0 = NECK - 0.05, nx = 281, ny = 236;
  const depth = new Float32Array(nx * ny).fill(-1);
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, c] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3];
    const ax = (p[a] - x0) / step, ay = (p[a + 1] - y0) / step;
    const bx = (p[b] - x0) / step, by = (p[b + 1] - y0) / step;
    const cx = (p[c] - x0) / step, cy = (p[c + 1] - y0) / step;
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (area <= 0) continue; // mặt quay ra sau
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(ny - 1, Math.floor(Math.max(ay, by, cy))); y++)
      for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(nx - 1, Math.floor(Math.max(ax, bx, cx))); x++) {
        const u = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area;
        const v = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const z = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2];
        if (z > depth[y * nx + x]) depth[y * nx + x] = z;
      }
  }
  return (x, y, z) => {
    const gx = Math.max(0, Math.min(nx - 1.001, (x - x0) / step)), gy = Math.max(0, Math.min(ny - 1.001, (y - y0) / step));
    const i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j;
    const at = (di: number, dj: number) => depth[(j + dj) * nx + i + di];
    return z - ((at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy);
  };
}

// Toàn bộ số liệu gốc: tư thế dang tay (để may đồ), trọng số và cách hạ tay về tư thế nghỉ
export function loadBase() {
  const spread = Array.from(new Int16Array(bytes(POSITIONS).buffer), (v) => v / 8192);
  const triangles = Array.from(new Uint16Array(bytes(TRIANGLES).buffer));
  const positions = [...spread];
  lowerArms(positions);
  const headTriangles: number[] = [];
  for (let i = 0; i < triangles.length; i += 3)
    if ((positions[triangles[i] * 3 + 1] + positions[triangles[i + 1] * 3 + 1] + positions[triangles[i + 2] * 3 + 1]) / 3 > NECK) headTriangles.push(triangles[i], triangles[i + 1], triangles[i + 2]);
  return { spread, spreadNormals: normalsOf(spread, triangles), positions, normals: normalsOf(positions, triangles), triangles, field: headDepth(positions, headTriangles) };
}

const layout = { ex: 0.245, ey: 1.65, er: 0.112, et: 0.128, cheekX: 0.33, cheekY: 1.52, mouthY: 1.425 };

// Da tô màu trắng ngả hồng, lúc hiển thị mới nhân với màu da người chơi chọn
export function skin(base: ReturnType<typeof loadBase>): Mesh {
  const { field } = base, white: Vec3 = [1, 1, 1], pink: Vec3 = [0.97, 0.7, 0.73];
  const spot = (at: Vec3, radius: number, amount: number): Spot => ({ at, radius, amount });
  const spots = [
    ...[-1, 1].map((side) => spot([side * layout.cheekX, layout.cheekY, faceZ(field, side * layout.cheekX, layout.cheekY)], 0.11, 0.6)),
    ...[-1, 1].map((side) => spot([side * 0.57, 1.55, -0.05], 0.11, 0.45)), // tai
    spot([0, 1.5, faceZ(field, 0, 1.5)], 0.032, 0.3), // chóp mũi
    ...[-1, 1].map((side) => spot([side * 0.54, 0.6, 0], 0.09, 0.28)), // bàn tay
    ...[-1, 1].map((side) => spot([side * 0.17, 0.3, 0.1], 0.08, 0.2)), // đầu gối
  ];
  const underChin: Field = (x, y, z) => (y > NECK - 0.12 && y < NECK && Math.hypot(x, z) < 0.2 ? (NECK - y) * 0.5 : 1);
  return paint({ positions: base.positions, normals: base.normals, indices: base.triangles }, "body", white, [0.86, 0.62, 0.62], underChin, spots, pink);
}

export const face = (field: Field, male: boolean) => drawFace(field, layout, male);
