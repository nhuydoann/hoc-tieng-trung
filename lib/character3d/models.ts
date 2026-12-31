import type { Gender, Ratio } from "./types";

// Khi có model thật: chép file vào thư mục public/models rồi điền đường dẫn, ví dụ "/models/female-mini.glb".
// null = dùng model trong code (Mini: head.ts + sculpt.ts, Super: super.ts).
// Fixed Head Base: model nam và nữ cùng tỷ lệ phải có đầu giống hệt nhau (theo head.ts).
// Super Chibi nam và nữ chung một dáng người, nên hai ô super dùng cùng một file.
export const bodyModels: Record<Gender, Record<Ratio, string | null>> = {
  female: { mini: null, super: null },
  male: { mini: null, super: null },
};
