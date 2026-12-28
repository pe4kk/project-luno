// node eval-captures.js <dossier> : une capture par objet (cadrage du toucher) et des vues à
// hauteur d'yeux proches des photos de l'élève, après la cuisson de la lumière, photos plaquées.
const { chromium } = require('playwright');
const fs = require('fs');
const VUES = {
  'yeux-depuis-porte': [[0.62, 1.58, 3.07], [1.2, 1.1, 0.5]],
  'yeux-vers-bureau': [[1.5, 1.5, 1.6], [1.0, 0.9, 0.2]],
  'yeux-vers-biblio': [[1.75, 1.45, 1.9], [0.1, 1.0, 2.0]],
  'yeux-vers-porte': [[1.4, 1.55, 0.9], [0.7, 1.0, 3.45]],
  'yeux-vers-lit': [[0.8, 1.55, 1.3], [2.2, 0.55, 2.8]],
  'yeux-vers-armoire': [[0.9, 1.5, 1.6], [2.65, 1.2, 0.7]],
  'yeux-depuis-lit': [[2.3, 1.08, 3.2], [0.3, 0.98, 1.1]],
  'yeux-chevet': [[1.55, 1.25, 2.4], [1.1, 0.35, 3.35]],
  'yeux-fenetre': [[1.3, 1.5, 1.8], [0.68, 1.5, 0.0]],
  'ensemble': [[1.32, 4.6, 6.0], [1.32, 0.3, 1.66]],
};
(async () => {
  const dossier = process.argv[2];
  fs.mkdirSync(dossier, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await p.route('**/test-photos.jpg', (r) => r.fulfill({ path: '/tmp/atelier/chambre-photos.jpg', contentType: 'image/jpeg' }));
  await p.goto('http://localhost:3000/palais');
  await p.waitForFunction(() => window.__palais, null, { timeout: 120000 });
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
  const ids = process.env.OBJETS ? process.env.OBJETS.split(',').filter(Boolean) : await p.evaluate(() => window.__palaisIds);
  for (const id of ids) {
    await p.evaluate((id) => window.__palais.cadrer(id), id);
    await p.waitForTimeout(2500);
    await toile.screenshot({ path: `${dossier}/objet-${id}.png`, timeout: 120000 });
  }
  console.log(errs.slice(0, 10).join('\n') || 'aucune erreur');
  await b.close();
})();
