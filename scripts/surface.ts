// Biến một hình "nặn đất sét" (Field) thành bề mặt tam giác. Dùng chung cho các script nặn nhân vật.
import type { Surface } from "../lib/character3d/face";
import { gradient, type Field } from "../lib/character3d/sdf";
import type { Vec3 } from "../lib/character3d/types";

export function surface(f: Field, min: Vec3, max: Vec3, h: number): Surface {
  const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / h) + 1);
  const [nx, ny, nz] = n;
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const values = new Float32Array(nx * ny * nz);

  // Bỏ qua nhanh các khối ở xa bề mặt
  const B = 4;
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i < nx; i += B) {
        const c = f(min[0] + (i + 1.5) * h, min[1] + (j + 1.5) * h, min[2] + (k + 1.5) * h);
        const far = Math.abs(c) > h * B * 1.8;
        for (let z = k; z < Math.min(k + B, nz); z++)
          for (let y = j; y < Math.min(j + B, ny); y++)
            for (let x = i; x < Math.min(i + B, nx); x++)
              values[at(x, y, z)] = far ? c : f(min[0] + x * h, min[1] + y * h, min[2] + z * h);
      }

  const positions: number[] = [], normals: number[] = [], indices: number[] = [];
  const cell = new Int32Array(nx * ny * nz).fill(-1);
  const corner = new Float32Array(8);

  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let inside = 0;
        for (let c = 0; c < 8; c++) {
          corner[c] = values[at(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))];
          if (corner[c] < 0) inside++;
        }
        if (inside === 0 || inside === 8) continue;
        let sx = 0, sy = 0, sz = 0, count = 0;
        for (let c = 0; c < 8; c++)
          for (const bit of [1, 2, 4]) {
            if (c & bit) continue;
            const a = corner[c], b = corner[c | bit];
            if (a < 0 === b < 0) continue;
            const t = a / (a - b);
            sx += (c & 1) + (bit === 1 ? t : 0);
            sy += ((c >> 1) & 1) + (bit === 2 ? t : 0);
            sz += ((c >> 2) & 1) + (bit === 4 ? t : 0);
            count++;
          }
        let x = min[0] + (i + sx / count) * h;
        let y = min[1] + (j + sy / count) * h;
        let z = min[2] + (k + sz / count) * h;
        // Kéo điểm về đúng bề mặt cho mịn
        const g = gradient(f, x, y, z);
        const d = Math.max(-h / 2, Math.min(h / 2, f(x, y, z)));
        x -= g[0] * d; y -= g[1] * d; z -= g[2] * d;
        cell[at(i, j, k)] = positions.length / 3;
        positions.push(x, y, z);
        normals.push(...gradient(f, x, y, z));
      }

  const stride = [1, nx, nx * ny];
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const p = [i, j, k];
        const here = at(i, j, k);
        for (let axis = 0; axis < 3; axis++) {
          const u = (axis + 1) % 3, v = (axis + 2) % 3;
          if (p[axis] >= n[axis] - 1 || p[u] < 1 || p[v] < 1 || p[u] >= n[u] - 1 || p[v] >= n[v] - 1) continue;
          const a = values[here], b = values[here + stride[axis]];
          if (a < 0 === b < 0) continue;
          const q = [
            cell[here - stride[u] - stride[v]],
            cell[here - stride[v]],
            cell[here],
            cell[here - stride[u]],
          ];
          if (q.some((index) => index < 0)) continue;
          if (a >= 0) q.reverse();
          indices.push(q[0], q[1], q[2], q[0], q[2], q[3]);
        }
      }
  return { positions, normals, indices };
}
