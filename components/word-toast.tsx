"use client";

import { useEffect, useState } from "react";
import { words, type WordKey } from "../lib/words";

// Bấm vào nút, menu hoặc tiêu đề có chữ Hán thì hiện pinyin và nghĩa tiếng Việt
export default function WordToast() {
  const [shown, setShown] = useState<{ key: WordKey; time: number } | null>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      const box = (e.target as Element).closest("a, button, h1, h2, h3, dt, [data-word]");
      if (!box) return;
      const el = box.matches("[data-word]") ? box : box.querySelector("[data-word]");
      const key = el?.getAttribute("data-word") as WordKey | null | undefined;
      if (key) setShown({ key, time: Date.now() });
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(null), 3000);
    return () => clearTimeout(timer);
  }, [shown]);

  return (
    <div className="toast-area" role="status">
      {shown && (
        <div className="toast">
          <span className="toast-zh" lang="zh-CN">{words[shown.key][0]}</span>
          <span>
            <strong>{words[shown.key][1]}</strong>
            <br />
            {words[shown.key][2]}
          </span>
        </div>
      )}
    </div>
  );
}
