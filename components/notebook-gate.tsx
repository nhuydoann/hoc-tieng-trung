"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useProfile, type Profile } from "../lib/use-profile";

// Chỉ tài khoản đã duyệt mới vào được. Database (RLS) vẫn là nơi quyết định ai đọc được gì.
export default function NotebookGate({ children }: { children: (profile: Profile) => ReactNode }) {
  const { loading, profile, error } = useProfile();

  if (loading) return <p>Đang tải…</p>;
  if (error) return <p className="error" role="alert">{error}</p>;
  if (!profile) return <p><Link href="/dang-nhap">Đăng nhập</Link> để xem bài học.</p>;
  if (profile.status !== "approved") return <p>Tài khoản cần được giáo viên duyệt trước.</p>;
  return <>{children(profile)}</>;
}
