// Exporte la géométrie monde des objets « elastiques » et « halteres » de la scène du site (JSON).
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
  await p.addInitScript(() => {
    window.__scenes = [];
    const cible = new EventTarget();
    cible.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); });
    window.__THREE_DEVTOOLS__ = cible;
  });
  await p.goto('http://localhost:3000/palais?cuisson=0');
  await p.waitForFunction(() => window.__palais, null, { timeout: 180000 });
  await p.waitForTimeout(6000);
  const res = await p.evaluate(() => {
    const ids = ['elastiques', 'halteres', 'bibliotheque'];
    const out = { scenes: window.__scenes.length, objets: {} };
    for (const sc of window.__scenes) {
      sc.updateMatrixWorld(true);
      sc.traverse((o) => {
        if (!ids.includes(o.userData.id)) return;
        const liste = (out.objets[o.userData.id] = []);
        o.traverse((m) => {
          if (!m.isMesh || !m.visible) return;
          const g = m.geometry;
          const pa = g.attributes.position;
          const pos = new Array(pa.count * 3);
          const v = { x: 0, y: 0, z: 0 };
          const e = m.matrixWorld.elements;
          for (let i = 0; i < pa.count; i++) {
            const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
            const w = e[3] * x + e[7] * y + e[11] * z + e[15];
            pos[3 * i] = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w;
            pos[3 * i + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w;
            pos[3 * i + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) / w;
          }
          let idx = null;
          if (g.index) idx = Array.from(g.index.array);
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          liste.push({ nom: m.name, mat: mats.map((x) => x.name + '|' + (x.color ? x.color.getHexString() : '') + '|' + x.type + '|' + (x.transparent ? 't' : '')), pos, idx, groupes: g.groups });
        });
      });
    }
    return out;
  });
  fs.writeFileSync('/tmp/atelier/agents/blender6/tmp/scene.json', JSON.stringify(res));
  for (const [k, l] of Object.entries(res.objets)) console.log(k, l.length, l.map((m) => m.mat[0] + ' ' + m.pos.length / 3).join(' ; ').slice(0, 900));
  console.log('scenes', res.scenes);
  await b.close();
})();
