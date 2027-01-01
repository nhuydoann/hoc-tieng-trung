// Nơi gom mọi cách điều khiển: bàn phím, cần gạt, kéo để nhìn quanh.
export const input = {
  stick: { x: 0, y: 0 }, // cần gạt, từ -1 đến 1, y dương là đi tới
  keys: new Set<string>(),
  yaw: 0.74, // hướng camera quanh nhân vật
  pitch: 0.24,
  zoom: 4.6,
};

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
  const reset = () => { input.keys.clear(); input.stick.x = input.stick.y = 0; };
  const down = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-ui]")) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    try { el.setPointerCapture(e.pointerId); } catch {}
  };
  const move = (e: PointerEvent) => {
    const last = fingers.get(e.pointerId);
    if (!last) return;
    const before = fingers.size === 2 ? gap() : 0;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) zoomBy(before / Math.max(gap(), 1)); // chụm hai ngón để lại gần hoặc ra xa
    else if (fingers.size === 1) look(e.clientX - last[0], e.clientY - last[1]);
  };
  const up = (e: PointerEvent) => { fingers.delete(e.pointerId); };
  const wheel = (e: WheelEvent) => { e.preventDefault(); zoomBy(Math.exp(e.deltaY * 0.001)); };
  const keyDown = (e: KeyboardEvent) => { if (MOVE[e.code]) { e.preventDefault(); input.keys.add(e.code); } };
  const keyUp = (e: KeyboardEvent) => { input.keys.delete(e.code); };
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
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
    el.removeEventListener("wheel", wheel);
    window.removeEventListener("keydown", keyDown);
    window.removeEventListener("keyup", keyUp);
    window.removeEventListener("blur", reset);
  };
}
