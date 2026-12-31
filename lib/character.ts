// Một nhân vật Super Chibi duy nhất cho game, trang chủ và Account. Đọc từ database theo từng học viên (use-character.ts).
import type { Look } from "./character3d/model";

export const wearSlots = ["bangs", "back_hair", "top", "bottom", "shoes"] as const;
export type WearSlot = (typeof wearSlots)[number];
export type Character = {
  gender: "female" | "male"; // bảng appearances; nam nữ chung thân và đầu, chỉ khác nét mặt
  skin: string;
  hair: string;
  shirt: string;
} & Record<WearSlot, string>; // id trong bảng items

// Bộ đồ khởi đầu theo giới tính
export const starter: Record<Character["gender"], Record<WearSlot, string>> = {
  female: { bangs: "f_bangs_air", back_hair: "f_back_medium", top: "f_top_tshirt", bottom: "f_bottom_denim", shoes: "f_shoes_sneaker" },
  male: { bangs: "m_bangs_natural", back_hair: "m_back_short", top: "m_top_tank", bottom: "m_bottom_shorts", shoes: "m_shoes_white" },
};

export const defaultCharacter: Character = { gender: "female", skin: "#FFD9C2", hair: "#5B3A33", shirt: "#F6ADC6", ...starter.female };

export const lookOf = (c: Character): Look => ({ gender: c.gender, bangs: c.bangs, back_hair: c.back_hair, top: c.top, bottom: c.bottom, shoes: c.shoes, colors: { skin: c.skin, hair: c.hair, top: c.shirt } });

// Các màu được chọn (database cũng chỉ nhận đúng những màu này)
export const palettes = {
  skin: { label: "Màu da", colors: ["#FFD9C2", "#F1C7A5", "#D9A47C", "#A8714F"] },
  hair: { label: "Màu tóc", colors: ["#5B3A33", "#2B2B2B", "#B5713F", "#E2B45A", "#7D5BA6"] },
  shirt: { label: "Màu áo", colors: ["#F6ADC6", "#9CCBF2", "#A8DCAA", "#FFD66B", "#C7B3F0"] },
} as const;
