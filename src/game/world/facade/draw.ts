// Vẽ biển chữ, áp phích và hình trong tủ kính. Mọi hình đều tự vẽ, không dùng logo thật.
import type { ArtKey, Look, Sign } from "../../../data/facades";
import { FONT, seeded } from "../paint";

type C = CanvasRenderingContext2D;
const SANS = `Arial, ${FONT}`;

export function signboard(s: Sign, vertical: boolean) {
  return (c: C, w: number, h: number) => {
    const m = Math.min(w, h);
    c.fillStyle = s.bg; c.fillRect(0, 0, w, h);
    if (!s.neon) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(255,255,255,.16)"); g.addColorStop(0.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,0,.16)"); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    c.strokeStyle = s.fg; c.globalAlpha = s.neon ? 0.95 : 0.55; c.lineWidth = m * 0.03;
    if (s.neon) { c.shadowColor = s.fg; c.shadowBlur = m * 0.14; }
    c.strokeRect(m * 0.06, m * 0.06, w - m * 0.12, h - m * 0.12); c.globalAlpha = 1;
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = s.fg;
    const write = (t: string, x: number, y: number, size: number) => {
      c.font = `900 ${size}px ${SANS}`;
      if (s.neon) { c.shadowBlur = size * 0.28; c.lineWidth = size * 0.05; c.strokeStyle = s.fg; c.fillText(t, x, y); c.shadowBlur = size * 0.1; c.fillStyle = "#fffdf5"; c.fillText(t, x, y); c.fillStyle = s.fg; c.strokeText(t, x, y); }
      else c.fillText(t, x, y);
    };
    if (vertical) {
      const latin = /^[A-Z -]+$/.test(s.t), list = [...s.t].filter((ch) => ch !== " ");
      const size = Math.min(w * (latin ? 0.74 : 0.8), (h * 0.92) / list.length / (latin ? 0.98 : 1.06)), step = (h * 0.94) / list.length;
      list.forEach((ch, i) => write(ch, w / 2, h * 0.03 + step * (i + 0.53), size));
    } else {
      c.font = `900 100px ${SANS}`;
      const size = Math.min(h * 0.68, (w * 0.88 * 100) / c.measureText(s.t).width);
      write(s.t, w / 2, h * 0.53, size);
    }
    c.shadowBlur = 0;
  };
}

