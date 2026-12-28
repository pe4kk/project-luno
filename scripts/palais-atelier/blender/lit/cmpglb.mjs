import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [a, b] = await Promise.all(process.argv.slice(2).map((f) => io.read(f)));
const pa = a.getRoot().listMeshes()[0].listPrimitives()[0], pb = b.getRoot().listMeshes()[0].listPrimitives()[0];
for (const s of pa.listSemantics()) {
  const x = pa.getAttribute(s).getArray(), y = pb.getAttribute(s)?.getArray();
  let d = 0; for (let i = 0; i < x.length; i++) d = Math.max(d, Math.abs(x[i] - y[i]));
  console.log(s, x.constructor.name, y?.constructor.name, x.length, y?.length, "écart max", d);
}
