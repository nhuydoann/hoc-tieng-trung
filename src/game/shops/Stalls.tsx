"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { stalls } from "../../data/mapLayout";
import { playerAt } from "../player/Player";
import { glow } from "../world/paint";
import { builders } from "./stalls";

const LIGHT = { chicken: "#ffb45a", tanghulu: "#ffcf8a", claw: "#ff8ad6" };

function Stall({ id, rect, face }: { id: keyof typeof builders; rect: number[]; face: readonly number[] }) {
  const group = useRef<THREE.Group>(null), fine = useRef<THREE.Mesh>(null);
  const x = (rect[0] + rect[2]) / 2, z = (rect[1] + rect[3]) / 2;
  const built = useMemo(() => builders[id](), [id]);
  const m = useMemo(() => ({
    matte: new THREE.MeshBasicMaterial({ vertexColors: true }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    glass: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }),
    labels: new THREE.MeshBasicMaterial({ map: built.map, vertexColors: true }),
    pool: new THREE.MeshBasicMaterial({ map: glow(), color: LIGHT[id], transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
  }), [built, id]);
  useFrame(() => {
    const d = Math.hypot(playerAt.x - x, playerAt.z - z);
    if (group.current) group.current.visible = d < 60;
    if (fine.current) fine.current.visible = !playerAt.room && d < 11;
  });
  return (
    <group ref={group}>
      <mesh geometry={built.matte} material={m.matte} />
      <mesh ref={fine} geometry={built.fine} material={m.matte} />
      <mesh geometry={built.glow} material={m.glow} />
      <mesh geometry={built.labels} material={m.labels} />
      <mesh geometry={built.glass} material={m.glass} renderOrder={1} />
      <mesh material={m.pool} position={[x + face[0] * 1.5, 0.05, z + face[1] * 1.5]} rotation-x={-Math.PI / 2} renderOrder={1}><planeGeometry args={[6, 6]} /></mesh>
    </group>
  );
}

export default function Stalls() {
  return <>{stalls.map((s) => <Stall key={s.id} id={s.id as keyof typeof builders} rect={s.rect} face={s.face} />)}</>;
}
