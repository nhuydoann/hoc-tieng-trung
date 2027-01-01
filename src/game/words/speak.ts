// Đọc tiếng Trung giọng Đài Loan bằng giọng có sẵn trong máy.
let current: SpeechSynthesisUtterance | null = null; // giữ lại, nếu không Safari có thể ngắt giữa chừng
const synth = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);

export const warmUp = () => { synth()?.getVoices(); }; // máy cần một lúc để nạp danh sách giọng
export const hush = () => { synth()?.cancel(); };

// Trả về lời nhắc nếu máy không đọc được
export function speak(text: string, done: () => void): string | null {
  const s = synth();
  if (!s) return "Trình duyệt này chưa đọc được. Bạn thử mở bằng Safari nhé.";
  const voices = s.getVoices(), zh = voices.filter((v) => /^zh|^cmn/i.test(v.lang));
  const voice = zh.find((v) => /TW|Hant/i.test(v.lang)) ?? zh.find((v) => !/HK|yue/i.test(v.lang));
  s.cancel();
  current = new SpeechSynthesisUtterance(text);
  current.lang = "zh-TW"; current.rate = 0.8;
  if (voice) current.voice = voice;
  current.onend = current.onerror = done;
  s.speak(current);
  return voices.length && !zh.length ? "Máy chưa có giọng tiếng Trung. Vào Cài đặt, Trợ năng, Nội dung được đọc, Giọng nói để tải giọng Trung (Đài Loan)." : null;
}
