"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getSupabase, viError } from "../lib/supabase";
import { audioPath, findTingting, playAudio, speakTingting, type Speed } from "../lib/tts";
import { buttons, reviewError, whenAgain, type Button, type Card, type CardWord, type Reviewed } from "../lib/flashcard";

type Data = { queue: Card[]; reviewed: Reviewed[]; words: Map<string, CardWord> };

export default function Flashcards({ teacher }: { teacher: boolean }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [notice, setNotice] = useState("");
  const reviewId = useRef(""); // giữ nguyên mã khi bấm lại sau lỗi mạng, để không ghi hai lần
  const busy = useRef(false);

  const load = useCallback(async () => {
    try {
      const supabase = getSupabase();
      const [queue, reviewed, words] = await Promise.all([
        supabase.rpc("flashcard_queue", undefined, { get: true }),
        supabase.rpc("flashcard_overview", undefined, { get: true }),
        supabase.from("vocab").select("id, hanzi, pinyin, meaning_vi, word_type, approved_at").eq("kind", "word"),
      ]);
      const failed = queue.error || reviewed.error || words.error;
      if (failed) return setError(viError(failed.message));
      const byId = new Map((words.data as CardWord[]).map((w) => [w.id, w]));
      setError("");
      setData({ queue: (queue.data as Card[]).filter((c) => byId.has(c.vocab_id)), reviewed: reviewed.data as Reviewed[], words: byId });
    } catch (err) {
      setError(viError((err as Error).message));
    }
  }, []);

  useEffect(() => {
    load();
    try {
      findTingting(); // để trình duyệt nạp sẵn danh sách giọng
    } catch {}
  }, [load]);

  const card = data?.queue[0];
  const word = card && data?.words.get(card.vocab_id);

  // Hết thẻ: tự tải lại khi từ gần nhất tới giờ gặp lại, hoặc khi mở lại trang
  const nextDue = data && !card ? data.reviewed.map((r) => r.due_at).sort((a, b) => Date.parse(a) - Date.parse(b))[0] : undefined;
  useEffect(() => {
    if (!nextDue) return;
    const wait = Math.max(5000, Date.parse(nextDue) - Date.now() + 1000);
    const timer = wait < 3600_000 ? setTimeout(load, wait) : undefined;
    const back = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", back);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, [nextDue, data, load]);

  async function review(button: Button) {
    if (!card || !word || busy.current) return;
    busy.current = true;
    setSaving(true);
    setSaveError("");
    reviewId.current ||= crypto.randomUUID();
    try {
      const { data: due, error } = await getSupabase().rpc("review_word", { p_id: reviewId.current, p_vocab: card.vocab_id, p_button: button });
      if (error) {
        setSaveError(reviewError(error.message));
        if (error.message.includes("Chua den han") || error.message.includes("Khong duoc hoc")) {
          reviewId.current = "";
          setOpen(false);
          await load();
        }
        return;
      }
      reviewId.current = "";
      setNotice(`${word.hanzi}: gặp lại ${whenAgain(due as string)}`);
      setOpen(false);
      if (data!.queue.length <= 1) await load();
      else
        setData({
          ...data!,
          queue: data!.queue.slice(1),
          reviewed: [...data!.reviewed.filter((r) => r.vocab_id !== card.vocab_id), { vocab_id: card.vocab_id, last_button: button, due_at: due as string }],
        });
    } catch {
      setSaveError(reviewError(""));
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  async function play(text: string) {
    let speed: Speed = "thuong";
    let voice: "nu1" | "nam1" | null = null;
    try {
      if (localStorage.getItem("tts-speed") === "cham") speed = "cham";
      const saved = localStorage.getItem("tts-voice2");
      if (saved === "nu1" || saved === "nam1") voice = saved;
    } catch {}
    if (!voice && speakTingting(text, speed)) return;
    if (!(await playAudio(audioPath(text, voice ?? "nu1", speed)))) setNotice(`Chưa có âm thanh cho “${text}”.`);
  }

  if (error) return <><p className="error" role="alert">{error}</p><button className="button secondary" onClick={load}>Tải lại</button></>;
  if (!data) return <p>Đang tải…</p>;

  return (
    <div className="flashcards">
      {card && word ? (
        <>
          <p className="muted note">Còn {data.queue.length} thẻ lúc này</p>
          <section className="flashcard" aria-label="Thẻ từ">
            <p className="flashcard-tags">
              <span className="badge">{{ new: "Lần đầu gặp", due: "Ôn lại", edited: "Đã chỉnh sửa" }[card.reason]}</span>
              {teacher && !word.approved_at && <span className="badge">Bản nháp · học viên chưa thấy</span>}
            </p>
            <p className="flashcard-hanzi" lang="zh-CN">{word.hanzi}</p>
            <button type="button" className="speak" onClick={() => play(word.hanzi)} aria-label={`Nghe ${word.hanzi} (giọng máy)`}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9v6h4l5 4V5L8 9H4zM16 9a4 4 0 010 6M19 6a8 8 0 010 12" />
              </svg>
            </button>
            <div className="flashcard-back" aria-live="polite">
              {open && (
                <>
                  <p className="pinyin">{word.pinyin}</p>
                  <p className="meaning">{word.meaning_vi}</p>
                  {word.word_type && <p className="muted note">{word.word_type}</p>}
                </>
              )}
            </div>
          </section>
          {open ? (
            <div className="flashcard-buttons" role="group" aria-label="Bạn nhớ từ này đến đâu?">
              {buttons.map((b) => (
                <button key={b.id} type="button" className={`button review-${b.id}`} disabled={saving} onClick={() => review(b.id)}>{b.label}</button>
              ))}
            </div>
          ) : (
            <button type="button" className="button" onClick={() => setOpen(true)}>Xem nghĩa</button>
          )}
        </>
      ) : (
        <section className="card">
          <h3>{data.words.size ? "Hết thẻ lúc này" : "Chưa có từ nào để ôn"}</h3>
          <p>
            {!data.words.size
              ? "Từ vựng sẽ hiện ở đây khi giáo viên duyệt bài và mở chương cho bạn."
              : nextDue
                ? `Từ tiếp theo quay lại ${whenAgain(nextDue)}.`
                : "Từ mới sẽ hiện ở đây khi có bài tiếp theo."}
          </p>
          <Link className="button secondary" href="/notebook">Về Notebook</Link>
        </section>
      )}
      {saveError && <p className="error" role="alert">{saveError}</p>}
      <p className="muted note" role="status">{notice}</p>
      <Groups data={data} />
    </div>
  );
}

// Các từ đã ôn, xếp theo nút bấm gần nhất
function Groups({ data }: { data: Data }) {
  if (!data.reviewed.length) return null;
  return (
    <section>
      <h2 className="group">Từ đã ôn ({data.reviewed.length})</h2>
      {buttons.map((b) => {
        const list = data.reviewed.filter((r) => r.last_button === b.id && data.words.has(r.vocab_id));
        return (
          <details key={b.id} className="flashcard-group">
            <summary>{b.label} <span className={`badge review-${b.id}`}>{list.length}</span></summary>
            <ul className="rows">
              {list.map((r) => (
                <li key={r.vocab_id}>
                  <span lang="zh-CN">{data.words.get(r.vocab_id)!.hanzi}</span>
                  <span className="muted">gặp lại {whenAgain(r.due_at)}</span>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </section>
  );
}
