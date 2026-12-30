"use client";

import { useState } from "react";
import { defaultCharacter } from "../lib/character";
import Chibi, { type Action } from "./chibi";

const actions: { id: Action; label: string }[] = [
  { id: "wave", label: "👋 Wave" },
  { id: "dance", label: "💃 Dance" },
  { id: "sit", label: "🪑 Sit" },
  { id: "sleep", label: "😴 Sleep" },
];

export default function CharacterProfile({ name }: { name: string }) {
  const [action, setAction] = useState<Action>("idle");
  const character = defaultCharacter;

  return (
    <section className="profile" aria-label="Hồ sơ nhân vật">
      <div className="profile-side">
        <div className="profile-avatar">
          <Chibi c={character} portrait label={`Avatar của ${name}`} />
        </div>
        <h2>{name || "bạn"}</h2>
        <p className="muted">HSK: chưa có · Level: chưa có</p>
        <dl className="stats">
          <div><dt>Rank</dt><dd>—</dd></div>
          <div><dt>Coins</dt><dd>—</dd></div>
        </dl>
        <div className="xp">
          <div className="xp-bar" role="progressbar" aria-label="XP" aria-valuetext="Chưa có XP" />
          <p className="muted">XP, Level, Rank và Coins chưa mở.</p>
        </div>
      </div>
      <div className="profile-stage">
        <div className="scene">
          <span className="scene-item tree" aria-hidden="true">🌳</span>
          <span className="scene-item house" aria-hidden="true">🏡</span>
          <Chibi c={character} action={action} label={`Nhân vật của ${name}`} />
        </div>
        <div className="actions">
          {actions.map((a) => (
            <button
              key={a.id}
              type="button"
              className={action === a.id ? "button" : "button secondary"}
              aria-pressed={action === a.id}
              onClick={() => setAction(action === a.id ? "idle" : a.id)}
            >
              {a.label}
            </button>
          ))}
        </div>
        <p className="muted">Bấm lại nút đang chọn để đứng yên. Đây là nhân vật mặc định.</p>
      </div>
    </section>
  );
}
