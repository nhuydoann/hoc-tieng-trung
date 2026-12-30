// Thân tạm. Mini ≈ 3 đầu (đầu, thân trên, chân mỗi phần 1). Super ≈ 2 đầu.
// Chỉ định nghĩa thân một lần theo số đo Mini, Super được ép ngắn lại.
import type { Gender, Group, Paint, Part, Ratio, Vec3 } from "./types";

const heads: Record<Ratio, { y: number; size: Vec3 }> = {
  mini: { y: 2.5, size: [0.54, 0.5, 0.49] },
  super: { y: 1.52, size: [0.66, 0.53, 0.56] },
};

// legs/torso: hệ số chiều cao; wide: hệ số bề ngang và độ mập tay chân
const fit: Record<Ratio, { legs: number; torso: number; wide: number }> = {
  mini: { legs: 1, torso: 1, wide: 1 },
  super: { legs: 0.5, torso: 0.55, wide: 1.08 },
};

// Nữ: vai hẹp, có eo. Nam: vai rộng hơn, thân thẳng.
const shapes: Record<Gender, { shoulder: number; waist: number; hip: number }> = {
  female: { shoulder: 0.22, waist: 0.19, hip: 0.29 },
  male: { shoulder: 0.29, waist: 0.25, hip: 0.27 },
};

export function bodyParts(gender: Gender, ratio: Ratio): Part[] {
  const s = shapes[gender];
  const f = fit[ratio];
  const head = heads[ratio];
  const [hx, hy, hz] = head.size;
  const y = (v: number) => (v <= 1 ? v * f.legs : f.legs + (v - 1) * f.torso);
  const w = (v: number) => v * f.wide;
  const parts: Part[] = [];

  const ball = (group: Group, paint: Paint, at: Vec3, size: Vec3) => parts.push({ kind: "ball", group, paint, at, size });
  const limb = (group: Group, paint: Paint, from: Vec3, to: Vec3, radius: number) => parts.push({ kind: "limb", group, paint, from, to, radius });
  const trunk = (group: Group, paint: Paint, bottom: number, top: number, bottomRadius: number, topRadius: number, x = 0, depth = 0.75) =>
    parts.push({ kind: "trunk", group, paint, x, bottom, top, bottomRadius, topRadius, depth });

  // Cổ, thân, vai, hông
  limb("body", "skin", [0, y(1.88), 0], [0, y(2.06), 0], w(0.085));
  trunk("body", "skin", y(1.45), y(1.9), w(s.waist), w(s.shoulder));
  trunk("body", "skin", y(1.05), y(1.45), w(s.hip), w(s.waist));
  ball("body", "skin", [0, y(1.89), 0], [w(s.shoulder), 0.07, w(s.shoulder) * 0.75]);

  // Đồ lót nền
  const hipCloth = w(Math.max(s.hip, 0.275)) + 0.015;
  trunk("base", "cloth", y(0.98), y(1.3), hipCloth, w((s.hip + s.waist) / 2) + 0.015);
  if (gender === "female") {
    trunk("base", "cloth", y(1.52), y(1.8), w(s.waist) + 0.022, w(s.shoulder) + 0.008);
  } else {
    trunk("base", "cloth", y(1.25), y(1.45), w((s.hip + s.waist) / 2) + 0.02, w(s.waist) + 0.018);
    trunk("base", "cloth", y(1.45), y(1.86), w(s.waist) + 0.018, w(s.shoulder) + 0.008);
  }

  // Điểm trên mặt trước của đầu (x, dy tính từ tâm đầu)
  const onFace = (x: number, dy: number, out = 0): Vec3 => [x, head.y + dy, hz * Math.sqrt(Math.max(0, 1 - (x / hx) ** 2 - (dy / hy) ** 2)) + out];
  ball("head", "skin", [0, head.y, 0], head.size);
  // Miệng cười: hai đoạn ngắn tạo đường cong
  for (const side of [-1, 1]) {
    limb("face", "lip", onFace(0, -hy * 0.63, 0.005), onFace(side * 0.05, -hy * 0.59, 0.005), 0.012);
  }

  for (const side of [-1, 1]) {
    ball("head", "skin", [side * hx * 0.97, head.y - hy * 0.32, -0.02], [0.1, 0.13, 0.07]);

    const ex = side * hx * 0.38;
    ball("face", "eye", onFace(ex, -hy * 0.22), [0.095, 0.12, 0.04]);
    ball("face", "shine", onFace(ex + 0.03, -hy * 0.22 + 0.045, 0.04), [0.028, 0.032, 0.012]);
    // Chân mày cong nhẹ
    limb("face", "eye", onFace(ex - side * 0.08, hy * 0.12, 0.008), onFace(ex, hy * 0.17, 0.008), 0.012);
    limb("face", "eye", onFace(ex, hy * 0.17, 0.008), onFace(ex + side * 0.085, hy * 0.11, 0.008), 0.012);
    ball("face", "blush", onFace(side * hx * 0.57, -hy * 0.47, -0.005), [0.09, 0.05, 0.022]);

    // Tay và bàn tay
    const shoulder: Vec3 = [side * w(s.shoulder) * 0.92, y(1.82), 0];
    const wrist: Vec3 = [side * (w(s.shoulder) + w(0.3)), y(1.2), 0.02];
    limb("body", "skin", shoulder, wrist, w(0.078));
    ball("body", "skin", [wrist[0] + side * 0.025, wrist[1] - 0.06, 0.02], [w(0.085), w(0.11), w(0.06)]);
    limb("body", "skin", [wrist[0] - side * 0.04, wrist[1] - 0.02, 0.05], [wrist[0] - side * 0.075, wrist[1] - 0.1, 0.07], w(0.028));

    // Chân (to ở đùi, nhỏ ở cổ chân), bàn chân, ống quần lót
    const x = side * w(0.14);
    trunk("body", "skin", y(0.55), y(1.05), w(0.098), w(0.132), x, 0.95);
    ball("body", "skin", [x, y(0.55), 0], [w(0.098), 0.07, w(0.093)]);
    trunk("body", "skin", 0.08, y(0.55), w(0.082), w(0.098), x, 0.95);
    ball("body", "skin", [x + side * 0.008, 0.08, 0.06], [w(0.11), 0.08, w(0.17)]);
    trunk("base", "cloth", y(0.83), y(1.05), w(0.128), w(0.145), x, 0.95);
  }
  return parts;
}

export const paints: Record<Paint, string> = {
  skin: "#FCDCCB",
  cloth: "#FFF6EA",
  eye: "#6F4A40",
  shine: "#FFFFFF",
  lip: "#E58F86",
  blush: "#F6ABAA",
};
