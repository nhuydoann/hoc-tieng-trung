// Ghép các mảnh trong people.glb thành một người, tô màu theo Look.
import type { Look } from "../../data/people";

// Một mảnh đọc từ file: màu đỏ/lục/lam là tỉ lệ màu chính, chỗ tối, chỗ ửng hồng
export type Raw = { position: ArrayLike<number>; normal: ArrayLike<number>; mix: ArrayLike<number>; joint: ArrayLike<number>; weight: ArrayLike<number>; index: ArrayLike<number> };
type V = [number, number, number];

const rgb = (hex: string): V => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as V;
const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const darker = ([r, g, b]: V): V => [r * 0.52 + 0.06, g * 0.44 + 0.03, b * 0.5 + 0.07];
const BLUSH = rgb("#F79A9A");

export function partsOf(l: Look): [name: string, color: string, shade?: string][] {
  const skin = l.skin ?? "#FFE0CF", tan = "#D98A7E", hairDark = l.hair[1];
  return [
    ["head", skin, tan], ["neck", skin, tan], ["hands", skin, tan],
    [`hair-${l.hair[0]}`, l.hair[1]], ["brows", hairDark], ["mouth", "#B9605A"],
    ["eye-white", "#FFF8F4"], ["eye-iris", l.iris ?? "#8D523C", "#2A1712"], ["eye-dark", "#2A1813"],
    ...(l.lashes ? [["lashes", "#2E1A16"] as [string, string]] : []),
    ...(l.hat ? [[`hat-${l.hat[0]}`, l.hat[1]] as [string, string]] : []),
    ...(l.glasses ? [["glasses", l.glasses] as [string, string]] : []),
    [`top-${l.top[0]}`, l.top[1]], ...(l.top[0] === "tee" ? [["arms", skin, tan] as [string, string, string]] : []),
    [l.bottom[0], l.bottom[1]], ...(l.bottom[0] === "skirt" ? [["legs", skin, tan] as [string, string, string]] : []),
    ["socks", "#FFF6E6"], ["shoes", l.shoes ?? "#7a4a3a"], ["soles", "#F4EADB"],
    ...(l.apron ? [["apron", l.apron] as [string, string]] : []), ...(l.vest ? [["vest", l.vest] as [string, string]] : []),
    ...(l.bag ? [[`bag-${l.bag[0]}`, l.bag[1]] as [string, string]] : []),
  ];
}

export function assemble(look: Look, parts: Record<string, Raw>) {
  const list = partsOf(look).map(([name, color, shade]) => { const main = rgb(color); return { raw: parts[name], small: /^(eye|lashes|brows|mouth|glasses)/.test(name), main, dark: shade ? rgb(shade) : darker(main) }; }).filter((p) => p.raw);
  const n = list.reduce((s, p) => s + p.raw.position.length / 3, 0);
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), color = new Float32Array(n * 3), joint = new Uint16Array(n * 4), weight = new Float32Array(n * 4), part = new Uint8Array(n), index: number[] = [];
  let o = 0;
  for (const [which, { raw, main, dark }] of list.entries()) {
    for (let i = 0; i < raw.index.length; i++) index.push(raw.index[i] + o);
    const count = raw.position.length / 3;
    position.set(raw.position, o * 3); joint.set(raw.joint, o * 4); weight.set(raw.weight, o * 4);
    part.fill(which, o, o + count);
    for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) {
      normal[(o + i) * 3 + k] = raw.normal[i * 3 + k];
      color[(o + i) * 3 + k] = linear(Math.min(1, main[k] * raw.mix[i * 3] + dark[k] * raw.mix[i * 3 + 1] + BLUSH[k] * raw.mix[i * 3 + 2]));
    }
    o += count;
  }
  // part: điểm này thuộc mảnh nào; small: mảnh nhỏ cần giữ nét
  return { position, normal, color, joint, weight, index, part, small: list.map((p) => p.small) };
}
