"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { playerAt } from "../player/Player";
import { painted } from "./paint";

export const HAZE = "#8a5b86"; // màu sương xa, khớp với chân trời

// Trời chạng vạng: xanh tím trên cao, hồng cam sát chân trời
const DUSK = new THREE.Color("#e3dcf6"), LAMP = new THREE.Color("#fff3e2"), LOW = new THREE.Color("#b48a74"), FLOOR = new THREE.Color("#d9b394");

export default function Sky() {
  const sky = useRef<THREE.HemisphereLight>(null), k = useRef(0);
  // Bước vào quán thì ánh sáng trên người nhân vật ấm và sáng lên
  useFrame((_, dt) => {
    k.current += ((playerAt.room ? 1 : 0) - k.current) * (1 - Math.exp(-5 * Math.min(dt, 0.05)));
    sky.current?.color.lerpColors(DUSK, LAMP, k.current);
    sky.current?.groundColor.lerpColors(LOW, FLOOR, k.current);
    if (sky.current) sky.current.intensity = 2.5 + k.current * 0.7;
  });
  const map = useMemo(() => painted(16, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    for (const [at, color] of [[0, "#171a4a"], [0.24, "#2f2d72"], [0.37, "#6a4690"], [0.45, "#b8618f"], [0.492, "#f09a7a"], [0.51, HAZE], [1, "#2b2440"]] as const) g.addColorStop(at, color);
    c.fillStyle = g; c.fillRect(0, 0, 16, 512);
  }), []);
  return (
    <>
      <mesh position={[0, 0, 20]} scale={[1, 1, 1]}>
        <sphereGeometry args={[210, 32, 24]} />
        <meshBasicMaterial map={map} side={THREE.BackSide} fog={false} depthWrite={false} toneMapped={false} />
      </mesh>
      <fog attach="fog" args={[HAZE, 45, 190]} />
      <hemisphereLight ref={sky} args={["#e3dcf6", "#b48a74", 2.5]} />
      <directionalLight position={[-30, 26, 34]} color="#ffc9a3" intensity={1.9} />
    </>
  );
}
