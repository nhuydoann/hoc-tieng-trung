"use client";

// Super Chibi 3D: hình toàn thân có động tác, và ảnh chân dung cho avatar tròn.
import { useEffect, useRef, useState } from "react";
import type { Character } from "../lib/character";
import { deform, poseAt, type Action } from "../lib/character3d/pose";

export type { Action };

// Model khá nặng nên chỉ tải khi cần hiện nhân vật
async function prepare(c: Character) {
  const [THREE, { superChibi }, { buildStage }] = await Promise.all([
    import("three"),
    import("../lib/character3d/super"),
    import("../lib/character3d/stage"),
  ]);
  return { THREE, stage: buildStage(THREE, superChibi(c.gender, { skin: c.skin, outfit: c.shirt })) };
}

export default function Chibi3D({ c, action = "idle", label }: { c: Character; action?: Action; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const current = useRef(action);
  current.current = action;
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    let cancelled = false;
    let cleanup = () => {};

    async function start() {
      const { THREE, stage } = await prepare(c);
      const host = box.current;
      if (cancelled || !host) return stage.dispose();
      const { renderer, scene, body, parts } = stage;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      host.appendChild(renderer.domElement);
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

      // Đạo cụ: ghế khi ngồi, giường và gối khi ngủ
      const prop = (w: number, h: number, d: number, color: string, x: number, y: number, z: number) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
        mesh.position.set(x, y, z);
        scene.add(mesh);
        return mesh;
      };
      const stool = prop(0.66, 0.27, 0.36, "#C99A73", 0.034, 0.135, -0.05);
      stool.rotation.y = -0.6;
      const bed = prop(2.75, 0.3, 0.9, "#BFD8F5", 0, 0.27, -0.2);
      const pillow = prop(0.85, 0.16, 0.8, "#FFFFFF", -0.68, 0.48, -0.15);

      let last: Action | null = null;
      const draw = (ms: number) => {
        const t = ms / 1000;
        const now = current.current;
        const changed = now !== last;
        last = now;
        const pose = poseAt(now, t);
        if (changed || now === "wave" || now === "dance" || now === "sit") {
          for (const part of parts) {
            const { mesh } = part;
            deform(mesh.positions, mesh.normals, mesh.rig, pose, part.position.array as Float32Array, part.normal.array as Float32Array);
            part.position.needsUpdate = true;
            part.normal.needsUpdate = true;
          }
        }
        const closed = now === "sleep" || (now === "idle" && t % 3.8 > 3.66);
        for (const part of parts) if (part.mesh.eyes) part.object.visible = (part.mesh.eyes === "closed") === closed;

        stool.visible = now === "sit";
        bed.visible = pillow.visible = now === "sleep";
        const breathe = Math.sin(t * (now === "sleep" ? 1.6 : 2.2));
        if (now === "sleep") {
          body.rotation.set(0, 0, Math.PI / 2 - 0.2); // chân hạ xuống sát đệm
          body.position.set(1.2, 0.64 + 0.012 * breathe, 0);
        } else {
          body.rotation.set(0, now === "sit" ? -0.6 : 0, pose.sway);
          body.position.set(0, pose.lift + (now === "idle" ? 0.008 * breathe : 0), 0);
        }
        renderer.render(scene, camera);
      };

      const resize = () => {
        const { clientWidth: w, clientHeight: h } = host;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // đủ cao cho cả người và đủ rộng cho lúc nằm ngủ
        const distance = Math.max(2.85, 2.95 / camera.aspect) / 2 / Math.tan(Math.PI / 12);
        camera.position.set(0, 1.45, distance);
        camera.lookAt(0, 1.22, 0);
        camera.updateProjectionMatrix();
      };
      const observer = new ResizeObserver(resize);
      observer.observe(host);
      resize();
      // chỉ chạy khi đang nhìn thấy, đỡ tốn pin
      const watcher = new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry.isIntersecting ? draw : null));
      watcher.observe(host);
      setState("ready");

      cleanup = () => {
        observer.disconnect();
        watcher.disconnect();
        renderer.setAnimationLoop(null);
        stage.dispose();
        renderer.domElement.remove();
      };
      if (cancelled) cleanup();
    }

    start().catch(() => setState("failed"));
    return () => {
      cancelled = true;
      cleanup();
      cleanup = () => {};
    };
  }, [c.gender, c.skin, c.shirt]);

  return (
    <div ref={box} className="chibi3d" role="img" aria-label={label}>
      {state === "loading" && <span className="chibi3d-note">Đang tải nhân vật…</span>}
      {state === "failed" && <span className="chibi3d-note">Máy này chưa hiển thị được 3D.</span>}
      {action === "sleep" && state === "ready" && <span className="chibi-zzz" aria-hidden="true">Z z z</span>}
    </div>
  );
}

// Ảnh chụp khuôn mặt: vẽ một lần rồi nhớ lại
const portraits = new Map<string, Promise<string>>();

async function snapshot(c: Character) {
  const { THREE, stage } = await prepare(c);
  const { renderer, scene } = stage;
  renderer.setSize(256, 256, false);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 1.85, 2.65);
  camera.lookAt(0, 1.8, 0);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL("image/png");
  stage.dispose();
  return url;
}

export function ChibiPortrait({ c, label }: { c: Character; label: string }) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    let cancelled = false;
    const key = `${c.gender}-${c.skin}-${c.shirt}`;
    let picture = portraits.get(key);
    if (!picture) {
      picture = snapshot(c);
      portraits.set(key, picture);
    }
    picture.then((value) => !cancelled && setUrl(value)).catch(() => portraits.delete(key));
    return () => {
      cancelled = true;
    };
  }, [c.gender, c.skin, c.shirt]);

  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt={label} /> : <span role="img" aria-label={label} />;
}
