// noir.glb + creme.glb -> pull.glb (deux matériaux), quantifié, COLOR_0 en octets RVB
import { NodeIO, PropertyType } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, dedup, quantize, mergeDocuments, unpartition, weld } from "@gltf-transform/functions";
const [a, b, s] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(a); const d2 = await io.read(b);
mergeDocuments(doc, d2);
const [s1, s2] = doc.getRoot().listScenes(); for (const n of s2.listChildren()) s1.addChild(n); s2.dispose();
await doc.transform(unpartition());
const buf = doc.getRoot().listBuffers()[0];
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
  const c = p.getAttribute("COLOR_0"); if (!c) continue; const n = c.getCount(), k = c.getElementSize(), src = c.getArray(); const max = src instanceof Uint16Array ? 65535 : src instanceof Uint8Array ? 255 : 1;
  const o = new Uint8Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) o[3*i+j] = Math.round(Math.min(1, src[k*i+j]/max)*255);
  p.setAttribute("COLOR_0", doc.createAccessor("couleur").setType("VEC3").setArray(o).setNormalized(true).setBuffer(buf)); c.dispose();
}
await doc.transform(prune({ keepAttributes: true }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }));
await io.write(s, doc);
console.log(doc.getRoot().listMeshes().map((m) => m.listPrimitives().map((p) => p.getMaterial().getName() + " " + p.getIndices().getCount()/3)).flat().join(", "));
