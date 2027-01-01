// BẢN THỬ. Tỉ lệ mới theo bảng số đo người dùng gửi (cao 24,5 cm, tính theo tỉ lệ rồi phóng lên chiều cao 2,4 của model gốc).
// Chỉ dùng số đo, không chép khuôn mặt hay khớp của búp bê trong ảnh. Mỗi xương có chỗ đặt mới và độ co giãn riêng; mọi mảnh da, tóc, trang phục đi theo cùng trọng số.
const sub = (a, b) => a.map((v, i) => v - b[i]), len = (a) => Math.hypot(...a), unit = (a) => a.map((v) => v / len(a)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mul = (A, B) => A.map((r) => [0, 1, 2].map((c) => r[0] * B[0][c] + r[1] * B[1][c] + r[2] * B[2][c])), diag = (x, y, z) => [[x, 0, 0], [0, y, 0], [0, 0, z]];
const turn = (a, b) => { const v = cross(a, b), c = dot(a, b), k = [[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]], q = mul(k, k); return [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? 1 : 0) + k[i][j] + q[i][j] / (1 + c))); };
export const apply = (M, p) => M.map((r) => dot(r, p));
const HEAD = [0.68, 0.645, 0.68];

export function proportion(bones) {
  const old = Object.fromEntries(bones.map(([n, , p]) => [n, p])), up = Object.fromEntries(bones.map(([n, p]) => [n, p])), at = {}, M = {}, flip = (p, s) => [p[0] * s, p[1], p[2]];
  Object.assign(at, { hips: [0, 0.97, 0.05], spine: [0, 1.1, 0.06], chest: [0, 1.29, 0.05], neck: [0, 1.55, 0.03], head: [0, 1.67, 0.03] });
  for (const [s, k] of [["L", 1], ["R", -1]]) for (const [n, p] of Object.entries({ arm: [0.19, 1.5, -0.02], fore: [0.384, 1.166, -0.02], hand: [0.484, 0.992, -0.01], leg: [0.137, 0.93, 0.05], shin: [0.135, 0.5, 0.045], foot: [0.128, 0.115, 0.03] })) at[n + s] = flip(p, k);
  Object.assign(M, { hips: diag(1.16, 1.08, 1.16), spine: diag(1.05, 1, 1.05), chest: diag(0.94, 1.08, 0.94), neck: diag(0.95, 1.2, 0.95), head: diag(...HEAD) });
  const limb = (n, next, thick) => { const a = sub(old[next], old[n]), b = sub(at[next], at[n]), d = unit(a), long = len(b) / len(a), S = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? thick : 0) + (long - thick) * d[i] * d[j])); M[n] = mul(turn(d, unit(b)), S); };
  for (const s of "LR") { limb("arm" + s, "fore" + s, 1.05); limb("fore" + s, "hand" + s, 1.32); M["hand" + s] = diag(1.1, 1.1, 1.1); limb("leg" + s, "shin" + s, 1.2); limb("shin" + s, "foot" + s, 1.42); M["foot" + s] = M["toe" + s] = diag(1.28, 1.28, 1.28); }
  for (const [n] of bones) if (!at[n]) { const p = up[n]; at[n] = apply(M[p], sub(old[n], old[p])).map((v, i) => v + at[p][i]); M[n] ??= n.startsWith("skirt") ? diag(1.12, 1.5, 1.12) : n.startsWith("hem") ? diag(1.1, 1.1, 1.1) : M[p]; }
  return {
    bones: bones.map(([n, p]) => [n, p, at[n]]),
    move(p, w) { const q = [0, 0, 0]; for (const [n, k] of w) { const r = apply(M[n], sub(p, old[n])); for (let c = 0; c < 3; c++) q[c] += k * (r[c] + at[n][c]); } return q; },
    lean(v, w) { // pháp tuyến: nghịch đảo chuyển vị
      const A = [0, 1, 2].map((i) => [0, 1, 2].map((j) => w.reduce((s, [n, k]) => s + k * M[n][i][j], 0))); return unit([0, 1, 2].map((i) => dot(cross(A[(i + 1) % 3], A[(i + 2) % 3]), v)));
    },
  };
}
