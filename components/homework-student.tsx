"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase, viError } from "../lib/supabase";
import { byPlace, formatDate, notifyHomeworkChanged, place, type Assignment, type Status } from "../lib/homework";

type Row = {
  assignment_id: string;
  status: Status;
  answer: string;
  submitted_at: string | null;
  score: number | null;
  feedback: string;
  assignments: Assignment;
};

export default function StudentHomework() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const supabase = getSupabase();
    const { data: auth } = await supabase.auth.getSession();
    if (!auth.session) return;
    const { data, error } = await supabase
      .from("assignment_students")
      .select("assignment_id, status, answer, submitted_at, score, feedback, assignments(id, title, instructions, chapter, lesson, due_at)")
      .eq("student_id", auth.session.user.id);
    if (error) setError(viError(error.message));
    else {
      setError("");
      setRows((data as unknown as Row[]).sort((a, b) => byPlace(a.assignments, b.assignments)));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!rows) return <p>Đang tải…</p>;
  if (rows.length === 0) return <p>Bạn chưa có bài tập nào.</p>;

  return (
    <div className="cards">
      {rows.map((row) => (
        <Item key={row.assignment_id} row={row} onDone={load} />
      ))}
    </div>
  );
}

function Item({ row, onDone }: { row: Row; onDone: () => Promise<void> }) {
  const a = row.assignments;
  const [answer, setAnswer] = useState(row.answer);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const overdue = a.due_at && row.status === "assigned" && new Date(a.due_at) < new Date();
  const late = a.due_at && row.submitted_at && new Date(row.submitted_at) > new Date(a.due_at);
  const label = row.status === "graded" ? "Đã chấm" : row.status === "submitted" ? "Đã nộp, chờ chấm" : overdue ? "Quá hạn" : "Chưa nộp";

  async function submit() {
    setError("");
    setMessage("");
    if (!answer.trim()) return setError("Bạn chưa viết bài làm.");
    setBusy(true);
    const { error } = await getSupabase().rpc("submit_assignment", { p_assignment: row.assignment_id, p_answer: answer });
    if (error) setError(viError(error.message));
    else {
      setMessage("Đã nộp bài.");
      notifyHomeworkChanged();
      await onDone();
    }
    setBusy(false);
  }

  return (
    <article className="card">
      <p className="muted">{place(a)}</p>
      <h3>{a.title}</h3>
      <p>
        <span className="badge">{label}</span> {late && <span className="badge">Nộp trễ</span>}
      </p>
      {a.due_at && <p className="muted">Hạn nộp: {formatDate(a.due_at)}</p>}
      {a.instructions && <p className="text">{a.instructions}</p>}
      {row.status === "graded" ? (
        <>
          <p className="text"><strong>Bài làm của bạn:</strong>{"\n"}{row.answer}</p>
          <p><strong>Điểm: {row.score}/10</strong></p>
          {row.feedback && <p className="text"><strong>Nhận xét:</strong>{"\n"}{row.feedback}</p>}
        </>
      ) : (
        <div className="stack">
          <textarea rows={5} maxLength={10000} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Viết bài làm ở đây" aria-label="Bài làm" />
          {error && <p className="error" role="alert">{error}</p>}
          {message && <p role="status">{message}</p>}
          <button className="button" onClick={submit} disabled={busy}>
            {busy ? "Đang nộp…" : row.status === "submitted" ? "Nộp lại" : "Nộp bài"}
          </button>
        </div>
      )}
    </article>
  );
}
