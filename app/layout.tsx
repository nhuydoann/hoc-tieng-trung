import Zh from "../components/zh";
import WordToast from "../components/word-toast";
import PreviewBanner from "../components/preview-banner";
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
            <PreviewBanner />
            <Link href="/" className="brand">
              <span lang="zh-CN">你好</span> <Zh w="home" />
            </Link>
            {children}
            <WordToast />
          </main>
        </div>
      </body>
    </html>
  );
}
