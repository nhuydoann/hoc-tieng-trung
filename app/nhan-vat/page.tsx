"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import Chibi3D from "../../components/chibi3d";
import Zh from "../../components/zh";
import { defaultCharacter, starter } from "../../lib/character";

export default function CharacterPage() {
  const [gender, setGender] = useState<"female" | "male">("female");
  const turn = useRef(0);
  const last = useRef<number | null>(null);
  const views: [string, number][] = [["Trước", 0], ["Trái", Math.PI / 2], ["Sau", Math.PI], ["Phải", -Math.PI / 2]];

  return (
    <div className="account">
      <h1><Zh w="character" /></h1>
      <p>Super Chibi, nhân vật dùng chung cho game, trang chủ và Account. Kéo để xoay.</p>
      <div className="tabs">
        {(["female", "male"] as const).map((g) => (
          <button key={g} type="button" className={gender === g ? "button" : "button secondary"} aria-pressed={gender === g} onClick={() => setGender(g)}>
            <Zh w={g} />
          </button>
        ))}
      </div>
      <div
        className="viewer"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = e.clientX; }}
        onPointerMove={(e) => { if (last.current !== null) { turn.current += (e.clientX - last.current) * 0.012; last.current = e.clientX; } }}
        onPointerUp={() => (last.current = null)}
        onPointerCancel={() => (last.current = null)}
      >
        <Chibi3D c={{ ...defaultCharacter, ...starter[gender], gender }} label="Nhân vật Super Chibi 3D" turn={turn} />
      </div>
      <div className="actions">
        {views.map(([name, angle]) => <button key={name} type="button" className="button secondary" onClick={() => { turn.current = angle; }}>{name}</button>)}
      </div>
      <p>
        <small>
          Model: <a href="https://sketchfab.com/3d-models/chibi-base-meshblender-26dc2e543fbd486cad313637eac07159" target="_blank" rel="noreferrer">Chibi Base Mesh</a> của Eswaran,
          giấy phép <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Đã chỉnh tư thế, thêm mặt, tóc, trang phục và bộ xương.
        </small>
      </p>
      <Link href="/tai-khoan">‹ Về Account</Link>
    </div>
  );
}
