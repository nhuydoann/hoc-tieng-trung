"use client";

// Nút nhảy và chạy nhanh cho iPad. Có bàn phím thì dùng phím cách và Shift.
import { useEffect, useState } from "react";
import { input, jump } from "../input";
import s from "../game.module.css";

export default function Moves({ near, onTalk }: { near: string | null; onTalk: (id: string) => void }) {
  const [run, setRun] = useState(false);
  useEffect(() => { input.run = run; return () => { input.run = false; }; }, [run]);
  return (
    <div className={s.moves}>
      {near && <button data-ui className={`${s.move} ${s.talk}`} onClick={() => onTalk(near)}><b lang="zh-TW">說話</b>Nói chuyện</button>}
      <button data-ui className={s.move} aria-pressed={run} onClick={() => setRun(!run)}><b lang="zh-TW">跑</b>Chạy</button>
      <button data-ui className={s.move} onPointerDown={jump}><b lang="zh-TW">跳</b>Nhảy</button>
    </div>
  );
}
