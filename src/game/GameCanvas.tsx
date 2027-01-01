"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { file } from "./assets";
import { attach, input, resetInput } from "./input";
import People from "./people/People";
import TalkLayer from "./people/TalkLayer";
import Player, { playerAt } from "./player/Player";
import Joystick from "./ui/Joystick";
import Moves from "./ui/Moves";
import { placeAt, type Place } from "./ui/places";
import Shops from "./shops/Shops";
import Finder from "./words/Finder";
import { hush } from "./words/speak";
import WordLayer from "./words/WordLayer";
import World from "./world/World";
import s from "./game.module.css";

// Báo cho phần chữ trên màn hình: đang ở đâu, máy chạy bao nhiêu hình mỗi giây
function Report({ onPlace, onFps }: { onPlace: (p: Place) => void; onFps: (n: number) => void }) {
  const t = useRef({ time: 0, frames: 0 });
  useFrame((_, delta) => {
    t.current.time += delta;
    t.current.frames++;
    if (t.current.time < 0.5) return;
    onFps(Math.round(t.current.frames / t.current.time));
    onPlace(placeAt(playerAt.x, playerAt.z, playerAt.room));
    t.current = { time: 0, frames: 0 };
  });
  return null;
}

// Khi game bị gỡ ra: trả lại bộ nhớ (hình khối, màu, ảnh dán, khung xương) và quên các model đã tải.
// Chờ một chút rồi mới dọn: nếu game được mở lại ngay (hoặc React StrictMode gỡ thử lúc viết code) thì thôi.
let alive = 0;
function Cleaner() {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    alive++;
    const models = [file("player.glb"), file("people.glb")];
    return () => {
      alive--;
      const geometries = new Set<THREE.BufferGeometry>(), rest = new Set<{ dispose: () => void }>(), pictures = new Set<THREE.Texture>();
      scene.traverse((o) => {
        const m = o as THREE.SkinnedMesh;
        if (m.geometry) geometries.add(m.geometry);
        if (m.skeleton) rest.add(m.skeleton);
        for (const k of [m.material].flat()) { if (!k) continue; rest.add(k); for (const v of Object.values(k)) if (v instanceof THREE.Texture) pictures.add(v); }
      });
      setTimeout(() => {
        if (alive > 0) return;
        for (const g of geometries) { g.dispose(); for (const name of Object.keys(g.attributes)) g.deleteAttribute(name); g.setIndex(null); }
        for (const r of rest) r.dispose();
        for (const t of pictures) { t.dispose(); if (t.image instanceof HTMLCanvasElement) t.image.width = t.image.height = 0; } // ảnh vẽ bằng code chiếm nhiều bộ nhớ nhất
        for (const path of models) useGLTF.clear(path);
      }, 400);
    };
  }, [scene]);
  return null;
}

export default function GameCanvas({ box, cover, active, onExit }: { box: string; cover: boolean; active: boolean; onExit?: () => void }) {
  const frame = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [dpr, setDpr] = useState(1.5);
  const [fps, setFps] = useState(0);
  const [place, setPlace] = useState<Place>(placeAt(playerAt.x, playerAt.z));
  const [hint, setHint] = useState(true);
  const [word, setWord] = useState<string | null>(null);
  const [near, setNear] = useState<string | null>(null), [who, setWho] = useState<string | null>(null);
  const talkTo = useCallback((id: string) => { setWord(null); setWho(id); }, []);
  const endTalk = useCallback(() => setWho(null), []);
  const done = useCallback(() => setReady(true), []);

  useEffect(() => {
    const el = frame.current!;
    const detach = attach(el);
    const timer = setTimeout(() => setHint(false), 12000);
    const away = () => { if (document.hidden) hush(); }; // chuyển sang thẻ khác của trình duyệt thì ngừng đọc
    document.addEventListener("visibilitychange", away);
    return () => { detach(); clearTimeout(timer); document.removeEventListener("visibilitychange", away); hush(); resetInput(); };
  }, []);
  useEffect(() => { // phủ cả màn hình thì trang phía sau không cuộn theo
    if (!cover || !active) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = before; };
  }, [cover, active]);
  useEffect(() => { // tạm dừng: ngừng đọc, thả hết phím
    input.paused = !active;
    if (!active) { hush(); input.keys.clear(); input.stick.x = input.stick.y = 0; }
    return () => { input.paused = false; };
  }, [active]);

  return (
    <div ref={frame} className={active ? box : `${box} ${s.paused}`}>
      <Canvas
        frameloop={active ? "always" : "never"} dpr={dpr} camera={{ fov: 55, near: 0.1, far: 260 }} gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => { gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.05; }}
      >
        {/* Máy yếu thì tự giảm độ nét để vẫn mượt */}
        <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.5)} flipflops={2} onFallback={() => setDpr(1)} />
        <Cleaner />
        <Suspense fallback={null}>
          <World />
          <Shops />
          <Player onReady={done} />
          <People onLost={endTalk} />
          <Finder onOpen={setWord} onTalk={talkTo} onNear={setNear} />
          <Report onPlace={setPlace} onFps={setFps} />
        </Suspense>
      </Canvas>
      <WordLayer open={word} setOpen={setWord} near={near} talking={who !== null} onTalk={talkTo} />
      {who && <TalkLayer key={who} id={who} onClose={endTalk} />}
      {!ready && <p className={s.loading}>Đang mở phố…</p>}
      {onExit && <button data-ui className={s.button} onClick={onExit}><span lang="zh-TW">離開</span> Thoát</button>}
      {ready && <div className={s.place} aria-live="polite"><b lang="zh-TW">{place.zh}</b><span>{place.py} · {place.vi}</span></div>}
      {ready && <div className={s.fps}>{fps} hình/giây</div>}
      {ready && hint && !word && !who && <p className={s.hint}>Gạt nút tròn để đi, kéo một ngón để nhìn quanh. Chạm vào món đồ để học từ, chạm vào người để nói chuyện. Bàn phím: Shift chạy, phím cách nhảy, E nói chuyện, F mở thẻ.</p>}
      {!who && <Joystick />}
      {!who && <Moves near={near} onTalk={talkTo} />}
    </div>
  );
}
