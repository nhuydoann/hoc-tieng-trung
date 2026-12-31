import * as THREE from "three";
import { leafTexture, makeSurfaces } from "./textures";

export const clock = { value: 0 }; // giây, dùng cho gió và nước
// Theo giờ trong ngày: phòng sáng đèn tới đâu, lá nhận bao nhiêu nắng
export const mood = { lamps: { value: 0 }, leaf: { value: 1 } };

// Kính nhìn thấy phòng bên trong: tính tia nhìn trong một căn phòng giả, chỉ tốn một tứ giác mỗi cửa sổ.
const ROOM_VERTEX = `
attribute vec4 aRoom; attribute float aSeed; varying vec4 vRoom; varying float vSeed; varying vec3 vRay;`;
const ROOM_FRAGMENT = `
uniform float uLamps; varying vec4 vRoom; varying float vSeed; varying vec3 vRay;
float h1(float n){ return fract(sin(mod(n, 97.31)*12.9898)*4375.5453); }
vec3 roomColor(){
  float sd = floor(vSeed + 0.5); vec3 d = normalize(vRay); d.z = min(d.z, -0.08);
  float deep = 3.6 + h1(sd)*2.0; vec2 size = vRoom.zw;
  vec3 lo = vec3(-0.9, -0.9, -deep), hi = vec3(size.x + 0.9, size.y + 0.55, 0.0);
  vec3 p = vec3(vRoom.xy, 0.0);
  float tx = d.x > 0.0 ? (hi.x-p.x)/d.x : (d.x < 0.0 ? (lo.x-p.x)/d.x : 1e3);
  float ty = d.y > 0.0 ? (hi.y-p.y)/d.y : (d.y < 0.0 ? (lo.y-p.y)/d.y : 1e3);
  float tz = (lo.z)/d.z; float t = min(tx, min(ty, tz)); vec3 q = p + d*t;
  float lit = step(mix(0.42, 0.36, uLamps), h1(sd*1.7)); float warm = h1(sd*2.3);
  vec3 wall = mix(vec3(0.62,0.60,0.54), vec3(0.50,0.56,0.58), step(0.5, warm)); vec3 c;
  if (t == tz) { c = wall;
    vec2 b = vec2(q.x/(hi.x), (q.y-lo.y)/(hi.y-lo.y));
    float pick = h1(sd*3.1);
    if (pick > 0.55) { if (b.x>0.12&&b.x<0.8&&b.y>0.42&&b.y<0.74) c = vec3(0.07,0.17,0.13); }
    else if (pick > 0.2) { if (b.x>0.05&&b.x<0.62&&b.y<0.8) { float s=fract(b.y*7.0); c = s<0.14?vec3(0.24,0.15,0.09):mix(vec3(0.5,0.2,0.16),vec3(0.2,0.32,0.45),h1(floor(b.x*46.0)+floor(b.y*7.0)*9.0)); } }
    if (b.y < 0.24) c = mix(c, vec3(0.32,0.22,0.14), 0.75);
  } else if (t == ty) {
    if (d.y > 0.0) { c = vec3(0.62); float s = abs(fract(q.z*0.55)-0.5); if (s < 0.09 && lit > 0.5) c = vec3(3.2,3.0,2.6); }
    else c = vec3(0.30,0.24,0.18);
  } else c = wall*0.82;
  float fall = mix(mix(0.30, 0.03, uLamps), 1.0, lit); c = mix(c, c*vec3(1.12,0.95,0.72), uLamps*lit); c *= fall * mix(1.0, 0.62, clamp(-q.z/deep,0.0,1.0));
  // rèm
  float open = h1(sd*5.3); float edge = open < 0.35 ? 0.34 : 0.1; float u = vRoom.x/size.x;
  if (open < 0.72 && (u < edge || u > 1.0-edge*0.8)) { float fold = 0.8+0.2*sin(u*70.0); c = mix(vec3(0.58,0.54,0.46), vec3(0.42,0.5,0.52), step(0.5,h1(sd*7.7)))*fold*0.62; }
  return c;
}`;

function roomMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: "#0b1013", roughness: 0.06, metalness: 0, envMapIntensity: 1.25 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uLamps = mood.lamps;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>" + ROOM_VERTEX).replace("#include <begin_vertex>", `#include <begin_vertex>
      vRoom = aRoom; vSeed = aSeed; { vec3 w = (modelMatrix*vec4(position,1.0)).xyz;
      vec3 look = isOrthographic ? -vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]) : w - cameraPosition;
      vec3 n = normalize(normal), side = normalize(cross(vec3(0.0,1.0,0.0), n)); vRay = vec3(dot(look,side), look.y, dot(look,n)); }`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>" + ROOM_FRAGMENT).replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += roomColor()*mix(0.62, 0.95, uLamps);");
  };
  return m;
}

// Lá đung đưa nhẹ và nhận sáng như một khối tròn, không lộ từng tấm phẳng
export function foliage(map: THREE.Texture, sway: number, cut = 0.42) {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: cut, side: THREE.DoubleSide, vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uClock = clock; s.uniforms.uLeaf = mood.leaf;
    s.vertexShader = "uniform float uClock;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph = instanceMatrix[3][0]*0.7 + instanceMatrix[3][2]*0.5;
      #else
      float ph = 0.0;
      #endif
      transformed.x += sin(uClock*1.3 + ph + position.y*0.9)*${sway.toFixed(3)}*max(position.y,0.0); transformed.z += cos(uClock*1.05 + ph + position.x)*${(sway * 0.7).toFixed(3)}*max(position.y,0.0);`);
    s.fragmentShader = "uniform float uLeaf;\n" + s.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0"))
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.2 * uLeaf; // nắng xuyên qua lá");
  };
  return m;
}

