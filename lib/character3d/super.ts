// Super Chibi: dùng "Chibi Base Mesh" của Eswaran (CC BY 4.0, dữ liệu trong super-mesh.ts).
// Một thân và một đầu cố định cho cả nam và nữ; chỉ nét mặt khác nhau.
import { drawFace, paint, rgb, type Spot, type Surface } from "./face";
import { faceZ, type Field } from "./sdf";
import { POSITIONS, TRIANGLES } from "./super-mesh";
import type { Gender, Mesh, Vec3 } from "./types";

const bytes = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

// Số đo lấy từ model (cao 2.4)
const NECK = 1.28; // trên mức này là đầu
const SHOULDER = { x: 0.19, y: 1.13 };
const ARM_DOWN = (60 * Math.PI) / 180; // model gốc dang tay ngang, hạ xuống cho tự nhiên

const smooth = (from: number, to: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

// Xoay cánh tay quanh khớp vai; càng ra xa vai xoay càng đủ, nên không bị gãy
function lowerArms(p: number[]) {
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

function normalsOf(p: number[], t: ArrayLike<number>) {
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

// Mỗi điểm thuộc về phần nào, tính lúc tay còn dang ngang nên bàn tay không bị tính nhầm là chân
function rigOf(p: number[]) {
  const rig: number[] = [];
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1];
    const arm = y < NECK ? Math.sign(x) * smooth(0.14, 0.33, Math.abs(x)) * smooth(0.96, 1.05, y) : 0;
    rig.push(arm, arm ? 0 : smooth(0.68, 0.5, y), arm ? 0 : smooth(0.37, 0.25, y), smooth(1.24, 1.31, y));
  }
  return rig;
}

// Chỉ giữ những điểm mà các tam giác này dùng tới
function pick(all: Surface, triangles: number[]): Surface {
  const map = new Map<number, number>();
  const positions: number[] = [], normals: number[] = [], rig: number[] = [];
  const indices = triangles.map((old) => {
    let id = map.get(old);
    if (id === undefined) {
      id = map.size;
      map.set(old, id);
      for (let k = 0; k < 3; k++) {
        positions.push(all.positions[old * 3 + k]);
        normals.push(all.normals[old * 3 + k]);
      }
      for (let k = 0; k < 4; k++) rig.push(all.rig![old * 4 + k]);
    }
    return id;
  });
  return { positions, normals, indices, rig };
}

// Bodysuit trơn: cắt từ chính bề mặt thân (lúc tay còn dang ngang) rồi đẩy ra một chút
function suit(p: number[], t: ArrayLike<number>): Surface {
  const normals = normalsOf(p, t);
  // dạng ống ngang ngực, dừng dưới nách (cánh tay nằm cao hơn 1.04)
  const inside = [(v: number[]) => v[1] - 0.5, (v: number[]) => 1.02 - v[1]];
  const positions: number[] = [], indices: number[] = [];
  for (let i = 0; i < t.length; i += 3) {
    let polygon = [0, 1, 2].map((k) => {
      const j = t[i + k] * 3;
      return [p[j], p[j + 1], p[j + 2], normals[j], normals[j + 1], normals[j + 2]];
    });
    for (const f of inside) {
      const next: number[][] = [];
      polygon.forEach((a, k) => {
        const b = polygon[(k + 1) % polygon.length];
        const fa = f(a), fb = f(b);
        if (fa >= 0) next.push(a);
        if (fa >= 0 !== fb >= 0) next.push(a.map((v, n) => v + ((b[n] - v) * fa) / (fa - fb)));
      });
      polygon = next;
    }
    const first = positions.length / 3;
    for (const v of polygon) positions.push(v[0] + v[3] * 0.012, v[1] + v[4] * 0.012, v[2] + v[5] * 0.012);
    for (let k = 1; k < polygon.length - 1; k++) indices.push(first, first + k, first + k + 1);
  }
  // gộp các điểm trùng để bóng đổ mịn
  const map = new Map<string, number>();
  const merged: number[] = [];
  const remap = indices.map((old) => {
    const v = positions.slice(old * 3, old * 3 + 3);
    const key = v.map((c) => Math.round(c * 4000)).join();
    let id = map.get(key);
    if (id === undefined) {
      id = map.size;
      map.set(key, id);
      merged.push(...v);
    }
    return id;
  });
  return { positions: merged, normals: normalsOf(merged, remap), indices: remap };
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

function load() {
  const raw = new Int16Array(bytes(POSITIONS).buffer);
  const triangles = new Uint16Array(bytes(TRIANGLES).buffer);
  const positions = Array.from(raw, (v) => v / 8192);
  const base = suit(positions, triangles);
  const rig = rigOf(positions);
  base.rig = rigOf(base.positions as number[]);
  lowerArms(positions);
  const basePositions = base.positions as number[];
  lowerArms(basePositions);
  base.normals = normalsOf(basePositions, base.indices);
  const whole: Surface = { positions, normals: normalsOf(positions, triangles), indices: triangles, rig };
  const headTriangles: number[] = [], bodyTriangles: number[] = [];
  for (let i = 0; i < triangles.length; i += 3) {
    const tri = [triangles[i], triangles[i + 1], triangles[i + 2]];
    const height = (positions[tri[0] * 3 + 1] + positions[tri[1] * 3 + 1] + positions[tri[2] * 3 + 1]) / 3;
    (height > NECK ? headTriangles : bodyTriangles).push(...tri);
  }
  return { head: pick(whole, headTriangles), body: pick(whole, bodyTriangles), base, field: headDepth(positions, headTriangles) };
}

let cache: ReturnType<typeof load> | null = null;

export type Look = { skin: string; outfit: string };

export function superChibi(gender: Gender, look: Look = { skin: "#FFE3D5", outfit: "#CDBFC6" }): Mesh[] {
  const { head, body, base, field } = (cache ??= load());
  const skin = rgb(look.skin), pink = rgb("#F79A9A"), outfit = rgb(look.outfit);
  // bóng trên da và vải ngả theo đúng màu đã chọn
  const shade: Vec3 = [skin[0] * 0.86, skin[1] * 0.62, skin[2] * 0.62];
  const fold: Vec3 = [outfit[0] * 0.7, outfit[1] * 0.62, outfit[2] * 0.66];
  const rigged = (mesh: Mesh, part: Surface): Mesh => ({ ...mesh, rig: new Float32Array(part.rig!) });
  const layout = { ex: 0.245, ey: 1.65, er: 0.112, et: 0.128, cheekX: 0.33, cheekY: 1.52, mouthY: 1.425 };
  const spot = (at: Vec3, radius: number, amount: number): Spot => ({ at, radius, amount });
  const spots = [
    ...[-1, 1].map((side) => spot([side * layout.cheekX, layout.cheekY, faceZ(field, side * layout.cheekX, layout.cheekY)], 0.11, 0.6)),
    ...[-1, 1].map((side) => spot([side * 0.57, 1.55, -0.05], 0.11, 0.45)), // tai
    spot([0, 1.5, faceZ(field, 0, 1.5)], 0.032, 0.3), // chóp mũi
    ...[-1, 1].map((side) => spot([side * 0.54, 0.6, 0], 0.09, 0.28)), // bàn tay
    ...[-1, 1].map((side) => spot([side * 0.17, 0.3, 0.1], 0.08, 0.2)), // đầu gối
    ...[-1, 1].map((side) => spot([side * 0.21, 0.03, 0.12], 0.09, 0.3)), // bàn chân
  ];
  // bóng nhẹ dưới cằm
  const underChin: Field = (x, y, z) => (y > NECK - 0.12 && y < NECK && Math.hypot(x, z) < 0.2 ? (NECK - y) * 0.5 : 1);
  return [
    rigged(paint(head, "head", skin, shade, null, spots, pink), head),
    rigged(paint(body, "body", skin, shade, underChin, spots, pink), body),
    rigged(paint(base, "base", outfit, fold, null), base),
    ...drawFace(field, layout, gender === "male"),
  ];
}
