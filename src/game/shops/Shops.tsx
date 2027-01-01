"use client";

// Các quán đi vào được: nội thất, cửa kính tự trượt, khói bếp.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { looks } from "../../data/facades";
import { buildings, type Building } from "../../data/mapLayout";
import { playerAt } from "../player/Player";
import { signboard } from "../world/facade/draw";
import { glow, painted } from "../world/paint";
import type { Built } from "./kit";
import { buildSeven } from "./seven";
import { buildXingfutang, WOK } from "./xingfutang";

const SEE = 42; // xa hơn mức này (mét) thì không vẽ đồ bên trong, cho nhẹ máy

function Interior({ id, build }: { id: string; build: () => Built }) {
  const shop = buildings.find((b) => b.id === id)!, door = shop.door!;
  const group = useRef<THREE.Group>(null);
  const room = useMemo(build, [build]);
  const m = useMemo(() => ({
    matte: new THREE.MeshBasicMaterial({ vertexColors: true }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    glass: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false }),
    labels: new THREE.MeshBasicMaterial({ map: room.map, vertexColors: true }),
  }), [room]);
  useFrame(() => { if (group.current) group.current.visible = Math.hypot(playerAt.x - door.x, playerAt.z - door.z) < SEE; });
  return (
    <>
      <group ref={group}>
        <mesh geometry={room.matte} material={m.matte} />
        <mesh geometry={room.glow} material={m.glow} />
        <mesh geometry={room.labels} material={m.labels} />
        <mesh geometry={room.glass} material={m.glass} renderOrder={1} />
      </group>
      <AutoDoor shop={shop} />
    </>
  );
}

// Cửa kính hai cánh, lại gần thì tự trượt sang hai bên
function AutoDoor({ shop }: { shop: Building }) {
  const d = shop.door!, w = d.w / 2, left = useRef<THREE.Group>(null), right = useRef<THREE.Group>(null), open = useRef(0);
  const { frame, glass, tag } = useMemo(() => ({
    frame: new THREE.MeshLambertMaterial({ color: looks[shop.id].trim, emissive: looks[shop.id].trim, emissiveIntensity: 0.25 }),
    glass: new THREE.MeshBasicMaterial({ color: "#d9ecff", transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }),
    tag: new THREE.MeshBasicMaterial({ map: painted(384, 128, (c) => signboard({ t: "自動門", bg: "#c0301c", fg: "#ffffff" }, false)(c, 384, 128)) }),
  }), [shop]);
  useFrame((_, dt) => {
    const near = Math.hypot(playerAt.x - d.x, playerAt.z - d.z) < 2.6;
    open.current += ((near ? 1 : 0) - open.current) * (1 - Math.exp(-7 * Math.min(dt, 0.05)));
    const s = open.current * (w - 0.1);
    left.current?.position.setX(-w / 2 - s);
    right.current?.position.setX(w / 2 + s);
  });
  const panel = (
    <>
      {[-w / 2 + 0.035, w / 2 - 0.035].map((x) => <mesh key={x} material={frame} position={[x, d.h / 2, 0]}><boxGeometry args={[0.07, d.h, 0.05]} /></mesh>)}
      {[0.06, d.h - 0.05].map((y) => <mesh key={y} material={frame} position={[0, y, 0]}><boxGeometry args={[w, y < 1 ? 0.12 : 0.1, 0.05]} /></mesh>)}
      <mesh material={glass} position-y={d.h / 2} renderOrder={2}><planeGeometry args={[w - 0.1, d.h - 0.2]} /></mesh>
    </>
  );
  return (
    <group position={[d.x - d.out[0] * 0.2, 0, d.z - d.out[1] * 0.2]} rotation-y={Math.atan2(d.out[0], d.out[1])}>
      <group ref={left}>{panel}</group>
      <group ref={right}>{panel}<mesh material={tag} position={[0, 1.55, 0.03]}><planeGeometry args={[0.42, 0.14]} /></mesh></group>
    </group>
  );
}

// Khói bốc lên từ chảo trân châu
function Steam({ x, y, z }: { x: number; y: number; z: number }) {
  const puffs = useRef<THREE.Group>(null);
  const map = useMemo(glow, []);
  useFrame(({ clock }) => {
    puffs.current?.children.forEach((o, i) => {
      const t = (clock.elapsedTime * 0.28 + i / 6) % 1, s = o as THREE.Sprite;
      s.position.set(x + Math.sin(i * 2.3 + t * 4) * 0.1, y + 0.2 + t * 1.3, z + Math.cos(i * 1.7 + t * 3) * 0.08);
      s.scale.setScalar(0.35 + t * 0.75);
      s.material.opacity = Math.sin(t * Math.PI) * 0.2;
    });
  });
  return (
    <group ref={puffs}>
      {Array.from({ length: 6 }, (_, i) => <sprite key={i} renderOrder={4}><spriteMaterial map={map} color="#fff6ea" transparent opacity={0} depthWrite={false} /></sprite>)}
    </group>
  );
}

export default function Shops() {
  return (
    <>
      <Interior id="xingfutang" build={buildXingfutang} />
      <Interior id="seven" build={buildSeven} />
      <Steam {...WOK} />
    </>
  );
}