// Bảng nhỏ treo trên cửa
export const tag = (text: string, bg: string, fg: string) => (c: C, w: number, h: number) => {
  c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = fg; c.lineWidth = h * 0.05; c.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16);
  c.fillStyle = fg; c.font = `900 ${h * 0.5}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, w / 2, h * 0.54);
};

const cup = (c: C, x: number, y: number, s: number, tea: string) => {
  c.fillStyle = "#fff6e6"; c.beginPath(); c.moveTo(x - s * 0.34, y - s * 0.6); c.lineTo(x + s * 0.34, y - s * 0.6); c.lineTo(x + s * 0.25, y + s * 0.6); c.lineTo(x - s * 0.25, y + s * 0.6); c.fill();
  c.fillStyle = tea; c.beginPath(); c.moveTo(x - s * 0.32, y - s * 0.4); c.lineTo(x + s * 0.32, y - s * 0.4); c.lineTo(x + s * 0.25, y + s * 0.6); c.lineTo(x - s * 0.25, y + s * 0.6); c.fill();
  c.fillStyle = "#3a1a10"; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(x - s * 0.18 + (i % 5) * s * 0.09, y + s * 0.52 - Math.floor(i / 5) * s * 0.095, s * 0.043, 0, 7); c.fill(); }
  c.fillStyle = "#e2402f"; c.fillRect(x + s * 0.04, y - s * 0.95, s * 0.07, s * 0.5); c.fillStyle = "#f7efe0"; c.fillRect(x - s * 0.38, y - s * 0.66, s * 0.76, s * 0.09);
};
const shoe = (c: C, x: number, y: number, s: number, color: string) => {
  c.save(); c.translate(x, y); c.rotate(-0.16);
  c.fillStyle = "#fff"; c.beginPath(); c.roundRect(-s * 0.62, s * 0.17, s * 1.24, s * 0.15, s * 0.07); c.fill();
  c.fillStyle = color; c.beginPath(); c.moveTo(-s * 0.58, s * 0.18); c.lineTo(-s * 0.56, -s * 0.28); c.quadraticCurveTo(-s * 0.4, -s * 0.18, -s * 0.2, -s * 0.3); c.quadraticCurveTo(s * 0.02, -s * 0.02, s * 0.34, 0); c.quadraticCurveTo(s * 0.6, s * 0.02, s * 0.6, s * 0.18); c.fill();
  c.strokeStyle = "#fff"; c.lineWidth = s * 0.035; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-s * 0.13 + i * s * 0.09, -s * 0.2 + i * s * 0.055); c.lineTo(-s * 0.2 + i * s * 0.09, -s * 0.07 + i * s * 0.055); c.stroke(); }
  c.restore();
};
const title = (c: C, t: string, x: number, y: number, size: number, fill: string, edge?: string) => {
  c.font = `900 ${size}px ${SANS}`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  if (edge) { c.strokeStyle = edge; c.lineWidth = size * 0.2; c.strokeText(t, x, y); }
  c.fillStyle = fill; c.fillText(t, x, y);
};

export const art: Record<ArtKey, (c: C, w: number, h: number) => void> = {
  tea: (c, w, h) => { c.fillStyle = "#ffcf7a"; c.fillRect(0, 0, w, h); cup(c, w * 0.25, h * 0.55, h * 0.6, "#b87943"); title(c, "珍珠奶茶", w * 0.64, h * 0.45, h * 0.2, "#6b2a12"); },
  shoes: (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#ffe14d"); g.addColorStop(0.55, "#ff9a3d"); g.addColorStop(1, "#ff4f6d"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(255,255,255,.22)"; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(w * (0.1 + i * 0.16), h); c.lineTo(w * (0.24 + i * 0.16), 0); c.lineTo(w * (0.3 + i * 0.16), 0); c.lineTo(w * (0.16 + i * 0.16), h); c.fill(); }
    shoe(c, w * 0.33, h * 0.42, h * 0.5, "#2c6bd6"); shoe(c, w * 0.74, h * 0.66, h * 0.44, "#17a07c");
    title(c, "一起運動吧！", w * 0.66, h * 0.2, h * 0.16, "#fff", "#7a1f2e"); title(c, "新品上市", w * 0.24, h * 0.84, h * 0.13, "#7a1f2e");
  },
  cases: (c, w, h) => {
    c.fillStyle = "#ffe04a"; c.fillRect(0, 0, w, h);
    const colors = ["#ef4f4f", "#3c8ce7", "#22b07d", "#ff8ac0", "#8a5cf0", "#ff9f2e", "#25c2d8", "#f4f0e8"];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
      const x = w * (0.04 + i * 0.24), y = h * (0.05 + j * 0.48), a = w * 0.19, b = h * 0.42;
      c.fillStyle = colors[i + j * 4]; c.beginPath(); c.roundRect(x, y, a, b, a * 0.2); c.fill(); c.fillStyle = "#26242c"; c.beginPath(); c.roundRect(x + a * 0.08, y + b * 0.05, a * 0.4, b * 0.2, a * 0.1); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); if ((i + j) % 3 === 0) c.arc(x + a / 2, y + b * 0.62, a * 0.22, 0, 7); else if ((i + j) % 3 === 1) c.rect(x + a * 0.3, y + b * 0.5, a * 0.4, b * 0.25); else { c.moveTo(x + a / 2, y + b * 0.45); c.lineTo(x + a * 0.76, y + b * 0.8); c.lineTo(x + a * 0.24, y + b * 0.8); } c.fill();
    }
  },
  travel: (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#1b2a6b"); g.addColorStop(0.6, "#e0608a"); g.addColorStop(1, "#ffc06a"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = "#fff1c4"; c.beginPath(); c.arc(w * 0.74, h * 0.34, h * 0.15, 0, 7); c.fill();
    c.fillStyle = "#3a2560"; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.72); c.lineTo(w * 0.22, h * 0.5); c.lineTo(w * 0.42, h * 0.74); c.lineTo(w * 0.62, h * 0.56); c.lineTo(w, h * 0.8); c.lineTo(w, h); c.fill();
    title(c, "星空下的旅行", w * 0.4, h * 0.25, h * 0.15, "#fff", "#1b2a6b"); title(c, "熱映中", w * 0.14, h * 0.88, h * 0.11, "#ffd35a");
  },
  music: (c, w, h) => { c.fillStyle = "#2a1550"; c.fillRect(0, 0, w, h); title(c, "唱歌", w / 2, h / 2, h * 0.4, "#ff8ad6"); },
  hotpot: (c, w, h) => { c.fillStyle = "#b9211a"; c.fillRect(0, 0, w, h); title(c, "火鍋", w / 2, h / 2, h * 0.4, "#ffe08a"); },
};

// Nhìn qua tủ kính: đèn ấm, kệ hàng. Giai đoạn sau sẽ thay bằng nội thất thật
export const inside = (kind: NonNullable<Look["inside"]>, seed: number) => (c: C, w: number, h: number) => {
  const r = seeded(seed + 3), cold = kind === "shelves";
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, cold ? "#f6fbff" : "#fff0cc"); g.addColorStop(1, cold ? "#a9c3cf" : "#c98a52"); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = "#fff"; for (let x = h * 0.2; x < w; x += h * 0.55) c.fillRect(x, h * 0.05, h * 0.32, h * 0.035);
  const colors = ["#e2503f", "#f2b134", "#3fae8f", "#3b78c9", "#f48fb5", "#8c66d6", "#ffffff", "#5b3a29"];
  if (kind === "counter") {
    c.fillStyle = "#5a2f1c"; c.fillRect(0, h * 0.62, w, h * 0.38); c.fillStyle = "#8a4f2c"; c.fillRect(0, h * 0.58, w, h * 0.06);
    c.fillStyle = "#2a1a14"; for (let x = h * 0.1; x < w - h * 0.5; x += h * 0.7) { c.fillRect(x, h * 0.14, h * 0.56, h * 0.26); c.fillStyle = "#ffe2a0"; for (let k = 0; k < 4; k++) c.fillRect(x + h * 0.05, h * (0.18 + k * 0.05), h * (0.2 + r() * 0.2), h * 0.018); c.fillStyle = "#2a1a14"; }
    for (let x = h * 0.25; x < w; x += h * 0.45) { c.fillStyle = colors[Math.floor(r() * 5)]; c.beginPath(); c.roundRect(x, h * 0.46, h * 0.1, h * 0.12, h * 0.02); c.fill(); }
  } else if (kind === "clothes") {
    c.fillStyle = "#4a4650"; c.fillRect(0, h * 0.24, w, h * 0.014);
    for (let x = h * 0.08; x < w - h * 0.1; x += h * 0.17) { c.fillStyle = colors[Math.floor(r() * 8)]; const l = h * (0.34 + r() * 0.2); c.beginPath(); c.moveTo(x + h * 0.07, h * 0.25); c.lineTo(x + h * 0.15, h * 0.33); c.lineTo(x + h * 0.13, h * 0.25 + l); c.lineTo(x, h * 0.25 + l); c.lineTo(x - h * 0.01, h * 0.33); c.fill(); }
    c.fillStyle = "#e9e2dc"; c.fillRect(0, h * 0.86, w, h * 0.14);
  } else {
    for (let j = 0; j < 4; j++) {
      const y = h * (0.3 + j * 0.19); c.fillStyle = cold ? "#7c8f99" : "#7a4b2a"; c.fillRect(0, y, w, h * 0.022);
      for (let x = h * 0.03; x < w; ) { const a = h * (0.05 + r() * 0.06), b = h * (0.08 + r() * 0.055); c.fillStyle = colors[Math.floor(r() * 8)]; if (kind === "toys" && r() < 0.5) { c.beginPath(); c.arc(x + a / 2, y - b * 0.6, a * 0.55, 0, 7); c.fill(); c.fillRect(x + a * 0.2, y - b * 0.4, a * 0.6, b * 0.4); } else c.fillRect(x, y - b, a, b); x += a + h * 0.02; }
    }
  }
  c.fillStyle = "rgba(255,255,255,.16)"; c.beginPath(); c.moveTo(w * 0.1, 0); c.lineTo(w * 0.26, 0); c.lineTo(w * 0.12, h); c.lineTo(-w * 0.04, h); c.fill();
};

export const graffiti = (n: number) => (c: C, w: number, h: number) => {
  c.clearRect(0, 0, w, h); const words = ["台北", "夜市", "青春", "加油"], col = ["#ff5fa8", "#37d0c4", "#ffb52e", "#8f7bff"];
  c.save(); c.translate(w / 2, h / 2); c.rotate(n % 2 ? 0.06 : -0.08);
  c.font = `900 ${h * 0.72}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  c.strokeStyle = "#1d1a24"; c.lineWidth = h * 0.16; c.strokeText(words[n % 4], 0, 0); c.strokeStyle = "#fff"; c.lineWidth = h * 0.07; c.strokeText(words[n % 4], 0, 0);
  c.fillStyle = col[n % 4]; c.fillText(words[n % 4], 0, 0); c.restore();
};

