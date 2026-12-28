import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const f of process.argv.slice(2)) {
  const doc = await io.read(f);
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const uv = p.getAttribute("TEXCOORD_0"), pos = p.getAttribute("POSITION");
    const a = [Infinity, Infinity, -Infinity, -Infinity];
    const el = [];
    for (let i = 0; i < uv.getCount(); i++) { uv.getElement(i, el); a[0] = Math.min(a[0], el[0]); a[1] = Math.min(a[1], el[1]); a[2] = Math.max(a[2], el[0]); a[3] = Math.max(a[3], el[1]); }
    console.log(f.split("/").pop(), m.getName(), p.getMaterial()?.getName(), "uv", uv.getComponentType(), uv.getNormalized(), a.map(x=>x.toFixed(3)).join(" "), "pos", pos.getComponentType(), "tri", p.getIndices().getCount()/3);
  }
  for (const n of doc.getRoot().listNodes()) console.log("  node", n.getName(), n.getTranslation().map(x=>x.toFixed(3)), n.getScale().map(x=>x.toFixed(4)));
  for (const mat of doc.getRoot().listMaterials()) console.log("  mat", mat.getName(), mat.listExtensions().map(e=>e.extensionName));
}