export const GROUND = ["asphalt", "paving", "plaza", "grass", "turf", "rubber", "court"];
export type AoMap = { texture: THREE.Texture; x0: number; z0: number; size: number };

export function makeMaterials(ao: AoMap) {
  const s = makeSurfaces();
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, ...o });
  const rough: Record<string, [number, number]> = { asphalt: [0.95, 1.2], paving: [0.82, 1.6], plaza: [0.72, 1.4], brick: [0.92, 2.2], greyBrick: [0.92, 2.2], stone: [0.75, 1], concrete: [0.88, 1], grass: [1, 2], turf: [0.95, 1], rubber: [0.92, 1], court: [0.7, 0.6], bark: [1, 3], wood: [0.62, 1], hedge: [1, 5] };
  const out: Record<string, THREE.Material> = {};
  for (const [name, t] of Object.entries(s)) {
    const [r, b] = rough[name];
    const m = std({ map: t.map, bumpMap: t.bump, bumpScale: b, roughness: r });
    if (GROUND.includes(name)) m.onBeforeCompile = (sh) => { // bóng góc khuất trên mặt đất, tính sẵn một lần
      sh.uniforms.uAo = { value: ao.texture }; sh.uniforms.uAoBox = { value: new THREE.Vector3(ao.x0, ao.z0, ao.size) };
      sh.vertexShader = "varying vec2 vGround;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vGround = (modelMatrix*vec4(position,1.0)).xz;");
      sh.fragmentShader = "uniform sampler2D uAo; uniform vec3 uAoBox; varying vec2 vGround;\n" + sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb *= mix(0.42, 1.0, texture2D(uAo, (vGround-uAoBox.xy)/uAoBox.z).r);");
    };
    out[name] = m;
  }
  out.roof = std({ map: roofTexture(), roughness: 0.75 });
  out.paint = std({ roughness: 0.62 }); // sơn, nhựa, vải: màu lấy từ đỉnh
  out.metal = std({ roughness: 0.38, metalness: 0.75 });
  out.gold = std({ color: "#d9b25c", roughness: 0.32, metalness: 0.85 });
  out.lit = new THREE.MeshBasicMaterial({ vertexColors: true }); // đèn
  out.inner = std({ roughness: 0.85, emissive: "#ffe9cc", emissiveIntensity: 0.16 }); // tường, đồ trong nhà có đèn
  out.glass = new THREE.MeshStandardMaterial({ color: "#a9c0c6", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2, envMapIntensity: 1.6, depthWrite: false });
  out.room = roomMaterial();
  out.water = new THREE.MeshStandardMaterial({ color: "#4f7f8a", roughness: 0.08, transparent: true, opacity: 0.86, envMapIntensity: 1.4 });
  out.fence = new THREE.MeshLambertMaterial({ map: fenceTexture(), alphaTest: 0.35, side: THREE.DoubleSide, color: "#cfd6d2" });
  return out;
}

export function leafMaterials() {
  return { ginkgo: foliage(leafTexture("nganhanh"), 0.006), plane: foliage(leafTexture("ngodong"), 0.006) };
}

function draw(w: number, h: number, f: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const roofTexture = () => draw(256, 256, (g) => { // ngói ống xám
  g.fillStyle = "#5c6163"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) { const f = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0); f.addColorStop(0, "#3d4143"); f.addColorStop(0.45, "#878c8c"); f.addColorStop(1, "#3a3e40"); g.fillStyle = f; g.fillRect(i * 32 + 3, 0, 26, 256); }
  g.fillStyle = "rgba(20,22,24,.45)"; for (let y = 0; y < 256; y += 32) g.fillRect(0, y, 256, 3);
});
const fenceTexture = () => draw(64, 64, (g) => { g.strokeStyle = "#5f7a6c"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); });

// Bản đồ bóng góc khuất cho mặt đất: tô chân nhà, gốc cây rồi làm nhòe
export function bakeAo(shapes: { x0: number; x1: number; z0: number; z1: number; round?: boolean; w?: number }[], x0: number, z0: number, size: number): AoMap {
  const n = 512, k = n / size;
  let a = new Float32Array(n * n);
  for (const s of shapes) {
    const cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2, r = (s.x1 - s.x0) / 2;
    for (let j = Math.max(0, Math.floor((s.z0 - z0) * k)); j < Math.min(n, (s.z1 - z0) * k); j++)
      for (let i = Math.max(0, Math.floor((s.x0 - x0) * k)); i < Math.min(n, (s.x1 - x0) * k); i++)
        if (!s.round || Math.hypot(x0 + i / k - cx, z0 + j / k - cz) < r) a[j * n + i] = Math.max(a[j * n + i], s.w ?? 1);
  }
  for (let pass = 0; pass < 3; pass++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const b = new Float32Array(n * n), r = 3;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let t = 0; for (let q = -r; q <= r; q++) t += a[Math.max(0, Math.min(n - 1, j + q * dy)) * n + Math.max(0, Math.min(n - 1, i + q * dx))]; b[j * n + i] = t / (2 * r + 1); }
    a = b;
  }
  const d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { const v = 255 * (1 - Math.min(1, a[i] * 1.35)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  const texture = new THREE.DataTexture(d, n, n); texture.magFilter = texture.minFilter = THREE.LinearFilter; texture.needsUpdate = true;
  return { texture, x0, z0, size };
}
