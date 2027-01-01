"use client";

// Chạy game bằng một lời gọi hàm, dành cho trang không viết bằng React hoặc muốn tự bật tắt.
import { createRoot } from "react-dom/client";
import XimendingGame, { type XimendingGameProps } from "./XimendingGame";

export function mountXimendingGame(target: HTMLElement, options: XimendingGameProps = {}) {
  const frame = document.createElement("div"); // khung riêng của game, không đụng tới những gì trang đã có trong target
  frame.style.cssText = "width:100%;height:100%";
  target.appendChild(frame);
  const root = createRoot(frame);
  let now = options, gone = false;
  const draw = () => root.render(<XimendingGame {...now} />);
  draw();
  return {
    update(next: XimendingGameProps) { if (gone) return; now = { ...now, ...next }; draw(); }, // ví dụ update({ active: false }) để tạm dừng
    unmount() { if (gone) return; gone = true; root.unmount(); frame.remove(); }, // gỡ game và dọn sạch
  };
}
