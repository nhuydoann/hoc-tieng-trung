"use client";

// Người bán hàng đứng quầy và người đi dạo ngoài phố.
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { routes } from "../../data/mapLayout";
import { keepers, walkers, type Look } from "../../data/people";
import { file } from "../assets";
import { playerAt } from "../player/Player";
import { assemble, type Raw } from "./assemble";
import { bones as table, S } from "./rig";
import { crowd, talk, type Body } from "./state";

const MODEL = "people.glb"; // trong public/ximending, tạo bởi scripts/sculpt-people.ts
const FAR = 11; // xa hơn mức này (mét) thì dùng bản ít chi tiết cho nhẹ máy
const turn = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
const gap = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

type Assembled = ReturnType<typeof assemble>;
function geometry(a: Assembled) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(a.position, 3)); g.setAttribute("normal", new THREE.BufferAttribute(a.normal, 3)); g.setAttribute("color", new THREE.BufferAttribute(a.color, 3));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(a.joint, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(a.weight, 4));
  g.setIndex(a.index);
  return g;
}
// Bản nhìn từ xa: gom các điểm gần nhau thành một
function coarse(a: Assembled): Assembled {
  const map = new Map<string, number>(), to = new Uint32Array(a.part.length), keep: number[] = [];
  for (let i = 0; i < to.length; i++) {
    const c = a.small[a.part[i]] ? 0.022 : 0.056, key = `${a.part[i]},${Math.round(a.position[i * 3] / c)},${Math.round(a.position[i * 3 + 1] / c)},${Math.round(a.position[i * 3 + 2] / c)}`;
    let n = map.get(key); if (n === undefined) { n = keep.length; map.set(key, n); keep.push(i); } to[i] = n;
  }
  const pick = <T extends Float32Array | Uint16Array>(src: T, n: number, out: T) => { keep.forEach((v, i) => { for (let k = 0; k < n; k++) out[i * n + k] = src[v * n + k]; }); return out; };
  const index: number[] = [];
  for (let i = 0; i < a.index.length; i += 3) { const [x, y, z] = [to[a.index[i]], to[a.index[i + 1]], to[a.index[i + 2]]]; if (x !== y && y !== z && x !== z) index.push(x, y, z); }
  const n = keep.length;
  return { ...a, position: pick(a.position, 3, new Float32Array(n * 3)), normal: pick(a.normal, 3, new Float32Array(n * 3)), color: pick(a.color, 3, new Float32Array(n * 3)), joint: pick(a.joint, 4, new Uint16Array(n * 4)), weight: pick(a.weight, 4, new Float32Array(n * 4)), index };
}

function build(look: Look, parts: Record<string, Raw>, material: THREE.Material) {
  const whole = assemble(look, parts), group = new THREE.Group();
  const list = table.map((b) => { const o = new THREE.Bone(), p = b.parent < 0 ? [0, 0, 0] : table[b.parent].at; o.name = b.name; o.position.set((b.at[0] - p[0]) * S, (b.at[1] - p[1]) * S, (b.at[2] - p[2]) * S); return o; });
  table.forEach((b, i) => { if (b.parent >= 0) list[b.parent].add(list[i]); });
  group.add(list[0]); group.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(list);
  const [near, far] = [whole, coarse(whole)].map((a) => {
    const mesh = new THREE.SkinnedMesh(geometry(a), material);
    mesh.bind(skeleton, new THREE.Matrix4());
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.35);
    group.add(mesh); return mesh;
  });
  group.scale.setScalar(look.size);
  return { group, near, far, b: Object.fromEntries(list.map((o) => [o.name, o])) as Record<string, THREE.Bone>, hipsY: list[0].position.y };
}

// Đường đi khép kín: ở quãng đường s thì đứng đâu, đi hướng nào
const paths = routes.map(({ pts }) => {
  const legs = pts.map((a, i) => { const b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, d: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], L }; }), total = legs.reduce((s, l) => s + l.L, 0);
  return { total, at: (s: number) => { s = ((s % total) + total) % total; for (const l of legs) { if (s <= l.L) return { x: l.a[0] + l.d[0] * s, z: l.a[1] + l.d[1] * s, dx: l.d[0], dz: l.d[1] }; s -= l.L; } const l = legs[0]; return { x: l.a[0], z: l.a[1], dx: l.d[0], dz: l.d[1] }; } };
});
const SIDE = 0.4; // luôn đi lệch về bên phải để hai người ngược chiều không đụng nhau

