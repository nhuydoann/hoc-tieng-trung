"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Game, Quality, View } from "../../lib/game/engine";
import { SIGNS } from "../../lib/game/campus";
import "./campus-game.css";

const icons = {
  out: "M15 5l-7 7 7 7", map: "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14", walk: "M12 5a2 2 0 100-4 2 2 0 000 4zM9 22l2-7-2-3 1-6 4 1 3 4M11 15l4 7",
  menu: "M4 7h16M4 12h16M4 17h16", turn: "M20 12a8 8 0 11-2.5-5.8M20 3v4h-4", center: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v4M12 18v4M2 12h4M18 12h4", close: "M6 6l12 12M18 6L6 18",
};
const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
const levels: [Quality, string][] = [["nhe", "Nhẹ"], ["vua", "Vừa"], ["dep", "Đẹp"]];

// Cần điều khiển: chạm vào đâu ở góc trái dưới thì cần hiện ở đó
function Stick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const area = useRef<HTMLDivElement>(null), base = useRef<HTMLDivElement>(null), knob = useRef<HTMLDivElement>(null);
  const hold = useRef<{ id: number; x: number; y: number } | null>(null);
  const move = (e: React.PointerEvent) => {
    const h = hold.current; if (!h || h.id !== e.pointerId) return;
    const dx = e.clientX - h.x, dy = e.clientY - h.y, d = Math.hypot(dx, dy) || 1, r = 46, k = Math.min(1, r / d);
    knob.current!.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const f = d < 7 ? 0 : Math.min(1, d / r); onMove((dx / d) * f, (-dy / d) * f);
  };
  const end = (e: React.PointerEvent) => {
    if (hold.current?.id !== e.pointerId) return;
    hold.current = null; base.current!.removeAttribute("style"); knob.current!.style.transform = ""; base.current!.classList.remove("on"); onMove(0, 0);
  };
  return (
    <div ref={area} className="g-stick" onPointerDown={(e) => {
      if (hold.current) return;
      e.currentTarget.setPointerCapture(e.pointerId); hold.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      const r = area.current!.getBoundingClientRect(); Object.assign(base.current!.style, { left: `${e.clientX - r.left}px`, top: `${e.clientY - r.top}px`, bottom: "auto" }); base.current!.classList.add("on");
    }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      <div ref={base} className="g-base"><div ref={knob} className="g-knob" /></div>
    </div>
  );
}

