// Lịch ôn do database tính (hàm review_word). Website chỉ hiện thẻ và gửi nút đã bấm.
export type Button = "new" | "almost" | "easy";
export type Card = { vocab_id: string; reason: "new" | "due" | "edited"; due_at: string | null };
export type Reviewed = { vocab_id: string; last_button: Button; due_at: string };
export type CardWord = { id: string; hanzi: string; pinyin: string; meaning_vi: string; word_type: string; approved_at: string | null };

export const buttons: { id: Button; label: string }[] = [
  { id: "new", label: "Từ mới" },
  { id: "almost", label: "Sắp nhớ rồi" },
  { id: "easy", label: "Dễ ẹc" },
];

// Ngày tính theo giờ Việt Nam, giống database
const day = (d: Date) => Math.floor((d.getTime() + 7 * 3600_000) / 86_400_000);

export function whenAgain(due: string, now = new Date()) {
  const date = new Date(due);
  if (date <= now) return "bây giờ";
  const days = day(date) - day(now);
  if (days < 1) return `sau ${Math.max(1, Math.round((date.getTime() - now.getTime()) / 60_000))} phút`;
  return days === 1 ? "ngày mai" : `sau ${days} ngày`;
}

export function reviewError(message: string) {
  if (message.includes("Chua den han")) return "Từ này đã được ôn rồi, chưa tới lúc gặp lại.";
  if (message.includes("Khong duoc hoc")) return "Từ này đang được giáo viên sửa hoặc chưa mở cho bạn.";
  return "Chưa lưu được. Kiểm tra mạng rồi bấm lại, từ này sẽ không bị tính hai lần.";
}
