// Mặc định đọc bằng Tingting (giọng có sẵn trên iPad/iPhone/Mac, giáo viên đã nghe và chọn).
// Các giọng còn lại là file AI tạo sẵn (tools/tts/README.md). Tất cả đều là giọng máy, không phải người bản xứ.
export type FileVoice = "nu1" | "nu2" | "nam1";
export type Voice = FileVoice | "tingting";
export type Speed = "thuong" | "cham";

export const speeds: { id: Speed; label: string }[] = [
  { id: "thuong", label: "Bình thường" },
  { id: "cham", label: "Chậm" },
];

// Tên file là mã Unicode của từng chữ, ví dụ 你好 → 4f60-597d.mp3
export function audioPath(text: string, voice: FileVoice, speed: Speed) {
  const name = Array.from(text, (c) => c.codePointAt(0)!.toString(16)).join("-");
  return `/audio/tts/${voice}/${speed}/${name}.mp3`;
}

let player: HTMLAudioElement | null = null;

// Trả về false nếu chưa có file. Không tự chuyển sang giọng của máy người dùng.
export async function playAudio(path: string) {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  player ??= new Audio();
  player.src = path;
  try {
    await player.play();
    return true;
  } catch (e) {
    return (e as Error).name === "AbortError"; // bấm nút khác trong lúc đang tải
  }
}

// Tốc độ "bình thường" 0.8 là đúng tốc độ giáo viên đã nghe duyệt
const deviceRate: Record<Speed, number> = { thuong: 0.8, cham: 0.6 };

// Chỉ nhận đúng giọng Tingting, không lấy giọng khác của máy thay thế
export function findTingting() {
  if (!("speechSynthesis" in window)) return null;
  const found = window.speechSynthesis
    .getVoices()
    .filter((v) => /^zh[-_]CN/i.test(v.lang) && /ting-?ting/i.test(`${v.name} ${v.voiceURI}`));
  return found.find((v) => /enhanced|premium/i.test(v.voiceURI)) ?? found[0] ?? null;
}

// Trả về false nếu máy này không có Tingting
export function speakTingting(text: string, speed: Speed) {
  const voice = findTingting();
  if (!voice) return false;
  player?.pause();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = deviceRate[speed];
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
  return true;
}
