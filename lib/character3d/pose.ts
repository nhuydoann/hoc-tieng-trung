// Động tác của Super Chibi: xoay tay, chân, đầu bằng cách dời từng điểm theo "rig" (xem super.ts).
export type Action = "idle" | "wave" | "dance" | "sit" | "sleep";

export type Pose = {
  left: number; // giơ tay thêm (radian) so với lúc buông
  right: number;
  hip: number; // gập đùi ra trước
  knee: number; // gập gối
  tilt: number; // nghiêng đầu
  lift: number; // cả người lên xuống
  sway: number; // cả người lắc lư
};

const deg = Math.PI / 180;
const still: Pose = { left: 0, right: 0, hip: 0, knee: 0, tilt: 0, lift: 0, sway: 0 };

export function poseAt(action: Action, t: number): Pose {
  if (action === "wave") return { ...still, right: (95 + 18 * Math.sin(t * 9)) * deg, tilt: 0.07 * Math.sin(t * 4.5) };
  if (action === "dance") {
    const beat = Math.sin(t * 6.5);
    return { ...still, right: (40 + 50 * beat) * deg, left: (40 - 50 * beat) * deg, lift: 0.08 * Math.abs(beat), sway: 0.11 * Math.sin(t * 3.25), tilt: -0.08 * Math.sin(t * 3.25) };
  }
  if (action === "sit") return { ...still, hip: 90 * deg, knee: 90 * deg, lift: -0.29, tilt: 0.05 * Math.sin(t * 1.4) };
  if (action === "sleep") return { ...still, left: -20 * deg, right: -20 * deg }; // khép tay sát người
  return still;
}

// Xoay (a, b) quanh tâm (ca, cb)
const turn = (a: number, b: number, ca: number, cb: number, angle: number): [number, number] => {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [ca + (a - ca) * c - (b - cb) * s, cb + (a - ca) * s + (b - cb) * c];
};

export function deform(rest: Float32Array, restNormals: Float32Array, rig: Float32Array | undefined, p: Pose, out: Float32Array, outNormals: Float32Array) {
  for (let i = 0, j = 0; i < rest.length; i += 3, j += 4) {
    let x = rest[i], y = rest[i + 1], z = rest[i + 2];
    let nx = restNormals[i], ny = restNormals[i + 1], nz = restNormals[i + 2];
    // không có rig = nét mặt, đi theo đầu
    const arm = rig ? rig[j] : 0, hip = rig ? rig[j + 1] : 0, knee = rig ? rig[j + 2] : 0, head = rig ? rig[j + 3] : 1;
    if (arm) {
      const side = Math.sign(arm), angle = arm * (side > 0 ? p.right : p.left);
      if (angle) {
        [x, y] = turn(x, y, side * 0.19, 1.13, angle);
        [nx, ny] = turn(nx, ny, 0, 0, angle);
      }
    }
    if (knee && p.knee) {
      [y, z] = turn(y, z, 0.31, 0.02, knee * p.knee);
      [ny, nz] = turn(ny, nz, 0, 0, knee * p.knee);
    }
    if (hip && p.hip) {
      [y, z] = turn(y, z, 0.6, 0.02, -hip * p.hip);
      [ny, nz] = turn(ny, nz, 0, 0, -hip * p.hip);
    }
    if (head && p.tilt) {
      [x, y] = turn(x, y, 0, 1.28, head * p.tilt);
      [nx, ny] = turn(nx, ny, 0, 0, head * p.tilt);
    }
    out[i] = x; out[i + 1] = y; out[i + 2] = z;
    outNormals[i] = nx; outNormals[i + 1] = ny; outNormals[i + 2] = nz;
  }
}
