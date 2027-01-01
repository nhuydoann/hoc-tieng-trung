// Nơi gom mọi cách điều khiển: bàn phím, cần gạt, kéo để nhìn quanh.
export const input = {
  stick: { x: 0, y: 0 }, // cần gạt, từ -1 đến 1, y dương là đi tới
  keys: new Set<string>(),
  yaw: 0.74, // hướng camera quanh nhân vật
  pitch: 0.09,
  zoom: 5.4,
  paused: false,
  run: false, // nút chạy nhanh trên màn hình đang bật
  jumpAt: -1, // lúc vừa bấm nhảy
  tap: null as ((x: number, y: number) => void) | null, // chạm nhanh một cái vào màn hình
  mouse: null as { x: number; y: number } | null, // vị trí chuột, chỉ có trên máy tính
};
// Trả mọi thứ về như lúc mới vào phố
export function resetInput() {
  Object.assign(input, { yaw: 0.74, pitch: 0.09, zoom: 5.4, run: false, jumpAt: -1, tap: null, mouse: null });
  input.stick.x = input.stick.y = 0; input.keys.clear();
}
// Phím này có phải dành cho game không? Không, nếu đang tạm dừng hoặc đang gõ chữ ở chỗ khác trên trang
export const forGame = (e: KeyboardEvent) => !input.paused && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)));
export const jump = () => { input.jumpAt = performance.now(); };
export const running = () => input.run || input.keys.has("ShiftLeft") || input.keys.has("ShiftRight");

const MOVE: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};

export function movement(): [number, number] {
  let x = input.stick.x, y = input.stick.y;
  for (const key of input.keys) { const m = MOVE[key]; if (m) { x += m[0]; y += m[1]; } }
  const n = Math.hypot(x, y);
  return n > 1 ? [x / n, y / n] : [x, y];
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export function look(dx: number, dy: number) {
  input.yaw -= dx * 0.0052;
  input.pitch = clamp(input.pitch + dy * 0.004, -0.12, 1.1);
}
export function zoomBy(factor: number) { input.zoom = clamp(input.zoom * factor, 2.4, 9); }

// Gắn vào khung game. Trả về hàm gỡ ra.
export function attach(el: HTMLElement) {
  const fingers = new Map<number, [number, number]>();
  const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const reset = () => { input.keys.clear(); input.stick.x = input.stick.y = 0; input.mouse = null; };
  let start: { id: number; x: number; y: number; time: number } | null = null; // để biết là chạm hay kéo
  const down = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-ui]")) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    start = fingers.size === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp } : null;
    try { el.setPointerCapture(e.pointerId); } catch {}
  };
  const move = (e: PointerEvent) => {
    const last = fingers.get(e.pointerId);
    if (e.pointerType === "mouse") input.mouse = last || (e.target as HTMLElement).closest("[data-ui]") ? null : { x: e.clientX, y: e.clientY };
    if (!last) return;
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) start = null;
    const before = fingers.size === 2 ? gap() : 0;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) zoomBy(before / Math.max(gap(), 1)); // chụm hai ngón để lại gần hoặc ra xa
    else if (fingers.size === 1) look(e.clientX - last[0], e.clientY - last[1]);
  };
  const up = (e: PointerEvent) => {
    fingers.delete(e.pointerId);
    if (e.type === "pointerup" && start?.id === e.pointerId && e.timeStamp - start.time < 400) input.tap?.(e.clientX, e.clientY);
    start = null;
  };
  const leave = () => { input.mouse = null; };
  const wheel = (e: WheelEvent) => { e.preventDefault(); zoomBy(Math.exp(e.deltaY * 0.001)); };
  const onButton = (e: KeyboardEvent) => e.target instanceof HTMLElement && e.target.matches("button:focus-visible"); // đang dùng bàn phím để bấm nút
  const keyDown = (e: KeyboardEvent) => {
    if (!forGame(e)) return;
    if (MOVE[e.code]) { e.preventDefault(); input.keys.add(e.code); }
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") input.keys.add(e.code);
    if (e.code === "Space" && !onButton(e)) { e.preventDefault(); if (!e.repeat) jump(); }
  };
  const keyUp = (e: KeyboardEvent) => { input.keys.delete(e.code); if (e.code === "Space" && forGame(e) && !onButton(e)) e.preventDefault(); };
  (document.activeElement as HTMLElement | null)?.blur(); // để phím cách không bấm lại nút Vào phố
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  el.addEventListener("pointerleave", leave);
  el.addEventListener("wheel", wheel, { passive: false });
  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  window.addEventListener("blur", reset);
  return () => {
    reset();
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("pointermove", move);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", up);
    el.removeEventListener("pointerleave", leave);
    el.removeEventListener("wheel", wheel);
    window.removeEventListener("keydown", keyDown);
    window.removeEventListener("keyup", keyUp);
    window.removeEventListener("blur", reset);
  };
}
