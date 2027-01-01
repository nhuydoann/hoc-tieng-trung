"use client";

// Cửa ra số 6 của ga Ximen: bệ tối màu, tường kem, mái vòm, bảng xanh và số 6 vàng.
import { useMemo } from "react";
import * as THREE from "three";
import { exit6 } from "../../data/mapLayout";
import { FONT, glow, painted } from "./paint";

const [X1, Z1, X2, Z2] = exit6.body, [S1, T1, , T2] = exit6.stairs;
const FLOOR = 0.9, WALL = 3.35, MID = (Z1 + Z2) / 2, DEPTH = Z2 - Z1;

export default function Exit6() {
  const roof = useMemo(() => {
    const w = DEPTH + 0.7, shape = new THREE.Shape(); // mặt cắt mái: hai góc trên bo tròn
    shape.moveTo(-w / 2, 0); shape.lineTo(-w / 2, 0.25);
    shape.bezierCurveTo(-w / 2, 0.95, -w / 2 + 0.55, 1.15, -w / 2 + 1.3, 1.2);
    shape.lineTo(w / 2 - 1.3, 1.2);
    shape.bezierCurveTo(w / 2 - 0.55, 1.15, w / 2, 0.95, w / 2, 0.25);
    shape.lineTo(w / 2, 0);
    return new THREE.ExtrudeGeometry(shape, { depth: X2 - X1 + 1.5, bevelEnabled: false, curveSegments: 10 }).rotateY(Math.PI / 2).translate(X1 - 1.2, WALL, MID);
  }, []);
  const t = useMemo(() => ({
    sign: painted(1536, 240, (c) => {
      c.fillStyle = "#1d57a6"; c.fillRect(0, 0, 1536, 240);
      c.fillStyle = "#1f8a5c"; c.beginPath(); c.moveTo(980, 240); c.lineTo(1120, 0); c.lineTo(1260, 0); c.lineTo(1260, 240); c.fill();
      c.fillStyle = "#f6c51f"; c.fillRect(1260, 0, 276, 240);
      c.fillStyle = "#17222f"; c.font = "900 210px Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("6", 1398, 128);
      c.fillStyle = "#fff"; c.textAlign = "left"; c.font = `800 120px ${FONT}`; c.fillText("西門站", 70, 92);
      c.font = "700 54px Arial, sans-serif"; c.fillText("XIMEN STATION", 72, 192);
    }),
    inside: painted(512, 512, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "#fff3d2"); g.addColorStop(1, "#c98f5a"); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
      c.fillStyle = "#2a2631"; c.fillRect(70, 250, 150, 262); c.fillRect(292, 250, 150, 262); // hai lối thang cuốn
      c.fillStyle = "#f6c51f"; for (let i = 0; i < 9; i++) { c.fillRect(78, 266 + i * 28, 134, 5); c.fillRect(300, 266 + i * 28, 134, 5); }
      c.fillStyle = "#1d57a6"; c.fillRect(60, 120, 392, 76); c.fillStyle = "#fff"; c.font = `800 46px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("往月台 ↓", 256, 160);
    }),
    window: painted(1024, 256, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#ffe6b0"); g.addColorStop(1, "#d99f63"); c.fillStyle = g; c.fillRect(0, 0, 1024, 256);
      c.fillStyle = "#57505a"; for (let i = 0; i <= 6; i++) c.fillRect(i * 170 - 6, 0, 12, 256); c.fillRect(0, 0, 1024, 12); c.fillRect(0, 244, 1024, 12);
    }),
    totem: painted(256, 1024, (c) => {
      c.fillStyle = "#1d57a6"; c.fillRect(0, 0, 256, 1024); c.fillStyle = "#fff"; c.fillRect(0, 0, 256, 250);
      c.fillStyle = "#1d57a6"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 104px ${FONT}`; c.fillText("捷運", 128, 90); c.font = "900 64px Arial, sans-serif"; c.fillText("MRT", 128, 192);
      c.fillStyle = "#fff"; c.font = `900 128px ${FONT}`; [..."西門站"].forEach((ch, i) => c.fillText(ch, 128, 350 + i * 145));
      c.fillStyle = "#f6c51f"; c.fillRect(48, 780, 160, 190); c.fillStyle = "#17222f"; c.font = "900 160px Arial, sans-serif"; c.fillText("6", 128, 882);
    }),
    spot: glow(),
  }), []);
  const cream = "#eadfc0";

  return (
    <group>
      {/* Bệ và bậc thang */}
      <mesh position={[(X1 + X2) / 2, FLOOR / 2, MID]}><boxGeometry args={[X2 - X1, FLOOR, DEPTH]} /><meshLambertMaterial color="#4f4a55" /></mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} position={[S1 + 0.4 * (i + 0.5), ((i + 1) * FLOOR) / 10, (T1 + T2) / 2]}><boxGeometry args={[0.4, ((i + 1) * FLOOR) / 5, T2 - T1]} /><meshLambertMaterial color={i % 2 ? "#b5ab95" : "#c7bda6"} /></mesh>
      ))}
      {[T1 + 0.12, (T1 + T2) / 2, T2 - 0.12].map((z) => (
        <group key={z}>
          <mesh position={[S1 + 1, 1.42, z]} rotation-z={Math.atan2(FLOOR, 2)}><cylinderGeometry args={[0.035, 0.035, 2.2, 8]} /><meshLambertMaterial color="#c9c7d1" /></mesh>
          <mesh position={[S1 + 1, 1.42, z]} rotation-z={Math.PI / 2 + Math.atan2(FLOOR, 2)}><cylinderGeometry args={[0.035, 0.035, 2.2, 8]} /><meshLambertMaterial color="#d6d4dd" /></mesh>
          {[0.1, 1, 1.9].map((x) => <mesh key={x} position={[S1 + x, 0.48 + (x * FLOOR) / 2, z]}><cylinderGeometry args={[0.03, 0.03, 0.96, 8]} /><meshLambertMaterial color="#c9c7d1" /></mesh>)}
        </group>
      ))}
      {/* Tường kem có dải cửa kính sáng đèn */}
      {[Z1 + 0.12, Z2 - 0.12].map((z, i) => (
        <group key={z}>
          <mesh position={[(X1 + X2) / 2 + 0.6, (FLOOR + WALL) / 2, z]}><boxGeometry args={[X2 - X1 - 1.2, WALL - FLOOR, 0.24]} /><meshLambertMaterial color={cream} /></mesh>
          <mesh position={[(X1 + X2) / 2, 2.35, z + (i ? 0.13 : -0.13)]} rotation-y={i ? 0 : Math.PI}><planeGeometry args={[8.6, 1.35]} /><meshBasicMaterial map={t.window} /></mesh>
        </group>
      ))}
      <mesh position={[X2 - 0.12, (FLOOR + WALL) / 2, MID]}><boxGeometry args={[0.24, WALL - FLOOR, DEPTH]} /><meshLambertMaterial color={cream} /></mesh>
      {[Z1 + 0.35, Z2 - 0.35].map((z) => <mesh key={z} position={[X1 + 0.35, (FLOOR + WALL) / 2, z]}><boxGeometry args={[0.7, WALL - FLOOR, 0.7]} /><meshLambertMaterial color={cream} /></mesh>)}
      <mesh position={[X1 + 2.6, (FLOOR + WALL) / 2, MID]} rotation-y={-Math.PI / 2}><planeGeometry args={[DEPTH - 0.4, WALL - FLOOR]} /><meshBasicMaterial map={t.inside} /></mesh>
      <mesh geometry={roof}><meshLambertMaterial color="#f3ead0" emissive="#6b4a2a" emissiveIntensity={0.25} /></mesh>
      <mesh position={[X1 - 1.23, WALL + 0.42, MID]} rotation-y={-Math.PI / 2}><planeGeometry args={[6.1, 0.95]} /><meshBasicMaterial map={t.sign} toneMapped={false} /></mesh>
      {/* Ánh đèn hắt ra sân */}
      <mesh position={[S1 - 1.4, 0.04, MID]} rotation-x={-Math.PI / 2} renderOrder={1}><planeGeometry args={[8, 9]} /><meshBasicMaterial map={t.spot} color="#ffcf8f" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      {/* Trụ báo ga */}
      <mesh position={[12.2, 1.9, Z2 + 1.6]}><boxGeometry args={[0.95, 3.8, 0.22]} /><meshLambertMaterial color="#1d57a6" /></mesh>
      {[0, Math.PI].map((a) => <mesh key={a} position={[12.2, 1.9, Z2 + 1.6 + (a ? -0.115 : 0.115)]} rotation-y={a}><planeGeometry args={[0.9, 3.7]} /><meshBasicMaterial map={t.totem} /></mesh>)}
    </group>
  );
}
