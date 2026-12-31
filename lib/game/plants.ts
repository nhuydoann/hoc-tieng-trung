// Cây: thân và cành mọc theo nhánh, tán là nhiều cụm lá nhỏ. Mỗi loài có hai dáng, thêm cỡ và góc xoay khác nhau.
import * as THREE from "three";
import { random } from "./textures";

type Spot = { x: number; y: number; s: number };
const up = new THREE.Vector3(0, 1, 0);

function grow(seed: number, o: { height: number; trunk: number; spread: number; cards: number; card: number; cone?: boolean }) {
  const r = random(seed), P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [];
  const tips: THREE.Vector3[] = [];
  const limb = (a: THREE.Vector3, d: THREE.Vector3, len: number, r0: number, depth: number) => {
    const seg = depth ? 5 : 9, parts = depth ? 2 : 4, dir = d.clone();
    let p = a.clone(), radius = r0;
    const p1 = new THREE.Vector3(), q1 = new THREE.Vector3();
    const start = P.length / 3;
    for (let k = 0; k <= parts; k++) {
      p1.crossVectors(dir, Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up).normalize(); q1.crossVectors(dir, p1);
      const flare = depth === 0 && k === 0 ? 1.55 : 1;
      for (let i = 0; i <= seg; i++) {
        const t = (i / seg) * Math.PI * 2, nx = p1.x * Math.cos(t) + q1.x * Math.sin(t), ny = p1.y * Math.cos(t) + q1.y * Math.sin(t), nz = p1.z * Math.cos(t) + q1.z * Math.sin(t);
        P.push(p.x + nx * radius * flare, p.y + ny * radius * flare, p.z + nz * radius * flare); N.push(nx, ny, nz); U.push((i / seg) * (depth ? 1 : 2), (k / parts) * len * 0.8); C.push(k || depth ? 1 : 0.6, k || depth ? 1 : 0.6, k || depth ? 1 : 0.6);
        if (k && i) { const b = start + k * (seg + 1) + i, c = b - seg - 1; I.push(c - 1, b, b - 1, c - 1, c, b); }
      }
      if (k < parts) { p = p.clone().addScaledVector(dir, len / parts); dir.x += (r() - 0.5) * 0.16; dir.z += (r() - 0.5) * 0.16; dir.normalize(); radius *= 0.86; }
      if (depth === 1 && k > 0) tips.push(p.clone());
    }
    if (depth < 2 && !o.cone) {
      const n = depth === 0 ? 7 : 3;
      for (let i = 0; i < n; i++) {
        const at = a.clone().lerp(p, depth === 0 ? 0.62 + 0.38 * (i / (n - 1)) : 0.5 + r() * 0.5), t = i * 2.4 + r(), lift = depth === 0 ? 0.55 + (i / n) * 0.9 : 0.3 + r() * 0.5;
        limb(at, new THREE.Vector3(Math.cos(t), lift, Math.sin(t)).normalize(), o.spread * (depth === 0 ? 0.85 - (i / n) * 0.25 : 0.42), radius * (depth === 0 ? 0.62 : 0.6), depth + 1);
      }
    }
    if (depth === 2) tips.push(p);
  };
  limb(new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(0, 1, 0), o.cone ? o.height * 0.9 : o.height * 0.62, o.trunk, 0);
  const wood = new THREE.BufferGeometry();
  const set = (g: THREE.BufferGeometry, p: number[], n: number[], u: number[], c: number[], i: number[]) => { g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.setIndex(i); };
  set(wood, P, N, U, C, I);

  // Cụm lá quanh các đầu cành
  const p: number[] = [], n: number[] = [], u: number[] = [], c: number[] = [], idx: number[] = [];
  const mid = o.height * 0.66, q = new THREE.Quaternion(), e = new THREE.Euler(), a = new THREE.Vector3(), out = new THREE.Vector3();
  for (let k = 0; k < o.cards; k++) {
    if (o.cone) { const h = Math.pow(r(), 1.25), t = r() * 6.28, w = (1 - h) * o.spread * (0.55 + 0.45 * r()); a.set(Math.cos(t) * w, o.height * (0.09 + h * 0.89), Math.sin(t) * w); }
    else { a.copy(tips[Math.floor(r() * tips.length)]).add(new THREE.Vector3((r() - 0.5) * 2.4, (r() - 0.35) * 2, (r() - 0.5) * 2.4)); }
    out.set(a.x, o.cone ? 0.5 : (a.y - mid) * 0.9 + 0.5, a.z).normalize();
    q.setFromEuler(e.set((r() - 0.5) * 2.2, r() * 6.28, (r() - 0.5) * 1.2));
    const s = o.card * (0.7 + r() * 0.6) * (o.cone ? 1.15 - (a.y / o.height) * 0.6 : 1), start = p.length / 3;
    // phía trong và phía dưới tán tối hơn
    const reach = o.cone ? Math.hypot(a.x, a.z) / (o.spread * (1.05 - a.y / o.height)) : Math.hypot(a.x, (a.y - mid) * 1.1, a.z) / (o.spread * 1.05);
    const light = Math.min(1, 0.5 + 0.45 * Math.min(1, reach) + 0.16 * Math.max(-0.6, (a.y - mid) / o.spread)) * (0.9 + r() * 0.2);
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = new THREE.Vector3(x * s, y * s, 0).applyQuaternion(q).add(a); p.push(v.x, v.y, v.z); n.push(out.x, out.y, out.z); u.push((x + 1) / 2, (y + 1) / 2); c.push(light, light, light); }
    idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  const leaves = new THREE.BufferGeometry(); set(leaves, p, n, u, c, idx);
  return { wood, leaves };
}

