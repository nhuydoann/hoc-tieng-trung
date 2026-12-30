"use client";

import { useEffect, useRef, useState } from "react";
import { bodyParts, paints } from "../lib/character3d/body";
import { bodyModels } from "../lib/character3d/models";
import type { Gender, Ratio } from "../lib/character3d/types";

type Turn = { x: number; y: number };

export default function CharacterViewer({ gender, ratio }: { gender: Gender; ratio: Ratio }) {
  const box = useRef<HTMLDivElement>(null);
  const turn = useRef<Turn>({ x: 0, y: 0 }); // giữ góc xoay khi đổi nhân vật
  const redraw = useRef(() => {});
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let cleanup = () => {};
    setError("");

    async function start() {
      const THREE = await import("three");
      const host = box.current;
      if (cancelled || !host) return;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight("#ffffff", "#e8c9c0", 2.4));
      const sun = new THREE.DirectionalLight("#ffffff", 1.2);
      sun.position.set(2, 4, 5);
      scene.add(sun);
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      camera.position.set(0, 1.55, 7.2);
      camera.lookAt(0, 1.55, 0);

      const model = new THREE.Group(); // nghiêng quanh giữa người
      const body = new THREE.Group();
      model.position.y = 1.5;
      body.position.y = -1.5;
      model.add(body);
      scene.add(model);

      const materials = new Map<string, InstanceType<typeof THREE.MeshStandardMaterial>>();
      const material = (color: string) => {
        if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
        return materials.get(color)!;
      };

      const url = bodyModels[gender][ratio];
      if (url) {
        const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
        const file = await new GLTFLoader().loadAsync(url);
        body.add(file.scene);
      } else {
        const groups = new Map<string, InstanceType<typeof THREE.Group>>();
        for (const part of bodyParts(gender, ratio)) {
          let group = groups.get(part.group);
          if (!group) {
            group = new THREE.Group();
            group.name = part.group;
            groups.set(part.group, group);
            body.add(group);
          }
          const paint = material(paints[part.paint]);
          if (part.kind === "ball") {
            const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), paint);
            mesh.scale.set(...part.size);
            mesh.position.set(...part.at);
            group.add(mesh);
          } else if (part.kind === "limb") {
            const from = new THREE.Vector3(...part.from);
            const to = new THREE.Vector3(...part.to);
            const line = to.clone().sub(from);
            const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(part.radius, line.length(), 8, 20), paint);
            mesh.position.copy(from).add(to).multiplyScalar(0.5);
            mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), line.normalize());
            group.add(mesh);
          } else {
            const mesh = new THREE.Mesh(new THREE.CylinderGeometry(part.topRadius, part.bottomRadius, part.top - part.bottom, 40), paint);
            mesh.position.set(part.x, (part.top + part.bottom) / 2, 0);
            mesh.scale.z = part.depth;
            group.add(mesh);
          }
        }
      }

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
        materials.forEach((m) => m.dispose());
        renderer.dispose();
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
