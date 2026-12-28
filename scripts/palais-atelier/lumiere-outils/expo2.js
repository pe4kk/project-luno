// node expo2.js : exposition à chaque pose, et ce qu'il y a sous quelques points de biblio_cosmos, avec et sans les ombres de contact
const { chromium } = require('playwright'); const fs = require('fs'); const B = '/tmp/atelier';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 1000 } });
  p.on('pageerror', (x) => console.log('ERR', x.message));
  await p.goto('http://localhost:3000/palais'); await p.waitForFunction(() => window.__palais, null, { timeout: 900000 });
  await p.waitForFunction(() => window.__palais.lumiere() === -1, null, { timeout: 600000, polling: 1000 });
  const poses = JSON.parse(fs.readFileSync(B + '/pose/poses.json')); fs.mkdirSync('ex', { recursive: true });
  const el = p.locator('canvas').first(); let r;
  for (const n of ['vers_porte', 'vers_lit', 'depuis_porte', 'depuis_lit', 'pc_caisse', 'miroirs', 'armoire_etageres', 'biblio_gone', 'biblio_cosmos']) {
    r = await p.evaluate((q) => window.__palais.photo(q.c, q.m, q.f, q.l, q.h), poses[n]); await p.waitForTimeout(150);
    console.log(n, JSON.stringify(r), await p.evaluate(() => window.__palais.renderer ? window.__palais.renderer.toneMappingExposure : JSON.stringify(window.__palais.infos?.())?.slice(0, 200)));
    const bb = await el.boundingBox(); await p.screenshot({ path: `ex/${n}.png`, clip: { x: bb.x + (bb.width - r.l) / 2, y: bb.y + (bb.height - r.h) / 2, width: r.l, height: r.h } });
  }
  const bb = await el.boundingBox();
  for (const [x, y] of [[0.28, 0.53], [0.3, 0.54], [0.27, 0.52], [0.45, 0.85], [0.6, 0.6]]) console.log(x, y, JSON.stringify(await p.evaluate(([x, y]) => window.__palais.quoi(x, y).slice(0, 2), [((bb.width - r.l) / 2 + x * r.l) / bb.width, ((bb.height - r.h) / 2 + y * r.h) / bb.height])));
  await p.evaluate(() => window.__palais.scene.traverse((o) => { if (o.userData.ombresPosees) o.visible = false; }));
  await p.evaluate((q) => window.__palais.photo(q.c, q.m, q.f, q.l, q.h), poses.biblio_cosmos); await p.waitForTimeout(300);
  await p.screenshot({ path: 'ex/sans.png', clip: { x: bb.x + (bb.width - r.l) / 2, y: bb.y + (bb.height - r.h) / 2, width: r.l, height: r.h } });
  await b.close();
})();
