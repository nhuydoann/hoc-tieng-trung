"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const icons = {
  home: "M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10",
  notebook: "M6 3h13v18H6a2 2 0 01-2-2V5a2 2 0 012-2zM9 3v18M12 8h4M12 12h4",
  flashcard: "M8 7h12v13H8zM8 17H4V4h12v3",
  homework: "M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3",
  test: "M5 4h14v17H5zM9 2h6v4H9zM9 13l2 2 4-4",
  dashboard: "M4 20V11M10 20V4M16 20v-7M3 20h18",
  account: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.5-6 8-6s8 2 8 6",
  more: "M5 12h.01M12 12h.01M19 12h.01",
};

// "extra": trên điện thoại nằm trong nút "Thêm"
const items = [
  { href: "/", label: "Trang chủ", icon: icons.home, extra: false },
  { href: "/notebook", label: "Notebook", icon: icons.notebook, extra: false },
  { href: "/flashcard", label: "Flashcard", icon: icons.flashcard, extra: false },
  { href: "/homework", label: "Homework", icon: icons.homework, extra: false },
  { href: "/test", label: "Test", icon: icons.test, extra: true },
  { href: "/dashboard", label: "Dashboard", icon: icons.dashboard, extra: true },
  { href: "/tai-khoan", label: "Tài khoản", icon: icons.account, extra: true },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default function Menu() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const inExtra = items.some((i) => i.extra && i.href === path);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  return (
    <nav className={open ? "menu open" : "menu"}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setOpen(false)}
          aria-current={path === item.href ? "page" : undefined}
          className={[item.extra ? "extra" : "", path === item.href ? "active" : ""].join(" ")}
        >
          <Icon d={item.icon} />
          <span>{item.label}</span>
        </Link>
      ))}
      <button
        type="button"
        className={open || inExtra ? "more active" : "more"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon d={icons.more} />
        <span>Thêm</span>
      </button>
    </nav>
  );
}
