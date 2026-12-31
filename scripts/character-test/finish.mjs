// BẢN THỬ. Ghi lại chuyển động mí mắt và miệng vào file .glb do Blender xuất. Chạy: node scripts/character-test/finish.mjs /tmp/kq public/character-test
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
const [src, dst] = process.argv.slice(2), io = new NodeIO(), doc = await io.read(`${src}/super-chibi-test.glb`), face = JSON.parse(readFileSync(`${src}/face.json`));
for (const a of doc.getRoot().listAnimations()) for (const c of a.listChannels()) if (c.getTargetPath() === "weights") {
  const keys = face[a.getName()].map((v, i) => [i / 60, v]).filter((_, i, l) => i % 2 === 0 || i === l.length - 1), s = c.getSampler();
  s.setInput(doc.createAccessor().setType("SCALAR").setArray(new Float32Array(keys.map((k) => k[0])))).setOutput(doc.createAccessor().setType("SCALAR").setArray(new Float32Array(keys.flatMap((k) => k[1]))));
}
for (const x of doc.getRoot().listAccessors()) { x.setBuffer(doc.getRoot().listBuffers()[0]); if (x.listParents().length < 2) x.dispose(); }
const out = await io.writeBinary(doc); writeFileSync(`${dst}/super-chibi-test.glb`, out); copyFileSync(`${src}/clips.json`, `${dst}/clips.json`); console.log(Math.round(out.length / 1024), "KB");
