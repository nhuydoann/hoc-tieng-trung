"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { getSupabase, viError } from "../lib/supabase";
import { byPlace, formatDate, place, type Assignment, type Status } from "../lib/homework";

type Student = { id: string; full_name: string };
type Submission = {
  student_id: string;
  status: Status;
  answer: string;
  submitted_at: string | null;
  score: number | null;
  feedback: string;
  profiles: { full_name: string } | null;
};
type Item = Assignment & { assignment_students: Submission[] };

// Đổi giờ lưu trong database sang giờ máy để điền vào ô chọn ngày
function toInput(value: string | null) {
  if (!value) return "";
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function TeacherHomework() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    const supabase = getSupabase();
    const [a, s] = await Promise.all([
      supabase
        .from("assignments")
        .select("id, title, instructions, chapter, lesson, due_at, assignment_students(student_id, status, answer, submitted_at, score, feedback, profiles(full_name))"),
      supabase.from("profiles").select("id, full_name").eq("role", "student").eq("status", "approved").order("full_name"),
    ]);
    const failed = a.error || s.error;
    if (failed) return setError(viError(failed.message));
    setError("");
    setItems((a.data as unknown as Item[]).sort(byPlace));
    setStudents(s.data as Student[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!items) return <p>Đang tải…</p>;

  return (
    <div className="cards">
      {creating ? (
        <AssignmentForm
          students={students}
          onCancel={() => setCreating(false)}
          onSaved={async () => {
            setCreating(false);
            await load();
          }}
        />
      ) : (
        <button className="button" onClick={() => setCreating(true)}>+ Giao bài mới</button>
      )}
      {items.length === 0 && <p>Chưa giao bài nào.</p>}
      {items.map((item) => (
        <TeacherItem key={item.id} item={item} onChanged={load} />
      ))}
    </div>
  );
}

function AssignmentForm({ item, students = [], onSaved, onCancel }: { item?: Assignment; students?: Student[]; onSaved: () => Promise<void>; onCancel: () => void }) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [instructions, setInstructions] = useState(item?.instructions ?? "");
  const [chapter, setChapter] = useState(item?.chapter?.toString() ?? "");
  const [lesson, setLesson] = useState(item?.lesson?.toString() ?? "");
  const [due, setDue] = useState(toInput(item?.due_at ?? null));
  const [chosen, setChosen] = useState<string[]>(students.map((s) => s.id));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!title.trim()) return setError("Bạn chưa nhập tên bài.");
    if (!item && chosen.length === 0) return setError("Hãy chọn ít nhất một học viên.");
    setBusy(true);
    const values = {
      title: title.trim(),
      instructions,
      chapter: chapter ? Number(chapter) : null,
      lesson: lesson ? Number(lesson) : null,
      due_at: due ? new Date(due).toISOString() : null,
    };
    const { error } = item
      ? await getSupabase().from("assignments").update(values).eq("id", item.id)
      : await getSupabase().rpc("create_assignment", {
          p_title: values.title,
          p_instructions: values.instructions,
          p_chapter: values.chapter,
          p_lesson: values.lesson,
          p_due: values.due_at,
          p_students: chosen,
        });
    if (error) {
      setError(viError(error.message));
      setBusy(false);
    } else await onSaved();
  }

  return (
    <form className="card stack" onSubmit={submit}>
      <h3>{item ? "Sửa bài" : "Giao bài mới"}</h3>
      <label>Tên bài<input value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} required /></label>
      <label>Đề bài<textarea rows={4} value={instructions} onChange={(e) => setInstructions(e.target.value)} /></label>
      <label>Chương<input type="number" min={1} value={chapter} onChange={(e) => setChapter(e.target.value)} /></label>
      <label>Bài<input type="number" min={1} value={lesson} onChange={(e) => setLesson(e.target.value)} /></label>
      <label>Hạn nộp<input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} /></label>
      {!item && (
        <fieldset>
          <legend>Giao cho</legend>
          {students.length === 0 && (
            <p>Chưa có học viên đã duyệt. <Link href="/duyet-hoc-vien">Duyệt học viên</Link></p>
          )}
          {students.map((s) => (
            <label key={s.id} className="check">
              <input
                type="checkbox"
                checked={chosen.includes(s.id)}
                onChange={(e) => setChosen(e.target.checked ? [...chosen, s.id] : chosen.filter((id) => id !== s.id))}
              />
              {s.full_name || "(chưa có tên)"}
            </label>
          ))}
        </fieldset>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button" disabled={busy}>{busy ? "Đang lưu…" : item ? "Lưu" : "Giao bài"}</button>
      <button type="button" className="button secondary" onClick={onCancel}>Hủy</button>
    </form>
  );
}