export default function People({ onLost }: { onLost: () => void }) {
  const { scene } = useGLTF(file(MODEL), false, false);
  const shade = useRef<THREE.InstancedMesh>(null);
  const people = useMemo(() => {
    const parts: Record<string, Raw> = {};
    scene.traverse((o) => {
      const g = (o as THREE.Mesh).geometry; if (!g) return;
      const read = (name: string, n: number) => { const a = g.getAttribute(name), out = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) { out[i * n] = a.getX(i); out[i * n + 1] = a.getY(i); out[i * n + 2] = a.getZ(i); if (n > 3) out[i * n + 3] = a.getW(i); } return out; };
      parts[o.name] = { position: read("position", 3), normal: read("normal", 3), mix: read("color", 3), joint: read("skinIndex", 4), weight: read("skinWeight", 4), index: g.index!.array };
    });
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const start = (i: number) => ({ angle: 0, walk: 0, phase: i * 1.7, time: i * 2.3, blink: 1 + (i % 5) * 0.7, look: 0, wave: 0, met: false, wait: 0, chat: 0 });
    return [
      ...keepers.map((k, i) => ({ ...build(k.look, parts, material), id: k.id, keeper: true, rest: Math.atan2(k.face[0], k.face[1]), path: null, speed: 0, dir: 1, s: 0, st: { ...start(i), angle: Math.atan2(k.face[0], k.face[1]) }, body: { id: k.id, x: k.at[0], z: k.at[1], h: 1.75 * k.look.size, room: k.room, keeper: true, shown: false } as Body })),
      ...walkers.map((w, i) => { const path = paths[w.route], s = w.start * path.total, p = path.at(s); return { ...build(w.look, parts, material), id: w.id, keeper: false, rest: 0, path, speed: w.speed, dir: 1, s, st: { ...start(i + 9), angle: Math.atan2(p.dx, p.dz) }, body: { id: w.id, x: p.x - p.dz * SIDE, z: p.z + p.dx * SIDE, h: 1.75 * w.look.size, room: null, keeper: false, shown: false } as Body }; }),
    ];
  }, [scene]);
  const blob = useMemo(() => ({ g: new THREE.CircleGeometry(0.4, 20).rotateX(-Math.PI / 2), m: new THREE.MeshBasicMaterial({ color: "#0c0818", transparent: true, opacity: 0.36, depthWrite: false }), x: new THREE.Matrix4() }), []);

  useEffect(() => { for (const p of people) crowd.set(p.id, p.body); return () => { crowd.clear(); talk.id = null; }; }, [people]);

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05), now = performance.now(), out = playerAt.room === null;
    people.forEach((p, n) => {
      const { body, st, b } = p, px = playerAt.x - body.x, pz = playerAt.z - body.z, d = Math.hypot(px, pz), toPlayer = Math.atan2(px, pz), talking = talk.id === p.id;
      if (talking && d > 4.5) onLost();
      st.time += dt;

      // Đi bộ: gặp bạn đứng chắn đường thì dừng, chờ lâu thì quay lại
      let moving = 0;
      if (p.path) {
        const q = p.path.at(p.s), hx = q.dx * p.dir, hz = q.dz * p.dir, ahead = (px * hx + pz * hz) / (d || 1);
        const blocked = out && d < 1.25 && ahead > 0.25;
        st.wait = blocked && !talking ? st.wait + dt : 0;
        if (st.wait > 3) { p.dir *= -1; st.wait = 0; }
        if (!talking && !blocked) { p.s += p.speed * p.dir * dt; moving = 1; }
        const t = p.path.at(p.s), tx = t.x - t.dz * p.dir * SIDE, tz = t.z + t.dx * p.dir * SIDE, k = talking || blocked ? 0 : 1 - Math.exp(-5 * dt);
        body.x += (tx - body.x) * k; body.z += (tz - body.z) * k;
        st.angle = turn(st.angle, talking || st.wait > 0.6 ? toPlayer : Math.atan2(t.dx * p.dir, t.dz * p.dir), 1 - Math.exp(-5 * dt));
      } else st.angle = turn(st.angle, talking || (d < 3.2 && p.body.room === playerAt.room) ? p.rest + Math.max(-0.7, Math.min(0.7, gap(p.rest, toPlayer))) : p.rest, 1 - Math.exp(-4 * dt));

      const see = p.keeper ? (body.room ? playerAt.room === body.room || (out && d < 13) : out && d < 45) : d < (out ? 48 : 18);
      body.shown = see;
      p.group.visible = see && Math.hypot(camera.position.x - body.x, camera.position.z - body.z) > 0.75; // sát ống kính quá thì ẩn đi cho khỏi che màn hình
      blob.x.makeScale(see ? 1 : 0, 1, see ? 1 : 0).setPosition(body.x, 0.031, body.z);
      shade.current?.setMatrixAt(n, blob.x);
      if (!see) { st.met = false; return; }
      p.near.visible = d < FAR; p.far.visible = !p.near.visible;
      p.group.position.set(body.x, 0, body.z); p.group.rotation.y = st.angle;

      // Dáng đi, thở, nhìn theo bạn, vẫy tay chào, nói chuyện
      st.walk += (moving - st.walk) * (1 - Math.exp(-8 * dt)); st.phase += ((p.speed * dt) / 1.5) * Math.PI * 2 * moving;
      st.chat += ((talking ? 1 : 0) - st.chat) * (1 - Math.exp(-6 * dt));
      if (!st.met && d < (p.keeper ? 3.4 : 2.2) && body.room === playerAt.room) { st.met = true; if (p.keeper) st.wave = 2; }
      if (st.met && d > 8) st.met = false;
      if (talking && now - talk.since < 60) st.wave = 1.6;
      st.wave = Math.max(0, st.wave - dt);
      const w = st.walk, a = Math.sin(st.phase), c = Math.cos(st.phase), breath = Math.sin(st.time * 1.9), up = Math.min(1, st.wave * 3) * Math.min(1, (2.2 - st.wave) * 4), voice = talking && now - talk.line < 2200 ? 1 : 0, say = Math.sin(st.time * 13) * voice;
      const rest = p.keeper && p.id !== "claw" ? 1 - st.chat * 0.4 : 0; // người đứng quầy hơi co tay phía trước
      st.look += ((d < 6 && body.room === playerAt.room ? Math.max(-0.85, Math.min(0.85, gap(st.angle, toPlayer))) : 0) - st.look) * (1 - Math.exp(-4 * dt));
      b.hips.position.y = p.hipsY - w * 0.018 + w * 0.02 * Math.abs(c); b.hips.rotation.y = w * 0.07 * a;
      b.spine.rotation.set(w * 0.05 + breath * 0.01, -w * 0.13 * a, (1 - w) * Math.sin(st.time * 0.6) * 0.014);
      b.head.rotation.set(-w * 0.03 + breath * 0.012 + say * 0.035, w * 0.06 * a + st.look * 0.8, (1 - w) * Math.sin(st.time * 0.8) * 0.03);
      b.legL.rotation.x = -w * 0.58 * a; b.legR.rotation.x = w * 0.58 * a;
      b.shinL.rotation.x = w * (0.12 + 0.72 * Math.max(0, c) ** 1.5); b.shinR.rotation.x = w * (0.12 + 0.72 * Math.max(0, -c) ** 1.5);
      b.footL.rotation.x = w * (0.12 * a - 0.1); b.footR.rotation.x = w * (-0.12 * a - 0.1);
      const talkArm = st.chat * (0.3 + 0.22 * Math.sin(st.time * 2.6)) * (voice ? 1 : 0.35);
      b.armL.rotation.set(w * 0.5 * a - rest * 0.3 - talkArm, 0, -0.4 - breath * 0.012); b.foreL.rotation.set(-0.22 - w * (0.25 - 0.16 * a) - rest * 0.65 - talkArm * 1.6, 0, 0);
      b.armR.rotation.set((-w * 0.5 * a - rest * 0.3 - talkArm * 0.6) * (1 - up), 0, 0.4 + breath * 0.012 - up * 1.85); b.foreR.rotation.set((-0.22 - w * (0.25 + 0.16 * a) - rest * 0.65 - talkArm) * (1 - up), 0, up * (-0.55 + 0.38 * Math.sin(st.time * 11)));
      st.blink -= dt; if (st.blink < -0.13) st.blink = 2 + Math.random() * 3.5;
      b.eyes.scale.y = st.blink < 0 ? 0.08 : 1; b.mouth.scale.set(1 - 0.25 * voice, 1 + voice * (0.9 + 0.9 * Math.sin(st.time * 17)), 1);
    });
    if (shade.current) shade.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      {people.map((p) => <primitive key={p.id} object={p.group} />)}
      <instancedMesh ref={shade} args={[blob.g, blob.m, people.length]} frustumCulled={false} renderOrder={2} />
    </>
  );
}
