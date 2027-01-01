// Khung xương chung của mọi người trong phố. Số đo theo bản nặn (cao 3,128), nhân S để ra mét.
export const S = 1.75 / 3.128;
export const bones: { name: string; parent: number; at: [number, number, number] }[] = [
  { name: "hips", parent: -1, at: [0, 1.16, 0] },
  { name: "spine", parent: 0, at: [0, 1.36, 0] },
  { name: "head", parent: 1, at: [0, 1.97, -0.01] },
  { name: "armL", parent: 1, at: [0.235, 1.77, 0] }, { name: "foreL", parent: 3, at: [0.43, 1.49, 0] },
  { name: "armR", parent: 1, at: [-0.235, 1.77, 0] }, { name: "foreR", parent: 5, at: [-0.43, 1.49, 0] },
  { name: "legL", parent: 0, at: [0.145, 1.1, 0] }, { name: "shinL", parent: 7, at: [0.15, 0.66, 0] }, { name: "footL", parent: 8, at: [0.147, 0.17, 0] },
  { name: "legR", parent: 0, at: [-0.145, 1.1, 0] }, { name: "shinR", parent: 10, at: [-0.15, 0.66, 0] }, { name: "footR", parent: 11, at: [-0.147, 0.17, 0] },
  { name: "eyes", parent: 2, at: [0, 2.384, 0.46] }, // bóp dẹt lại thì thành nhắm mắt
  { name: "mouth", parent: 2, at: [0, 2.17, 0.46] },
];
