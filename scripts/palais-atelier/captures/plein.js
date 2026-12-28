const { chromium, devices } = require('playwright'); const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()=='error')console.log('CONS',m.text().slice(0,400))});
await p.route('**/pp1.jpg',r=>r.fulfill({body:fs.readFileSync('chambre-photos-v9.jpg'),contentType:'image/jpeg'}));
await p.route('**/pp2.jpg',r=>r.fulfill({body:fs.readFileSync('coffrets-hd-v1.jpg'),contentType:'image/jpeg'}));
await p.addInitScript(()=>localStorage.setItem('luno-palais-detail','4'));
const t=Date.now();await p.goto('http://localhost:3000/palais/');
await p.waitForFunction(()=>window.__palais,null,{timeout:900000});console.log('pret',(Date.now()-t)/1e3);
console.log(JSON.stringify(await p.evaluate(()=>window.__palais.geometrie?.()??null)));
await p.evaluate(()=>document.querySelectorAll('[aria-label="Ta chambre en 3D"] ~ *, nav, header').forEach(e=>e.style.display='none'));
console.log(await p.evaluate(()=>window.__palais.photos('/pp1.jpg','/pp2.jpg')));
for(const [n,v] of Object.entries({pile:[[0.75,1.2,2.55],[0.08,1.1,2.5]],rog:[[1.02,1.0,0.6],[1.01,0.88,0.2]],art:[[1.4,0.95,0.92],[1.4,0.76,0.84]]})){await p.evaluate(([c,t])=>window.__palais.voir(c,t),v);await p.waitForTimeout(3000);await p.locator('canvas').first().screenshot({path:`n4/${n}.png`,timeout:200000});console.log(n)}
await b.close()})()
