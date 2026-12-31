"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Zh from "./zh";
import { getSupabase, viError } from "../lib/supabase";
import { audioPath, findTingting, playAudio, speakTingting, speeds, type Speed, type Voice } from "../lib/tts";
import { isPreview } from "../lib/preview";
import type { Lesson, Word } from "../lib/notebook";

type Tab = "text" | "vocab";

export default function LessonView({ id, teacher }: { id: string; teacher: boolean }) {
  const [data, setData] = useState<{ lesson: Lesson | null; words: Word[] } | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("text");

  useEffect(() => {
    if (window.location.search.includes("muc=cihui")) setTab("vocab");
    async function load() {
      const supabase = getSupabase();
      const [lesson, words] = await Promise.all([
        supabase
          .from("lessons")
          .select("id, lesson_no, chapter_no, title_zh, title_pinyin, title_vi, page_from, page_to, objectives_vi, texts, approved_at")
          .eq("id", id)
          .maybeSingle(),
        supabase
          .from("vocab")
          .select("id, kind, text_no, position, hanzi, pinyin, meaning_vi, word_type, book_page")
          .eq("lesson_id", id)
          .order("position"),
      ]);
      const failed = lesson.error || words.error;
      if (failed) return setError(viError(failed.message));
      setData({ lesson: lesson.data as Lesson | null, words: words.data as Word[] });
    }
    load().catch((err: Error) => setError(viError(err.message)));
  }, [id]);

  const back = <Link href="/notebook" className="back">‹ Danh sách bài</Link>;

  if (error) return <>{back}<p className="error" role="alert">{error}</p></>;
  if (!data) return <p>Đang tải…</p>;
  const { lesson, words } = data;
  if (!lesson) return <>{back}<p>Bài này chưa mở cho bạn.</p></>;

  const newWords = words.filter((w) => w.kind === "word");
  const properNames = words.filter((w) => w.kind === "proper");

  return (
    <div className="lesson">
      {back}
      <header className="lesson-head">
        <p className="muted">
          Chương {lesson.chapter_no} · Bài {lesson.lesson_no}
          {lesson.page_from ? ` · sách trang ${lesson.page_from}–${lesson.page_to}` : ""}
          {teacher && !lesson.approved_at && <span className="badge">Bản nháp · học viên chưa thấy</span>}
        </p>
        <h1 lang="zh-CN">{lesson.title_zh}</h1>
        <p className="lesson-pinyin">{lesson.title_pinyin}</p>
        <p>{lesson.title_vi}</p>
      </header>

      <div className="tabs">
        <button className={tab === "text" ? "button" : "button secondary"} aria-pressed={tab === "text"} onClick={() => setTab("text")}>
          <Zh w="text" />
        </button>
        <button className={tab === "vocab" ? "button" : "button secondary"} aria-pressed={tab === "vocab"} onClick={() => setTab("vocab")}>
          <Zh w="vocab" />
        </button>
      </div>

      {tab === "text" ? (
        <>
          {lesson.objectives_vi && <p className="objective"><strong>Mục tiêu:</strong> {lesson.objectives_vi}</p>}
          {lesson.texts.map((text) => (
            <section className="card text-card" key={text.no}>
              <h3>
                <span lang="zh-CN">课文 {text.no}</span>
                <span className="muted">
                  {text.page ? ` · trang ${text.page}` : ""}
                  {text.book_audio ? ` · audio ${text.book_audio} của sách` : ""}
                </span>
              </h3>
              <p className="summary">{text.summary_vi || "Chưa có tóm tắt."}</p>
              <ul className="chips" aria-label="Từ mới trong bài khóa này">
                {words
                  .filter((w) => w.text_no === text.no)
                  .map((w) => (
                    <li key={w.id} lang="zh-CN">{w.hanzi}</li>
                  ))}
              </ul>
            </section>
          ))}
          <p className="muted note">Đọc hội thoại trong sách giấy. Website chưa đăng nguyên văn và chưa có file nghe.</p>
        </>
      ) : (
        <Vocabulary words={newWords} properNames={properNames} />
      )}

      <p className="muted note">语法, 拓展 và 练习 sẽ được làm ở giai đoạn sau.</p>
    </div>
  );
}

const lessonVoices: { id: Voice; label: string }[] = [
  { id: "tingting", label: "Tingting" },
  { id: "nu1", label: "Nữ AI" },
  { id: "nam1", label: "Nam AI" },
];

function Vocabulary({ words, properNames }: { words: Word[]; properNames: Word[] }) {
  const [voice, setVoice] = useState<Voice>("tingting");
  const [speed, setSpeed] = useState<Speed>("thuong");
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      findTingting(); // để trình duyệt nạp sẵn danh sách giọng
      const saved = localStorage.getItem("tts-voice2");
      if (saved === "nu1" || saved === "nam1") setVoice(saved);
      if (localStorage.getItem("tts-speed") === "cham") setSpeed("cham");
    } catch {}
  }, []);

  function remember(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {}
  }

  async function play(text: string) {
    setMessage("");
    if (voice === "tingting") {
      if (speakTingting(text, speed)) return;
      setMessage("Máy này không có giọng Tingting, đang dùng giọng nữ AI.");
    }
    const ok = await playAudio(audioPath(text, voice === "tingting" ? "nu1" : voice, speed));
    if (!ok) setMessage(`Chưa phát được âm thanh cho “${text}”.`);
  }

  if (!words.length && !properNames.length) return <p>Chưa có từ vựng.</p>;
  return (
    <>
      <div className="tts-bar">
        <div role="group" aria-label="Giọng đọc">
          {lessonVoices.map((v) => (
            <button key={v.id} type="button" className="pill" aria-pressed={voice === v.id} onClick={() => { setVoice(v.id); remember("tts-voice2", v.id); }}>
              {v.label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Tốc độ đọc">
          {speeds.map((x) => (
            <button key={x.id} type="button" className="pill" aria-pressed={speed === x.id} onClick={() => { setSpeed(x.id); remember("tts-speed", x.id); }}>
              {x.label}
            </button>
          ))}
        </div>
      </div>
      <p className="muted note">
        Tingting là giọng có sẵn trên thiết bị. Tất cả đều là giọng máy, không phải người bản xứ, không phải audio của sách.
        {isPreview && <> <a href="/notebook/nghe-thu">Trang nghe thử</a></>}
      </p>
      {message && <p className="error" role="alert">{message}</p>}
      <h2 className="group">Từ mới ({words.length})</h2>
      <WordGrid words={words} play={play} />
      {properNames.length > 0 && (
        <>
          <h2 className="group">Tên riêng ({properNames.length})</h2>
          <WordGrid words={properNames} play={play} />
        </>
      )}
    </>
  );
}

function WordGrid({ words, play }: { words: Word[]; play: (text: string) => void }) {
  return (
    <ul className="words">
      {words.map((w) => (
        <li key={w.id} className="word">
          <div className="word-top">
            <span className="hanzi" lang="zh-CN">{w.hanzi}</span>
            <button type="button" className="speak" onClick={() => play(w.hanzi)} aria-label={`Nghe ${w.hanzi} (giọng máy)`}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9v6h4l5 4V5L8 9H4zM16 9a4 4 0 010 6M19 6a8 8 0 010 12" />
              </svg>
            </button>
          </div>
          <p className="pinyin">{w.pinyin}</p>
          <p className="meaning">{w.meaning_vi}</p>
          <p className="meta">
            {w.word_type && <span lang="vi">{w.word_type}</span>}
            {w.book_page && <span>trang {w.book_page}</span>}
          </p>
        </li>
      ))}
    </ul>
  );
}
