"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { painted } from "./paint";

export const HAZE = "#8a5b86"; // màu sương xa, khớp với chân trời

// Trời chạng vạng: xanh tím trên cao, hồng cam sát chân trời
export default function Sky() {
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
      <hemisphereLight args={["#e3dcf6", "#b48a74", 2.5]} />
      <directionalLight position={[-30, 26, 34]} color="#ffc9a3" intensity={1.9} />
    </>
  );
}
