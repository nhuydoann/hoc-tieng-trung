"use client";

import { useState } from "react";
import Zh from "../../components/zh";
import { XimendingGame } from "../index";
import s from "./entry.module.css";

export default function GameEntry() {
  const [playing, setPlaying] = useState(false);
  return (
    <>
      <h1><Zh w="game" /></h1>
      <div className={s.card}>
        <p className={s.zh} lang="zh-TW">西門町</p>
        <p className={s.py}>Xīméndīng</p>
        <p>Đi dạo khu phố đi bộ ở Đài Bắc. Chạm vào đồ vật để học từ, chạm vào người để tập mua đồ và nói chuyện. Đây là bản thử.</p>
        <button className={s.start} onClick={() => setPlaying(true)}>
          <span lang="zh-TW">開始</span> Vào phố
        </button>
      </div>
      {playing && <XimendingGame onExit={() => setPlaying(false)} />}
    </>
  );
}
