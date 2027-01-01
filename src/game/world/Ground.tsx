"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { rainbow } from "../../data/mapLayout";
import { FONT, grains, painted, seeded, slabs } from "./paint";

type Rect = [number, number, number, number]; // x1, z1, x2, z2

// Một mảng đất phẳng. tile = hoa văn lặp lại sau mỗi bao nhiêu mét
function Patch({ rect: [x1, z1, x2, z2], map, tile, color = "#ffffff", layer = 0 }: { rect: Rect; map?: THREE.Texture; tile?: number; color?: string; layer?: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(x2 - x1, z2 - z1).rotateX(-Math.PI / 2).translate((x1 + x2) / 2, layer * 0.006, (z1 + z2) / 2);
    if (tile) {
      const p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, -p.getZ(i) / tile);
    }
    return g;
  }, [x1, z1, x2, z2, tile, layer]);
  return (
    <mesh geometry={geometry}>
      <meshLambertMaterial map={map} color={color} polygonOffset={layer > 0} polygonOffsetFactor={-layer} polygonOffsetUnits={-layer * 2} />
    </mesh>
  );
}

export default function Ground() {
  const t = useMemo(() => {
    const repeat = (x: THREE.Texture) => { x.wrapS = x.wrapT = THREE.RepeatWrapping; return x; };
    return {
      street: repeat(slabs([104, 101, 112], 8, 4, 11)),
      plaza: repeat(slabs([150, 146, 152], 6, 3, 29)),
      asphalt: repeat(grains("#4b4953", 6000, 0.09)),
      terrazzo: repeat(grains("#76727c", 9000, 0.16)),
      granite: repeat(grains("#aaa6ae", 5000, 0.12)),
      rainbow: painted(1536, 1024, (c) => {
        rainbow.colors.forEach((color, i) => { c.fillStyle = color; c.fillRect(i * 256, 0, 256, 1024); });
        // chữ TAIPEI đọc xuôi khi đứng trong phố nhìn ra
        c.fillStyle = "#fff"; c.font = `900 210px Arial, ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle";
        [...rainbow.text].forEach((ch, i) => { c.save(); c.translate(i * 256 + 128, 512); c.rotate(Math.PI); c.scale(1, 1.25); c.fillText(ch, 0, 0); c.restore(); });
        const r = seeded(77); // vết mòn của sơn
        for (let i = 0; i < 5200; i++) { c.fillStyle = `rgba(60,55,66,${0.05 + r() * 0.13})`; const w = 1 + r() * 5; c.fillRect(r() * 1536, r() * 1024, w, 1 + r() * 3); }
      }),
      // viên gạch vàng có chấm nổi dẫn đường cho người khiếm thị
      guide: repeat(painted(128, 128, (c) => { c.fillStyle = "#c9a04a"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#e3bd66"; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(16 + i * 32, 16 + j * 32, 9, 0, 7); c.fill(); } })),
    };
  }, []);

  const checks = useMemo(() => {
    const list: Rect[] = [];
    for (const z of [12, 31, 40, -18, -27]) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) list.push([-2 + i, z + j, -1 + i, z + j + 1]);
    return list;
  }, []);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.05}><planeGeometry args={[320, 320]} /><meshLambertMaterial color="#2c2938" /></mesh>
      {/* Phố Hanzhong, phố Emei, hẻm */}
      <Patch rect={[-6, 9, 6, 50]} map={t.street} tile={4} />
      <Patch rect={[-6, -50, 6, -9]} map={t.street} tile={4} />
      <Patch rect={[-50, -5, -11, 5]} map={t.street} tile={4} />
      <Patch rect={[11, -5, 50, 5]} map={t.street} tile={4} />
      <Patch rect={[16, 5, 20, 50]} map={t.asphalt} tile={5} />
      {/* Ngã tư nền hạt đá với các vòng cung */}
      <Patch rect={[-11, -9, 11, 9]} map={t.terrazzo} tile={3} />
      {[4.2, 7.6].map((r) => (
        <mesh key={r} rotation-x={-Math.PI / 2} position-y={0.008}><ringGeometry args={[r, r + 0.16, 72]} /><meshLambertMaterial color="#b9b4bf" polygonOffset polygonOffsetFactor={-1} /></mesh>
      ))}
      {/* Viền đá sáng chạy dọc hai bên và các ô bàn cờ */}
      {([[-3.9, 10, -3.3, 48.4], [3.3, 10, 3.9, 48.4], [-3.9, -44, -3.3, -10], [3.3, -44, 3.9, -10], [-50, -3.2, -12, -2.7], [-50, 2.7, -12, 3.2], [12, -3.2, 50, -2.7], [12, 2.7, 50, 3.2]] as Rect[]).map((r) => <Patch key={r.join()} rect={r} map={t.granite} tile={2} layer={1} />)}
      {checks.map((r) => <Patch key={r.join()} rect={r} map={t.granite} tile={2} layer={1} />)}
      {/* Quảng trường trước ga và mặt đường xe chạy */}
      <Patch rect={[-9, 50, 62, 72]} map={t.plaza} tile={4.5} />
      <Patch rect={[-6, 50, 6, 72]} map={t.asphalt} tile={5} layer={1} />
      <Patch rect={[-80, 72, 80, 92]} map={t.asphalt} tile={5} />
      <Patch rect={[-80, 92, 80, 112]} map={t.plaza} tile={4.5} color="#9c96a6" />
      <Patch rect={rainbow.rect as Rect} map={t.rainbow} layer={3} />
      {Array.from({ length: 8 }, (_, i) => <Patch key={i} rect={[-5.6 + i * 1.45, 67.5, -4.85 + i * 1.45, 71.3]} color="#e9e5ee" layer={2} />)}
      {Array.from({ length: 27 }, (_, i) => <Patch key={i} rect={[-78 + i * 6, 81.9, -75 + i * 6, 82.1]} color="#e9e5ee" layer={1} />)}
      <Patch rect={[8, 53.6, 34, 54.2]} map={t.guide} tile={0.6} layer={1} />
      <Patch rect={[10.2, 54.2, 10.8, 62]} map={t.guide} tile={0.6} layer={1} />
    </group>
  );
}
