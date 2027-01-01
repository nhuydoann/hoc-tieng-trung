// Mặt tiền từng tòa nhà: màu tường, biển hiệu, kiểu cửa sổ.
// Muốn đổi chữ trên biển thì sửa ở đây, không cần đụng tới phần 3D.
export type Sign = { t: string; bg: string; fg: string; neon?: boolean };
export type Blade = Sign & { at: number; y?: number; h?: number }; // at: vị trí dọc mặt tiền 0..1, y: chân biển, h: cao (mét)
export type ArtKey = "tea" | "shoes" | "cases" | "travel" | "music" | "hotpot";
export type Look = {
  wall: "tile" | "brick" | "panel" | "plain";
  color: string;
  trim: string; // khung cửa, trụ
  ground: "shutter" | "shop" | "columns";
  shutter?: string;
  inside?: "shelves" | "counter" | "clothes" | "toys"; // hình bên trong tủ kính
  sign: Sign;
  awning?: [string, string];
  upper: "windows" | "glass" | "blank" | "slats" | "arch";
  lit?: number; // tỷ lệ cửa sổ sáng đèn
  ac?: number; // tỷ lệ cửa sổ có máy lạnh
  blades: Blade[];
  board?: { art: ArtKey; from: number; to: number; y: number; h: number };
  roof?: "tank" | "shed";
};

