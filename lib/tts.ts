// Phát âm thanh đã tạo sẵn (giọng máy AI, KHÔNG phải người bản xứ). Cách tạo: tools/tts/README.md
export type Voice = "nu1" | "nu2" | "nam1";
export type Speed = "thuong" | "cham";

export const speeds: { id: Speed; label: string }[] = [
  { id: "thuong", label: "Bình thường" },
  { id: "cham", label: "Chậm" },
];

// Tên file là mã Unicode của từng chữ, ví dụ 你好 → 4f60-597d.mp3
export function audioPath(text: string, voice: Voice, speed: Speed) {
  const name = Array.from(text, (c) => c.codePointAt(0)!.toString(16)).join("-");
  return `/audio/tts/${voice}/${speed}/${name}.mp3`;
}

let player: HTMLAudioElement | null = null;

// Trả về false nếu chưa có file. Không tự chuyển sang giọng của máy người dùng.
export async function playAudio(path: string) {
  player ??= new Audio();
  player.src = path;
  try {
    await player.play();
    return true;
  } catch (e) {
    return (e as Error).name === "AbortError"; // bấm nút khác trong lúc đang tải
  }
}
