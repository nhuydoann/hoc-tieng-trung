// Từ nào đang được chọn, và từ nào đã học. Danh sách đã học lưu ngay trên máy này.
import { allWords } from "../../data/vocabData";

const KEY = "ximending-da-hoc", known = new Set(allWords.map((w) => w.id));
export const dots = new Map<string, HTMLButtonElement>(); // chấm tròn trên màn hình của từng từ
export const focus = { id: null as string | null, open: null as string | null, person: null as string | null }; // open: từ đang mở thẻ, person: người đứng gần
export const order = [] as string[]; // các từ đang thấy được, gần trước xa sau

export function loadLearned(): Set<string> {
  try { const list = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return new Set<string>(Array.isArray(list) ? list.filter((id) => known.has(id)) : []); } catch { return new Set(); }
}
export function saveLearned(ids: Set<string>) { try { localStorage.setItem(KEY, JSON.stringify([...ids])); } catch {} }
