"use client";

// Super Chibi ở trang chủ và Account: cùng model, bộ xương và động tác với game (lib/character3d). Ở đây chỉ khác camera và đạo cụ.
import { useEffect, useRef, useState } from "react";
import { lookOf, type Character } from "../lib/character";
import type { SuperChibi } from "../lib/character3d/model";
import type { Action } from "../lib/character3d/moves";

export type { Action };

// Model khá nặng nên chỉ tải khi cần hiện nhân vật
async function prepare(c: Character) {
  const [THREE, model, moves] = await Promise.all([import("three"), import("../lib/character3d/model"), import("../lib/character3d/moves")]);
  const library = await model.loadCharacter();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight("#ffffff", 1.25), rim = new THREE.DirectionalLight("#ffe3dc", 0.5);
  sun.position.set(2, 3, 5);
  rim.position.set(-4, 1, -2);
  scene.add(new THREE.HemisphereLight("#ffffff", "#e8c9c0", 2.3), sun, rim);
  const chibi = new model.SuperChibi(library, lookOf(c));
  scene.add(chibi.root);
  // hình tóc và quần áo dùng chung trong bộ nhớ, chỉ trả lại phần của khung này
  const dispose = () => {
    chibi.dispose();
    renderer.dispose();
    renderer.forceContextLoss(); // iPad giới hạn số khung 3D, phải trả lại
  };
  return { THREE, moves, renderer, scene, chibi, dispose };
}

export default function Chibi3D({ c, action = "idle", label, turn }: { c: Character; action?: Action; label: string; turn?: { current: number } }) {
  const box = useRef<HTMLDivElement>(null);
  const current = useRef(action);
  current.current = action;
  const latest = useRef(c);
  latest.current = c;
  const model = useRef<SuperChibi | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    let cancelled = false;
    let cleanup = () => {};

    async function start() {
      const { THREE, moves, renderer, scene, chibi, dispose } = await prepare(latest.current);
      const host = box.current;
      if (cancelled || !host) return dispose();
      chibi.dress(lookOf(latest.current));
      model.current = chibi;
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
      const stool = prop(0.44, 0.34, 0.3, "#C99A73", 0, 0.17, 0);
      stool.rotation.y = -0.6;
      const bed = prop(1.8, 0.2, 0.62, "#BFD8F5", 0, 0.1, 0);
      const pillow = prop(0.5, 0.12, 0.54, "#FFFFFF", -0.58, 0.25, 0);

      // nằm ngửa, đầu trên gối, hơi nghiêng mặt về phía người xem
      const asleep = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.5)
        .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.14))
        .multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0))));

      let last = 0;
      const draw = (ms: number) => {
        const t = ms / 1000, dt = last ? Math.min(0.1, t - last) : 9; // lần đầu vào thẳng tư thế
        last = t;
        const now = current.current;
        const pose = now === "wave" ? moves.wave(t) : now === "dance" ? moves.dance(t) : now === "sit" ? moves.sit(t, 0.34) : now === "sleep" ? moves.lying(t) : moves.idle(t);
        chibi.pose(pose, dt, 14);
        chibi.sleep(now === "sleep" || t % 3.8 > 3.66);
        stool.visible = now === "sit";
        bed.visible = pillow.visible = now === "sleep";
        if (now === "sleep") {
          chibi.root.quaternion.copy(asleep);
          chibi.root.position.set(0.8, 0.31, 0);
        } else {
          chibi.root.rotation.set(0, (now === "sit" ? -0.6 : 0) + (turn?.current ?? 0), 0, "XYZ");
          chibi.root.position.set(0, 0, 0);
        }
        renderer.render(scene, camera);
      };

      const resize = () => {
        const { clientWidth: w, clientHeight: h } = host;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // đủ cao cho cả người và đủ rộng cho lúc nằm ngủ
        const distance = Math.max(1.95, 1.95 / camera.aspect) / 2 / Math.tan(Math.PI / 12);
        camera.position.set(0, 0.95, distance);
        camera.lookAt(0, 0.82, 0);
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
        model.current = null;
        for (const mesh of [stool, bed, pillow]) { mesh.geometry.dispose(); mesh.material.dispose(); }
        dispose();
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
  }, [turn]);

  // đổi ngoại hình thì mặc lại cho đúng nhân vật đang hiện
  useEffect(() => { model.current?.dress(lookOf(c)); }, [c]);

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
  const { THREE, moves, renderer, scene, chibi, dispose } = await prepare(c);
  renderer.setSize(256, 256, false);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 1.2, 2.05);
  camera.lookAt(0, 1.14, 0);
  chibi.pose(moves.idle(0), 9);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL("image/png");
  dispose();
  return url;
}

export function ChibiPortrait({ c, label }: { c: Character; label: string }) {
  const [url, setUrl] = useState("");
  const key = JSON.stringify(lookOf(c));

  useEffect(() => {
    let cancelled = false;
    let picture = portraits.get(key);
    if (!picture) {
      picture = snapshot(c);
      portraits.set(key, picture);
    }
    picture.then((value) => !cancelled && setUrl(value)).catch(() => portraits.delete(key));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt={label} /> : <span role="img" aria-label={label} />;
}
