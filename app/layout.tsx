import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";
import Menu from "./menu";

export const metadata = {
  title: "Học tiếng Trung",
  description: "Nền tảng học tiếng Trung",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <div className="shell">
          <Menu />
          <main className="content">
            <Link href="/" className="brand">
              <span lang="zh-CN">你好</span> Learning Home
            </Link>
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
