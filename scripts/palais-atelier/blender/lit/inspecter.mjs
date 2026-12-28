import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const f of process.argv.slice(2)) {
  const doc = await io.read(f);
  console.log(f, "extensions:", doc.getRoot().listExtensionsUsed().map((e) => e.extensionName).join(","));
  for (const n of doc.getRoot().listNodes()) if (n.getMesh()) console.log(" nœud", n.getName(), "T", n.getTranslation().map((v) => +v.toFixed(4)), "S", n.getScale().map((v) => +v.toFixed(4)), "R", n.getRotation());
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    console.log("  prim", p.getMaterial()?.getName(), p.listSemantics().map((s) => { const a = p.getAttribute(s); return `${s}:${a.getArray().constructor.name}${a.getNormalized() ? "n" : ""}×${a.getElementSize()}`; }).join(" "), "idx", p.getIndices().getArray().constructor.name, p.getIndices().getCount() / 3, "tris");
  }
  console.log("  accessors", doc.getRoot().listAccessors().length);
}
