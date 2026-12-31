"use client";

import Zh from "./zh";
import { useEffect, useState } from "react";
import { palettes, starter, wearSlots, type Character, type WearSlot } from "../lib/character";
import { loadWardrobe, useCharacter, type Item } from "../lib/use-character";
import Chibi3D, { ChibiPortrait, type Action } from "./chibi3d";

const actions: { id: Exclude<Action, "idle">; icon: string }[] = [
  { id: "wave", icon: "👋" },
  { id: "dance", icon: "💃" },
  { id: "sit", icon: "🪑" },
  { id: "sleep", icon: "😴" },
];

const slotNames: Record<WearSlot, string> = { bangs: "Tóc mái", back_hair: "Tóc sau", top: "Áo", bottom: "Quần, váy", shoes: "Giày" };

export default function CharacterProfile({ name }: { name: string }) {
  const [action, setAction] = useState<Action>("idle");
  const { character: saved, wallet, error, save } = useCharacter();
  const [draft, setDraft] = useState<Character | null>(null);
  const [saveError, setSaveError] = useState("");
  const [busy, setBusy] = useState(false);
  const character = draft ?? saved;
  const editing = !!draft;
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    if (editing) loadWardrobe().then(setItems).catch((err: Error) => setSaveError(err.message));
  }, [editing]);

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
          <ChibiPortrait c={character} label={`Avatar của ${name}`} />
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
          <Chibi3D c={character} action={action} label={`Nhân vật của ${name}`} />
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
        <p className="muted">
          <small>
            Model: <a href="https://sketchfab.com/3d-models/chibi-base-meshblender-26dc2e543fbd486cad313637eac07159" target="_blank" rel="noreferrer">Chibi Base Mesh</a> của Eswaran (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>), đã chỉnh sửa.
          </small>
        </p>
        {draft && (
          <div className="card stack">
            <h3>Đổi ngoại hình</h3>
            <div className="tabs">
              {(["female", "male"] as const).map((g) => (
                <button key={g} type="button" className={draft.gender === g ? "button" : "button secondary"} aria-pressed={draft.gender === g} onClick={() => setDraft(draft.gender === g ? draft : { ...draft, ...(saved.gender === g ? saved : starter[g]), gender: g, skin: draft.skin, hair: draft.hair, shirt: draft.shirt })}>
                  <Zh w={g} />
                </button>
              ))}
            </div>
            {(["skin", "hair", "shirt"] as const).map((part) => (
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
            {wearSlots.map((slot) => {
              const list = items.filter((i) => i.slot === slot && (!i.gender || i.gender === draft.gender));
              return list.length > 0 && (
                <fieldset key={slot} className="swatches">
                  <legend>{slotNames[slot]}</legend>
                  {list.map((i) => (
                    <button key={i.id} type="button" className={draft[slot] === i.id ? "button" : "button secondary"} aria-pressed={draft[slot] === i.id} onClick={() => setDraft({ ...draft, [slot]: i.id })}>
                      {i.name_vi}
                    </button>
                  ))}
                </fieldset>
              );
            })}
            {saveError && <p className="error" role="alert">{saveError}</p>}
            <button type="button" className="button" onClick={onSave} disabled={busy}>{busy ? "Đang lưu…" : "Lưu nhân vật"}</button>
            <button type="button" className="button secondary" onClick={() => { setDraft(null); setSaveError(""); }}>Hủy</button>
          </div>
        )}
      </div>
    </section>
  );
}
