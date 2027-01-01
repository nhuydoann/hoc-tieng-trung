"use client";

// Chấm tròn trên các món đồ, số từ đã học và thẻ từ vựng.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { talks } from "../../data/dialogues";
import { allWords, type Word } from "../../data/vocabData";
import { forGame } from "../input";
import { hush, speak, warmUp } from "./speak";
import { dots, focus, loadLearned, saveLearned } from "./state";
import s from "./words.module.css";

const Dots = memo(function Dots({ learned, onOpen }: { learned: Set<string>; onOpen: (id: string) => void }) {
  return (
    <div className={s.layer}>
      {allWords.map((w) => (
        <button
          key={w.id} data-ui tabIndex={-1} className={s.dot} style={{ display: "none" }} data-done={learned.has(w.id) || undefined} aria-label={`${w.zh}, mở thẻ từ`}
          ref={(el) => { if (!el) { dots.delete(w.id); return; } dots.set(w.id, el); }}
          onClick={() => onOpen(w.id)}
        >
          <i aria-hidden>{learned.has(w.id) ? "✓" : ""}</i>
          <span><b lang="zh-TW">{w.zh}</b> Chạm để học</span>
        </button>
      ))}
    </div>
  );
});

function Card({ word, learned, onToggle, onClose }: { word: Word; learned: boolean; onToggle: () => void; onClose: () => void }) {
  const [playing, setPlaying] = useState<"word" | "ex" | null>(null), [note, setNote] = useState<string | null>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => { close.current?.focus({ preventScroll: true }); return hush; }, []);
  const say = (kind: "word" | "ex") => { setPlaying(kind); setNote(speak(kind === "word" ? word.zh : word.ex.zh, () => setPlaying((p) => (p === kind ? null : p)))); };
  return (
    <section data-ui className={s.card} role="dialog" aria-label={`Thẻ từ ${word.zh}`}>
      <button ref={close} className={s.close} onClick={onClose} aria-label="Đóng thẻ">✕</button>
      <h2 lang="zh-TW">{word.zh}</h2>
      <p className={s.py}>{word.py}</p>
      <p className={s.vi}>{word.vi}</p>
      <button className={s.say} data-playing={playing === "word" || undefined} onClick={() => say("word")}><span lang="zh-TW">聽</span> Nghe từ</button>
      <div className={s.ex}>
        <p className={s.exzh} lang="zh-TW">{word.ex.zh}</p>
        <p className={s.py}>{word.ex.py}</p>
        <p>{word.ex.vi}</p>
        <button className={s.say} data-playing={playing === "ex" || undefined} onClick={() => say("ex")}><span lang="zh-TW">聽</span> Nghe câu</button>
      </div>
      {note && <p className={s.note} role="status">{note}</p>}
      <button className={s.know} aria-pressed={learned} onClick={onToggle}>{learned ? "✓ Đã học" : "Mình đã nhớ từ này"}</button>
    </section>
  );
}

export default function WordLayer({ open, setOpen, near, talking, onTalk }: { open: string | null; setOpen: (id: string | null) => void; near: string | null; talking: boolean; onTalk: (id: string) => void }) {
  const [learned, setLearned] = useState<Set<string>>(loadLearned);
  const word = useMemo(() => allWords.find((w) => w.id === open), [open]);
  const toggle = useCallback((id: string) => setLearned((old) => {
    const next = new Set<string>(old);
    if (!next.delete(id)) next.add(id);
    saveLearned(next);
    return next;
  }), []);
  useEffect(warmUp, []);
  useEffect(() => { focus.open = open; return () => { focus.open = null; }; }, [open]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat || talking || !forGame(e)) return;
      if (e.code === "Escape") setOpen(null);
      if (e.code === "KeyE" && !open && focus.person) { onTalk(focus.person); return; } // E: nói chuyện với người đứng gần
      if (e.code === "KeyE" || e.code === "KeyF") setOpen(open ? null : focus.id); // không có ai thì mở thẻ của món đang sáng. F luôn là mở thẻ
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, setOpen, talking, onTalk]);
  return (
    <>
      <Dots learned={learned} onOpen={setOpen} />
      <div className={s.layer}>
        <button ref={(el) => { if (el) dots.set("@", el); else dots.delete("@"); }} data-ui tabIndex={-1} className={s.person} style={{ display: "none" }} onClick={() => near && onTalk(near)}>
          {near && <span><b lang="zh-TW">{talks[near].name[0]}</b> Chạm để nói chuyện</span>}
        </button>
      </div>
      <div className={s.count} aria-live="polite">Đã học: <b>{learned.size}/{allWords.length}</b> từ</div>
      {word && <Card key={word.id} word={word} learned={learned.has(word.id)} onToggle={() => toggle(word.id)} onClose={() => setOpen(null)} />}
    </>
  );
}
