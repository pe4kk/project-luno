// node ecrire.mjs couette|oreiller : ajoute la carte de hauteur des plis (occlusionTexture), et la geometrie corrigee de l'oreiller
import { NodeIO, PropertyType } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTTextureWebP } from "@gltf-transform/extensions";
import { prune, dedup, quantize } from "@gltf-transform/functions";
import sharp from "sharp"; import fs from "fs";
const G = "/tmp/atelier/t18/agents/lit/g/"; const nom = process.argv[2]; const q = +(process.argv[3] ?? 84);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(`${G}${nom}-orig.glb`);
doc.createExtension(EXTTextureWebP).setRequired(true);
const mat = nom === "couette" ? "couette" : "taie";
const img = new Uint8Array(await sharp(`${G}plis_${mat}.png`).webp({ quality: q, smartSubsample: false }).toBuffer());
console.log("plis", img.length);
const t = doc.createTexture("plis").setMimeType("image/webp").setImage(img);
for (const m of doc.getRoot().listMaterials()) if (m.getName() === mat) m.setOcclusionTexture(t).setOcclusionStrength(1);
if (nom === "oreiller") {
  const g = JSON.parse(fs.readFileSync(G + "oreiller-geo.json"));
  const n = doc.getRoot().listNodes().find((n) => n.getMesh()); n.setTranslation([0, 0, 0]).setScale([1, 1, 1]);
  const p = n.getMesh().listPrimitives()[0]; const buf = doc.getRoot().listBuffers()[0];
  p.setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(new Float32Array(g.pos)).setBuffer(buf));
  p.setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(new Float32Array(g.nor)).setBuffer(buf));
  for (const m of doc.getRoot().listMaterials()) { const o = m.getBaseColorTexture(); if (o) o.setImage(new Uint8Array(await sharp(G + "ombre_taie.png").webp({ quality: 86 }).toBuffer())); }
}
await doc.transform(dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH] }), prune({ keepAttributes: true }), ...(nom === "oreiller" ? [quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 })] : []));
await io.write(`${G}${nom}.glb`, doc); console.log(fs.statSync(`${G}${nom}.glb`).size);
