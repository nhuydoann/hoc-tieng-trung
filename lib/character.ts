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
