"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getSupabase, viError } from "../../lib/supabase";

type Profile = {
  full_name: string;
  role: "student" | "teacher";
  status: "pending" | "approved" | "disabled";
};

export default function AccountPage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const supabase = getSupabase();
      const { data: auth } = await supabase.auth.getSession();
      if (!auth.session) {
        setProfile(null);
      } else {
        const { data, error } = await supabase
          .from("profiles")
          .select("full_name, role, status")
          .eq("id", auth.session.user.id)
          .single();
        if (error) setError(viError(error.message));
        else setProfile(data as Profile);
      }
    } catch (err) {
      setError(viError((err as Error).message));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function signOut() {
    await getSupabase().auth.signOut();
    setProfile(null);
    setError("");
  }

  if (loading) return <p>Đang tải…</p>;

  if (error)
    return (
      <div className="form">
        <p className="error" role="alert">{error}</p>
        <button className="button" onClick={load}>Thử lại</button>
        <button className="button secondary" onClick={signOut}>Đăng xuất</button>
      </div>
    );

  if (!profile)
    return (
      <div className="form">
        <h1>Tài khoản</h1>
        <p>Bạn chưa đăng nhập.</p>
        <Link className="button" href="/dang-nhap">Đăng nhập</Link>
        <Link className="button secondary" href="/dang-ky">Đăng ký</Link>
      </div>
    );

  return (
    <div className="form">
      <h1>Xin chào, {profile.full_name || "bạn"}!</h1>
      {profile.status === "pending" && (
        <>
          <p>Tài khoản đang <strong>chờ giáo viên duyệt</strong>.</p>
          <button className="button" onClick={load}>Kiểm tra lại</button>
        </>
      )}
      {profile.status === "approved" && (
        <p>
          Tài khoản <strong>{profile.role === "teacher" ? "giáo viên" : "học viên"}</strong> đã được duyệt.
        </p>
      )}
      {profile.status === "disabled" && <p>Tài khoản đã bị khóa. Hãy liên hệ giáo viên.</p>}
      <button className="button secondary" onClick={signOut}>Đăng xuất</button>
    </div>
  );
}
