"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { input } from "../input";
import s from "../game.module.css";

const REACH = 44; // nút tròn kéo ra xa nhất bao nhiêu điểm ảnh

export default function Joystick() {
  const base = useRef<HTMLDivElement>(null), knob = useRef<HTMLDivElement>(null);
  const finger = useRef<number | null>(null);

  useEffect(() => () => { input.stick.x = input.stick.y = 0; }, []); // cần gạt biến mất thì đứng lại

  const put = (x: number, y: number) => {
    const n = Math.hypot(x, y), k = n > REACH ? REACH / n : 1;
    knob.current!.style.transform = `translate(${x * k}px, ${y * k}px)`;
    const dead = n < 7; // chạm nhẹ thì chưa đi
    input.stick.x = dead ? 0 : (x * k) / REACH;
    input.stick.y = dead ? 0 : (-y * k) / REACH;
  };
  const from = (e: PointerEvent) => {
    const r = base.current!.getBoundingClientRect();
    put(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
  };
  const end = (e: PointerEvent) => {
    if (finger.current !== e.pointerId) return;
    finger.current = null;
    put(0, 0);
  };
  return (
    <div
      ref={base} data-ui className={s.stick} aria-label="Cần gạt để đi lại"
      onPointerDown={(e) => { finger.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} from(e); }}
      onPointerMove={(e) => { if (finger.current === e.pointerId) from(e); }}
      onPointerUp={end} onPointerCancel={end}
    >
      <div ref={knob} className={s.knob} />
    </div>
  );
}
