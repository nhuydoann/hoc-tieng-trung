// Vẽ chất liệu bằng canvas ngay trên máy: không tải ảnh ngoài, không vướng bản quyền.
import * as THREE from "three";

export function random(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

type Draw = (g: CanvasRenderingContext2D, size: number, rnd: () => number) => void;

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d", { willReadFrequently: true })!] as const;
}

function texture(c: HTMLCanvasElement, color = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Hạt nhiễu để bề mặt không phẳng lì
function grain(g: CanvasRenderingContext2D, size: number, rnd: () => number, amount: number) {
  const image = g.getImageData(0, 0, size, size), d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * amount;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(image, 0, 0);
}

// Vệt loang to, lặp liền mép
function blotch(g: CanvasRenderingContext2D, size: number, rnd: () => number, count: number, radius: number, colors: string[], alpha: number) {
  for (let i = 0; i < count; i++) {
    const x = rnd() * size, y = rnd() * size, r = radius * (0.4 + rnd());
    const color = colors[Math.floor(rnd() * colors.length)];
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      if (x + dx + r < 0 || x + dx - r > size || y + dy + r < 0 || y + dy - r > size) continue;
      const fade = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      fade.addColorStop(0, color); fade.addColorStop(1, color + "00");
      g.globalAlpha = alpha; g.fillStyle = fade;
      g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  g.globalAlpha = 1;
}

const tone = (hex: string, by: number) => {
  const c = new THREE.Color(hex);
  const h = { h: 0, s: 0, l: 0 };
  c.getHSL(h, THREE.SRGBColorSpace);
  return "#" + c.setHSL(h.h, h.s, Math.max(0, Math.min(1, h.l + by)), THREE.SRGBColorSpace).getHexString(THREE.SRGBColorSpace);
};

// Gạch xếp so le; dùng cho cả tường gạch và nền đá
function courses(g: CanvasRenderingContext2D, size: number, rnd: () => number, rows: number, cols: number, gap: number, colors: string[], joint: string, vary: number, shift = 0.5) {
  g.fillStyle = joint; g.fillRect(0, 0, size, size);
  const h = size / rows, w = size / cols;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = (c + (r % 2) * shift) * w, y = r * h;
    g.fillStyle = tone(colors[Math.floor(rnd() * colors.length)], (rnd() - 0.5) * vary);
    for (const dx of [0, -size]) {
      g.fillRect(x + dx + gap / 2, y + gap / 2, w - gap, h - gap);
      g.save(); g.globalAlpha = 0.16; g.fillStyle = "#fff"; g.fillRect(x + dx + gap / 2, y + gap / 2, w - gap, Math.max(1, h * 0.05)); g.restore();
    }
  }
}

export type Surface = { map: THREE.Texture; bump: THREE.Texture };

function surface(size: number, seed: number, draw: Draw): Surface {
  const [c, g] = canvas(size, size);
  draw(g, size, random(seed));
  return { map: texture(c), bump: texture(c, false) };
}

export function makeSurfaces() {
  return {
    asphalt: surface(512, 11, (g, s, r) => {
      g.fillStyle = "#6f7072"; g.fillRect(0, 0, s, s);
      blotch(g, s, r, 26, 90, ["#5d5e61", "#7d7d7c", "#66655f"], 0.5);
      grain(g, s, r, 62);
    }),
    paving: surface(1024, 12, (g, s, r) => { // đá lát đường chính 60 x 30 cm
      courses(g, s, r, 10, 5, 5, ["#b9b3a8", "#aca69c", "#c3bcae", "#b1a99b"], "#8b857b", 0.07);
      blotch(g, s, r, 30, 130, ["#7d766a", "#d6cfbf"], 0.16); grain(g, s, r, 26);
    }),
    plaza: surface(1024, 13, (g, s, r) => { // đá vuông 75 cm, viền sẫm mỗi 3 m
      courses(g, s, r, 8, 8, 4, ["#cbc2b2", "#c2b9aa", "#d2c9b9", "#bdb3a5"], "#968d80", 0.05, 0);
      for (const at of [0, 4]) {
        for (let i = 0; i < 8; i++) {
          g.fillStyle = tone("#a39385", (r() - 0.5) * 0.06);
          g.fillRect(i * (s / 8) + 2, at * (s / 8) + 2, s / 8 - 4, s / 8 - 4);
          g.fillRect(at * (s / 8) + 2, i * (s / 8) + 2, s / 8 - 4, s / 8 - 4);
        }
      }
      blotch(g, s, r, 26, 150, ["#6e665b", "#e2dacb"], 0.14); grain(g, s, r, 22);
    }),
    brick: surface(1024, 14, (g, s, r) => { // gạch đỏ kiểu trường đại học cũ
      courses(g, s, r, 32, 10, 4, ["#a5583f", "#9a4f39", "#b06549", "#8d4733", "#a95e47"], "#b7a999", 0.07);
      blotch(g, s, r, 20, 170, ["#5c3427", "#c08d76"], 0.16); grain(g, s, r, 24);
    }),
    greyBrick: surface(1024, 15, (g, s, r) => { // gạch xám Bắc Kinh
      courses(g, s, r, 32, 10, 4, ["#8b8d8b", "#7e817f", "#979a97", "#747876"], "#a9a9a4", 0.06);
      blotch(g, s, r, 20, 170, ["#55595a", "#b4b5af"], 0.16); grain(g, s, r, 22);
    }),
    stone: surface(512, 16, (g, s, r) => {
      courses(g, s, r, 4, 2, 3, ["#d5cdbf", "#cec5b6", "#dbd3c6"], "#a79f92", 0.03);
      blotch(g, s, r, 18, 120, ["#a1978a", "#ebe4d8"], 0.2); grain(g, s, r, 18);
    }),
    concrete: surface(512, 17, (g, s, r) => {
      g.fillStyle = "#bdb9b1"; g.fillRect(0, 0, s, s);
      blotch(g, s, r, 30, 90, ["#a39f97", "#cfcbc3", "#8f8b84"], 0.32); grain(g, s, r, 24);
    }),
    grass: surface(1024, 18, (g, s, r) => {
      g.fillStyle = "#66803f"; g.fillRect(0, 0, s, s);
      blotch(g, s, r, 40, 170, ["#4f6a30", "#83954c", "#96994f", "#5b7838"], 0.5);
      for (let i = 0; i < 26000; i++) {
        const x = r() * s, y = r() * s, l = 5 + r() * 9, a = r() * 6.28;
        g.strokeStyle = ["#4a652c", "#7a944a", "#93a65a", "#5d7a37", "#a7a45b"][Math.floor(r() * 5)];
        g.globalAlpha = 0.55; g.lineWidth = 1 + r();
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
      g.globalAlpha = 1;
    }),
    turf: surface(512, 19, (g, s, r) => { // cỏ nhân tạo sân bóng, sọc đậm nhạt
      g.fillStyle = "#54793f"; g.fillRect(0, 0, s, s); g.fillStyle = "#5f8648"; g.fillRect(0, 0, s / 2, s);
      grain(g, s, r, 46);
    }),
    rubber: surface(512, 20, (g, s, r) => {
      g.fillStyle = "#ad4f3f"; g.fillRect(0, 0, s, s);
      blotch(g, s, r, 20, 110, ["#98402f", "#bd6350"], 0.35); grain(g, s, r, 44);
    }),
    court: surface(512, 21, (g, s, r) => {
      g.fillStyle = "#3f7a6b"; g.fillRect(0, 0, s, s);
      blotch(g, s, r, 20, 110, ["#356a5d", "#4c8a79"], 0.35); grain(g, s, r, 26);
    }),
    bark: surface(256, 22, (g, s, r) => {
      g.fillStyle = "#7b6a57"; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 260; i++) { g.strokeStyle = r() > 0.5 ? "#57493b" : "#978672"; g.globalAlpha = 0.6; g.lineWidth = 1 + r() * 3; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 12, y + 20 + r() * 50); g.stroke(); }
      g.globalAlpha = 1; grain(g, s, r, 30);
    }),
    wood: surface(256, 23, (g, s, r) => {
      g.fillStyle = "#8d6a4c"; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 150; i++) { g.strokeStyle = r() > 0.5 ? "#6e5139" : "#a5825f"; g.globalAlpha = 0.45; g.lineWidth = 1 + r() * 2; const y = r() * s; g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); }
      g.globalAlpha = 1; grain(g, s, r, 18);
    }),
    hedge: surface(512, 24, (g, s, r) => {
      g.fillStyle = "#33491f"; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 6000; i++) { g.fillStyle = ["#3f5a27", "#4f6d31", "#64823d", "#2c401b"][Math.floor(r() * 4)]; g.save(); g.translate(r() * s, r() * s); g.rotate(r() * 6.28); g.beginPath(); g.ellipse(0, 0, 7, 3.6, 0, 0, 6.3); g.fill(); g.restore(); }
    }),
  };
}

