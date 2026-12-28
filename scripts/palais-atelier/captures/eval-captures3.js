// node eval-captures.js <dossier> : une capture par objet (cadrage du toucher) et des vues à
// hauteur d'yeux proches des photos de l'élève, après la cuisson de la lumière, photos plaquées.
const { chromium } = require('playwright');
const fs = require('fs');
const B = '/tmp/atelier';
// Chambre à ses vraies dimensions (2,43 × 4,48 m). Les vues « photo-* » ont la pose exacte d'une photo (pose/poses.json).
const VUES = {
  'yeux-vers-armoire': [[0.62, 1.5, 2.55], [2.3, 1.05, 1.5]],
  'yeux-vers-biblio': [[1.72, 1.45, 2.75], [0.1, 0.85, 2.2]],
  'yeux-chevet': [[1.35, 1.35, 3.1], [0.95, 0.4, 4.4]],
  'yeux-vers-bureau': [[1.35, 1.5, 2.2], [1.1, 0.85, 0.2]],
  'ensemble': [[1.22, 5.6, 7.6], [1.22, 0.3, 2.15]],
};
const PHOTOS = (process.env.PHOTOS ?? 'vers_porte,vers_lit,depuis_porte,depuis_lit,pc_caisse,biblio_gone').split(',').filter(Boolean);
(async () => {
  const dossier = process.argv[2];
  fs.mkdirSync(dossier, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: +(process.env.DSF || 1) });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await p.route('**/test-photos.jpg', (r) => r.fulfill({ path: '/tmp/atelier/chambre-photos.jpg', contentType: 'image/jpeg' }));
  await p.goto('http://localhost:3000/palais' + (process.env.Q || ''));
  await p.waitForFunction(() => window.__palais, null, { timeout: 900000 });
  await p.waitForFunction(() => window.__palais.lumiere() === -1, null, { timeout: 600000, polling: 1000 });
  await p.evaluate(() => window.__palais.photos('/test-photos.jpg'));
  await p.evaluate(() => document.querySelectorAll('[aria-label="Ta chambre en 3D"] ~ *').forEach((e) => (e.style.display = 'none')));
  const toile = p.locator('canvas').first();
  const objets = await p.evaluate(() => [...document.querySelectorAll('h2 + div button')].map((b) => b.textContent));
  fs.writeFileSync(`${dossier}/objets.json`, JSON.stringify(objets));
  for (const [nom, [c, t]] of Object.entries(VUES).filter(([n]) => !process.env.VUES || process.env.VUES.split(',').includes(n))) {
    await p.evaluate(([c, t]) => window.__palais.voir(c, t), [c, t]);
    await p.waitForTimeout(500);
    await toile.screenshot({ path: `${dossier}/${nom}.png` });
  }
  const poses = JSON.parse(fs.readFileSync(B + '/pose/poses.json'));
  const bb = await toile.boundingBox();
  for (const n of PHOTOS) {
    const q = poses[n];
    const r = await p.evaluate((q) => window.__palais.photo(q.c, q.m, q.f, q.l, q.h), q);
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${dossier}/photo-${n}.png`, clip: { x: bb.x + (bb.width - r.l) / 2, y: bb.y + (bb.height - r.h) / 2, width: r.l, height: r.h } });
  }
  await p.evaluate(() => window.__palais.voir([1.2, 1.5, 3], [1.2, 1, 0]));
  const ids = process.env.OBJETS ? process.env.OBJETS.split(',').filter(Boolean) : await p.evaluate(() => window.__palaisIds);
  for (const id of ids) {
    await p.evaluate((id) => window.__palais.cadrer(id), id);
    await p.waitForTimeout(400);
    await toile.screenshot({ path: `${dossier}/objet-${id}.png` });
  }
  console.log(errs.slice(0, 10).join('\n') || 'aucune erreur');
  await b.close();
})();
