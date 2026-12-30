"use client";

import Link from "next/link";
import { useState } from "react";
import CharacterViewer from "../../components/character-viewer";
import Zh from "../../components/zh";
import type { Gender, Ratio } from "../../lib/character3d/types";

export default function CharacterPage() {
  const [gender, setGender] = useState<Gender>("female");
  const [ratio, setRatio] = useState<Ratio>("super");
  const style = (on: boolean) => (on ? "button" : "button secondary");

  return (
    <div className="account">
      <h1><Zh w="character" /></h1>
      <p>Bản xem thử giai đoạn 1: thân tạm bằng hình khối, chưa có tóc và quần áo. Chưa lưu gì.</p>
      <div className="tabs">
        {(["female", "male"] as const).map((g) => (
          <button key={g} type="button" className={style(gender === g)} aria-pressed={gender === g} onClick={() => setGender(g)}>
            <Zh w={g} />
          </button>
        ))}
      </div>
      <div className="tabs">
        <button type="button" className={style(ratio === "mini")} aria-pressed={ratio === "mini"} onClick={() => setRatio("mini")}>
          <Zh w="gameCharacter" /> (Mini)
        </button>
        <button type="button" className={style(ratio === "super")} aria-pressed={ratio === "super"} onClick={() => setRatio("super")}>
          <Zh w="homeCharacter" /> (Super)
        </button>
      </div>
      <CharacterViewer gender={gender} ratio={ratio} />
      <Link href="/tai-khoan">‹ Về Account</Link>
    </div>
  );
}
