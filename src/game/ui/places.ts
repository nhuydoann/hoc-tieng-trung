// Tên nơi đang đứng, hiện ở giữa phía trên màn hình.
import { rooms } from "../../data/interiors";
import { rainbow, stalls } from "../../data/mapLayout";

export type Place = { zh: string; py: string; vi: string };
const P = {
  exit: { zh: "西門站六號出口", py: "Xīmén Zhàn liù hào chūkǒu", vi: "Cửa ra số 6, ga Ximen" },
  rainbow: { zh: "彩虹斑馬線", py: "cǎihóng bānmǎxiàn", vi: "Vạch qua đường cầu vồng" },
  hanzhong: { zh: "漢中街", py: "Hànzhōng Jiē", vi: "Phố Hanzhong" },
  emei: { zh: "峨眉街", py: "Éméi Jiē", vi: "Phố Emei" },
  cross: { zh: "十字路口", py: "shízì lùkǒu", vi: "Ngã tư" },
  lane: { zh: "巷子", py: "xiàngzi", vi: "Con hẻm" },
} satisfies Record<string, Place>;

export function placeAt(x: number, z: number, room: string | null = null): Place {
  if (room) return rooms[room];
  for (const s of stalls) if (x > s.rect[0] - 1.8 && x < s.rect[2] + 1.8 && z > s.rect[1] - 1.8 && z < s.rect[3] + 1.8) return s;
  const r = rainbow.rect;
  if (z > 50) return x > r[0] && x < r[2] && z > r[1] && z < r[3] ? P.rainbow : P.exit;
  if (x > 15.9 && z > 5) return P.lane;
  if (Math.abs(x) < 9 && Math.abs(z) < 9) return P.cross;
  return Math.abs(x) <= 6.1 ? P.hanzhong : P.emei;
}
