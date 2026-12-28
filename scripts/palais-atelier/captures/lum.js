const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:700,height:560}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/pp1.jpg',r=>r.fulfill({body:fs.readFileSync('chambre-photos-v9.jpg'),contentType:'image/jpeg'}));
await p.goto('http://localhost:3000/palais/');await p.waitForFunction(()=>window.__palais,null,{timeout:300000});
await p.evaluate(()=>window.__palais.photos('/pp1.jpg'));
for(const [k,n] of ['Évolutions Prismatiques, en\u00a0haut','Évolutions Prismatiques, en\u00a0bas','Aventures Ensemble, en\u00a0bas'].entries()){
await p.locator('button',{hasText:n}).first().click();await p.evaluate(()=>window.__palais.voir([1.35,1.0,2.55],[0.1,0.82,2.55]));await p.waitForTimeout(3500);
await p.locator('canvas').first().screenshot({path:`n3/l${k}.png`,timeout:100000});console.log(n)}
await b.close()})()
