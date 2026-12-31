// Vercel đặt sẵn VERCEL_ENV khi build: "production" (web chính) hoặc "preview" (bản thử)
const isProduction = process.env.VERCEL_ENV === "production";

// Mọi bản KHÔNG phải web chính đều nối với project Supabase thử "Tiếng Trung Thử".
// Đây là khóa công khai (publishable), quyền xem dữ liệu do RLS của database quyết định.
const testDatabase = {
  NEXT_PUBLIC_SUPABASE_URL: "https://hvmjbtfmfhzqjrmpgldy.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_FsQ-mz-JuhMQSelRws8vKw_Nf_dk-Tg",
};

const nextConfig = {
  // Giá trị ở đây được ưu tiên hơn biến môi trường cùng tên
  env: { NEXT_PUBLIC_DEPLOY_ENV: process.env.VERCEL_ENV || "", ...(isProduction ? {} : testDatabase) },
};

export default nextConfig;
