import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isPreview, readOnlyFetch } from "./preview";

// Chỉ dùng khóa công khai (publishable). Quyền xem/sửa dữ liệu do database (RLS) quyết định.
const TEST_DB_HOST = "hvmjbtfmfhzqjrmpgldy.supabase.co";
let client: SupabaseClient | null = null;

export function getSupabase() {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) throw new Error("Thiếu cài đặt Supabase trên Vercel.");
    // Chốt an toàn: bản thử không bao giờ được nối vào database khác database thử
    if (isPreview && new URL(url).hostname !== TEST_DB_HOST) throw new Error("Bản thử chỉ được nối với database thử.");
    client = createClient(url.replace(/\/+$/, ""), key, isPreview ? { global: { fetch: readOnlyFetch } } : undefined);
  }
  return client;
}

export function viError(message: string) {
  if (message.includes("Invalid login credentials")) return "Sai email hoặc mật khẩu.";
  if (message.includes("already registered")) return "Email này đã đăng ký rồi.";
  if (message.toLowerCase().includes("password")) return "Mật khẩu chưa đủ mạnh. Hãy dùng ít nhất 8 ký tự.";
  if (message.includes("rate limit")) return "Thử quá nhiều lần. Đợi một lúc rồi thử lại.";
  return "Có lỗi: " + message;
}
