// Lưu tiến trình ngay trên máy đang chơi. Không gọi database.
import type { People } from "./people";

const KEY = "liuxue-game", VERSION = 1;
export type Save = { v: number; at: { x: number; y: number; h: number; yaw: number; cam: number }; world: ReturnType<People["save"]>; read: string[]; flags: string[]; rel: Record<string, number>; times: Record<string, number> };

export function loadSave(): Save | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Save | null;
    if (!s || s.v !== VERSION || ![s.at?.x, s.at?.y, s.at?.h, s.at?.yaw, s.at?.cam, s.world?.minutes, s.world?.day].every(Number.isFinite) || !Array.isArray(s.world.who) || Math.abs(s.at.x) > 200 || Math.abs(s.at.y) > 200) return null;
    return { ...s, read: s.read ?? [], flags: s.flags ?? [], rel: s.rel ?? {}, times: s.times ?? {} };
  } catch { return null; } // chế độ riêng tư hoặc dữ liệu hỏng: bắt đầu như lần đầu
}
export const writeSave = (s: Omit<Save, "v">) => { try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, ...s })); return true; } catch { return false; } };
export const clearSave = () => { try { localStorage.removeItem(KEY); } catch { /* không có gì để xóa */ } };
