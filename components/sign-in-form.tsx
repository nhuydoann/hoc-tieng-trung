"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { getSupabase, viError } from "../lib/supabase";

export default function SignInForm({ onDone }: { onDone?: () => void }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { error } = await getSupabase().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) setError(viError(error.message));
      else if (onDone) onDone();
      else router.push("/tai-khoan");
    } catch (err) {
      setError(viError((err as Error).message));
    }
    setBusy(false);
  }

  return (
    <form className="form" onSubmit={submit}>
      <h2>Đăng nhập</h2>
      <label>
        Email
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </label>
      <label>
        Mật khẩu
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button" disabled={busy}>{busy ? "Đang vào…" : "Đăng nhập"}</button>
      <p>Chưa có tài khoản? <Link href="/dang-ky">Đăng ký</Link></p>
    </form>
  );
}
