"use client";

// Các quán đi vào được: nội thất, cửa kính tự trượt, khói bếp.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { looks } from "../../data/facades";
import { rooms } from "../../data/interiors";
import { buildings, type Building } from "../../data/mapLayout";
import { playerAt } from "../player/Player";
import { signboard } from "../world/facade/draw";
import { glow, painted } from "../world/paint";
import type { Interior as InteriorParts } from "./kit";
import { buildNet } from "./net";
import { buildPopmart } from "./popmart";
import { buildSeven } from "./seven";
import Stalls from "./Stalls";
import { buildTiantianli, POTS } from "./tiantianli";
import { buildWatsons } from "./watsons";
import { buildXingfutang, WOK } from "./xingfutang";

const SEE = 42; // xa hơn mức này (mét) thì không vẽ bên trong quán
const NEAR = 9; // ngoài phố, xa cửa hơn mức này thì bỏ các món nhỏ

// Đoạn thẳng từ nhân vật tới camera có đi qua chỗ đặt kệ không
function covers([x1, z1, x2, z2]: readonly number[], ax: number, az: number, bx: number, bz: number) {
  const g = 0.45, dx = bx - ax, dz = bz - az;
  let t0 = 0, t1 = 1;
  for (const [p, d, lo, hi] of [[ax, dx, x1 - g, x2 + g], [az, dz, z1 - g, z2 + g]]) {
    if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue; }
    const a = (lo - p) / d, b = (hi - p) / d;
    t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
  }
  return t0 < t1 && t1 > 0.02;
}

// Kệ giữa quán: tự mờ đi khi che mất nhân vật
function Shelf({ rect, built, close }: InteriorParts["see"][number] & { close: () => boolean }) {
  const fade = useRef(1), fine = useRef<THREE.Mesh>(null);
  const m = useMemo(() => ({
    matte: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }),
    labels: new THREE.MeshBasicMaterial({ map: built.map, vertexColors: true, transparent: true }),
  }), [built]);
  useFrame(({ camera }, dt) => {
    if (fine.current) fine.current.visible = close();
    const hide = playerAt.room !== null && covers(rect, playerAt.x, playerAt.z, camera.position.x, camera.position.z);
    fade.current += ((hide ? 0.1 : 1) - fade.current) * (1 - Math.exp(-12 * Math.min(dt, 0.05)));
    if (!hide && fade.current > 0.97) fade.current = 1;
    for (const x of [m.matte, m.labels]) { x.opacity = fade.current; x.depthWrite = fade.current > 0.6; }
  });
  return <><mesh geometry={built.matte} material={m.matte} /><mesh ref={fine} geometry={built.fine} material={m.matte} /><mesh geometry={built.labels} material={m.labels} /></>;
}

function Interior({ id, build }: { id: string; build: () => InteriorParts }) {
  const shop = buildings.find((b) => b.id === id)!, door = shop.door!;
  const group = useRef<THREE.Group>(null), fine = useRef<THREE.Mesh>(null), attic = useRef<THREE.Mesh>(null);
  const { base, see } = useMemo(build, [build]);
  const m = useMemo(() => ({
    matte: new THREE.MeshBasicMaterial({ vertexColors: true }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    glass: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false }),
    labels: new THREE.MeshBasicMaterial({ map: base.map, vertexColors: true }),
    attic: new THREE.MeshBasicMaterial({ color: new THREE.Color(base.top).multiplyScalar(0.48), side: THREE.BackSide }),
  }), [base]);
  // Nắp trên trần: chỉ hiện khi ở trong quán, để không thấy khoảng hở phía trên
  const lid = useMemo(() => {
    const xs = shop.poly.map((p) => p[0]), zs = shop.poly.map((p) => p[1]), c = rooms[id].ceiling, x1 = Math.min(...xs), x2 = Math.max(...xs), z1 = Math.min(...zs), z2 = Math.max(...zs);
    return new THREE.BoxGeometry(x2 - x1 - 0.1, 4, z2 - z1 - 0.1).translate((x1 + x2) / 2, c + 2.02, (z1 + z2) / 2);
  }, [shop, id]);
  // Đang ở trong một quán thì chỉ vẽ món nhỏ của quán đó
  const close = () => (playerAt.room ? playerAt.room === id : Math.hypot(playerAt.x - door.x, playerAt.z - door.z) < NEAR);
  useFrame(() => {
    if (fine.current) fine.current.visible = close();
    if (group.current) group.current.visible = Math.hypot(playerAt.x - door.x, playerAt.z - door.z) < SEE;
    if (attic.current) attic.current.visible = playerAt.room === id;
  });
  return (
    <>
      <group ref={group}>
        <mesh geometry={base.matte} material={m.matte} />
        <mesh ref={fine} geometry={base.fine} material={m.matte} />
        <mesh geometry={base.glow} material={m.glow} />
        <mesh geometry={base.labels} material={m.labels} />
        <mesh geometry={base.glass} material={m.glass} renderOrder={1} />
        {see.map((s) => <Shelf key={s.rect.join()} {...s} close={close} />)}
      </group>
      <mesh ref={attic} geometry={lid} material={m.attic} visible={false} />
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

// Khói bốc lên từ chảo và nồi
function Steam({ x, y, z }: { x: number; y: number; z: number }) {
  const puffs = useRef<THREE.Group>(null);
  const map = useMemo(glow, []);
  useFrame(({ clock }) => {
    if (!puffs.current) return;
    puffs.current.visible = Math.hypot(playerAt.x - x, playerAt.z - z) < 25;
    if (!puffs.current.visible) return;
    puffs.current.children.forEach((o, i) => {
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
      <Interior id="popmart" build={buildPopmart} />
      <Interior id="tiantianli" build={buildTiantianli} />
      <Interior id="net" build={buildNet} />
      <Interior id="watsons" build={buildWatsons} />
      <Stalls />
      <Steam {...WOK} />
      {POTS.map((p) => <Steam key={p.z} {...p} />)}
    </>
  );
}
