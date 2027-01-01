// Làm sáng đúng món đồ đang được chọn: mọi điểm nằm trong khối hộp của món đó sẽ rực lên.
import * as THREE from "three";

export const hot = { uHotMin: { value: new THREE.Vector3() }, uHotMax: { value: new THREE.Vector3() }, uHot: { value: 0 } };

function patch(this: THREE.Material, shader: { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string }) {
  Object.assign(shader.uniforms, hot);
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vHot;")
    .replace("#include <project_vertex>", "#include <project_vertex>\nvec4 hotAt = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nhotAt = instanceMatrix * hotAt;\n#endif\nvHot = (modelMatrix * hotAt).xyz;");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vHot;\nuniform vec3 uHotMin, uHotMax;\nuniform float uHot;")
    .replace("#include <opaque_fragment>", "#include <opaque_fragment>\nvec3 hotIn = step(uHotMin, vHot) * step(vHot, uHotMax);\ngl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 1.25 + vec3(0.46, 0.31, 0.05), hotIn.x * hotIn.y * hotIn.z * uHot);");
}

export function glowable(scene: THREE.Object3D) {
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || (mesh as THREE.SkinnedMesh).isSkinnedMesh) return;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (!(m instanceof THREE.MeshBasicMaterial || m instanceof THREE.MeshLambertMaterial) || !m.depthWrite || m.onBeforeCompile === patch) continue;
      m.onBeforeCompile = patch; m.needsUpdate = true;
    }
  });
}
