// node couleur3.mjs entrée.glb sortie.glb : COLOR_0 (VEC4 en entiers 16 bits normalisés, sortie de Blender) devient
// VEC3 en octets normalisés (le canal alpha ne sert pas) ; rien d'autre ne change.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
const [entree, sortie] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(entree);
const buf = doc.getRoot().listBuffers()[0];
for (const m of doc.getRoot().listMeshes())
  for (const p of m.listPrimitives()) {
    const c = p.getAttribute("COLOR_0");
    if (!c) continue;
    const src = c.getArray();
    const k = c.getElementSize();
    const max = c.getNormalized() ? (src instanceof Uint16Array ? 65535 : src instanceof Uint8Array ? 255 : 1) : 1;
    const n = c.getCount();
    const a = new Uint8Array(n * 3);
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) a[3 * i + j] = Math.round(Math.min(1, Math.max(0, src[k * i + j] / max)) * 255);
    p.setAttribute("COLOR_0", doc.createAccessor("couleur").setType("VEC3").setArray(a).setNormalized(true).setBuffer(buf));
    c.dispose();
  }
await io.write(sortie, doc);
console.log(sortie);
