"use client";

import Zh from "./zh";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { getSupabase, viError } from "../lib/supabase";
import type { Profile } from "../lib/use-profile";
import Chibi3D, { ChibiPortrait } from "./chibi3d";
import { useCharacter } from "../lib/use-character";
import type { Character } from "../lib/character";
import { useHomeworkCount } from "../lib/use-homework-count";

export default function LearningHome({ profile }: { profile: Profile }) {
  return profile.role === "teacher" ? <TeacherHome name={profile.full_name} /> : <StudentHome name={profile.full_name} />;
}

function Card({ title, badge, children }: { title: ReactNode; badge?: string; children: ReactNode }) {
  return (
    <section className="card">
      <h3>
        {title} {badge && <span className="badge">{badge}</span>}
      </h3>
      {children}
    </section>
  );
}

function Welcome({ name, character, children }: { name: string; character?: Character; children: ReactNode }) {
  const initial = (name.trim().split(/\s+/).pop() || "?").charAt(0).toUpperCase();
  return (
    <div className="welcome">
      {character ? (
        <div className="avatar"><ChibiPortrait c={character} label={`Avatar của ${name}`} /></div>
      ) : (
        <div className="avatar" aria-hidden="true">{initial}</div>
      )}
      <div>
        <h1>Xin chào, {name || "bạn"}!</h1>
        <p>{children}</p>
      </div>
    </div>
  );
}

function Rows({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <ul className="rows">
      {items.map((item) => (
        <li key={item.label}>
          <span>{item.label}</span>
          {item.href ? <Link href={item.href}>Đi tới ›</Link> : <span className="muted">Chưa mở</span>}
        </li>
      ))}
    </ul>
  );
}

function StudentHome({ name }: { name: string }) {
  const pending = useHomeworkCount("/");
  const { character, wallet } = useCharacter();

  return (
    <div className="home">
      <Welcome name={name} character={character}><Zh w="level" />: chưa có · HSK: chưa có</Welcome>
      <Card title="Học tiếp" badge="Chưa mở">
        <p>Giáo trình, bài gần nhất và tiến độ sẽ hiện ở đây khi có bài học.</p>
        <Link className="button" href="/notebook">Vào <Zh w="notebook" /></Link>
      </Card>
      <Card title="Việc hôm nay">
        <Rows
          items={[
            { label: "Bài học cần hoàn thành" },
            { label: `Bài tập chưa nộp: ${pending}`, href: "/notebook?tab=homework" },
            { label: "Thẻ từ cần ôn", href: "/flashcard" },
            { label: "Nhiệm vụ trò chơi mới" },
          ]}
        />
      </Card>
      <Card title="Tổng quan học tập" badge="Chưa mở">
        <Rows items={[{ label: "Từ đã học" }, { label: "Từ đã ghi nhớ" }, { label: "Bài đã hoàn thành" }, { label: "Ngày học liên tiếp" }]} />
      </Card>
      <Card title={<Zh w="world" />} badge="Sắp có">
        <div className="world">
          <span aria-hidden="true">🌳</span>
          <Chibi3D c={character} label="Nhân vật của bạn" />
          <span aria-hidden="true">🏡</span>
        </div>
        <p><Zh w="coins" />: {wallet ? wallet.coins : "…"} · <Zh w="level" /> chưa mở.</p>
        <Link className="button secondary" href="/game">Vào <Zh w="game" /></Link>
      </Card>
    </div>
  );
}

function TeacherHome({ name }: { name: string }) {
  const [counts, setCounts] = useState<{ approved: number; pending: number } | null>(null);
  const [error, setError] = useState("");
  const [toGrade, setToGrade] = useState<number | null>(null);

  useEffect(() => {
    getSupabase()
      .from("assignment_students")
      .select("assignment_id", { count: "exact", head: true })
      .eq("status", "submitted")
      .then((r) => {
        if (r.error) setError(viError(r.error.message));
        else setToGrade(r.count ?? 0);
      });
  }, []);

  useEffect(() => {
    const count = (status: string) =>
      getSupabase()
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "student")
        .eq("status", status);

    Promise.all([count("approved"), count("pending")])
      .then(([a, p]) => {
        const failed = a.error || p.error;
        if (failed) setError(viError(failed.message));
        else setCounts({ approved: a.count ?? 0, pending: p.count ?? 0 });
      })
      .catch((err: Error) => setError(viError(err.message)));
  }, []);

  return (
    <div className="home">
      <Welcome name={name}>Giáo viên</Welcome>
      {error && <p className="error" role="alert">{error}</p>}
      <Card title="Học viên đã duyệt">
        <p className="number">{counts ? counts.approved : "…"}</p>
      </Card>
      <Card title="Tài khoản chờ duyệt">
        <p className="number">{counts ? counts.pending : "…"}</p>
        <Link className="button" href="/duyet-hoc-vien">Duyệt học viên</Link>
      </Card>
      <Card title="Bài tập cần chấm">
        <p className="number">{toGrade ?? "…"}</p>
        <Link className="button" href="/notebook?tab=homework">Vào <Zh w="homework" /></Link>
      </Card>
      <Card title="Tình hình lớp" badge="Chưa mở">
        <p>Sẽ có khi học viên bắt đầu học.</p>
      </Card>
      <Card title="Chương và nội dung" badge="Chưa mở">
        <Link href="/notebook">Vào <Zh w="notebook" /></Link>
      </Card>
    </div>
  );
}
