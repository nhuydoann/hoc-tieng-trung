"use client";

import Zh from "../components/zh";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useHomeworkCount } from "../lib/use-homework-count";

const icons = {
  notebook: "M6 3h13v18H6a2 2 0 01-2-2V5a2 2 0 012-2zM9 3v18M12 8h4M12 12h4",
  game: "M7 8h10a5 5 0 015 5v1a4 4 0 01-7 2.6H9A4 4 0 012 14v-1a5 5 0 015-5zM7 11v4M5 13h4M16 12h.01M18 14h.01",
  flashcard: "M8 7h12v13H8zM8 17H4V4h12v3",
  test: "M5 4h14v17H5zM9 2h6v4H9zM9 13l2 2 4-4",
  account: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.5-6 8-6s8 2 8 6",
};

const items = [
  { href: "/notebook", word: "notebook" as const, icon: icons.notebook },
  { href: "/game", word: "game" as const, icon: icons.game },
  { href: "/flashcard", word: "flashcard" as const, icon: icons.flashcard },
  { href: "/test", word: "test" as const, icon: icons.test },
  { href: "/tai-khoan", word: "account" as const, icon: icons.account },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default function Menu() {
  let path = usePathname();
  if (path === "/dang-nhap" || path === "/dang-ky") path = "/tai-khoan";
  if (path.startsWith("/notebook/")) path = "/notebook";

  const pending = useHomeworkCount(path);

  return (
    <nav className="menu">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={path === item.href ? "page" : undefined}
          className={path === item.href ? "active" : ""}
        >
          <Icon d={item.icon} />
          <span><Zh w={item.word} /></span>
          {item.href === "/notebook" && pending > 0 && (
            <span className={pending > 1 ? "dot number" : "dot"} aria-label={`${pending} bài tập chưa nộp`}>
              {pending > 1 ? pending : ""}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
