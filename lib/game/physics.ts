// Va chạm: vật cản là hộp thẳng trục hoặc hình trụ, đủ cho đi lại và rất nhẹ cho iPad.
export type Solid = { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number; round?: { x: number; z: number; r: number }; camera: boolean };

const CELL = 8;
export const STEP_UP = 0.36; // bậc cao tới mức này thì tự bước lên, cao hơn phải nhảy

export class Physics {
  private cells = new Map<number, Solid[]>();
  private key = (i: number, j: number) => (i + 500) * 2000 + j + 500;

  add(s: Solid) {
    for (let i = Math.floor((s.x0 - 0.6) / CELL); i <= Math.floor((s.x1 + 0.6) / CELL); i++)
      for (let j = Math.floor((s.z0 - 0.6) / CELL); j <= Math.floor((s.z1 + 0.6) / CELL); j++) {
        const k = this.key(i, j);
        const list = this.cells.get(k);
        if (list) list.push(s); else this.cells.set(k, [s]);
      }
  }

  near(x: number, z: number): Solid[] {
    return this.cells.get(this.key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? [];
  }

  // Mặt đất cao nhất dưới chân
  ground(x: number, z: number, y: number, r = 0.16) {
    let top = 0;
    for (const s of this.near(x, z)) {
      if (s.y1 > y + STEP_UP || s.y1 <= top) continue;
      const inside = s.round ? Math.hypot(x - s.round.x, z - s.round.z) < s.round.r + r : x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r;
      if (inside) top = s.y1;
    }
    return top;
  }

  // Đẩy hình tròn bán kính r ra khỏi vật cản; trả về hướng bị đẩy
  resolve(p: { x: number; z: number }, y: number, height: number, r: number) {
    let nx = 0, nz = 0;
    for (let pass = 0; pass < 2; pass++)
      for (const s of this.near(p.x, p.z)) {
        if (s.y1 <= y + STEP_UP || s.y0 >= y + height) continue;
        if (s.round) {
          const dx = p.x - s.round.x, dz = p.z - s.round.z, d = Math.hypot(dx, dz) || 1e-4, over = s.round.r + r - d;
          if (over > 0) { p.x += (dx / d) * over; p.z += (dz / d) * over; nx += dx / d; nz += dz / d; }
          continue;
        }
        const cx = Math.max(s.x0, Math.min(s.x1, p.x)), cz = Math.max(s.z0, Math.min(s.z1, p.z));
        const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d > 1e-5) { p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; nx += dx / d; nz += dz / d; }
        else { // đang ở bên trong: ra bằng cạnh gần nhất
          const out = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z], k = out.indexOf(Math.min(...out));
          if (k === 0) { p.x = s.x0 - r; nx--; } else if (k === 1) { p.x = s.x1 + r; nx++; } else if (k === 2) { p.z = s.z0 - r; nz--; } else { p.z = s.z1 + r; nz++; }
        }
      }
    return { nx, nz, hit: nx !== 0 || nz !== 0 };
  }

  // Tia từ nhân vật tới camera: trả về phần quãng đường (0..1) còn thoáng
  clear(ax: number, ay: number, az: number, bx: number, by: number, bz: number, pad: number) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    let best = 1;
    const seen = new Set<Solid>();
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (CELL / 2)));
    for (let i = 0; i <= steps; i++)
      for (const s of this.near(ax + (dx * i) / steps, az + (dz * i) / steps)) {
        if (!s.camera || seen.has(s)) continue;
        seen.add(s);
        let t0 = 0, t1 = 1;
        for (const [o, d, lo, hi] of [[ax, dx, s.x0 - pad, s.x1 + pad], [ay, dy, s.y0 - pad, s.y1 + pad], [az, dz, s.z0 - pad, s.z1 + pad]]) {
          if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { t0 = 2; break; } continue; }
          const a = (lo - o) / d, b = (hi - o) / d;
          t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
        }
        if (t0 <= t1 && t0 > 0 && t0 < best) best = t0;
      }
    return best;
  }
}
