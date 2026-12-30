"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "Trang chủ" },
  { href: "/notebook", label: "Notebook" },
  { href: "/flashcard", label: "Flashcard" },
  { href: "/homework", label: "Homework" },
  { href: "/test", label: "Test" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tai-khoan", label: "Tài khoản" },
];

export default function Menu() {
  const path = usePathname();
  return (
    <nav className="menu">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={path === item.href ? "active" : ""}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
