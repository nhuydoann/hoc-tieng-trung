"use client";

// Các tòa nhà trên phố: mặt tiền, biển hiệu phát sáng, màn hình LED.
import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { screens as words } from "../../data/facades";
import { assemble } from "./facade/assemble";
import { led } from "./facade/draw";
import Instanced, { place } from "./Instanced";
import { glow, painted, seeded } from "./paint";

// Hoa văn tường, nền trắng để nhuộm theo màu từng nhà
function texture(kind: string) {
  return painted(512, 512, (c) => {
    const r = seeded(kind.length * 31 + 7), fill = (v: number) => { const k = Math.round(255 * v); c.fillStyle = `rgb(${k},${k},${k})`; };
    fill(0.95); c.fillRect(0, 0, 512, 512);
    if (kind === "shutter") { for (let y = 0; y < 512; y += 51.2) { const g = c.createLinearGradient(0, y, 0, y + 51.2); g.addColorStop(0, "#fff"); g.addColorStop(0.7, "#c9c9c9"); g.addColorStop(0.92, "#6f6f6f"); g.addColorStop(1, "#8a8a8a"); c.fillStyle = g; c.fillRect(0, y, 512, 52); } return; }
    const grid = (w: number, h: number, gap: number, line: number, shift: boolean, vary: number) => {
      fill(line); c.fillRect(0, 0, 512, 512);
      for (let y = 0, j = 0; y < 512; y += h, j++) for (let x = shift && j % 2 ? -w / 2 : 0, i = 0; x < 512; x += w, i++) { const wrap = (i * 7 + j * 13) % 11; fill(1 - vary * (wrap / 11)); c.fillRect(x, y, w - gap, h - gap); }
    };
    if (kind === "tile") grid(16, 8, 1.4, 0.72, true, 0.16);
    else if (kind === "brick") grid(32, 10.67, 2, 0.6, true, 0.26);
    else if (kind === "panel") grid(256, 128, 3, 0.7, false, 0.06);
    for (let i = 0; i < 46; i++) { const x = r() * 512, h = 60 + r() * 260, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(40,30,40,.10)"); g.addColorStop(1, "rgba(40,30,40,0)"); c.save(); c.translate(x, r() * 300); c.fillStyle = g; c.fillRect(0, 0, 3 + r() * 12, h); c.restore(); } // vệt mưa cũ
  }, [1, 1]);
}

const HOLD = 5; // mỗi hình trên LED đứng yên mấy giây

export default function Buildings() {
  const city = useMemo(assemble, []);
  const m = useMemo(() => {
    const spot = glow();
    return {
      wall: Object.fromEntries(city.walls.map((w) => [w.kind, new THREE.MeshLambertMaterial({ map: texture(w.kind), vertexColors: true })])),
      solid: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      light: new THREE.MeshBasicMaterial({ vertexColors: true }),
      roof: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      signs: new THREE.MeshBasicMaterial({ map: city.signMap, vertexColors: true, toneMapped: false, alphaTest: 0.5 }),
      pictures: new THREE.MeshBasicMaterial({ map: city.artMap, vertexColors: true, toneMapped: false }),
      halo: new THREE.MeshBasicMaterial({ map: spot, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }),
      clear: new THREE.MeshBasicMaterial({ color: "#d9ecff", transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide }),
      bulb: new THREE.PointsMaterial({ map: spot, size: 0.24, color: "#ffe2a0", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }),
      lantern: new THREE.MeshLambertMaterial({ color: "#e02a1c", emissive: "#ff3a1c", emissiveIntensity: 0.75 }),
      gold: new THREE.MeshLambertMaterial({ color: "#f0b53c", emissive: "#a8641a", emissiveIntensity: 0.5 }),
      steel: new THREE.MeshLambertMaterial({ color: "#c3c6d0" }),
      dark: new THREE.MeshLambertMaterial({ color: "#3a3744" }),
    };
  }, [city]);
  const shapes = useMemo(() => {
    const bulbs = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(city.bulbs, 3));
    return {
      bulbs,
      lantern: new THREE.SphereGeometry(0.25, 16, 10).scale(1, 0.82, 1), cap: new THREE.CylinderGeometry(0.11, 0.11, 0.46, 10), tassel: new THREE.CylinderGeometry(0.03, 0.045, 0.24, 6).translate(0, -0.34, 0),
      tank: new THREE.CylinderGeometry(0.6, 0.6, 1.5, 18).translate(0, 1.5, 0), stand: new THREE.CylinderGeometry(0.5, 0.5, 0.8, 4, 1, true).translate(0, 0.4, 0),
      lanternAt: city.lanterns.map(([x, y, z]) => place(x, y, z)), tankAt: city.tanks.map(([x, y, z]) => place(x, y, z)),
    };
  }, [city]);
  const screens = useMemo(() => {
    const make = (name: keyof typeof words, w: number, h: number) => { const t = painted(w, h * 3, led(words[name], name === "tower"), [1, 1 / 3]); return t; };
    return { mall: make("mall", 768, 432), clock: make("clock", 512, 512), tower: make("tower", 288, 864) };
  }, []);

  // Hình trên LED trượt sang hình kế tiếp
  useFrame(({ clock }) => {
    [screens.mall, screens.clock, screens.tower].forEach((t, i) => {
      const s = (clock.elapsedTime + i * 1.7) / HOLD, k = Math.floor(s), slide = Math.min(1, Math.max(0, (s - k - 0.86) / 0.14));
      t.offset.y = (2 - ((k + slide * slide * (3 - 2 * slide)) % 3)) / 3;
    });
  });

  return (
    <group>
      {city.walls.map((w) => <mesh key={w.kind} geometry={w.geometry} material={m.wall[w.kind]} />)}
      <mesh geometry={city.solid} material={m.solid} />
      <mesh geometry={city.light} material={m.light} />
      <mesh geometry={city.roof} material={m.roof} />
      <mesh geometry={city.signs} material={m.signs} />
      <mesh geometry={city.pictures} material={m.pictures} />
      <mesh geometry={city.clear} material={m.clear} renderOrder={2} />
      <mesh geometry={city.halo} material={m.halo} renderOrder={3} />
      <points geometry={shapes.bulbs} material={m.bulb} />
      {city.screens.map((s) => (
        <mesh key={s.name} position={s.at} rotation-y={s.turn}><planeGeometry args={[s.w, s.h]} /><meshBasicMaterial map={screens[s.name]} toneMapped={false} /></mesh>
      ))}
      <Instanced geometry={shapes.lantern} material={m.lantern} at={shapes.lanternAt} />
      <Instanced geometry={shapes.cap} material={m.gold} at={shapes.lanternAt} />
      <Instanced geometry={shapes.tassel} material={m.gold} at={shapes.lanternAt} />
      <Instanced geometry={shapes.tank} material={m.steel} at={shapes.tankAt} />
      <Instanced geometry={shapes.stand} material={m.dark} at={shapes.tankAt} />
      {/* Tháp tròn trên nóc tiệm đồng hồ ở ngã tư */}
      <group position={[-10.2, 15.2, -9.2]}>
        <mesh material={m.dark} position-y={2}><cylinderGeometry args={[1.9, 1.9, 4, 28]} /></mesh>
        {[0.7, 3.3].map((y) => <mesh key={y} position-y={y}><cylinderGeometry args={[1.96, 1.96, 0.14, 28, 1, true]} /><meshBasicMaterial color="#8fd0ff" toneMapped={false} /></mesh>)}
        <mesh material={m.steel} position-y={4.6} rotation-x={Math.PI / 2}><torusGeometry args={[2.5, 0.08, 8, 40]} /></mesh>
        {[0, 1, 2, 3].map((i) => <mesh key={i} material={m.steel} position={[Math.cos((i * Math.PI) / 2) * 2.15, 4.25, Math.sin((i * Math.PI) / 2) * 2.15]}><boxGeometry args={[0.08, 1, 0.08]} /></mesh>)}
      </group>
    </group>
  );
}
