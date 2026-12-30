import type { ReactNode } from "react";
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
          <main className="content">{children}</main>
        </div>
      </body>
    </html>
  );
}
