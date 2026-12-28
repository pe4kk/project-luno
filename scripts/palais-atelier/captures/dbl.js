const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1100,height:800}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/pp1.jpg',r=>r.fulfill({body:fs.readFileSync('chambre-photos-v9.jpg'),contentType:'image/jpeg'}));
await p.goto('http://localhost:3000/palais/?croquis&cuisson=0');await p.waitForFunction(()=>window.__palais,null,{timeout:90000});
await p.evaluate(()=>window.__palais.photos('/pp1.jpg'));let k=0;
for(const n of ['Évolutions Prismatiques, en haut','Évolutions Prismatiques, en bas','Aventures Ensemble, en haut','Aventures Ensemble, en bas']){
await p.locator('button',{hasText:n}).first().click();await p.waitForTimeout(2200);
await p.locator('canvas').first().scrollIntoViewIfNeeded();
await p.screenshot({path:`n3/d${k}.png`});
await p.evaluate(()=>window.__palais.voir([1.7,1.05,2.55],[0.1,0.8,2.55]));await p.waitForTimeout(500);await p.locator('canvas').first().screenshot({path:`n3/e${k++}.png`})}
await b.close()})()
