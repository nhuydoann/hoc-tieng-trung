"use client";

import Zh from "./zh";
import { useState } from "react";
import { palettes, type Character } from "../lib/character";
import { useCharacter } from "../lib/use-character";
import Chibi, { type Action } from "./chibi";

const actions: { id: Exclude<Action, "idle">; icon: string }[] = [
  { id: "wave", icon: "👋" },
  { id: "dance", icon: "💃" },
  { id: "sit", icon: "🪑" },
  { id: "sleep", icon: "😴" },
];

export default function CharacterProfile({ name }: { name: string }) {
  const [action, setAction] = useState<Action>("idle");
  const { character: saved, wallet, error, save } = useCharacter();
  const [draft, setDraft] = useState<Character | null>(null);
  const [saveError, setSaveError] = useState("");
  const [busy, setBusy] = useState(false);
  const character = draft ?? saved;

  async function onSave() {
    if (!draft) return;
    setBusy(true);
    const message = await save(draft);
    setSaveError(message);
    if (!message) setDraft(null);
    setBusy(false);
  }

  return (
    <section className="profile" aria-label="Hồ sơ nhân vật">
      <div className="profile-side">
        <div className="profile-avatar">
          <Chibi c={character} portrait label={`Avatar của ${name}`} />
        </div>
        <h2>{name || "bạn"}</h2>
        <p className="muted">HSK: chưa có · <Zh w="level" />: chưa có</p>
        <dl className="stats">
          <div><dt><Zh w="rank" /></dt><dd>—</dd></div>
          <div><dt><Zh w="xp" /></dt><dd>{wallet ? wallet.xp : "…"}</dd></div>
          <div><dt><Zh w="coins" /></dt><dd>{wallet ? wallet.coins : "…"}</dd></div>
        </dl>
        {error && <p className="error" role="alert">{error}</p>}
        {!draft && (
          <button type="button" className="button secondary" disabled={!wallet} onClick={() => setDraft(saved)}>
            Đổi ngoại hình
          </button>
        )}
        <div className="xp">
          <div className="xp-bar" role="progressbar" aria-label="Kinh nghiệm" aria-valuetext="Chưa có kinh nghiệm" />
          <p className="muted">Cấp độ, hạng và cách kiếm kinh nghiệm, xu chưa mở.</p>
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
              {a.icon} <Zh w={a.id} />
            </button>
          ))}
        </div>
        <p className="muted">Bấm lại nút đang chọn để đứng yên.</p>
        {draft && (
          <div className="card stack">
            <h3>Đổi ngoại hình</h3>
            {(Object.keys(palettes) as (keyof typeof palettes)[]).map((part) => (
              <fieldset key={part} className="swatches">
                <legend>{palettes[part].label}</legend>
                {palettes[part].colors.map((color, i) => (
                  <button
                    key={color}
                    type="button"
                    className="swatch"
                    style={{ background: color }}
                    aria-label={`${palettes[part].label} ${i + 1}`}
                    aria-pressed={draft[part] === color}
                    onClick={() => setDraft({ ...draft, [part]: color })}
                  />
                ))}
              </fieldset>
            ))}
            {saveError && <p className="error" role="alert">{saveError}</p>}
            <button type="button" className="button" onClick={onSave} disabled={busy}>{busy ? "Đang lưu…" : "Lưu nhân vật"}</button>
            <button type="button" className="button secondary" onClick={() => { setDraft(null); setSaveError(""); }}>Hủy</button>
          </div>
        )}
      </div>
    </section>
  );
}
