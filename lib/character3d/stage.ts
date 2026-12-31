// Dựng cảnh Three.js cho Super Chibi: dùng chung cho hình toàn thân và avatar tròn.
import type * as Three from "three";
import type { Mesh } from "./types";

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

export type Part = { mesh: Mesh; object: Three.Mesh; position: Three.BufferAttribute; normal: Three.BufferAttribute };

export function buildStage(THREE: typeof Three, meshes: Mesh[]) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight("#ffffff", "#e8c9c0", 2.3));
  const sun = new THREE.DirectionalLight("#ffffff", 1.25);
  sun.position.set(2, 3, 5);
  const rim = new THREE.DirectionalLight("#ffe3dc", 0.5);
  rim.position.set(-4, 1, -2);
  scene.add(sun, rim);

  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  const gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0 });
  const flat = new THREE.MeshBasicMaterial({ vertexColors: true });

  const body = new THREE.Group();
  const parts: Part[] = meshes.map((mesh) => {
    const geometry = new THREE.BufferGeometry();
    const position = new THREE.BufferAttribute(mesh.positions.slice(), 3);
    const normal = new THREE.BufferAttribute(mesh.normals.slice(), 3);
    geometry.setAttribute("position", position);
    geometry.setAttribute("normal", normal);
    geometry.setAttribute("color", new THREE.BufferAttribute(mesh.colors.map(toLinear), 3));
    geometry.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
    const object = new THREE.Mesh(geometry, mesh.finish === "gloss" ? gloss : mesh.finish === "flat" ? flat : skin);
    object.frustumCulled = false; // tay chân di chuyển ra ngoài khung cũ
    object.visible = mesh.eyes !== "closed";
    body.add(object);
    return { mesh, object, position, normal };
  });
  scene.add(body);

  function dispose() {
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        (object.material as Three.Material).dispose();
      }
    });
    skin.dispose();
    gloss.dispose();
    flat.dispose();
    renderer.dispose();
    renderer.forceContextLoss(); // iPad giới hạn số khung 3D, phải trả lại
  }

  return { renderer, scene, body, parts, dispose };
}
