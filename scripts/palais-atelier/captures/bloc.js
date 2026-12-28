const { chromium, devices } = require('playwright');const fs=require('fs');
(async()=>{const [,,nom,d,q='']=process.argv;const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1});const p=await c.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{const t=m.text();if(/palais\]|Palais/.test(t))console.log(t)});
await p.addInitScript(d=>{localStorage.setItem('luno-palais-detail',d);window.LT=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>LT.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true})},d);
await p.route('**/pp1.jpg',r=>r.fulfill({body:fs.readFileSync('chambre-photos-v9.jpg'),contentType:'image/jpeg'}));
await p.goto('http://localhost:3000/palais/'+q);await p.waitForFunction(()=>window.__palais,null,{timeout:280000}).catch(()=>console.log('trop long'));
const f=()=>p.evaluate(()=>{const l=LT.splice(0);return {n:l.length,total:l.reduce((a,x)=>a+x[1],0),pires:l.sort((a,b)=>b[1]-a[1]).slice(0,14)}});
await p.waitForTimeout(1500);console.log(nom,'chargement',JSON.stringify(await f()),'prog',await p.evaluate(()=>window.__palais.infos?.().programmes));
await p.evaluate(()=>window.__palais.photos('/pp1.jpg'));await p.waitForTimeout(3000);console.log(nom,'photos',JSON.stringify(await f()));
for(const [k,v] of [[[1.35,1,2.55],[0.1,.82,2.55]],[[1.9,1.5,4.2],[1,.9,.3]],[[.6,1.5,1.2],[2.3,.8,3]]].entries()){await p.evaluate(v=>window.__palais.voir(...v),v);await p.waitForTimeout(2500);await p.locator('canvas').first().screenshot({path:`n3/${nom}${k}.png`,timeout:60000})}
await b.close()})()
