// node texturer.mjs <brut.glb> <image.png> <materiau> <sortie.glb> [qualité] : image d'ombre en WebP dans baseColorTexture, quantifié
import { NodeIO, PropertyType } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTTextureWebP } from "@gltf-transform/extensions";
import { prune, dedup, quantize } from "@gltf-transform/functions";
import sharp from "sharp";
const [e, img, mat, s, q] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(e);
doc.createExtension(EXTTextureWebP).setRequired(true);
const t = doc.createTexture("ombre").setMimeType("image/webp").setImage(new Uint8Array(await sharp(img).webp({ quality: +(q ?? 88) }).toBuffer()));
for (const m of doc.getRoot().listMaterials()) if (m.getName() === mat) m.setBaseColorTexture(t);
await doc.transform(dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH] }), prune({ keepAttributes: true }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }));
await io.write(s, doc);
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) for (const a of p.listSemantics()) { const c = p.getAttribute(a); console.log(a, c.getComponentType(), c.getNormalized(), c.getMinNormalized([]), c.getMaxNormalized([])); }
