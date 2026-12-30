"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getSupabase, viError } from "../../lib/supabase";
import { useProfile, type Profile } from "../../lib/use-profile";

type Student = { id: string; full_name: string; status: Profile["status"]; created_at: string };

const groups: { status: Profile["status"]; title: string; actions: { to: Profile["status"]; label: string }[] }[] = [
  { status: "pending", title: "Chờ duyệt", actions: [{ to: "approved", label: "Duyệt" }, { to: "disabled", label: "Từ chối" }] },
  { status: "approved", title: "Đang học", actions: [{ to: "disabled", label: "Khóa" }] },
  { status: "disabled", title: "Đã khóa", actions: [{ to: "approved", label: "Mở lại" }] },
];

export default function ApprovePage() {
  const { loading, profile } = useProfile();
  const isTeacher = profile?.role === "teacher" && profile.status === "approved";
  const [students, setStudents] = useState<Student[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await getSupabase()
      .from("profiles")
      .select("id, full_name, status, created_at")
      .eq("role", "student")
      .order("created_at", { ascending: false });
    if (error) setError(viError(error.message));
    else setStudents(data as Student[]);
  }, []);

  useEffect(() => {
    if (isTeacher) load();
  }, [isTeacher, load]);

  // Database tự kiểm tra: chỉ giáo viên mới đổi được trạng thái.
  async function setStatus(id: string, to: Profile["status"]) {
    setBusy(id);
    setError("");
    const { error } = await getSupabase().rpc("set_student_status", { student: id, new_status: to });
    if (error) setError(viError(error.message));
    else await load();
    setBusy("");
  }

  if (loading) return <p>Đang tải…</p>;
  if (!isTeacher) return <p>Trang này chỉ dành cho giáo viên. <Link href="/">Về trang chủ</Link></p>;

  return (
    <div className="cards">
      <h1>Duyệt học viên</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {!students && !error && <p>Đang tải…</p>}
      {students &&
        groups.map((group) => {
          const list = students.filter((s) => s.status === group.status);
          return (
            <section key={group.status} className="cards">
              <h2>{group.title} ({list.length})</h2>
              {list.map((s) => (
                <div className="card" key={s.id}>
                  <h3>{s.full_name || "(chưa có tên)"}</h3>
                  <p>Đăng ký ngày {new Date(s.created_at).toLocaleDateString("vi-VN")}</p>
                  <div className="tabs">
                    {group.actions.map((a) => (
                      <button
                        key={a.to}
                        className={a.to === "approved" ? "button" : "button secondary"}
                        disabled={busy === s.id}
                        onClick={() => setStatus(s.id, a.to)}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          );
        })}
    </div>
  );
}
