// Một nhân vật duy nhất cho cả avatar tròn và hình toàn thân.
// Hiện là nhân vật mặc định; sau này đọc từ database theo từng học viên.
export type Character = {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  shoes: string;
};

export const defaultCharacter: Character = {
  skin: "#FFD9C2",
  hair: "#5B3A33",
  shirt: "#F6ADC6",
  pants: "#6E7BA8",
  shoes: "#7A4B57",
};

// Các màu được chọn (database cũng chỉ nhận đúng những màu này)
export const palettes = {
  skin: { label: "Màu da", colors: ["#FFD9C2", "#F1C7A5", "#D9A47C", "#A8714F"] },
  hair: { label: "Màu tóc", colors: ["#5B3A33", "#2B2B2B", "#B5713F", "#E2B45A", "#7D5BA6"] },
  shirt: { label: "Màu áo", colors: ["#F6ADC6", "#9CCBF2", "#A8DCAA", "#FFD66B", "#C7B3F0"] },
} as const;
