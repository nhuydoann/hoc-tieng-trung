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
      <p>Bản xem thử giai đoạn 1: thân tạm, chưa có tóc và quần áo. Chưa lưu gì.</p>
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
      <p>
        <small>
          Super dùng model <a href="https://sketchfab.com/3d-models/chibi-base-meshblender-26dc2e543fbd486cad313637eac07159" target="_blank" rel="noreferrer">Chibi Base Mesh</a> của Eswaran,
          giấy phép <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Đã chỉnh tư thế tay, thêm mặt và đồ lót.
        </small>
      </p>
      <Link href="/tai-khoan">‹ Về Account</Link>
    </div>
  );
}
