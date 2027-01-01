"use client";

// Cột đèn, cây, cọc chắn, trụ quảng cáo, dây đèn và rào ở cuối đường.
import { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bollards, bounds, pillars, poles, trees } from "../../data/mapLayout";
import Instanced, { place } from "./Instanced";
import { FONT, glow, painted, seeded } from "./paint";

const YELLOW = "#f4ae1c", TEAL = "#3fc4ae";
const facing = (street: string, x: number, z: number) => (street === "H" ? (x < 0 ? 0 : Math.PI) : z < 0 ? -Math.PI / 2 : Math.PI / 2);

export default function Props() {
  const g = useMemo(() => {
    const r = seeded(5);
    const arm = new THREE.BoxGeometry(2.1, 0.24, 0.24).translate(0.95, 0, 0).rotateZ(0.5).translate(0, 4.75, 0);
    const post = mergeGeometries([new THREE.BoxGeometry(0.24, 4.9, 0.24).translate(0, 2.45, 0), new THREE.CylinderGeometry(0.19, 0.24, 1.1, 14).translate(0, 0.55, 0), arm])!;
    const lamp = new THREE.BoxGeometry(1.1, 0.05, 0.17).translate(1.25, -0.14, 0).rotateZ(0.5).translate(0, 4.75, 0);
    const leaf = mergeGeometries(([[0, 5.3, 0, 1.35], [0.8, 4.75, 0.35, 0.95], [-0.72, 4.85, -0.4, 1.0], [0.1, 4.6, -0.8, 0.85], [-0.25, 4.6, 0.8, 0.85]] as const).map(([x, y, z, s]) => {
      const raw = new THREE.IcosahedronGeometry(s, 4);
      raw.deleteAttribute("uv"); raw.deleteAttribute("normal");
      const b = mergeVertices(raw, 1e-3), p = b.attributes.position;
      for (let i = 0; i < p.count; i++) { const k = 1 + 0.1 * Math.sin(p.getX(i) * 6 + x * 9) * Math.sin(p.getY(i) * 5 + z) * Math.cos(p.getZ(i) * 5) + 0.03 * Math.cos(p.getZ(i) * 13 + p.getY(i) * 9); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.86, p.getZ(i) * k); }
      b.computeVertexNormals();
      return b.translate(x, y, z);
    }))!;
    const trunk = mergeGeometries([new THREE.CylinderGeometry(0.11, 0.2, 4.4, 9).translate(0, 2.2, 0), new THREE.CylinderGeometry(0.05, 0.08, 1.4, 6).rotateZ(-0.7).translate(0.42, 4.2, 0.1), new THREE.CylinderGeometry(0.05, 0.08, 1.4, 6).rotateZ(0.7).translate(-0.42, 4.2, -0.1)])!;
    const grate = new THREE.BoxGeometry(1.3, 0.02, 1.3).translate(0, 0.014, 0);
    const crown = mergeGeometries([new THREE.TorusGeometry(1.05, 0.07, 8, 32).rotateX(Math.PI / 2).translate(0, 5.5, 0), new THREE.TorusGeometry(0.62, 0.05, 8, 24).rotateX(Math.PI / 2).translate(0, 4.4, 0), ...[0, 1, 2, 3].map((i) => new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6).rotateZ(-0.42).translate(0.78, 4.95, 0).rotateY((i * Math.PI) / 2)), new THREE.CylinderGeometry(0.42, 0.5, 0.7, 20).translate(0, 4.15, 0), new THREE.CylinderGeometry(0.72, 0.78, 0.18, 24).translate(0, 0.09, 0)])!;

    // Dây đèn: những sợi võng ngang phố, có nhánh rủ xuống như trong ảnh
    const bulbs: number[] = [], wires: number[] = [];
    for (let z = 11.5; z < 48; z += 2.6) {
      const za = z + (r() - 0.5) * 1.4, zb = z + (r() - 0.5) * 1.4, sag = 0.7 + r() * 0.5;
      const at = (t: number): [number, number, number] => [-6 + 12 * t, 6.9 - sag * 4 * t * (1 - t), za + (zb - za) * t];
      for (let i = 0; i < 26; i++) {
        const [x, y, zz] = at(i / 26), [a, b, c] = at((i + 1) / 26);
        wires.push(x, y, zz, a, b, c);
        bulbs.push(x, y, zz);
        if (i % 2 === 0) { const drop = 1 + Math.floor(r() * 4); for (let k = 1; k <= drop; k++) bulbs.push(x + (r() - 0.5) * 0.05, y - k * 0.19, zz); }
      }
    }
    for (const [x, z] of trees) if (z > 9) for (let i = 0; i < 34; i++) bulbs.push(x + Math.cos(i * 0.75) * 0.2, 0.5 + i * 0.11, z + Math.sin(i * 0.75) * 0.2);
    const bulb = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(bulbs, 3));
    const wire = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(wires, 3));
    return { post, lamp, leaf, trunk, grate, crown, bulb, wire, pool: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2) };
  }, []);

  const m = useMemo(() => {
    const spot = glow();
    const poster = painted(1024, 1024, (c) => { // hình vẽ riêng: ly trà và chữ
      c.fillStyle = "#f0833a"; c.fillRect(0, 0, 1024, 1024);
      c.fillStyle = "#ffd9a0"; for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) { c.beginPath(); c.arc(42 + i * 85 + (j % 2) * 42, 90 + j * 170, 7, 0, 7); c.fill(); }
      for (let i = 0; i < 4; i++) {
        const x = 128 + i * 256;
        c.fillStyle = "#7a2f16"; c.font = `900 118px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle";
        [..."西門町"].forEach((ch, k) => c.fillText(ch, x, 150 + k * 128));
        c.fillStyle = "#fff6e6"; c.beginPath(); c.moveTo(x - 62, 600); c.lineTo(x + 62, 600); c.lineTo(x + 44, 850); c.lineTo(x - 44, 850); c.fill();
        c.fillStyle = "#c98a55"; c.beginPath(); c.moveTo(x - 58, 650); c.lineTo(x + 58, 650); c.lineTo(x + 44, 850); c.lineTo(x - 44, 850); c.fill();
        c.fillStyle = "#4a2214"; for (let k = 0; k < 11; k++) { c.beginPath(); c.arc(x - 30 + (k % 4) * 20, 838 - Math.floor(k / 4) * 20, 9, 0, 7); c.fill(); }
        c.fillStyle = "#dd3a2c"; c.fillRect(x + 8, 530, 14, 90); c.fillRect(x - 72, 590, 144, 18);
      }
    });
    poster.wrapS = THREE.RepeatWrapping;
    return {
      paint: new THREE.MeshLambertMaterial({ color: "#ffffff", emissive: "#7a4a10", emissiveIntensity: 0.25 }),
      lamp: new THREE.MeshBasicMaterial({ color: "#fff0cf", toneMapped: false }),
      pool: new THREE.MeshBasicMaterial({ map: spot, color: "#ffbf73", transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
      leaf: new THREE.MeshLambertMaterial({ color: "#6faf5c", emissive: "#1d3a1c", emissiveIntensity: 0.6 }),
      trunk: new THREE.MeshLambertMaterial({ color: "#6b5346" }),
      dark: new THREE.MeshLambertMaterial({ color: "#35313d" }),
      metal: new THREE.MeshLambertMaterial({ color: "#a9a7b3" }),
      poster: new THREE.MeshLambertMaterial({ map: poster, emissiveMap: poster, emissive: "#ffffff", emissiveIntensity: 0.42 }),
      orange: new THREE.MeshLambertMaterial({ color: "#f4a21c", emissive: "#f4a21c", emissiveIntensity: 0.35 }),
      white: new THREE.MeshLambertMaterial({ color: "#f3eef4" }),
      red: new THREE.MeshLambertMaterial({ color: "#d8382b", emissive: "#d8382b", emissiveIntensity: 0.25 }),
      bulb: new THREE.PointsMaterial({ map: spot, size: 0.17, color: "#fff1cc", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }),
      wire: new THREE.LineBasicMaterial({ color: "#5d5570", transparent: true, opacity: 0.55 }),
    };
  }, []);

  const at = useMemo(() => {
    const pole = poles.map((p) => place(p.x, 0, p.z, facing(p.street, p.x, p.z)));
    const pool = poles.map((p) => { const a = facing(p.street, p.x, p.z); return place(p.x + Math.cos(a) * 1.7, 0.035, p.z - Math.sin(a) * 1.7, 0, 7.5); });
    const edge: THREE.Matrix4[] = []; // hàng cọc dọc mép đường lớn
    for (let x = -8; x <= 34; x += 1.9) if (x < -6.2 || x > 6.2) edge.push(place(x, 0, bounds.z2 + 0.15));
    const fence: THREE.Matrix4[] = [];
    for (let i = 0; i < 6; i++) fence.push(place(-5 + i * 2, 0, bounds.z1 - 0.2));
    for (let i = 0; i < 5; i++) { fence.push(place(bounds.x1 - 0.2, 0, -4 + i * 2, Math.PI / 2)); fence.push(place(bounds.x2 + 0.2, 0, -4 + i * 2, Math.PI / 2)); }
    for (let i = 0; i < 6; i++) fence.push(place(-5 + i * 2, 0, bounds.z2 + 0.1));
    for (let i = 0; i < 10; i++) fence.push(place(bounds.x2 + 0.2, 0, 51 + i * 2.15, Math.PI / 2));
    return {
      pole, pool, edge: [...edge, ...bollards.map((p) => place(p[0], 0, p[1]))], fence,
      tree: trees.map((p, i) => place(p[0], 0, p[1], i * 1.7, 0.92 + (i % 4) * 0.06)),
      pillar: pillars.map((p, i) => place(p[0], 0, p[1], i * 0.9)),
    };
  }, []);

  const s = useMemo(() => ({
    bollard: new THREE.CylinderGeometry(0.13, 0.2, 0.72, 14).translate(0, 0.36, 0), band: new THREE.CylinderGeometry(0.145, 0.145, 0.1, 14).translate(0, 0.66, 0),
    drum: new THREE.CylinderGeometry(0.58, 0.58, 3.6, 28, 1, true).translate(0, 2, 0),
    board: mergeGeometries([new THREE.BoxGeometry(1.7, 0.2, 0.05).translate(0, 0.85, 0), new THREE.BoxGeometry(1.7, 0.2, 0.05).translate(0, 0.45, 0)])!,
    legs: mergeGeometries([-0.7, 0.7].map((x) => new THREE.BoxGeometry(0.08, 1, 0.08).translate(x, 0.5, 0)))!,
    stripe: mergeGeometries([0.85, 0.45].flatMap((y) => [-0.55, 0, 0.55].map((x) => new THREE.BoxGeometry(0.26, 0.2, 0.06).translate(x, y, 0))))!,
  }), []);
  const colors = useMemo(() => poles.map((p) => (p.street === "H" ? YELLOW : TEAL)), []);

  return (
    <group>
      <Instanced geometry={g.post} material={m.paint} at={at.pole} colors={colors} />
      <Instanced geometry={g.lamp} material={m.lamp} at={at.pole} />
      <Instanced geometry={g.pool} material={m.pool} at={at.pool} order={1} />
      <Instanced geometry={g.trunk} material={m.trunk} at={at.tree} />
      <Instanced geometry={g.leaf} material={m.leaf} at={at.tree} />
      <Instanced geometry={g.grate} material={m.dark} at={at.tree} />
      <Instanced geometry={s.drum} material={m.poster} at={at.pillar} />
      <Instanced geometry={g.crown} material={m.metal} at={at.pillar} />
      <Instanced geometry={s.bollard} material={m.dark} at={at.edge} />
      <Instanced geometry={s.band} material={m.orange} at={at.edge} />
      <Instanced geometry={s.board} material={m.white} at={at.fence} />
      <Instanced geometry={s.stripe} material={m.red} at={at.fence} />
      <Instanced geometry={s.legs} material={m.dark} at={at.fence} />
      <points geometry={g.bulb} material={m.bulb} />
      <lineSegments geometry={g.wire} material={m.wire} />
    </group>
  );
}
