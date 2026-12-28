// node glb2json.mjs entrée.glb sortie.json : primitives (positions monde, normales, uv, indices, matériau)
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import fs from "fs";
const [entree, sortie] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(entree);
const out = [];
const mul = (m, v) => [m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12], m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13], m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]];
const mulN = (m, v) => { const r=[m[0]*v[0]+m[4]*v[1]+m[8]*v[2], m[1]*v[0]+m[5]*v[1]+m[9]*v[2], m[2]*v[0]+m[6]*v[1]+m[10]*v[2]]; const l=Math.hypot(...r)||1; return r.map(x=>x/l); };
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh(); if (!mesh) continue;
  const M = node.getWorldMatrix();
  for (const p of mesh.listPrimitives()) {
    const get = (n) => { const a = p.getAttribute(n); if (!a) return null; const r = []; const el = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, el); r.push([...el]); } return r; };
    const pos = get("POSITION").map((v) => mul(M, v));
    const nor = get("NORMAL"); const nrm = nor ? nor.map((v) => mulN(M, v)) : null;
    const uv = get("TEXCOORD_0");
    out.push({ mat: p.getMaterial()?.getName(), col: p.getMaterial()?.getBaseColorFactor(), pos: pos.flat(), nor: nrm ? nrm.flat() : null, uv: uv ? uv.flat() : null, idx: Array.from(p.getIndices().getArray()) });
  }
}
fs.writeFileSync(sortie, JSON.stringify(out));
console.log(out.map((o) => o.mat + " " + o.pos.length / 3).join(", "));