export default function CampusGame() {
  const host = useRef<HTMLDivElement>(null), labels = useRef<HTMLDivElement>(null), game = useRef<Game | null>(null);
  const [view, setView] = useState<View | null>(null), [percent, setPercent] = useState(0), [error, setError] = useState(""), [panel, setPanel] = useState(false), [fade, setFade] = useState(false), [help, setHelp] = useState(true), [moving, setMoving] = useState(false);

  useEffect(() => {
    let gone = false, mine: Game | null = null; const box = host.current!;
    const lost = () => setError("Trình duyệt vừa thu lại bộ nhớ đồ họa. Hãy tải lại trang để chơi tiếp.");
    box.addEventListener("game-lost", lost); document.body.classList.add("in-game");
    (async () => {
      try {
        const { createGame } = await import("../../lib/game/engine");
        if (gone) return;
        mine = await createGame(box, labels.current!, (v) => !gone && setView(v), "vua", (p) => !gone && setPercent(p));
        if (gone) return mine.dispose();
        game.current = mine; if (location.hash === "#thu") (window as unknown as { game: Game }).game = mine;
      } catch (e) { console.error(e); if (!gone) setError("Máy này chưa mở được cảnh 3D. Hãy thử tải lại trang hoặc dùng Safari mới hơn."); }
    })();
    return () => { gone = true; box.removeEventListener("game-lost", lost); document.body.classList.remove("in-game"); game.current = null; mine?.dispose(); };
  }, []);

  const started = percent >= 100;
  useEffect(() => { if (!started) return; const id = setTimeout(() => setHelp(false), 9000); return () => clearTimeout(id); }, [started]);

  const swap = () => { const g = game.current; if (!g || !view) return; setFade(true); setTimeout(() => { g.mode(view.mode === "theo" ? "toancanh" : "theo"); setTimeout(() => setFade(false), 90); }, 170); };
  const top = view?.mode === "toancanh", ready = percent >= 100 && view;

  return (
    <div className={`game${moving ? " moving" : ""}`}>
      <div ref={host} className="g-host" />
      <div ref={labels} className="g-labels" aria-hidden="true" />
      <div className={`g-fade${fade ? " on" : ""}`} />
      {!ready && !error && <div className="g-load"><b lang="zh-CN">京华大学</b><span>Đang mở cổng trường</span><div><i style={{ width: `${percent}%` }} /></div></div>}
      {error && <div className="g-load"><b>Chưa mở được</b><span>{error}</span><button onClick={() => location.reload()}>Tải lại</button></div>}
      {ready && !error && <>
        <Stick onMove={(x, y) => { game.current?.stick(x, y); setMoving(x !== 0 || y !== 0); if (x || y) setHelp(false); }} />
        <div className="g-top">
          <Link href="/" className="g-btn" aria-label="Thoát game"><Icon d={icons.out} /></Link>
          <div className="g-place"><b lang="zh-CN">{view.place.zh}</b><span>{view.place.vi}</span></div>
        </div>
        <div className="g-side">
          <button className="g-btn" aria-label={top ? "Về góc nhìn nhân vật" : "Bản đồ toàn cảnh"} onClick={swap}><Icon d={top ? icons.walk : icons.map} /></button>
          {top && <><button className="g-btn" aria-label="Xoay bản đồ" onClick={() => game.current?.turn()}><Icon d={icons.turn} /></button><button className="g-btn" aria-label="Về chỗ nhân vật" onClick={() => game.current?.center()}><Icon d={icons.center} /></button></>}
          <button className="g-btn" aria-label="Menu" aria-expanded={panel} onClick={() => setPanel(!panel)}><Icon d={panel ? icons.close : icons.menu} /></button>
        </div>
        <div className="g-keys">
          {view.action && <button className="g-act" onClick={() => game.current?.act()}><b lang="zh-CN">{view.action.zh}</b><span>{view.action.vi}</span></button>}
          <button className={`g-key${view.running ? " on" : ""}`} aria-pressed={view.running} onClick={() => game.current?.run()}><b lang="zh-CN">跑</b><span>Chạy</span></button>
          <button className="g-key" onPointerDown={() => game.current?.jump()}><b lang="zh-CN">跳</b><span>Nhảy</span></button>
        </div>
        {help && <div className="g-help">Kéo góc trái để đi. Kéo màn hình để xoay camera, chụm hai ngón để phóng.</div>}
        {view.toast && <div className="g-toast"><b lang="zh-CN">{view.toast.zh}</b><i>{view.toast.pinyin}</i><span>{view.toast.vi}</span></div>}
        {view.card && <div className="g-card" role="dialog" aria-label={view.card.vi}><button aria-label="Đóng" onClick={() => game.current?.closeCard()}><Icon d={icons.close} /></button><b lang="zh-CN">{view.card.zh}</b><i>{view.card.pinyin}</i><strong>{view.card.vi}</strong><span>{view.card.note}</span></div>}
        {panel && <div className="g-panel">
          <p className="g-clock"><b>{view.time}</b> <span lang="zh-CN">{view.period.zh}</span> {view.period.vi}</p>
          <h2><span lang="zh-CN">任务</span> Đọc biển trong trường <em>{view.read.length}/{SIGNS.length}</em></h2>
          <ul>{SIGNS.map((s) => <li key={s.id} className={view.read.includes(s.id) ? "ok" : ""}>{view.read.includes(s.id) ? <><b lang="zh-CN">{s.zh}</b> {s.vi}</> : <>{s.id === "motto" ? "Tảng đá khắc chữ ở sân trường" : s.vi}</>}</li>)}</ul>
          <h2>Hình ảnh</h2>
          <div className="g-levels">{levels.map(([q, name]) => <button key={q} aria-pressed={view.quality === q} onClick={() => game.current?.quality(q)}>{name}</button>)}</div>
          <p className="g-note">Đang chạy {view.fps} khung hình/giây. Máy chậm sẽ tự giảm độ nét.</p>
          <p className="g-note">Bàn phím: WASD đi, Shift chạy, phím cách nhảy, E tương tác, M bản đồ.</p>
          <p className="g-note">Bản chơi thử. Tiến độ chưa được lưu.</p>
        </div>}
      </>}
    </div>
  );
}
