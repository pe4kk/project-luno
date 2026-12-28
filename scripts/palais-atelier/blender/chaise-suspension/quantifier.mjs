// node quantifier.mjs <entrée.glb> <sortie.glb> : quantification (KHR_mesh_quantization), sans Draco.
// Les matériaux ne sont pas fusionnés (le site les reconnaît à leur nom).
import { NodeIO, PropertyType } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, dedup, quantize } from "@gltf-transform/functions";
const [entree, sortie] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(entree);
await doc.transform(dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH, PropertyType.TEXTURE] }), prune({ keepAttributes: true }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }));
await io.write(sortie, doc);
let tris = 0;
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) tris += p.getIndices().getCount() / 3;
console.log(sortie, "triangles", tris, doc.getRoot().listMaterials().map((m) => m.getName()).join(","));
