// Vẽ hoa văn (gạch, cửa sổ, bảng chữ) bằng code thành ảnh dán lên vật thể 3D.
import * as THREE from "three";

export const FONT = '"PingFang TC","Noto Sans TC","Microsoft JhengHei","Heiti TC",sans-serif';

// Số ngẫu nhiên cố định: lần nào mở cũng ra cùng một con phố
export function seeded(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

export function painted(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext("2d")!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// Đá lát: hàng so le, mỗi viên đậm nhạt khác nhau một chút
export const slabs = (base: [number, number, number], rows: number, cols: number, size: number) =>
  painted(512, 512, (c) => {
    const r = seeded(size + rows * 7), h = 512 / rows, w = 512 / cols;
    for (let j = 0; j < rows; j++)
      for (let i = -1; i <= cols; i++) {
        const v = ((i + cols) % cols) * 13 + j * 31, k = 0.9 + (((v * 7919) % 97) / 97) * 0.2;
        const x = i * w + (j % 2 ? w / 2 : 0);
        c.fillStyle = `rgb(${base.map((b) => Math.round(b * k)).join()})`;
        c.fillRect(x, j * h, w, h);
        c.fillStyle = "rgba(0,0,0,.34)"; c.fillRect(x, j * h, 2, h); c.fillRect(x, j * h, w, 2);
        c.fillStyle = "rgba(255,255,255,.06)"; c.fillRect(x + 2, j * h + 2, w - 2, 2);
      }
    speckle(c, r, 2600, 0.07);
  });

export const grains = (base: string, count: number, strength: number) =>
  painted(512, 512, (c) => { c.fillStyle = base; c.fillRect(0, 0, 512, 512); speckle(c, seeded(count), count, strength); });

function speckle(c: CanvasRenderingContext2D, r: () => number, n: number, a: number) {
  const { width: w, height: h } = c.canvas;
  for (let i = 0; i < n; i++) { c.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 1.6})`; const s = 1 + r() * 2.2; c.fillRect(r() * w, r() * h, s, s); }
}

export const glow = () => painted(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.42)"); g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
});
