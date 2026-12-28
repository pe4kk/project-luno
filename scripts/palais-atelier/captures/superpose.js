// node superpose.js <dossier> [photos,…] : rend la 3D depuis la pose exacte de chaque photo calibrée (LARG px de large).
const { chromium } = require('playwright');
const fs = require('fs');
const B = '/tmp/atelier';
(async () => {
  const dossier = process.argv[2]; fs.mkdirSync(dossier, { recursive: true });
  const poses = JSON.parse(fs.readFileSync(B + '/pose/poses.json'));
  const noms = (process.argv[3] || Object.keys(poses).join(',')).split(',').filter(Boolean);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 1000 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await p.route('**/test-photos.jpg', (r) => r.fulfill({ path: B + '/chambre-photos.jpg', contentType: 'image/jpeg' }));
  await p.goto('http://localhost:3000/palais' + (process.env.Q || ''));
  await p.waitForFunction(() => window.__palais, null, { timeout: 900000 });
  if (!process.env.SANSPHOTOS) await p.evaluate(() => window.__palais.photos('/test-photos.jpg'));
  fs.writeFileSync(dossier + '/boites.json', JSON.stringify(await p.evaluate(() => window.__palais.boites())));
  await p.evaluate(() => document.querySelectorAll('[aria-label="Ta chambre en 3D"] ~ *').forEach((e) => (e.style.display = 'none')));
  const toile = p.locator('canvas').first(); const bb = await toile.boundingBox();
  for (const n of noms) {
    const q = poses[n];
    const r = await p.evaluate((q) => window.__palais.photo(q.c, q.m, q.f, q.l, q.h), q);
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${dossier}/${n}.png`, clip: { x: bb.x + (bb.width - r.l) / 2, y: bb.y + (bb.height - r.h) / 2, width: r.l, height: r.h } });
  }
  console.log(errs.slice(0, 8).join('\n') || 'aucune erreur', bb.width, bb.height);
  await b.close();
})();
