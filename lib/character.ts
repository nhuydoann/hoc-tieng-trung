// Một nhân vật duy nhất cho cả avatar tròn và hình toàn thân.
// Hiện là nhân vật mặc định; sau này đọc từ database theo từng học viên.
export type Character = {
  gender: "female" | "male"; // lưu ở bảng appearances; Super chỉ khác nét mặt
  skin: string;
  hair: string; // giữ trong database, hiện lại khi 3D có tóc
  shirt: string;
};

export const defaultCharacter: Character = {
  gender: "female",
  skin: "#FFD9C2",
  hair: "#5B3A33",
  shirt: "#F6ADC6",
};

// Các màu được chọn (database cũng chỉ nhận đúng những màu này)
export const palettes = {
  skin: { label: "Màu da", colors: ["#FFD9C2", "#F1C7A5", "#D9A47C", "#A8714F"] },
  hair: { label: "Màu tóc", colors: ["#5B3A33", "#2B2B2B", "#B5713F", "#E2B45A", "#7D5BA6"] },
  shirt: { label: "Màu áo", colors: ["#F6ADC6", "#9CCBF2", "#A8DCAA", "#FFD66B", "#C7B3F0"] },
} as const;