/* ---------- Kính cửa sổ: rèm, đèn, trời phản chiếu ---------- */
export function windowTexture(seed: number, kind: "rem" | "sang" | "toi") {
  const [c, g] = canvas(128, 160), r = random(seed);
  const sky = g.createLinearGradient(0, 0, 0, 160);
  sky.addColorStop(0, "#7f97a8"); sky.addColorStop(0.55, "#4c6170"); sky.addColorStop(1, "#33434f");
  g.fillStyle = sky; g.fillRect(0, 0, 128, 160);
  if (kind === "rem") {
    g.fillStyle = "#d9d0bd"; g.globalAlpha = 0.75; g.fillRect(0, 0, 40, 160); g.fillRect(96, 0, 32, 160);
    g.globalAlpha = 0.25; g.fillStyle = "#6d6452"; for (let x = 4; x < 40; x += 8) g.fillRect(x, 0, 3, 160); for (let x = 99; x < 128; x += 8) g.fillRect(x, 0, 3, 160);
  }
  if (kind === "sang") {
    g.globalAlpha = 0.7; const lamp = g.createLinearGradient(0, 0, 0, 160); lamp.addColorStop(0, "#ffe9b8"); lamp.addColorStop(1, "#8f7a57"); g.fillStyle = lamp; g.fillRect(0, 0, 128, 160);
    g.globalAlpha = 0.6; g.fillStyle = "#4c4034"; g.fillRect(8, 108, 50, 52); g.fillRect(76, 84, 34, 76);
  }
  g.globalAlpha = 0.22; g.fillStyle = "#fff"; g.beginPath(); const x = 20 + r() * 40; g.moveTo(x, 0); g.lineTo(x + 34, 0); g.lineTo(x - 20, 160); g.lineTo(x - 54, 160); g.fill();
  g.globalAlpha = 1;
  return texture(c);
}