// Ba khung hình nối nhau theo chiều dọc cho màn hình LED
export const led = (words: string[], tall: boolean) => (c: C) => {
  const w = c.canvas.width, h = c.canvas.height / words.length;
  const skies = [["#2b1670", "#e0479b"], ["#06386b", "#19b3b1"], ["#7a1230", "#ff8a3d"]];
  words.forEach((t, i) => {
    c.save(); c.translate(0, i * h); c.beginPath(); c.rect(0, 0, w, h); c.clip();
    const g = c.createLinearGradient(0, 0, w * 0.4, h); g.addColorStop(0, skies[i % 3][0]); g.addColorStop(1, skies[i % 3][1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = seeded(i * 91 + 17); for (let k = 0; k < 26; k++) { c.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.16})`; c.beginPath(); c.arc(r() * w, r() * h, Math.min(w, h) * (0.02 + r() * 0.13), 0, 7); c.fill(); }
    if (tall) { const s = Math.min(w * 0.78, (h * 0.62) / t.length); [...t].forEach((ch, k) => title(c, ch, w / 2, h * 0.14 + s * (k + 0.5) * 1.08, s, "#fff", "rgba(20,10,50,.55)")); cup(c, w / 2, h * 0.84, w * 0.42, ["#b87943", "#7fc46a", "#e79ab5"][i % 3]); }
    else { c.font = `900 100px ${FONT}`; const s = Math.min(h * 0.32, (w * 0.86 * 100) / c.measureText(t).width); title(c, t, w / 2, h * 0.5, s, "#fff", "rgba(20,10,50,.55)"); c.fillStyle = "rgba(255,255,255,.85)"; c.fillRect(w * 0.3, h * 0.5 + s * 0.85, w * 0.4, h * 0.012); }
    c.fillStyle = "rgba(0,0,0,.10)"; for (let y = 0; y < h; y += 5) c.fillRect(0, y, w, 1.6);
    c.restore();
  });
};
