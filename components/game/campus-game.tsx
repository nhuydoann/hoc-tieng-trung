"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Game, Quality, TalkView, View } from "../../lib/game/engine";
import { lookOf } from "../../lib/character";
import { useCharacter } from "../../lib/use-character";
import { LEARN } from "../../lib/game/campus";
import "./campus-game.css";

const icons = {
  out: "M15 5l-7 7 7 7", map: "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14", walk: "M12 5a2 2 0 100-4 2 2 0 000 4zM9 22l2-7-2-3 1-6 4 1 3 4M11 15l4 7",
  menu: "M4 7h16M4 12h16M4 17h16", turn: "M20 12a8 8 0 11-2.5-5.8M20 3v4h-4", center: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v4M12 18v4M2 12h4M18 12h4", close: "M6 6l12 12M18 6L6 18", full: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
};
const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
const levels: [Quality, string][] = [["nhe", "Nhẹ"], ["vua", "Vừa"], ["dep", "Đẹp"]];

const shortcuts = [["W A S D", "Đi"], ["Shift", "Giữ để chạy"], ["Phím cách", "Nhảy"], ["E", "Tương tác, nói chuyện"], ["1 2 3", "Chọn câu đáp"], ["Q / R", "Xoay camera"], ["+ / −", "Phóng to, thu nhỏ"], ["M", "Bản đồ"], ["F", "Toàn màn hình"], ["Esc", "Đóng bảng"]];
// Điện thoại bắt đầu ở mức nhẹ, máy tính ở mức đẹp; máy chậm thì game tự hạ độ nét
const startLevel = (): Quality => (Math.min(screen.width, screen.height) < 600 ? "nhe" : matchMedia("(pointer: coarse)").matches ? "vua" : "dep");

// Nút hành động nhận ngay khi ngón tay đặt xuống. Sự kiện click của Safari không bắn cho ngón thứ hai khi ngón cái kia đang giữ cần đi.
const press = (run: () => void) => ({
  onPointerDown: (e: React.PointerEvent) => { if (e.button === 0) { e.preventDefault(); run(); } },
  onClick: (e: React.MouseEvent) => { if (e.detail === 0) run(); }, // bàn phím và trình đọc màn hình
});