export const looks: Record<string, Look> = {
  // ===== 6 quán mở =====
  xingfutang: { wall: "tile", color: "#b9a79a", trim: "#3a2018", ground: "shop", inside: "counter", sign: { t: "幸福堂", bg: "#17100d", fg: "#e9bb58" }, upper: "windows", lit: 0.75, ac: 0.2,
    blades: [{ t: "珍珠奶茶", bg: "#7d1711", fg: "#ffd980", at: 0.85, h: 3.6 }], roof: "shed" },
  popmart: { wall: "brick", color: "#5b565e", trim: "#8d5a34", ground: "shop", inside: "toys", sign: { t: "POP MART", bg: "#2b2723", fg: "#ffd35a", neon: true }, upper: "arch", lit: 1, ac: 0,
    blades: [{ t: "POP MART", bg: "#2b2723", fg: "#ffe08a", neon: true, at: 0.93, y: 5, h: 5.2 }] },
  tiantianli: { wall: "tile", color: "#c7b294", trim: "#7a3b1f", ground: "shop", inside: "counter", sign: { t: "天天利美食坊", bg: "#c22a1f", fg: "#fff3d0" }, awning: ["#c22a1f", "#fff3d0"], upper: "windows", lit: 0.6, ac: 0.6,
    blades: [{ t: "滷肉飯", bg: "#f4c430", fg: "#a3160f", at: 0.06, h: 2.8 }, { t: "蚵仔煎", bg: "#c22a1f", fg: "#fff3d0", at: 0.94, h: 2.8 }], roof: "tank" },
  seven: { wall: "panel", color: "#b9bcc4", trim: "#e9ecef", ground: "shop", inside: "shelves", sign: { t: "7-ELEVEN", bg: "#f6f6f2", fg: "#1d7a4c" }, upper: "windows", lit: 0.6, ac: 0.4,
    blades: [{ t: "便利商店", bg: "#f6f6f2", fg: "#d6541c", at: 0.95, h: 3.4 }], roof: "tank" },
  net: { wall: "plain", color: "#aaa8ac", trim: "#2c2a30", ground: "shop", inside: "clothes", sign: { t: "NET", bg: "#26242b", fg: "#ffffff" }, upper: "glass", lit: 0.8, ac: 0,
    blades: [{ t: "流行服飾", bg: "#ffffff", fg: "#26242b", at: 0.96, h: 3.6 }] },
  watsons: { wall: "panel", color: "#c5d6d6", trim: "#f0f6f5", ground: "shop", inside: "shelves", sign: { t: "屈臣氏", bg: "#0e8a8c", fg: "#ffffff" }, upper: "windows", lit: 0.7, ac: 0.3,
    blades: [{ t: "屈臣氏", bg: "#0e8a8c", fg: "#ffffff", at: 0.97, h: 4.2 }, { t: "美甲", bg: "#ff5fa8", fg: "#ffffff", neon: true, at: 0.06, y: 8.4, h: 2.2 }], roof: "tank" },
  // ===== Quán đóng cửa =====
  "mall-a": { wall: "panel", color: "#ebe6ee", trim: "#f7f4f8", ground: "columns", sign: { t: "新世界大樓", bg: "#ebe6ee", fg: "#5a5563" }, upper: "blank", blades: [] },
  "mall-b": { wall: "panel", color: "#ebe6ee", trim: "#f7f4f8", ground: "columns", sign: { t: "百貨公司", bg: "#ebe6ee", fg: "#5a5563" }, upper: "blank", blades: [] },
  souvenir: { wall: "plain", color: "#a8a4a6", trim: "#4a4348", ground: "shutter", shutter: "#8f8a93", sign: { t: "台灣伴手禮", bg: "#1d1a1f", fg: "#ffffff" }, awning: ["#3b363d", "#4a454d"], upper: "windows", lit: 0.5, ac: 0.5,
    blades: [{ t: "伴手禮", bg: "#1d1a1f", fg: "#fff3cf", neon: true, at: 0.1, h: 3 }] },
  glasses: { wall: "plain", color: "#e6e2e6", trim: "#3a3740", ground: "shutter", shutter: "#a9a49c", sign: { t: "眼鏡行", bg: "#2a2930", fg: "#ffffff" }, upper: "windows", lit: 0.5, ac: 0.1, blades: [{ t: "眼鏡", bg: "#f6f6f6", fg: "#1f4fa3", at: 0.95, h: 2.4 }], roof: "shed" },
  shoes: { wall: "plain", color: "#4d6380", trim: "#22314a", ground: "shutter", shutter: "#3b4150", sign: { t: "運動鞋店", bg: "#173a7a", fg: "#ffffff" }, upper: "slats", blades: [{ t: "鞋店", bg: "#173a7a", fg: "#8fe0ff", neon: true, at: 0.05, h: 2.6 }, { t: "補習班", bg: "#ffffff", fg: "#c22a1f", at: 0.96, y: 7.4, h: 3 }] },
  phonecase: { wall: "plain", color: "#c9b27a", trim: "#5b4a2a", ground: "shutter", shutter: "#d9d4cc", sign: { t: "手機殼", bg: "#ffd02e", fg: "#3a2a10" }, upper: "blank", blades: [], board: { art: "cases", from: 0.04, to: 0.96, y: 4, h: 3.4 } },
  hotpot: { wall: "tile", color: "#8d97ab", trim: "#26407e", ground: "shutter", shutter: "#4a5670", sign: { t: "麻辣火鍋", bg: "#1f3f93", fg: "#ffffff" }, awning: ["#1f3f93", "#eef1f7"], upper: "windows", lit: 0.7, ac: 0.5,
    blades: [{ t: "火鍋之家", bg: "#f7f5ef", fg: "#15244f", at: 0.1, y: 4.3, h: 5 }, { t: "咖啡廳", bg: "#3b2418", fg: "#ffcf8f", neon: true, at: 0.9, y: 8.6, h: 3.2 }], roof: "tank" },
  tea: { wall: "tile", color: "#a59c93", trim: "#5a4a3c", ground: "shutter", shutter: "#7d6f62", sign: { t: "手搖飲", bg: "#2f7d4f", fg: "#fff8dc" }, awning: ["#2f7d4f", "#fff8dc"], upper: "windows", lit: 0.5, ac: 0.6, blades: [{ t: "紅茶", bg: "#2f7d4f", fg: "#fff8dc", at: 0.92, h: 2.4 }], roof: "shed" },
  apollo: { wall: "tile", color: "#9c8171", trim: "#6b574b", ground: "shutter", shutter: "#4b4650", sign: { t: "髮廊", bg: "#eceaee", fg: "#26242b" }, upper: "windows", lit: 0.45, ac: 0.85,
    blades: [{ t: "剪髮", bg: "#ffffff", fg: "#d2322a", at: 0.5, h: 2.4 }, { t: "漫畫", bg: "#2a1f5c", fg: "#ff9be0", neon: true, at: 0.12, y: 7.8, h: 2.8 }], roof: "tank" },
  sports: { wall: "tile", color: "#a98f88", trim: "#4a4a52", ground: "shutter", shutter: "#2c2b31", sign: { t: "運動用品", bg: "#1c1b20", fg: "#ffffff" }, upper: "windows", lit: 0.5, ac: 0.3,
    blades: [{ t: "旅館", bg: "#f2a71b", fg: "#5a2a08", at: 0.03, y: 9.2, h: 4.6 }], board: { art: "shoes", from: 0.12, to: 0.94, y: 4.1, h: 7 }, roof: "tank" },
  clock: { wall: "plain", color: "#4d4b58", trim: "#1d1b22", ground: "shutter", shutter: "#33313a", sign: { t: "鐘錶", bg: "#141318", fg: "#ffffff" }, upper: "glass", lit: 0.55, ac: 0, blades: [{ t: "牛排館", bg: "#f5f2ec", fg: "#3a2318", at: 0.9, h: 3.4 }] },
  living: { wall: "plain", color: "#d9c6a8", trim: "#b89f7c", ground: "shutter", shutter: "#5c4b44", sign: { t: "生活百貨", bg: "#d9c6a8", fg: "#5b4630" }, upper: "glass", lit: 0.7, ac: 0, blades: [] },
  noodle: { wall: "tile", color: "#b5a08c", trim: "#5b3a24", ground: "shutter", shutter: "#8a5a3c", sign: { t: "牛肉麵", bg: "#e4572e", fg: "#ffffff" }, awning: ["#a8401f", "#a8401f"], upper: "windows", lit: 0.5, ac: 0.6, blades: [{ t: "牛肉麵", bg: "#e4572e", fg: "#ffffff", at: 0.08, h: 3.6 }], roof: "tank" },
  clothes2: { wall: "tile", color: "#9fa6b0", trim: "#41434c", ground: "shutter", shutter: "#85808c", sign: { t: "服飾店", bg: "#f4b6cf", fg: "#6d1f44" }, awning: ["#f4b6cf", "#ffffff"], upper: "windows", lit: 0.5, ac: 0.6, blades: [{ t: "女裝", bg: "#ff4f93", fg: "#ffffff", neon: true, at: 0.9, h: 2.6 }], roof: "shed" },
  pharmacy: { wall: "tile", color: "#b3b0a4", trim: "#4c6a52", ground: "shutter", shutter: "#a7aca4", sign: { t: "健康藥局", bg: "#1f8a4c", fg: "#ffffff" }, upper: "windows", lit: 0.5, ac: 0.6, blades: [{ t: "藥局", bg: "#ffffff", fg: "#1f8a4c", at: 0.1, h: 2.8 }], roof: "tank" },
  icecream: { wall: "plain", color: "#e9e3e0", trim: "#7cc4bd", ground: "shutter", shutter: "#d8d4d0", sign: { t: "冰淇淋", bg: "#8fd8cf", fg: "#ffffff" }, awning: ["#8fd8cf", "#ffffff"], upper: "windows", lit: 0.6, ac: 0.2, blades: [{ t: "甜點", bg: "#ffb3cf", fg: "#8a2350", neon: false, at: 0.9, h: 2.4 }], roof: "shed" },
  accessory: { wall: "tile", color: "#b19a84", trim: "#55412c", ground: "shutter", shutter: "#7b6d5e", sign: { t: "飾品店", bg: "#d99a1e", fg: "#2b1a08" }, upper: "windows", lit: 0.5, ac: 0.6, blades: [{ t: "飾品", bg: "#d99a1e", fg: "#2b1a08", at: 0.1, h: 2.6 }, { t: "書店", bg: "#234a7d", fg: "#ffffff", at: 0.9, y: 7.6, h: 2.6 }], roof: "tank" },
  sushi: { wall: "plain", color: "#8c7a6c", trim: "#33221a", ground: "shutter", shutter: "#5a4435", sign: { t: "日本料理", bg: "#1b1512", fg: "#ff5a45", neon: true }, upper: "windows", lit: 0.7, ac: 0.3, blades: [{ t: "壽司", bg: "#b9211a", fg: "#ffffff", at: 0.1, h: 3 }], roof: "shed" },
  cinema: { wall: "panel", color: "#7a6c86", trim: "#2b2433", ground: "shutter", shutter: "#2b2733", sign: { t: "電影院", bg: "#1a1524", fg: "#ffd35a", neon: true }, upper: "blank", blades: [{ t: "電影院", bg: "#1a1524", fg: "#ffd35a", neon: true, at: 0.95, y: 5, h: 5.4 }], board: { art: "travel", from: 0.06, to: 0.8, y: 4.6, h: 6 } },
  ktv: { wall: "panel", color: "#5d4a78", trim: "#1f1830", ground: "shutter", shutter: "#2a2140", sign: { t: "KTV 歡唱", bg: "#190f2c", fg: "#ff6fd0", neon: true }, upper: "glass", lit: 0.9, ac: 0, blades: [{ t: "KTV", bg: "#190f2c", fg: "#7ff0ff", neon: true, at: 0.06, y: 4.6, h: 5 }] },
  back: { wall: "tile", color: "#8f8890", trim: "#5b5560", ground: "shutter", sign: { t: "", bg: "#000", fg: "#fff" }, upper: "windows", lit: 0.35, ac: 0.9, blades: [] },
};

// Chữ chạy trên các màn hình LED
export const screens = {
  mall: ["歡迎來到西門町", "今晚吃什麼？", "一起學中文！"],
  clock: ["你好", "台北夜未眠", "珍珠奶茶"],
  tower: ["好吃", "好玩", "好看"],
};
