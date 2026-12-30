// Chữ tiếng Trung dùng trên giao diện: [chữ Hán, pinyin, nghĩa tiếng Việt]
export const words = {
  notebook: ["笔记", "bǐjì", "Sổ ghi chép"],
  game: ["游戏", "yóuxì", "Trò chơi"],
  flashcard: ["卡片", "kǎpiàn", "Thẻ từ"],
  test: ["测试", "cèshì", "Kiểm tra"],
  account: ["账户", "zhànghù", "Tài khoản"],
  home: ["学习主页", "xuéxí zhǔyè", "Trang chủ học tập"],
  materials: ["课程资料", "kèchéng zīliào", "Tài liệu bài học"],
  homework: ["作业", "zuòyè", "Bài tập về nhà"],
  dashboard: ["学习概况", "xuéxí gàikuàng", "Tổng quan học tập"],
  world: ["迷你世界", "mínǐ shìjiè", "Thế giới mini"],
  wave: ["挥手", "huīshǒu", "Vẫy tay"],
  dance: ["跳舞", "tiàowǔ", "Nhảy múa"],
  sit: ["坐下", "zuòxià", "Ngồi xuống"],
  sleep: ["睡觉", "shuìjiào", "Ngủ"],
  level: ["等级", "děngjí", "Cấp độ"],
  rank: ["段位", "duànwèi", "Hạng"],
  xp: ["经验", "jīngyàn", "Kinh nghiệm"],
  coins: ["金币", "jīnbì", "Xu"],
  character: ["角色", "juésè", "Nhân vật"],
  female: ["女生", "nǚshēng", "Nữ"],
  male: ["男生", "nánshēng", "Nam"],
  gameCharacter: ["游戏角色", "yóuxì juésè", "Nhân vật trong game"],
  homeCharacter: ["主页角色", "zhǔyè juésè", "Nhân vật trang chủ"],
} as const;

export type WordKey = keyof typeof words;
