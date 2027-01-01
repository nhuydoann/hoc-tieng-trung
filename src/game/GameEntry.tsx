"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import Zh from "../../components/zh";
import Trouble from "./ui/Trouble";
import s from "./game.module.css";

// Chỉ tải phần 3D khi người chơi bấm vào phố, các trang khác không bị nặng
const GameCanvas = dynamic(() => import("./GameCanvas"), {
  ssr: false,
  loading: () => <div className={s.full}><p className={s.loading}>Đang mở phố…</p></div>,
});

export default function GameEntry() {
  const [playing, setPlaying] = useState(false);
  return (
    <>
      <h1><Zh w="game" /></h1>
      <div className={s.card}>
        <p className={s.zh} lang="zh-TW">西門町</p>
        <p className={s.py}>Xīméndīng</p>
        <p>Đi dạo khu phố đi bộ ở Đài Bắc. Đây là bản thử: đã vào được 幸福堂, 7-ELEVEN, POP MART và 天天利美食坊. Các quán khác sẽ mở dần.</p>
        <button className={s.start} onClick={() => setPlaying(true)}>
          <span lang="zh-TW">開始</span> Vào phố
        </button>
      </div>
      {playing && <Trouble onExit={() => setPlaying(false)}><GameCanvas onExit={() => setPlaying(false)} /></Trouble>}
    </>
  );
}
