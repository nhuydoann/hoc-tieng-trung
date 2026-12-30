"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { getSupabase, viError } from "../../lib/supabase";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Bạn chưa nhập họ tên.");
    setBusy(true);
    try {
      const { data, error } = await getSupabase().auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: name.trim() } },
      });
      if (error) setError(viError(error.message));
      else if (!data.session) setError("Đã tạo tài khoản. Hãy kiểm tra email rồi đăng nhập.");
      else router.push("/tai-khoan");
    } catch (err) {
      setError(viError((err as Error).message));
    }
    setBusy(false);
  }

  return (
    <form className="form" onSubmit={submit}>
      <h1>Đăng ký</h1>
      <label>
        Họ và tên
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} required />
      </label>
      <label>
        Email
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </label>
      <label>
        Mật khẩu (ít nhất 8 ký tự)
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button" disabled={busy}>{busy ? "Đang gửi…" : "Đăng ký"}</button>
      <p>Đã có tài khoản? <Link href="/dang-nhap">Đăng nhập</Link></p>
    </form>
  );
}
