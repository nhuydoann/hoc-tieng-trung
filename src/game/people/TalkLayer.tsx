"use client";

// Khung hội thoại: người đó nói gì, bạn chọn câu trả lời.
import { useEffect, useRef, useState } from "react";
import { talks, type Line } from "../../data/dialogues";
import { forGame } from "../input";
import { hush, speak } from "../words/speak";
import { talk } from "./state";
import s from "./talk.module.css";

export default function TalkLayer({ id, onClose }: { id: string; onClose: () => void }) {
  const { name, steps } = talks[id];
  const [at, setAt] = useState("hi"), [mine, setMine] = useState<Line | null>(null), [note, setNote] = useState<string | null>(null), [playing, setPlaying] = useState<string | null>(null);
  const panel = useRef<HTMLElement>(null);
  const step = steps[at];

  useEffect(() => { talk.id = id; talk.since = performance.now(); return () => { talk.id = null; hush(); }; }, [id]);
  useEffect(() => { talk.line = performance.now(); panel.current?.scrollTo({ top: 0 }); panel.current?.focus({ preventScroll: true }); }, [at]);

  const say = (zh: string, them = false) => { setPlaying(zh); if (them) talk.line = performance.now(); setNote(speak(zh, () => setPlaying((p) => (p === zh ? null : p)))); };
  const answer = (i: number) => { const a = step.ask?.[i]; if (!a) return; hush(); setPlaying(null); setMine([a[0], a[1], a[2]]); setAt(a[3]); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.repeat || !forGame(e)) return; if (e.code === "Escape") onClose(); const n = /^(?:Digit|Numpad)([1-3])$/.exec(e.code); if (n) answer(Number(n[1]) - 1); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const hear = (zh: string, them = false) => <button className={s.hear} data-playing={playing === zh || undefined} onClick={() => say(zh, them)} aria-label={`Nghe: ${zh}`} lang="zh-TW">聽</button>;
  return (
    <section ref={panel} data-ui tabIndex={-1} className={s.panel} role="dialog" aria-label={`Nói chuyện với ${name[2]}`}>
      <header className={s.head}><b lang="zh-TW">{name[0]}</b><span>{name[1]} · {name[2]}</span><button className={s.close} onClick={onClose} aria-label="Đóng hội thoại">✕</button></header>
      {mine && <p className={s.mine}><span>Bạn vừa nói:</span> <b lang="zh-TW">{mine[0]}</b></p>}
      <div className={s.them} aria-live="polite">
        <div><p className={s.zh} lang="zh-TW">{step.say[0]}</p><p className={s.py}>{step.say[1]}</p><p>{step.say[2]}</p></div>
        {hear(step.say[0], true)}
      </div>
      {note && <p className={s.note} role="status">{note}</p>}
      {step.ask ? (
        <ul className={s.asks}>
          {step.ask.map((a, i) => (
            <li key={a[0]}>
              <button className={s.ask} onClick={() => answer(i)}><b lang="zh-TW">{a[0]}</b><span className={s.py}>{a[1]}</span><span>{a[2]}</span></button>
              {hear(a[0])}
            </li>
          ))}
        </ul>
      ) : (
        <div className={s.end}><button className={s.again} onClick={() => { setMine(null); setAt("hi"); }}>Nói lại từ đầu</button><button className={s.bye} onClick={onClose}><span lang="zh-TW">再見</span> Tạm biệt</button></div>
      )}
    </section>
  );
}
