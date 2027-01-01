"use client";

// Cổng chào 西門町 ở đầu phố. Hình trên cổng tự vẽ: bầu trời sao và hành tinh.
import { useMemo } from "react";
import * as THREE from "three";
import { gate } from "../../data/mapLayout";
import { FONT, glow, painted, seeded } from "./paint";

const [LX1, LX2] = gate.postL, [RX1, RX2] = gate.postR, H = gate.h, C = gate.clear, Z = gate.z, D = gate.depth;

export default function Gate() {
  const body = useMemo(() => {
    const s = new THREE.Shape(); // chữ U úp ngược, góc trong bo tròn
    s.moveTo(LX1, 0); s.lineTo(LX2, 0); s.lineTo(LX2, C - 0.9);
    s.quadraticCurveTo(LX2, C, LX2 + 0.9, C); s.lineTo(RX1 - 0.9, C); s.quadraticCurveTo(RX1, C, RX1, C - 0.9);
    s.lineTo(RX1, 0); s.lineTo(RX2, 0); s.lineTo(RX2, H); s.lineTo(LX1, H); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, Z - D / 2);
    const uv = g.attributes.uv, p = g.attributes.position; // dán hình phủ kín mặt cổng, hai mặt bên lấy màu viền
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const side = Math.abs(n.getZ(i)) < 0.5, x = (p.getX(i) - LX1) / (RX2 - LX1);
      uv.setXY(i, side ? 0.004 : n.getZ(i) > 0 ? x : 1 - x, p.getY(i) / H);
    }
    return g;
  }, []);
  const t = useMemo(() => {
    const art = painted(2048, 1195, (c) => {
      const g = c.createLinearGradient(0, 0, 2048, 1195); g.addColorStop(0, "#241a52"); g.addColorStop(0.5, "#4b2b8c"); g.addColorStop(1, "#1f1a4a");
      c.fillStyle = g; c.fillRect(0, 0, 2048, 1195); c.fillStyle = "#2b2060"; c.fillRect(0, 0, 20, 1195);
      const r = seeded(9);
      for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.75})`; c.beginPath(); c.arc(30 + r() * 2000, r() * 1195, 0.8 + r() * 2.6, 0, 7); c.fill(); }
      const planet = (x: number, y: number, s: number, a: string, b: string, ring: string) => {
        c.save(); c.translate(x, y); c.rotate(-0.35);
        c.strokeStyle = ring; c.lineWidth = s * 0.13; c.beginPath(); c.ellipse(0, 0, s * 1.75, s * 0.42, 0, Math.PI, 2 * Math.PI); c.stroke();
        const k = c.createLinearGradient(-s, -s, s, s); k.addColorStop(0, a); k.addColorStop(1, b); c.fillStyle = k; c.beginPath(); c.arc(0, 0, s, 0, 7); c.fill();
        c.beginPath(); c.ellipse(0, 0, s * 1.75, s * 0.42, 0, 0, Math.PI); c.stroke(); c.restore();
      };
      planet(250, 215, 96, "#ffb3d1", "#c04b9a", "#ffe08a"); planet(1810, 190, 78, "#9ce7ff", "#3a7fd0", "#ffffff"); planet(118, 820, 56, "#ffd98a", "#e2793a", "#fff1c9"); planet(1930, 860, 60, "#c3a8ff", "#6a45c9", "#9ce7ff");
      c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; c.shadowColor = "#ff8ad0"; c.shadowBlur = 34; c.font = `900 150px ${FONT}`; c.fillText("歡迎光臨", 1024, 175);
      c.shadowBlur = 0; c.fillStyle = "#ffe08a"; c.font = `700 62px ${FONT}`; c.fillText("西門徒步區", 1024, 305);
      for (const x of [118, 1930]) { c.fillStyle = "#fff"; c.font = `900 92px ${FONT}`; [..."徒步區"].forEach((ch, i) => c.fillText(ch, x, 470 + i * 108)); }
    });
    const word = painted(1024, 384, (c) => {
      c.clearRect(0, 0, 1024, 384); c.font = `900 300px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
      c.strokeStyle = "#5a2a08"; c.lineWidth = 44; c.strokeText("西門町", 512, 200); c.strokeStyle = "#fff3cf"; c.lineWidth = 18; c.strokeText("西門町", 512, 200); c.fillStyle = "#ffb524"; c.fillText("西門町", 512, 200);
    });
    return { art, word, spot: glow() };
  }, []);

  return (
    <group>
      <mesh geometry={body}><meshLambertMaterial map={t.art} emissiveMap={t.art} emissive="#ffffff" emissiveIntensity={0.55} /></mesh>
      {/* Chữ lớn trên nóc, đọc được từ cả hai phía */}
      {[0, 1].map((i) => (
        <mesh key={i} position={[0, H + 0.95, Z + (i ? -0.06 : 0.06)]} rotation-y={i ? Math.PI : 0}><planeGeometry args={[5.4, 2.02]} /><meshBasicMaterial map={t.word} transparent alphaTest={0.3} toneMapped={false} /></mesh>
      ))}
      {[-2, 2].map((x) => <mesh key={x} position={[x, H + 0.3, Z]}><boxGeometry args={[0.1, 0.7, 0.1]} /><meshLambertMaterial color="#3a3350" /></mesh>)}
      {/* Viền đèn quanh cổng */}
      {[D / 2 + 0.03, -D / 2 - 0.03].map((z) => (
        <group key={z} position={[0, 0, Z + z]}>
          <mesh position={[0, H - 0.05, 0]}><boxGeometry args={[RX2 - LX1, 0.1, 0.05]} /><meshBasicMaterial color="#ffd15c" toneMapped={false} /></mesh>
          <mesh position={[0, C + 0.06, 0]}><boxGeometry args={[RX1 - LX2 - 1.8, 0.08, 0.05]} /><meshBasicMaterial color="#ff8ad0" toneMapped={false} /></mesh>
        </group>
      ))}
      <mesh position={[0, 0.04, Z]} rotation-x={-Math.PI / 2} renderOrder={1}><planeGeometry args={[14, 11]} /><meshBasicMaterial map={t.spot} color="#b77bff" transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
    </group>
  );
}
