"use client";

import Zh from "./zh";
import { useProfile } from "../lib/use-profile";
import LearningHome from "./learning-home";
import SignInForm from "./sign-in-form";
import Dashboard from "./dashboard";
import CharacterProfile from "./character-profile";

export default function AccountPanel({ dashboard = false, home = false }: { dashboard?: boolean; home?: boolean }) {
  const { loading, profile, error, load, signOut } = useProfile();

  if (loading) return <p>Đang tải…</p>;

  if (error)
    return (
      <div className="form">
        <p className="error" role="alert">{error}</p>
        <button className="button" onClick={load}>Thử lại</button>
        <button className="button secondary" onClick={signOut}>Đăng xuất</button>
      </div>
    );

  if (!profile) return <SignInForm onDone={load} />;

  if (home && profile.status === "approved") return <LearningHome profile={profile} />;

  if (dashboard && profile.status === "approved" && profile.role === "student")
    return (
      <div className="account">
        <h1><Zh w="account" /></h1>
        <CharacterProfile name={profile.full_name} />
        <Dashboard role={profile.role} />
        <button className="button secondary" onClick={signOut}>Đăng xuất</button>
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
      {dashboard && profile.status === "approved" && <Dashboard role={profile.role} />}
      <button className="button secondary" onClick={signOut}>Đăng xuất</button>
    </div>
  );
}