// Cần điều khiển: chạm vào đâu ở góc trái dưới thì cần hiện ở đó
function Stick({ turned, onMove, onTap }: { turned: boolean; onMove: (x: number, y: number) => void; onTap: (x: number, y: number) => void }) {
  const area = useRef<HTMLDivElement>(null), base = useRef<HTMLDivElement>(null), knob = useRef<HTMLDivElement>(null);
  const hold = useRef<{ id: number; x: number; y: number; far: boolean } | null>(null);
  const move = (e: React.PointerEvent) => {
    const h = hold.current; if (!h || h.id !== e.pointerId) return;
    const sx = e.clientX - h.x, sy = e.clientY - h.y, dx = turned ? sy : sx, dy = turned ? -sx : sy, d = Math.hypot(dx, dy) || 1, r = base.current!.offsetWidth * 0.42, k = Math.min(1, r / d);
    knob.current!.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    if (d > 10) h.far = true;
    const f = !h.far ? 0 : Math.min(1, d / r); onMove((dx / d) * f, (-dy / d) * f);
  };
  const end = (e: React.PointerEvent) => {
    const h = hold.current; if (h?.id !== e.pointerId) return;
    if (e.type === "pointerup" && !h.far) onTap(e.clientX, e.clientY); // chạm nhẹ trong vùng cần đi vẫn chọn được vật thể
    hold.current = null; base.current!.removeAttribute("style"); knob.current!.style.transform = ""; base.current!.classList.remove("on"); onMove(0, 0);
  };
  return (
    <div ref={area} className="g-stick" onPointerDown={(e) => {
      if (hold.current) return;
      e.currentTarget.setPointerCapture(e.pointerId); hold.current = { id: e.pointerId, x: e.clientX, y: e.clientY, far: false };
      const r = area.current!.getBoundingClientRect(); Object.assign(base.current!.style, { left: `${turned ? e.clientY - r.top : e.clientX - r.left}px`, top: `${turned ? r.right - e.clientX : e.clientY - r.top}px`, bottom: "auto" }); base.current!.classList.add("on");
    }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      <div ref={base} className="g-base"><div ref={knob} className="g-knob" /></div>
    </div>
  );
}

// Khung hội thoại: câu của NPC, các câu mình có thể đáp, giải thích ngắn. Không tự đóng; người chơi bấm mới sang câu mới hoặc kết thúc.
function Talk({ talk, touch, onAnswer, onLeave }: { talk: TalkView; touch: boolean; onAnswer: (i: number) => void; onLeave: () => void }) {
  const [pinyin, setPinyin] = useState(true), [meaning, setMeaning] = useState(true);
  return (
    <section className={`g-talk${pinyin ? "" : " no-py"}${meaning ? "" : " no-vi"}`} role="dialog" aria-label={`Nói chuyện với ${talk.vi}`}>
      <header><b lang="zh-CN">{talk.zh}</b><span>{talk.vi} · {talk.bond}</span>
        <button aria-pressed={pinyin} onClick={() => setPinyin(!pinyin)}>Pinyin</button><button aria-pressed={meaning} onClick={() => setMeaning(!meaning)}>Nghĩa</button>
        {!talk.end && <button className="g-bye" onClick={onLeave}>Kết thúc</button>}</header>
      <div className="g-say" key={talk.text[0]}>
        {talk.said && <p className="g-said"><span>Bạn:</span> <b lang="zh-CN">{talk.said[0]}</b> <i>{talk.said[1]}</i></p>}
        {talk.note && <p className={talk.odd ? "g-fix" : "g-fix good"}>{talk.note}</p>}
        <p className="g-line"><b lang="zh-CN">{talk.text[0]}</b><i>{talk.text[1]}</i><span>{talk.text[2]}</span></p>
      </div>
      <div className="g-picks">
        {talk.choices.map((c, i) => <button key={c[0]} onClick={() => onAnswer(i)}>{!touch && <kbd>{i + 1}</kbd>}<b lang="zh-CN">{c[0]}</b><i>{c[1]}</i><span>{c[2]}</span></button>)}
        {talk.end && <button className="g-done" onClick={onLeave}>{!touch && <kbd>E</kbd>}<b lang="zh-CN">再见！</b><i>Zàijiàn!</i><span>Tạm biệt</span></button>}
      </div>
      {talk.ext.length > 0 && <footer><em>Từ mở rộng</em>{talk.ext.map((w) => <span key={w[0]}><b lang="zh-CN">{w[0]}</b> {w[1]} {w[2]}</span>)}</footer>}
    </section>
  );
}

export default function CampusGame() {
  const host = useRef<HTMLDivElement>(null), labels = useRef<HTMLDivElement>(null), game = useRef<Game | null>(null);
  const [view, setView] = useState<View | null>(null), [percent, setPercent] = useState(0), [error, setError] = useState(""), [panel, setPanel] = useState(false), [fade, setFade] = useState(false), [help, setHelp] = useState(true), [moving, setMoving] = useState(false), [sure, setSure] = useState(false);
  const [touch, setTouch] = useState(true), [canFull, setCanFull] = useState(false);
  const [phone, setPhone] = useState(false), [turned, setTurned] = useState(false);
  const frame = useRef<HTMLDivElement>(null);

  // Laptop màn hình cảm ứng có cả hai: người chơi dùng gì thì hiện nút cho cái đó
  // cùng dữ liệu nhân vật với trang chủ và Account
  const { character } = useCharacter(), worn = useRef(character); worn.current = character;
  useEffect(() => { game.current?.dress(lookOf(character)); }, [character]);
  useEffect(() => {
    setTouch(matchMedia("(pointer: coarse)").matches); setCanFull(!!document.fullscreenEnabled);
    const point = (e: PointerEvent) => setTouch(e.pointerType !== "mouse");
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) { setTouch(false); setHelp(false); setMoving(e.type === "keydown"); }
      if (e.type === "keydown" && k === "escape") setPanel(false);
      if (e.type === "keydown" && k === "f" && !e.repeat) full();
    };
    // Điện thoại luôn chơi ngang. iPhone không cho web khóa hướng màn hình, nên khi máy đang dọc thì tự xoay cả khung game
    const upright = matchMedia("(orientation: portrait)"), small = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600;
    const flip = () => { setPhone(small); setTurned(small && upright.matches); };
    flip(); upright.addEventListener("change", flip);
    window.addEventListener("pointerdown", point, true); window.addEventListener("keydown", key); window.addEventListener("keyup", key);
    return () => { upright.removeEventListener("change", flip); window.removeEventListener("pointerdown", point, true); window.removeEventListener("keydown", key); window.removeEventListener("keyup", key); };
  }, []);

  useEffect(() => {
    let gone = false, mine: Game | null = null; const box = host.current!;
    const lost = () => setError("Trình duyệt vừa thu lại bộ nhớ đồ họa. Hãy tải lại trang để chơi tiếp.");
    box.addEventListener("game-lost", lost); document.body.classList.add("in-game");
    (async () => {
      try {
        const { createGame } = await import("../../lib/game/engine");
        if (gone) return;
        mine = await createGame(box, labels.current!, (v) => !gone && setView(v), startLevel(), lookOf(worn.current), (p) => !gone && setPercent(p));
        if (gone) return mine.dispose();
        mine.dress(lookOf(worn.current)); game.current = mine; if (location.hash === "#thu") (window as unknown as { game: Game }).game = mine;
      } catch (e) { console.error(e); if (!gone) setError("Máy này chưa mở được cảnh 3D. Hãy thử tải lại trang hoặc cập nhật trình duyệt. Trên máy tính, hãy bật tăng tốc phần cứng trong cài đặt trình duyệt."); }
    })();
    return () => { gone = true; box.removeEventListener("game-lost", lost); document.body.classList.remove("in-game"); game.current = null; mine?.dispose(); };
  }, []);

  function full() {
    if (!document.fullscreenEnabled) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else frame.current?.requestFullscreen().then(() => { if (phone) return (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.("landscape"); }).catch(() => {});
  }

  const started = percent >= 100;
  useEffect(() => { if (!started) return; const id = setTimeout(() => setHelp(false), 9000); return () => clearTimeout(id); }, [started]);

  const swap = () => { const g = game.current; if (!g || !view) return; setFade(true); setTimeout(() => { g.mode(view.mode === "theo" ? "toancanh" : "theo"); setTimeout(() => setFade(false), 90); }, 170); };
  const top = view?.mode === "toancanh", ready = percent >= 100 && view;

  return (
    <div ref={frame} className={`game${moving ? " moving" : ""}${touch ? "" : " desk"}${phone ? " phone" : ""}${turned ? " turned" : ""}${view?.talk ? " talking" : ""}${view?.busy ? " waking" : ""}`}>
      <div ref={host} className="g-host" />
      <div ref={labels} className="g-labels" aria-hidden="true" />
      <div className={`g-fade${fade || view?.veil ? " on" : ""}`} />
      {!ready && !error && <div className="g-load"><b lang="zh-CN">京华大学</b><span>{turned ? "Xoay ngang điện thoại để chơi" : "Đang chuẩn bị trường học"}</span><div><i style={{ width: `${percent}%` }} /></div></div>}
      {error && <div className="g-load"><b>Chưa mở được</b><span>{error}</span><button onClick={() => location.reload()}>Tải lại</button></div>}
      {ready && !error && <>
        {view.talk && <Talk talk={view.talk} touch={touch} onAnswer={(i) => game.current?.answer(i)} onLeave={() => game.current?.leave()} />}
        {view.busy && <button className="g-skip" onClick={() => game.current?.skipWake()}>Bỏ qua</button>}
        {touch && !view.talk && <Stick turned={turned} onTap={(x, y) => game.current?.tap(x, y)} onMove={(x, y) => { game.current?.stick(x, y); setMoving(x !== 0 || y !== 0); if (x || y) setHelp(false); }} />}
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
          {touch && <><button className={`g-key g-run${view.running ? " on" : ""}`} aria-pressed={view.running} {...press(() => game.current?.run())}><b lang="zh-CN">跑</b><span>Chạy</span></button>
          <button className="g-key g-jump" {...press(() => game.current?.jump())}><b lang="zh-CN">跳</b><span>Nhảy</span></button></>}
          {view.action && <button className="g-act" {...press(() => game.current?.act())}><b lang="zh-CN">{view.action.zh}</b><span>{view.action.vi}</span>{!touch && <kbd>E</kbd>}</button>}
        </div>
        {help && !view.talk && !view.busy && <div className="g-help">{turned ? "Xoay ngang điện thoại. Kéo góc trái để đi, chạm 文 để đọc." : touch ? "Kéo góc trái để đi, kéo màn hình để nhìn quanh. Chạm 文 để tìm và đọc chữ Hán." : "WASD hoặc phím mũi tên để đi, Shift để chạy, phím cách để nhảy. Kéo chuột để xoay camera, cuộn để phóng. Bấm 文 để tìm và đọc chữ Hán."}</div>}
        {view.toast && <div className="g-toast"><b lang="zh-CN">{view.toast.zh}</b><i>{view.toast.pinyin}</i><span>{view.toast.vi}</span></div>}
        {view.card && <div className="g-card" role="dialog" aria-label={view.card.vi}><button aria-label="Đóng" onClick={() => game.current?.closeCard()}><Icon d={icons.close} /></button><b lang="zh-CN">{view.card.zh}</b><i>{view.card.pinyin}</i><strong>{view.card.vi}</strong><span>{view.card.note}</span>{view.card.rows && <dl>{view.card.rows.map(([zh, py, vi]) => <div key={zh}><dt lang="zh-CN">{zh}</dt><dd><i>{py}</i> {vi}</dd></div>)}</dl>}</div>}
        {panel && <div className="g-panel">
          <p className="g-clock">Ngày {view.day} · <b>{view.time}</b> <span lang="zh-CN">{view.period.zh}</span> {view.period.vi}</p>
          <h2><span lang="zh-CN">文</span> Chữ Hán trong trường <em>{view.read.length}/{LEARN.length}</em></h2>
          <ul className="g-finds">{LEARN.map((s) => { const done = view.read.includes(s.id), on = view.guide === s.id; return <li key={s.id} className={done ? "ok" : ""}><button aria-pressed={on} onClick={() => { game.current?.guide(on ? null : s.id); if (!on) setPanel(false); }}><span>{done && <b lang="zh-CN">{s.zh} </b>}{s.name}</span><em>{on ? "Thôi" : "Chỉ đường"}</em></button></li>; })}</ul>
          <h2><span lang="zh-CN">聊</span> Bạn bè và thầy cô</h2>
          <ul className="g-finds g-who">{view.friends.map((f) => { const on = view.guide === f.id; return <li key={f.id}><button aria-pressed={on} onClick={() => { game.current?.guide(on ? null : f.id); if (!on) setPanel(false); }}><span><b lang="zh-CN">{f.zh}</b> {f.vi}<small>{f.doing} · {f.bond}</small></span><em>{on ? "Thôi" : "Chỉ đường"}</em></button></li>; })}</ul>
          <h2>Ngày của bạn</h2>
          <div className="g-levels"><button onClick={() => { setPanel(false); game.current?.goRoom(); }}>Về phòng mình</button><button onClick={() => { setPanel(false); game.current?.newDay(); }}>Sang ngày mới</button></div>
          <h2>Hình ảnh</h2>
          <div className="g-levels">{levels.map(([q, name]) => <button key={q} aria-pressed={view.quality === q} onClick={() => game.current?.quality(q)}>{name}</button>)}</div>
          <p className="g-note">Đang chạy {view.fps} khung hình/giây. Máy chậm sẽ tự giảm độ nét.</p>
          {canFull && <button className="g-full" onClick={full}><Icon d={icons.full} />Toàn màn hình</button>}
          {!touch && <><h2>Phím bấm</h2><dl className="g-map">{shortcuts.map(([k, what]) => <div key={k}><dt>{k}</dt><dd>{what}</dd></div>)}</dl></>}
          <h2>Nhân vật</h2>
          <p className="g-note">Đổi tóc và trang phục ở <Link href="/tai-khoan">Account</Link>. Model gốc: <a href="https://sketchfab.com/3d-models/chibi-base-meshblender-26dc2e543fbd486cad313637eac07159" target="_blank" rel="noreferrer">Chibi Base Mesh</a> của Eswaran, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>, đã chỉnh sửa.</p>
          <h2>Tiến trình</h2>
          <p className="g-note">Game tự lưu vị trí, ngày giờ và quan hệ trên máy này. Lần sau mở lại, bạn chơi tiếp từ chỗ cũ.</p>
          <button className="g-full" onClick={() => { if (!sure) { setSure(true); setTimeout(() => setSure(false), 4000); return; } game.current?.reset(); location.reload(); }}>{sure ? "Bấm lần nữa để xóa và chơi lại" : "Chơi lại từ đầu"}</button>
        </div>}
      </>}
    </div>
  );
}