export type Forest = { ginkgo: Spot[]; scholar: Spot[]; pine: Spot[] };

export function plant(forest: Forest, bark: THREE.Material, leaf: { ginkgo: THREE.Material; plane: THREE.Material }) {
  const group = new THREE.Group(), o = new THREE.Object3D(), r = random(41), color = new THREE.Color();
  const species: [Spot[], THREE.Material, string[], Parameters<typeof grow>[1]][] = [
    [forest.ginkgo, leaf.ginkgo, ["#ffffff", "#f4f0c0", "#e6e6a8", "#fff2d0"], { height: 9.2, trunk: 0.19, spread: 2.7, cards: 330, card: 0.66 }],
    [forest.scholar, leaf.plane, ["#ffffff", "#dfeacb", "#f2ecc4", "#cfdcc0"], { height: 9.8, trunk: 0.27, spread: 4, cards: 460, card: 0.8 }],
    [forest.pine, leaf.plane, ["#6f8d6c", "#7f9a74", "#66846a"], { height: 7.2, trunk: 0.15, spread: 1.5, cards: 210, card: 0.55, cone: true }],
  ];
  species.forEach(([spots, material, tints, shape], k) => {
    for (let form = 0; form < 2; form++) {
      const mine = spots.filter((_, i) => i % 2 === form);
      if (!mine.length) continue;
      const { wood, leaves } = grow(100 + k * 10 + form, shape);
      const w = new THREE.InstancedMesh(wood, bark, mine.length), l = new THREE.InstancedMesh(leaves, material, mine.length);
      mine.forEach((s, i) => {
        o.position.set(s.x, 0, -s.y); o.rotation.y = r() * 6.28; const t = s.s * (0.9 + r() * 0.22); o.scale.set(t, t * (0.92 + r() * 0.2), t); o.updateMatrix();
        w.setMatrixAt(i, o.matrix); l.setMatrixAt(i, o.matrix); l.setColorAt(i, color.set(tints[Math.floor(r() * tints.length)]));
      });
      for (const m of [w, l]) { m.castShadow = true; m.receiveShadow = m === w; m.computeBoundingSphere(); group.add(m); }
    }
  });
  return group;
}