/* ---------- Tán lá ---------- */
export function leafTexture(kind: "nganhanh" | "ngodong") {
  const [c, g] = canvas(512, 512), r = random(kind === "nganhanh" ? 5 : 6);
  const colors = kind === "nganhanh" ? ["#e3b83c", "#d9a82e", "#efcb5a", "#c99a2c", "#c5b04a"] : ["#66793f", "#748549", "#566a36", "#87914f", "#9a9152"];
  // cành nhỏ
  g.strokeStyle = "#5c4a38"; g.lineCap = "round";
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28 + r(); g.lineWidth = 5; g.beginPath(); g.moveTo(256, 256); g.quadraticCurveTo(256 + Math.cos(a) * 90, 256 + Math.sin(a) * 90, 256 + Math.cos(a + 0.3) * 190, 256 + Math.sin(a + 0.3) * 190); g.stroke(); }
  for (let i = 0; i < 1000; i++) {
    const a = r() * 6.28, d = Math.pow(r(), 0.62) * 232, size = 8 + r() * 7;
    g.save(); g.translate(256 + Math.cos(a) * d, 256 + Math.sin(a) * d); g.rotate(r() * 6.28);
    g.fillStyle = tone(colors[Math.floor(r() * colors.length)], (r() - 0.5) * 0.12);
    g.beginPath();
    if (kind === "nganhanh") { g.moveTo(0, size); g.quadraticCurveTo(-size * 0.3, 0, -size, -size * 0.35); g.quadraticCurveTo(-size * 0.5, -size, 0, -size * 0.65); g.quadraticCurveTo(size * 0.5, -size, size, -size * 0.35); g.quadraticCurveTo(size * 0.3, 0, 0, size); }
    else { for (let k = 0; k <= 10; k++) { const b = (k / 10) * 6.28, q = k % 2 ? size * 0.62 : size * 1.1; g.lineTo(Math.cos(b) * q, Math.sin(b) * q); } }
    g.fill(); g.restore();
  }
  const t = texture(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/* ---------- Chữ trên biển ---------- */
const HAN = "'PingFang SC','Noto Sans SC','Microsoft YaHei','WenQuanYi Zen Hei',sans-serif";
const KAI = "'Kaiti SC','STKaiti','KaiTi','Noto Serif SC','WenQuanYi Zen Hei',serif";
export function signTexture(w: number, h: number, back: string | null, lines: { text: string; size: number; y: number; color: string; kai?: boolean; space?: number }[]) {
  const [c, g] = canvas(w, h);
  if (back) { g.fillStyle = back; g.fillRect(0, 0, w, h); }
  g.textAlign = "center"; g.textBaseline = "middle";
  for (const l of lines) {
    g.fillStyle = l.color; g.font = `700 ${l.size}px ${l.kai ? KAI : HAN}`;
    if (!l.space) g.fillText(l.text, w / 2, l.y, w * 0.94);
    else { const n = l.text.length; [...l.text].forEach((ch, i) => g.fillText(ch, w / 2 + (i - (n - 1) / 2) * l.space!, l.y)); }
  }
  const t = texture(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// Bóng tiếp xúc: tối ở mép, trong dần ra ngoài
export function contactTexture() {
  const [c, g] = canvas(8, 64);
  const f = g.createLinearGradient(0, 0, 0, 64);
  f.addColorStop(0, "rgba(20,16,12,0)"); f.addColorStop(1, "rgba(20,16,12,.5)");
  g.fillStyle = f; g.fillRect(0, 0, 8, 64);
  const t = texture(c); t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export type Hour = "sang" | "chieu" | "toi";
const SKY: Record<Hour, { stops: [number, string][]; cloud: string; soft: number }> = {
  sang: { stops: [[0, "#4b86c4"], [0.3, "#83b2dc"], [0.46, "#c6dae6"], [0.5, "#dfe3df"], [1, "#cfcdc4"]], cloud: "255,255,255", soft: 0.16 },
  chieu: { stops: [[0, "#4a6296"], [0.24, "#8a8db2"], [0.38, "#d9a99a"], [0.46, "#f3b87e"], [0.5, "#f7cf98"], [1, "#a99384"]], cloud: "255,196,150", soft: 0.15 },
  toi: { stops: [[0, "#050a18"], [0.28, "#0c1630"], [0.42, "#1b2744"], [0.5, "#3b3a4d"], [1, "#23232a"]], cloud: "70,82,112", soft: 0.07 },
};

export function skyTexture(hour: Hour = "sang") {
  const [c, g] = canvas(2048, 1024), r = random(77), look = SKY[hour];
  const f = g.createLinearGradient(0, 0, 0, 1024);
  for (const [at, color] of look.stops) f.addColorStop(at, color);
  g.fillStyle = f; g.fillRect(0, 0, 2048, 1024);
  if (hour === "toi") for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(255,250,235,${0.25 + r() * 0.6})`; const q = 0.6 + r() * 0.9; g.fillRect(r() * 2048, r() * 430, q, q); }
  for (let i = 0; i < 26; i++) { // mây mỏng mùa thu
    const x = r() * 2048, y = 170 + r() * 250, w = 90 + r() * 190;
    for (let k = 0; k < 34; k++) {
      const px = x + (r() - 0.5) * w * 2.2, py = y + (r() - 0.5) * w * 0.28, q = w * (0.12 + r() * 0.26);
      for (const dx of [-2048, 0, 2048]) { const fade = g.createRadialGradient(px + dx, py, 0, px + dx, py, q); fade.addColorStop(0, `rgba(${look.cloud},${look.soft})`); fade.addColorStop(1, `rgba(${look.cloud},0)`); g.fillStyle = fade; g.fillRect(px + dx - q, py - q, q * 2, q * 2); }
    }
  }
  const t = texture(c); t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}