function TeacherItem({ item, onChanged }: { item: Item; onChanged: () => Promise<void> }) {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const [error, setError] = useState("");
  const waiting = item.assignment_students.filter((s) => s.status === "submitted").length;

  async function remove() {
    const { error } = await getSupabase().from("assignments").delete().eq("id", item.id);
    if (error) setError(viError(error.message));
    else await onChanged();
  }

  if (mode === "edit")
    return (
      <AssignmentForm
        item={item}
        onCancel={() => setMode("view")}
        onSaved={async () => {
          setMode("view");
          await onChanged();
        }}
      />
    );

  return (
    <article className="card stack">
      <p className="muted">{place(item)}</p>
      <h3>{item.title}</h3>
      {item.due_at && <p className="muted">Hạn nộp: {formatDate(item.due_at)}</p>}
      {item.instructions && <p className="text">{item.instructions}</p>}
      <details>
        <summary>
          {item.assignment_students.length} học viên {waiting > 0 && <span className="badge">{waiting} bài chờ chấm</span>}
        </summary>
        {item.assignment_students.map((s) => (
          <Grade key={s.student_id} assignmentId={item.id} submission={s} onDone={onChanged} />
        ))}
      </details>
      {error && <p className="error" role="alert">{error}</p>}
      {mode === "delete" ? (
        <>
          <p className="error">Xóa bài này sẽ mất cả bài nộp và điểm.</p>
          <button className="button" onClick={remove}>Xóa hẳn</button>
          <button className="button secondary" onClick={() => setMode("view")}>Giữ lại</button>
        </>
      ) : (
        <div className="tabs">
          <button className="button secondary" onClick={() => setMode("edit")}>Sửa</button>
          <button className="button secondary" onClick={() => setMode("delete")}>Xóa</button>
        </div>
      )}
    </article>
  );
}

function Grade({ assignmentId, submission: s, onDone }: { assignmentId: string; submission: Submission; onDone: () => Promise<void> }) {
  const [score, setScore] = useState(s.score?.toString() ?? "");
  const [feedback, setFeedback] = useState(s.feedback);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function save() {
    setError("");
    setMessage("");
    const value = Number(score.replace(",", "."));
    if (!score.trim() || Number.isNaN(value) || value < 0 || value > 10) return setError("Điểm phải từ 0 đến 10.");
    const { error } = await getSupabase().rpc("grade_assignment", {
      p_assignment: assignmentId,
      p_student: s.student_id,
      p_score: value,
      p_feedback: feedback,
    });
    if (error) setError(viError(error.message));
    else {
      setMessage("Đã lưu điểm.");
      await onDone();
    }
  }

  return (
    <div className="submission stack">
      <strong>{s.profiles?.full_name || "(chưa có tên)"}</strong>
      {s.status === "assigned" ? (
        <p className="muted">Chưa nộp</p>
      ) : (
        <>
          <p className="muted">{s.status === "graded" ? "Đã chấm" : "Chờ chấm"}{s.submitted_at && ` · nộp ${formatDate(s.submitted_at)}`}</p>
          <p className="text">{s.answer}</p>
          <label>Điểm (0–10)<input inputMode="decimal" value={score} onChange={(e) => setScore(e.target.value)} /></label>
          <label>Nhận xét<textarea rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          {message && <p role="status">{message}</p>}
          <button className="button" onClick={save}>Lưu điểm</button>
        </>
      )}
    </div>
  );
}
