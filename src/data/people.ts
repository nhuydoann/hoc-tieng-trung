// Người trong phố: mỗi người gồm những mảnh nào (trong people.glb) và màu gì. Sửa màu hay kiểu tóc ở đây.
import type { P } from "./mapLayout";

export type Look = {
  size: number; // 1 = cao 1,75 m
  skin?: string; iris?: string; lashes?: boolean;
  hair: [kind: "short" | "crop" | "bob" | "long" | "bun" | "pony" | "curly", color: string];
  hat?: [kind: "cap" | "straw", color: string];
  glasses?: string;
  top: [kind: "long" | "tee" | "hoodie" | "coat", color: string];
  bottom: [kind: "pants" | "skirt", color: string];
  shoes?: string; apron?: string; vest?: string; bag?: [kind: "side" | "back", color: string];
};

const BLACK = "#2b2024", BROWN = "#5a3a2b", WARM = "#7a4a2c", GREY = "#b9b4b8", DENIM = "#3d527f", INK = "#2c2f45";

// Người bán: đứng ở at, quay mặt theo hướng face. room = đứng trong quán nào
export const keepers: { id: string; room: string | null; at: P; face: P; look: Look }[] = [
  { id: "xingfutang", room: "xingfutang", at: [9.75, 10.75], face: [0, -1], look: { size: 0.95, lashes: true, hair: ["bun", BROWN], top: ["tee", "#fff0d2"], bottom: ["pants", INK], apron: "#b5281c" } },
  { id: "seven", room: "seven", at: [25.7, -7.95], face: [-1, 0], look: { size: 1, hair: ["short", BLACK], top: ["tee", "#f6f3ec"], bottom: ["pants", INK], vest: "#2f9a72" } },
  { id: "popmart", room: "popmart", at: [-8.15, 15.65], face: [0, -1], look: { size: 0.95, lashes: true, hair: ["bob", WARM], top: ["long", "#fdf9f2"], bottom: ["pants", "#3d4a78"], apron: "#e0393e" } },
  { id: "tiantianli", room: "tiantianli", at: [-25.5, -7.95], face: [1, 0], look: { size: 0.93, lashes: true, glasses: "#8a3b34", hair: ["curly", "#4a3532"], top: ["tee", "#f0a5b0"], bottom: ["pants", "#5b4a5e"], apron: "#3b78a8" } },
  { id: "net", room: "net", at: [14.6, 30.95], face: [-1, 0], look: { size: 1.04, hair: ["crop", BLACK], top: ["long", "#3c3f4c"], bottom: ["pants", "#8a7a66"], shoes: "#f4efe6" } },
  { id: "watsons", room: "watsons", at: [15.02, 22.1], face: [-1, 0], look: { size: 0.97, lashes: true, glasses: "#3a3f55", hair: ["pony", BROWN], top: ["coat", "#f7fafa"], bottom: ["pants", "#2f7f86"] } },
  { id: "chicken", room: null, at: [10.95, 51.15], face: [0, 1], look: { size: 1.02, hair: ["crop", BLACK], hat: ["cap", "#d8321f"], top: ["tee", "#f2b134"], bottom: ["pants", INK], apron: "#a3241a" } },
  { id: "tanghulu", room: null, at: [-4.72, 31], face: [1, 0], look: { size: 0.98, skin: "#f3c9a8", hair: ["crop", GREY], hat: ["straw", "#e2bd6c"], top: ["tee", "#f4ead2"], bottom: ["pants", "#5a4a3c"], apron: "#3f8a4a" } },
  { id: "claw", room: null, at: [3.5, 12.95], face: [-1, 0], look: { size: 0.95, lashes: true, hair: ["long", "#3a2a3c"], hat: ["cap", "#ffb3d6"], top: ["hoodie", "#8a63d0"], bottom: ["pants", DENIM], shoes: "#ffffff" } },
];

// Người đi bộ: route là số thứ tự đường đi trong mapLayout.ts, start là vị trí bắt đầu (0 đến 1)
export const walkers: { id: string; route: number; start: number; speed: number; look: Look }[] = [
  { id: "student", route: 0, start: 0.04, speed: 1.15, look: { size: 0.97, hair: ["short", BLACK], top: ["long", "#f6f4ee"], bottom: ["pants", "#34466f"], bag: ["back", "#3b78c9"] } },
  { id: "auntie", route: 0, start: 0.36, speed: 0.85, look: { size: 0.9, lashes: true, hair: ["curly", GREY], glasses: "#7a5a3c", top: ["long", "#c76b8f"], bottom: ["pants", "#6b5a78"], bag: ["side", "#7a4a2c"] } },
  { id: "tourist", route: 0, start: 0.7, speed: 1, look: { size: 0.97, skin: "#ffe6d2", iris: "#4f7f9a", lashes: true, hair: ["long", "#c98f4a"], hat: ["cap", "#fff3e2"], top: ["tee", "#ff9d6b"], bottom: ["skirt", "#3f8f86"], shoes: "#ffffff", bag: ["side", "#e9c46a"] } },
  { id: "office", route: 1, start: 0.1, speed: 1.3, look: { size: 1.05, hair: ["crop", BLACK], glasses: "#26262e", top: ["long", "#a9c6e6"], bottom: ["pants", "#33353f"], shoes: "#2b2320", bag: ["side", "#26262e"] } },
  { id: "girl", route: 1, start: 0.6, speed: 1.05, look: { size: 0.95, lashes: true, hair: ["pony", WARM], top: ["hoodie", "#ffc4d2"], bottom: ["skirt", "#5b4a86"], shoes: "#ffffff" } },
  { id: "boy", route: 2, start: 0.2, speed: 1.25, look: { size: 1, hair: ["short", "#4a2f2a"], top: ["hoodie", "#f2c14e"], bottom: ["pants", DENIM], shoes: "#3a3f55" } },
  { id: "mom", route: 2, start: 0.68, speed: 0.95, look: { size: 0.96, lashes: true, hair: ["bob", BLACK], top: ["long", "#8fbf9a"], bottom: ["skirt", "#e9dcc3"], shoes: "#a8603c", bag: ["side", "#c9563c"] } },
  { id: "photo", route: 3, start: 0.45, speed: 0.9, look: { size: 1.02, skin: "#eebd98", hair: ["crop", BROWN], hat: ["cap", "#3f6f5a"], top: ["tee", "#e9e4da"], bottom: ["pants", "#7a6a4f"], bag: ["back", "#c9482f"] } },
];
