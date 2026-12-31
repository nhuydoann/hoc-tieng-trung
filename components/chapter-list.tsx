"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase, viError } from "../lib/supabase";
import { course, type LessonSummary } from "../lib/notebook";

type Data = { lessons: LessonSummary[]; unlocks: { chapter_no: number }[] };

export default function ChapterList({ teacher }: { teacher: boolean }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const supabase = getSupabase();
      const [lessons, unlocks] = await Promise.all([
        supabase
          .from("lessons")
          .select("id, lesson_no, chapter_no, title_zh, title_pinyin, title_vi, approved_at")
          .eq("level", course.level)
          .order("lesson_no"),
        supabase.from("chapter_unlocks").select("chapter_no").eq("level", course.level).is("locked_at", null),
      ]);
      const failed = lessons.error || unlocks.error;
      if (failed) return setError(viError(failed.message));
      setData({ lessons: lessons.data as LessonSummary[], unlocks: unlocks.data as Data["unlocks"] });
    }
    load().catch((err: Error) => setError(viError(err.message)));
  }, []);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!data) return <p>Đang tải…</p>;

  const chapters = Array.from({ length: Math.ceil(course.lessons / course.perChapter) }, (_, i) => i + 1);

  return (
    <div className="chapters">
      {chapters.map((chapter) => {
        // Với giáo viên: số học viên đang được mở. Với học viên: chương của mình đã mở hay chưa.
        const open = data.unlocks.filter((u) => u.chapter_no === chapter).length;
        const first = (chapter - 1) * course.perChapter + 1;
        const numbers = Array.from({ length: course.perChapter }, (_, i) => first + i);
        const state = teacher ? (open ? `Đã mở cho ${open} học viên` : "Chưa mở cho học viên") : open ? "Đã mở" : "Chưa mở";

        return (
          <section className={!teacher && !open ? "chapter locked" : "chapter"} key={chapter}>
            <header>
              <h2>Chương {chapter}</h2>
              <span className={open ? "badge open" : "badge"}>{state}</span>
            </header>
            {(teacher || open > 0) && (
              <ul>
                {numbers.map((number) => {
                  const lesson = data.lessons.find((l) => l.lesson_no === number);
                  return (
                    <li key={number}>
                      {lesson ? (
                        <Link href={`/notebook/bai/${lesson.id}`} className="lesson-link">
                          <span className="lesson-no">{number}</span>
                          <span className="lesson-name">
                            <strong lang="zh-CN">{lesson.title_zh}</strong>
                            <span className="muted">{lesson.title_vi}</span>
                          </span>
                          {teacher && <span className="badge">{lesson.approved_at ? "Đã duyệt" : "Bản nháp"}</span>}
                        </Link>
                      ) : (
                        <span className="lesson-link empty">
                          <span className="lesson-no">{number}</span>
                          <span className="muted">Bài {number} · chưa có nội dung</span>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
