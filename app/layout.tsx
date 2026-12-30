import type { ReactNode } from "react";

export const metadata = {
  title: "Học tiếng Trung",
  description: "Nền tảng học tiếng Trung",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body
        style={{
          margin: 0,
          background: "#FAF7F0",
          color: "#2F2B25",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        {children}
      </body>
    </html>
  );
}
