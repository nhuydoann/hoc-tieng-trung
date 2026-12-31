// Mạng đường đi trong trường, dùng chung cho NPC và vệt dẫn đường của người chơi
/* ---------- Mạng đường đi ---------- */
export const N: Record<string, [number, number]> = {
  st1: [79, 20], st2: [79, -20], x1: [79, 38], x2: [79, -38], g0: [79, 7.6], g1: [79, -7.6], a0: [72, 7.9], a1: [58, 8.6], a2: [47, 8.6], a3: [33, 8.4], a4: [24, 8.4], b0: [72, -7.9], b1: [60, -8.4], b2: [49, -8.4], b3: [33, -8.4], b4: [24, -8.4],
  p1: [18.4, 8], p2: [18.4, -8], p3: [3, 18.2], p4: [2, -18.4], p5: [-16.6, 6], p6: [-16.6, -6], p7: [2, 8], p8: [2, -8], p9: [-19, 18.2], p10: [-1, 0],
  t0: [2, 22.6], tD: [2, 27.4], l0: [-27, 0], lD: [-34.8, 0], c0: [47, 11.4], cA: [47, 15.2], cB: [42, 18.4], cC: [50.5, 18.2], e0: [49, -12.2], eD: [49, -16.4],
  d0: [2, -29], d1: [2, -33], h1: [2, -37.4], h2: [1.6, -40.6], h3: [3.4, -42.4], dD: [6.6, -42.45], h4: [-4.2, -42.4], h5: [-4.2, -40.4], h6: [-0.4, -38.6], d2: [22, -33.4], r1: [27.5, -31], r2: [27.5, -13], n1: [-24.7, 22], n2: [-24.7, 43], n3: [-24.7, 74], s1: [-31.4, 43], s2: [-33.5, 31], s3: [-29.8, 43], s5: [-31.6, 61.6], s6: [-53, 62], s7: [-70.6, 62], s8: [-53, 31], s9: [-67, 31], s0: [-26, 43], q0: [27.5, 12], q1: [27.5, 36], q2: [27.5, 53.8], q3: [38, 53.8],
};
const E = "x1-st1 x2-st2 st1-g0 st2-g1 g0-g1 g0-a0 g1-b0 a0-a1 a1-a2 a2-a3 a3-a4 a4-p1 b0-b1 b1-b2 b2-b3 b3-b4 b4-p2 a4-b4 p1-p2 p1-p7 p2-p8 p7-p10 p8-p10 p7-p3 p8-p4 p3-t0 t0-tD p10-p5 p10-p6 p5-l0 p6-l0 p5-p6 l0-lD p3-p9 p9-p5 a2-c0 c0-cA cA-cB cA-cC b2-e0 e0-eD p4-d0 d0-d1 d1-h1 h1-h2 h2-h3 h3-dD h2-h4 h4-h5 h1-h6 h6-h2 d1-d2 d2-r1 r1-r2 r2-b3 p9-n1 n1-n2 n2-n3 n2-s0 s0-s3 s3-s1 s1-s2 s3-s5 s5-s6 s6-s7 s2-s8 s8-s9 a3-q0 q0-q1 q1-q2 q2-q3".split(" ").map((e) => e.split("-"));
export const near: Record<string, string[]> = {};
for (const [a, b] of E) { (near[a] ??= []).push(b); (near[b] ??= []).push(a); }
export const DOORS = new Set(["tD", "lD", "eD", "dD", "x1", "x2"]);
const gap = (a: string, b: string) => Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]);

export function route(from: string, to: string) {
  const cost: Record<string, number> = { [from]: 0 }, back: Record<string, string> = {}, open = new Set([from]);
  while (open.size) {
    let best = "", low = Infinity;
    for (const n of open) if (cost[n] < low) { low = cost[n]; best = n; }
    if (best === to) break;
    open.delete(best);
    for (const n of near[best]) { const c = low + gap(best, n); if (c < (cost[n] ?? Infinity)) { cost[n] = c; back[n] = best; open.add(n); } }
  }
  const path = [to];
  while (path[0] !== from && back[path[0]]) path.unshift(back[path[0]]);
  return path;
}

// Nút gần nhất đi thẳng tới được
export function nearest(p: [number, number], open: (a: [number, number], b: [number, number]) => boolean) {
  const list = Object.keys(N).filter((n) => !DOORS.has(n)).map((n) => ({ n, d: Math.hypot(N[n][0] - p[0], N[n][1] - p[1]) })).sort((a, b) => a.d - b.d).slice(0, 8);
  return list.find((q) => open(p, N[q.n]))?.n ?? null;
}

// Đường đi bộ cho người chơi: theo mạng đường, rồi bỏ bớt điểm ngoặt khi đi thẳng được
export function walkTo(from: [number, number], to: [number, number], open: (a: [number, number], b: [number, number]) => boolean): [number, number][] {
  if (open(from, to)) return [from, to];
  const close = (p: [number, number]) => Object.keys(N).filter((n) => !DOORS.has(n)).map((n) => ({ n, d: Math.hypot(N[n][0] - p[0], N[n][1] - p[1]) })).sort((a, b) => a.d - b.d).slice(0, 7).filter((q) => open(p, N[q.n]));
  const starts = close(from), ends = close(to);
  if (!starts.length || !ends.length) return [from, to];
  let best: [number, number][] = [from, to], low = Infinity;
  for (const s of starts.slice(0, 3)) for (const e of ends.slice(0, 2)) {
    const line: [number, number][] = [from, ...route(s.n, e.n).map((n) => N[n]), to];
    let d = 0; for (let i = 1; i < line.length; i++) d += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    if (d < low) { low = d; best = line; }
  }
  const out = [best[0]];
  for (let i = 0; i < best.length - 1;) { let j = best.length - 1; while (j > i + 1 && !open(best[i], best[j])) j--; out.push(best[j]); i = j; }
  return out;
}

