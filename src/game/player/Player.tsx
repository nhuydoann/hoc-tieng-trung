"use client";

import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { spawn } from "../../data/mapLayout";
import { file } from "../assets";
import { input, movement, running } from "../input";
import { resolve, roomAt, sight } from "./collision";
import { rooms } from "../../data/interiors";
import { crowd, talk } from "../people/state";

const MODEL = "player.glb"; // trong public/ximending, tạo bởi scripts/sculpt-player.ts, cao 1,75 m
const SPEED = 3.1; // mét mỗi giây
const RUN = 5.8; // khi chạy nhanh
const STRIDE = 1.55, RUN_STRIDE = 2.5; // mỗi hai bước đi được bao nhiêu mét
const GRAVITY = 15, JUMP = 4.9, JUMP_IN = 3.7; // nhảy cao khoảng 0,8 m ngoài phố, 0,45 m trong quán

export const playerAt = { x: spawn.x, z: spawn.z, room: null as string | null };

const turn = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

export default function Player({ onReady }: { onReady: () => void }) {
  const { scene } = useGLTF(file(MODEL), false, false);
  const root = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null), shadow = useRef<THREE.Mesh>(null);
  const s = useRef({ x: spawn.x, z: spawn.z, angle: Math.atan2(spawn.face[0], spawn.face[1]), speed: 0, run: 0, pace: SPEED, y: 0, vy: 0, air: 0, land: 0, talk: 0, phase: 0, time: 0, blink: 2, dist: 5.4, look: new THREE.Vector3() });

  const rig = useMemo(() => {
    const get = (name: string) => scene.getObjectByName(name) as THREE.Object3D;
    const names = ["hips", "spine", "head", "armL", "foreL", "armR", "foreR", "legL", "shinL", "footL", "legR", "shinR", "footR"] as const;
    const bones = Object.fromEntries(names.map((n) => [n, get(n)])) as Record<(typeof names)[number], THREE.Object3D>;
    scene.traverse((o) => { o.frustumCulled = false; });
    return { bones, hipsY: bones.hips.position.y, open: get("eyesOpen"), closed: get("eyesClosed") };
  }, [scene]);

  useEffect(() => {
    playerAt.x = spawn.x; playerAt.z = spawn.z;
    onReady();
  }, [onReady]);

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05), p = s.current, b = rig.bones;
    p.time += dt;

    // Đi theo hướng camera đang nhìn
    const [mx, my] = movement();
    const amount = Math.hypot(mx, my);
    const sin = Math.sin(input.yaw), cos = Math.cos(input.yaw);
    const dx = mx * cos - my * sin, dz = -mx * sin - my * cos;
    p.pace += ((running() ? RUN : SPEED) - p.pace) * (1 - Math.exp(-8 * dt));
    const steps = Math.ceil((p.pace * dt) / 0.12); // chia nhỏ quãng đường để chạy nhanh không lọt qua tường mỏng
    let nx = p.x, nz = p.z;
    for (let i = 0; i < steps; i++) [nx, nz] = resolve(nx + (dx * p.pace * dt) / steps, nz + (dz * p.pace * dt) / steps);
    const moved = Math.hypot(nx - p.x, nz - p.z);
    p.x = playerAt.x = nx;
    p.z = playerAt.z = nz;
    playerAt.room = roomAt(nx, nz);
    if (amount > 0.05) p.angle = turn(p.angle, Math.atan2(dx, dz), 1 - Math.exp(-12 * dt));
    // Đang nói chuyện: quay mặt lại, camera nhìn qua vai
    const who = talk.id ? crowd.get(talk.id) : undefined;
    p.talk += ((who ? 1 : 0) - p.talk) * (1 - Math.exp(-5 * dt));
    if (who && amount <= 0.05) {
      const a = Math.atan2(who.x - p.x, who.z - p.z);
      p.angle = turn(p.angle, a, 1 - Math.exp(-9 * dt));
      if (performance.now() - talk.since < 1300) { input.yaw = turn(input.yaw, a + Math.PI + 0.78, 1 - Math.exp(-6 * dt)); input.pitch += (0.06 - input.pitch) * (1 - Math.exp(-6 * dt)); }
    }
    p.speed += (Math.min(1, moved / dt / SPEED) - p.speed) * (1 - Math.exp(-10 * dt));
    p.run += (Math.max(0, Math.min(1, (moved / dt - SPEED) / (RUN - SPEED))) - p.run) * (1 - Math.exp(-9 * dt));
    p.phase += (moved / (STRIDE + (RUN_STRIDE - STRIDE) * p.run)) * Math.PI * 2;

    // Nhảy: bấm sớm một chút trước khi chạm đất vẫn tính
    if (p.y === 0 && performance.now() - input.jumpAt < 140) { p.vy = playerAt.room ? JUMP_IN : JUMP; p.y = 1e-4; input.jumpAt = -1e4; }
    if (p.y > 0) {
      p.y += p.vy * dt; p.vy -= GRAVITY * dt;
      if (p.y <= 0) { p.y = 0; p.vy = 0; p.land = 1; }
    }
    p.land *= Math.exp(-9 * dt);
    p.air += ((p.y > 0 ? 1 : 0) - p.air) * (1 - Math.exp(-16 * dt));

    // Dáng đi và dáng đứng thở nhẹ, trộn theo tốc độ
    const w = p.speed * (1 - p.air * 0.85), q = p.run * (1 - p.air), up = p.air, dip = p.land, a = Math.sin(p.phase), c = Math.cos(p.phase), breath = Math.sin(p.time * 2);
    b.hips.position.y = rig.hipsY - w * 0.018 + w * 0.02 * Math.abs(c) + q * (0.045 * Math.abs(c) - 0.02) - dip * 0.05;
    b.hips.rotation.y = w * 0.07 * a;
    b.spine.rotation.set(w * 0.06 + q * 0.17 + dip * 0.16 + breath * 0.008, -w * 0.14 * a, 0);
    b.head.rotation.set(-w * 0.03 - q * 0.13 - up * 0.08 + breath * 0.012, w * 0.07 * a + (1 - w) * Math.sin(p.time * 0.5) * 0.14, (1 - w) * Math.sin(p.time * 0.7) * 0.025);
    const swing = (w * 0.62 + q * 0.28) * a;
    b.legL.rotation.x = -swing - up * 0.75 - dip * 0.35;
    b.legR.rotation.x = swing - up * 0.25 - dip * 0.35;
    b.shinL.rotation.x = w * (0.12 + 0.78 * Math.max(0, c) ** 1.5) + q * (0.15 + 0.6 * Math.max(0, c)) + up * 1.05 + dip * 0.6;
    b.shinR.rotation.x = w * (0.12 + 0.78 * Math.max(0, -c) ** 1.5) + q * (0.15 + 0.6 * Math.max(0, -c)) + up * 0.7 + dip * 0.6;
    b.footL.rotation.x = w * (0.12 * a - 0.1);
    b.footR.rotation.x = w * (-0.12 * a - 0.1);
    b.armL.rotation.set((w * 0.55 + q * 0.3) * a - up * 0.5, 0, -0.42 + up * 0.55 - breath * 0.012);
    b.armR.rotation.set(-(w * 0.55 + q * 0.3) * a - up * 0.5, 0, 0.42 - up * 0.55 + breath * 0.012);
    b.foreL.rotation.x = -0.22 - w * (0.28 - 0.18 * a) - q * 0.85;
    b.foreR.rotation.x = -0.22 - w * (0.28 + 0.18 * a) - q * 0.85;
    p.blink -= dt;
    if (p.blink < -0.12) p.blink = 2 + Math.random() * 3;
    rig.closed.visible = p.blink < 0;
    rig.open.visible = !rig.closed.visible;
    root.current?.position.set(p.x, 0, p.z);
    if (root.current) root.current.rotation.y = p.angle;
    body.current?.position.setY(p.y);
    shadow.current?.scale.setScalar(1 - Math.min(0.45, p.y * 0.5)); // nhảy lên thì bóng nhỏ lại

    // Camera phía sau, tự tiến lại gần khi sau lưng có tường
    const flat = Math.cos(input.pitch);
    const inside = playerAt.room !== null, zoom = Math.min(input.zoom, talk.id ? 3.3 : inside ? 3.5 : 99); // trong quán thì đứng gần hơn
    const hit = sight(p.x, p.z, p.x + sin * flat * zoom, p.z + cos * flat * zoom);
    const want = !inside && hit < 1 ? Math.max(0.9, hit * zoom - 0.3) : zoom;
    p.dist += (want - p.dist) * (1 - Math.exp(-(want < p.dist && !inside ? 22 : 4) * dt));
    const height = 1.35 + 0.1 * p.dist;
    const roof = playerAt.room ? rooms[playerAt.room].ceiling - 0.25 : 99; // camera không chui lên trần
    camera.position.set(p.x + sin * flat * p.dist, Math.min(roof, Math.max(0.35, height + Math.sin(input.pitch) * p.dist)), p.z + cos * flat * p.dist);
    camera.lookAt(p.look.set(p.x, height + p.y * 0.25 - p.talk * 0.42, p.z));

    // Trong quán, camera nhìn xuyên bức tường nằm giữa nó và nhân vật
    const lens = camera as THREE.PerspectiveCamera, half = (lens.fov * Math.PI) / 360, down = Math.atan2(camera.position.y - height, flat * p.dist);
    const floor = (camera.position.y / Math.sin(Math.max(0.05, down + half))) * Math.cos(half); // không cắt vào sàn
    const gap = Math.max(0.44, Math.min(0.72, hit < 1 ? hit * zoom * flat - 0.03 : 0.72));
    const near = inside ? Math.max(0.1, Math.min(p.dist - gap, floor * 0.97)) : 0.1;
    if (Math.abs(near - lens.near) > 0.004) { lens.near = near; lens.updateProjectionMatrix(); }
  });

  return (
    <group ref={root}>
      <group ref={body}><primitive object={scene} /></group>
      <mesh ref={shadow} rotation-x={-Math.PI / 2} position-y={0.03} renderOrder={2}>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial color="#0c0818" transparent opacity={0.38} depthWrite={false} />
      </mesh>
    </group>
  );
}
