"use client";

import { useEffect, useRef, useState } from "react";
import { bodyModels } from "../lib/character3d/models";
import { sculpt } from "../lib/character3d/sculpt";
import type { Gender, Mesh, Ratio } from "../lib/character3d/types";

// Nặn một lần rồi nhớ lại, đổi qua đổi lại không phải chờ
const sculpted = new Map<string, Mesh[]>();

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

type Turn = { x: number; y: number };

export default function CharacterViewer({ gender, ratio }: { gender: Gender; ratio: Ratio }) {
  const box = useRef<HTMLDivElement>(null);
  const turn = useRef<Turn>({ x: 0, y: 0 }); // giữ góc xoay khi đổi nhân vật
  const redraw = useRef(() => {});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let cleanup = () => {};
    setError("");
    setBusy(true);

    async function start() {
      const THREE = await import("three");
      const url = bodyModels[gender][ratio];
      const key = `${gender}-${ratio}`;
      if (!url && !sculpted.has(key)) {
        await new Promise((done) => setTimeout(done, 30)); // để chữ "Đang nặn" kịp hiện
        if (cancelled) return;
        sculpted.set(key, sculpt(gender, ratio));
      }
      const host = box.current;
      if (cancelled || !host) return;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight("#ffffff", "#e8c9c0", 2.3));
      const sun = new THREE.DirectionalLight("#ffffff", 1.25);
      sun.position.set(2, 3, 5);
      const rim = new THREE.DirectionalLight("#ffe3dc", 0.5);
      rim.position.set(-4, 1, -2);
      scene.add(sun, rim);
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      camera.position.set(0, 1.4, 7.2);
      camera.lookAt(0, 1.4, 0);

      const model = new THREE.Group(); // nghiêng quanh giữa người
      const body = new THREE.Group();
      model.position.y = 1.35;
      body.position.y = -1.35;
      model.add(body);
      scene.add(model);

      // Bóng mềm dưới chân
      const spot = document.createElement("canvas");
      spot.width = spot.height = 128;
      const pen = spot.getContext("2d")!;
      const fade = pen.createRadialGradient(64, 64, 4, 64, 64, 64);
      fade.addColorStop(0, "rgba(150, 90, 75, 0.35)");
      fade.addColorStop(1, "rgba(150, 90, 75, 0)");
      pen.fillStyle = fade;
      pen.fillRect(0, 0, 128, 128);
      const shadowMap = new THREE.CanvasTexture(spot);
      const shadowMaterial = new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false });
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8), shadowMaterial);
      shadow.rotation.x = -Math.PI / 2;
      body.add(shadow);

      const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
      const gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0 });
      const flat = new THREE.MeshBasicMaterial({ vertexColors: true });

      if (url) {
        const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
        const file = await new GLTFLoader().loadAsync(url);
        body.add(file.scene);
      } else {
        const meshes = sculpted.get(key)!;
        const groups = new Map<string, InstanceType<typeof THREE.Group>>();
        for (const part of meshes) {
          if (part.eyes === "closed") continue;
          let group = groups.get(part.group);
          if (!group) {
            group = new THREE.Group();
            group.name = part.group;
            groups.set(part.group, group);
            body.add(group);
          }
          const geometry = new THREE.BufferGeometry();
          geometry.setAttribute("position", new THREE.BufferAttribute(part.positions, 3));
          geometry.setAttribute("normal", new THREE.BufferAttribute(part.normals, 3));
          geometry.setAttribute("color", new THREE.BufferAttribute(part.colors.map(toLinear), 3));
          geometry.setIndex(new THREE.BufferAttribute(part.indices, 1));
          group.add(new THREE.Mesh(geometry, part.finish === "gloss" ? gloss : part.finish === "flat" ? flat : skin));
        }
      }
      setBusy(false);

      const draw = () => {
        model.rotation.set(turn.current.x, turn.current.y, 0);
        renderer.render(scene, camera);
      };
      redraw.current = draw;
      const resize = () => {
        const { clientWidth: w, clientHeight: h } = host;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        draw();
      };
      const observer = new ResizeObserver(resize);
      observer.observe(host);
      resize();

      cleanup = () => {
        observer.disconnect();
        redraw.current = () => {};
        scene.traverse((object) => {
          if (object instanceof THREE.Mesh) object.geometry.dispose();
        });
        skin.dispose();
        gloss.dispose();
        flat.dispose();
        shadowMaterial.dispose();
        shadowMap.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      };
      if (cancelled) cleanup();
    }

    start().catch(() => setError("Máy này chưa hiển thị được 3D. Hãy thử tải lại trang."));
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [gender, ratio]);

  // Kéo ngón tay hoặc chuột để xoay
  const last = useRef<{ x: number; y: number } | null>(null);
  function move(e: React.PointerEvent) {
    if (!last.current) return;
    turn.current.y += (e.clientX - last.current.x) * 0.012;
    turn.current.x = Math.max(-0.6, Math.min(0.6, turn.current.x + (e.clientY - last.current.y) * 0.006));
    last.current = { x: e.clientX, y: e.clientY };
    redraw.current();
  }
  function face(y: number) {
    turn.current = { x: 0, y };
    redraw.current();
  }

  return (
    <div className="stack">
      <div
        ref={box}
        className="viewer"
        role="img"
        aria-label="Nhân vật 3D, kéo để xoay"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          last.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={move}
        onPointerUp={() => (last.current = null)}
        onPointerCancel={() => (last.current = null)}
      />
      {busy && !error && <p role="status">Đang nặn nhân vật…</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button type="button" className="button secondary" onClick={() => face(0)}>Trước</button>
        <button type="button" className="button secondary" onClick={() => face(Math.PI / 2)}>Trái</button>
        <button type="button" className="button secondary" onClick={() => face(Math.PI)}>Sau</button>
        <button type="button" className="button secondary" onClick={() => face(-Math.PI / 2)}>Phải</button>
      </div>
    </div>
  );
}
