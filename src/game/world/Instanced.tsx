"use client";

import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";

// Vẽ nhiều vật giống nhau (cột đèn, cây, cọc) chỉ trong một lượt, nhẹ máy
export default function Instanced({ geometry, material, at, colors, order }: { geometry: THREE.BufferGeometry; material: THREE.Material; at: THREE.Matrix4[]; colors?: string[]; order?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current!;
    at.forEach((m, i) => mesh.setMatrixAt(i, m));
    colors?.forEach((c, i) => mesh.setColorAt(i, new THREE.Color(c)));
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [at, colors]);
  return <instancedMesh ref={ref} args={[geometry, material, at.length]} frustumCulled={false} renderOrder={order} />;
}

// Đặt vật: vị trí, góc xoay quanh trục đứng, cỡ
export const place = (x: number, y: number, z: number, turn = 0, size: number | [number, number, number] = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), typeof size === "number" ? new THREE.Vector3(size, size, size) : new THREE.Vector3(...size));
