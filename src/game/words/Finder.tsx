"use client";

// Tìm món đồ gần nhân vật nhất, làm nó sáng lên và đặt các chấm tròn lên màn hình.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { spots } from "../../data/hotspots";
import { stalls } from "../../data/mapLayout";
import { allWords, vocab } from "../../data/vocabData";
import { input } from "../input";
import { crowd, talk } from "../people/state";
import { playerAt } from "../player/Player";
import { glowable, hot } from "./glow";
import { dots, focus, order } from "./state";

const list = Object.entries(vocab).flatMap(([place, words]) => words.map(({ id }) => {
  const { at, size, dot } = spots[id], half = size.map((v) => v / 2), stall = stalls.some((s) => s.id === place);
  const box = new THREE.Box3(new THREE.Vector3(at[0] - half[0], at[1] - half[1], at[2] - half[2]), new THREE.Vector3(at[0] + half[0], at[1] + half[1], at[2] + half[2]));
  return { id, place, outside: stall || place === "street", box, grown: box.clone().expandByScalar(0.06), dot: new THREE.Vector3(...(dot ?? at)), see: stall ? 6 : place === "street" ? 11 : 6.5, reach: place === "street" ? 4.5 : 3.6 };
}));
export const total = allWords.length;

export default function Finder({ onOpen, onTalk, onNear }: { onOpen: (id: string) => void; onTalk: (id: string) => void; onNear: (id: string | null) => void }) {
  const { scene, camera, gl } = useThree();
  const t = useMemo(() => ({ ray: new THREE.Raycaster(), v: new THREE.Vector3(), f: new THREE.Vector3(), shown: new Map<string, boolean>(), on: null as string | null, near: null as string | null, body: new THREE.Box3() }), []);
  useEffect(() => { glowable(scene); }, [scene]);

  // Chạm hoặc trỏ chuột vào món nào?
  const pick = useMemo(() => (x: number, y: number): { word?: string; person?: string } | null => {
    const r = gl.domElement.getBoundingClientRect();
    t.ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2), camera);
    let best: { word?: string; person?: string } | null = null, near = Infinity;
    for (const p of crowd.values()) {
      if (!p.shown || p.room !== playerAt.room || Math.hypot(p.x - playerAt.x, p.z - playerAt.z) > 4) continue;
      t.body.min.set(p.x - 0.34, 0, p.z - 0.34); t.body.max.set(p.x + 0.34, p.h, p.z + 0.34);
      if (!t.ray.ray.intersectBox(t.body, t.v)) continue;
      const d = t.v.distanceTo(t.ray.ray.origin);
      if (d < near) { near = d; best = { person: p.id }; }
    }
    for (const s of list) {
      if (!t.shown.get(s.id) || !t.ray.ray.intersectBox(s.grown, t.v)) continue;
      const d = t.v.distanceTo(t.ray.ray.origin);
      if (d < near) { near = d; best = { word: s.id }; }
    }
    return best;
  }, [camera, gl, t]);
  useEffect(() => {
    input.tap = (x, y) => { if (talk.id) return; const hit = pick(x, y); if (hit?.person) onTalk(hit.person); else if (hit?.word) onOpen(hit.word); };
    return () => { input.tap = null; focus.id = null; order.length = 0; hot.uHot.value = 0; };
  }, [pick, onOpen, onTalk]);

  useFrame(({ clock, size }) => {
    camera.updateMatrixWorld();
    camera.getWorldDirection(t.f);
    const fl = Math.hypot(t.f.x, t.f.z) || 1;
    const found: [number, string][] = [];
    let best: string | null = null, score = Infinity;
    for (const s of list) {
      const el = dots.get(s.id);
      const here = s.outside ? playerAt.room === null : playerAt.room === s.place;
      const dx = Math.max(s.box.min.x - playerAt.x, 0, playerAt.x - s.box.max.x), dz = Math.max(s.box.min.z - playerAt.z, 0, playerAt.z - s.box.max.z), d = Math.hypot(dx, dz);
      let show = here && d < s.see && !talk.id;
      if (show) {
        t.v.copy(s.dot).project(camera);
        show = t.v.z < 1 && Math.abs(t.v.x) < 0.97 && Math.abs(t.v.y) < 0.95;
        if (show) {
          if (el) el.style.transform = `translate(${((t.v.x + 1) / 2) * size.width}px, ${((1 - t.v.y) / 2) * size.height}px)`;
          const ex = s.dot.x - playerAt.x, ez = s.dot.z - playerAt.z, el2 = Math.hypot(ex, ez) || 1;
          const ahead = (ex * t.f.x + ez * t.f.z) / (el2 * fl), side = Math.abs(t.v.x);
          const value = d + (1 - ahead) * 1.2 + side * 1.1 + (s.id === t.on ? -0.25 : 0); // ưu tiên món ở giữa màn hình, và đỡ nhảy qua lại
          found.push([value, s.id]);
          if (d < s.reach && ahead > 0.1 && side < 0.86 && value < score) { score = value; best = s.id; }
        }
      }
      if (t.shown.get(s.id) !== show) { t.shown.set(s.id, show); if (el) el.style.display = show ? "" : "none"; }
    }
    const over = input.mouse && !talk.id ? pick(input.mouse.x, input.mouse.y) : null;
    if (over?.word) best = over.word;
    gl.domElement.style.cursor = over ? "pointer" : "";

    // Người đứng gần nhất để nói chuyện
    let person: string | null = null, nearest = Infinity;
    const tip = dots.get("@");
    if (!talk.id) for (const p of crowd.values()) {
      if (!p.shown || p.room !== playerAt.room) continue;
      const d = Math.hypot(p.x - playerAt.x, p.z - playerAt.z);
      if (d > (p.keeper ? 2.9 : 2.5)) continue;
      t.v.set(p.x, p.h + 0.12, p.z).project(camera);
      if (t.v.z > 1 || Math.abs(t.v.x) > 0.85) continue;
      const value = d + Math.abs(t.v.x);
      if (value < nearest) { nearest = value; person = p.id; if (tip) tip.style.transform = `translate(${((t.v.x + 1) / 2) * size.width}px, ${Math.max(150, ((1 - t.v.y) / 2) * size.height)}px)`; }
    }
    if (person !== t.near) { t.near = focus.person = person; onNear(person); }
    if (tip) tip.style.display = person ? "" : "none";

    if (talk.id) best = null;
    else if (focus.open) best = t.shown.get(focus.open) ? focus.open : null; // đang mở thẻ thì chỉ món đó sáng
    found.sort((a, b) => a[0] - b[0]); order.length = 0; for (const f of found) order.push(f[1]);
    if (best !== t.on) {
      if (t.on) dots.get(t.on)?.removeAttribute("data-on");
      if (best) { dots.get(best)?.setAttribute("data-on", ""); const s = list.find((q) => q.id === best)!; hot.uHotMin.value.copy(s.box.min); hot.uHotMax.value.copy(s.box.max); }
      t.on = focus.id = best;
    }
    hot.uHot.value = best ? 0.58 + 0.24 * Math.sin(clock.elapsedTime * 4.5) : 0;
  });
  return null;
}
