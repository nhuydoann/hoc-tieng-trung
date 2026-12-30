"use client";

import Link from "next/link";
import { useProfile } from "../lib/use-profile";
import StudentHomework from "./homework-student";
import TeacherHomework from "./homework-teacher";

export default function Homework() {
  const { loading, profile, error } = useProfile();

  if (loading) return <p>Đang tải…</p>;
  if (error) return <p className="error" role="alert">{error}</p>;
  if (!profile) return <p><Link href="/dang-nhap">Đăng nhập</Link> để xem bài tập.</p>;
  if (profile.status !== "approved") return <p>Tài khoản cần được giáo viên duyệt trước.</p>;
  return profile.role === "teacher" ? <TeacherHomework /> : <StudentHomework />;
}
