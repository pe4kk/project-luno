// node ajouter_couleur.mjs entrée.glb valeurs.json sortie.glb : ajoute COLOR_0 (VEC3, octets normalisés, gris = valeur)
// à l'unique primitive, sans rien toucher d'autre (positions, normales, UV, indices, matériaux, nœuds).
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import fs from "fs";
const [entree, valeurs, sortie] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(entree);
const v = JSON.parse(fs.readFileSync(valeurs, "utf8"));
const prims = doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives());
if (prims.length !== 1) throw new Error("une seule primitive attendue, trouvé " + prims.length);
const p = prims[0];
const n = p.getAttribute("POSITION").getCount();
if (n !== v.length) throw new Error(`nombre de sommets ${n} ≠ ${v.length}`);
const a = new Uint8Array(n * 3);
for (let i = 0; i < n; i++) a[3 * i] = a[3 * i + 1] = a[3 * i + 2] = Math.round(Math.min(1, Math.max(0, v[i])) * 255);
const buf = doc.getRoot().listBuffers()[0];
const acc = doc.createAccessor("ao").setType("VEC3").setArray(a).setNormalized(true).setBuffer(buf);
p.setAttribute("COLOR_0", acc);
await io.write(sortie, doc);
console.log(sortie, "COLOR_0", n, "sommets");
