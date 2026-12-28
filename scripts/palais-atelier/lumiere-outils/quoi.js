// node quoi.js '{"pose":[[x,y],…]}' : ce qu'il y a sous des points d'une vue calibrée (rendu rapide)
const { chromium } = require('playwright'); const fs = require('fs'); const B = '/tmp/atelier';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 1000 } }); p.on('pageerror', (x) => console.log('ERR', x.message.slice(0, 300)));
  await p.goto('http://localhost:3000/palais?croquis&cuisson=0'); await p.waitForFunction(() => window.__palais, null, { timeout: 200000 });
  const poses = JSON.parse(fs.readFileSync(B + '/pose/poses.json')); const bb = await p.locator('canvas').first().boundingBox();
  for (const [n, pts] of Object.entries(JSON.parse(process.argv[2]))) {
    const q = poses[n]; const r = await p.evaluate((q) => window.__palais.photo(q.c, q.m, q.f, q.l, q.h), q); await p.waitForTimeout(300);
    for (const [x, y] of pts) console.log(n, x, y, JSON.stringify((await p.evaluate(([x, y]) => window.__palais.quoi(x, y).slice(0, 2), [((bb.width - r.l) / 2 + x * r.l) / bb.width, ((bb.height - r.h) / 2 + y * r.h) / bb.height]))));
  }
  await b.close();
})();
