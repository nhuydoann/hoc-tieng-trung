// Số đo của hai thân tạm. Đơn vị: Mini cao khoảng 3 đầu, Super khoảng 2 đầu.
import type { Gender, Part, Ratio, Vec3 } from "./types";

type Measures = {
  headY: number; head: Vec3;
  torsoBottom: number; torsoTop: number;
  shoulderY: number; handY: number; handOut: number; armRadius: number;
  legTop: number; legGap: number; legRadius: number;
};

const measures: Record<Ratio, Measures> = {
  mini: { headY: 2.5, head: [0.55, 0.5, 0.5], torsoBottom: 1.05, torsoTop: 2.06, shoulderY: 1.86, handY: 1.13, handOut: 0.3, armRadius: 0.1, legTop: 1.12, legGap: 0.16, legRadius: 0.13 },
  super: { headY: 1.54, head: [0.66, 0.53, 0.56], torsoBottom: 0.52, torsoTop: 1.1, shoulderY: 0.94, handY: 0.66, handOut: 0.28, armRadius: 0.12, legTop: 0.6, legGap: 0.17, legRadius: 0.15 },
};

// Khác biệt nam/nữ: độ rộng vai và hông
const shapes: Record<Gender, { shoulder: number; hip: number }> = {
  female: { shoulder: 0.23, hip: 0.34 },
  male: { shoulder: 0.33, hip: 0.3 },
};

export function bodyParts(gender: Gender, ratio: Ratio): Part[] {
  const m = measures[ratio];
  const s = shapes[gender];
  const [hx, hy, hz] = m.head;
  const parts: Part[] = [
    { kind: "ball", name: "head", paint: "skin", at: [0, m.headY, 0], size: m.head },
    { kind: "trunk", name: "torso", paint: "base", bottom: m.torsoBottom, top: m.torsoTop, bottomRadius: s.hip, topRadius: s.shoulder, depth: 0.75 },
    { kind: "ball", name: "shoulders", paint: "base", at: [0, m.torsoTop, 0], size: [s.shoulder, 0.1, s.shoulder * 0.75] },
    { kind: "ball", name: "hips", paint: "base", at: [0, m.torsoBottom, 0], size: [s.hip, 0.12, s.hip * 0.75] },
  ];

  for (const side of [-1, 1]) {
    // Điểm trên mặt trước của đầu
    const onFace = (x: number, y: number): Vec3 => [x, m.headY + y, hz * Math.sqrt(Math.max(0, 1 - (x / hx) ** 2 - (y / hy) ** 2))];
    const shoulder: Vec3 = [side * s.shoulder * 0.9, m.shoulderY, 0];
    const hand: Vec3 = [side * (s.hip + m.handOut), m.handY, 0];
    parts.push(
      { kind: "ball", name: "ear", paint: "skin", at: [side * hx * 0.97, m.headY - hy * 0.3, 0], size: [0.11, 0.13, 0.08] },
      { kind: "ball", name: "eye", paint: "eye", at: onFace(side * hx * 0.36, -hy * 0.2), size: [0.07, 0.1, 0.035] },
      { kind: "ball", name: "cheek", paint: "blush", at: onFace(side * hx * 0.56, -hy * 0.43), size: [0.09, 0.055, 0.02] },
      { kind: "limb", name: "arm", paint: "skin", from: shoulder, to: hand, radius: m.armRadius },
      { kind: "limb", name: "leg", paint: "skin", from: [side * m.legGap, m.legTop, 0], to: [side * m.legGap, m.legRadius, 0], radius: m.legRadius },
    );
  }
  return parts;
}

export const paints: Record<"skin" | "base" | "eye" | "blush", string> = {
  skin: "#FDE3D6",
  base: "#D9CFCB",
  eye: "#6F4A40",
  blush: "#F6A9AC",
};
