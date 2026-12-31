// Vercel đặt sẵn VERCEL_ENV khi build: "production" (web chính) hoặc "preview" (bản thử)
const nextConfig = {
  env: { NEXT_PUBLIC_DEPLOY_ENV: process.env.VERCEL_ENV || "" },
};

export default nextConfig;
