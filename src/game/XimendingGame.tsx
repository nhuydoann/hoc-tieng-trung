"use client";

// Cửa vào duy nhất của game. Hiện component này là game chạy, gỡ nó ra là game tự dọn sạch.
import { useEffect, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { assets as store } from "./assets";
import Trouble from "./ui/Trouble";
import s from "./game.module.css";

export type XimendingGameProps = {
  onExit?: () => void; // người chơi bấm 離開 Thoát. Không truyền thì nút này không hiện
  layout?: "full" | "fill"; // full: phủ cả màn hình. fill: nằm vừa trong khung chứa nó
  active?: boolean; // false: tạm dừng và ẩn game mà không gỡ ra
  assets?: string; // đường dẫn tới thư mục chứa player.glb và people.glb
};

// Phần 3D chỉ tải khi game được mở, các trang khác không bị nặng
type CanvasProps = { box: string; cover: boolean; active: boolean; onExit?: () => void };
function Loader(props: CanvasProps) {
  const [Game, setGame] = useState<ComponentType<CanvasProps> | null>(null);
  useEffect(() => {
    let wanted = true;
    import("./GameCanvas").then(
      (m) => { if (wanted) setGame(() => m.default); },
      (error) => { if (wanted) setGame(() => { throw error; }); }, // báo cho Trouble hiện lời nhắn
    );
    return () => { wanted = false; };
  }, []);
  return Game ? <Game {...props} /> : <div className={props.box}><p className={s.loading}>Đang mở phố…</p></div>;
}

export default function XimendingGame({ onExit, layout = "full", active = true, assets = "/ximending" }: XimendingGameProps) {
  const [here, setHere] = useState(false); // 3D chỉ chạy trong trình duyệt, không chạy lúc máy chủ dựng trang
  useEffect(() => setHere(true), []);
  if (!here) return null;
  store.base = assets;

  const box = `${s.full} ${layout === "fill" ? s.fill : s.cover}`;
  const game = (
    <Trouble box={box} onExit={onExit}>
      <Loader box={box} cover={layout === "full"} active={active} onExit={onExit} />
    </Trouble>
  );
  return layout === "full" ? createPortal(game, document.body) : game;
}
