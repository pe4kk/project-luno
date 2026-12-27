// NODE_PATH=$(npm root -g) node scene.mjs : exporte la chambre (serveur de développement sur le port 3000) dans scene.jsonl
import { createRequire } from "node:module";
import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1100, height: 1000 } });
  p.on("pageerror", (e) => console.log("ERR", e.message));
  await p.goto("http://localhost:3000/palais?croquis&cuisson=0");
  await p.waitForFunction(() => window.__palais, null, { timeout: 600000 });
  const n = await p.evaluate(() => {
    const { scene, THREE } = window.__palais;
    scene.updateMatrixWorld(true);
    const out = [];
    const v = new THREE.Vector3();
    const visible = (o) => {
      for (let q = o; q; q = q.parent) if (!q.visible) return false;
      return true;
    };
    scene.traverse((o) => {
      if (!o.isMesh || !visible(o)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const g = o.geometry;
      const P = g.attributes.position;
      if (!P) return;
      g.computeBoundingBox();
      const bb = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
      if (bb.max.z < -0.25 || bb.min.z < -1) return; // le dehors
      let id = "";
      for (let q = o; q; q = q.parent)
        if (q.userData && q.userData.id) {
          id = q.userData.id;
          break;
        }
      const pos = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
        pos.set([v.x, v.y, v.z], i * 3);
      }
      const idx = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: P.count }, (_, i) => i);
      const groupes = g.groups.length && mats.length > 1 ? g.groups.map((x) => [x.start, x.count, x.materialIndex]) : [[0, idx.length, 0]];
      const m = mats.map((x) => {
        if (!x) return null;
        const c = x.color ? [x.color.r, x.color.g, x.color.b] : [0.5, 0.5, 0.5];
        const t = x.userData && x.userData.moyenne; // couleur moyenne de la texture
        return { c: t ? c.map((y, k) => y * t[k]) : c, op: x.transparent ? (x.type === "MeshBasicMaterial" ? 0 : x.opacity) : 1 /* (ombres peintes : ignorées) */ };
      });
      out.push({ id, miroir: !!o.isReflector, pos, idx, groupes, m, forme: g.type });
    });
    window.__m = out;
    return out.length;
  });
  const f = fs.openSync("scene.jsonl", "w");
  for (let i = 0; i < n; i++) {
    const j = await p.evaluate((i) => {
      const o = window.__m[i];
      const b64 = (a) => {
        const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
        let s = "";
        for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768));
        return btoa(s);
      };
      return JSON.stringify({ ...o, pos: b64(o.pos), idx: b64(o.idx) });
    }, i);
    fs.writeSync(f, j + "\n");
  }
  fs.closeSync(f);
  console.log(n, "maillages");
  await b.close();
})();
