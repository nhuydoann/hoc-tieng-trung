import type { Gender, Ratio } from "./types";

// Khi có model thật: chép file vào thư mục public/models rồi điền đường dẫn, ví dụ "/models/female-mini.glb".
// null = dùng hình khối tạm trong body.ts.
export const bodyModels: Record<Gender, Record<Ratio, string | null>> = {
  female: { mini: null, super: null },
  male: { mini: null, super: null },
};
