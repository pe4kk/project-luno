const { chromium, devices } = require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,serviceWorkers:'block'});const p=await c.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(/warn|error/.test(m.type())&&!/GL Driver|Supabase|ERR_/.test(m.text()))console.log(m.type(),m.text().slice(0,160))});
await p.goto('http://localhost:3210/palais/');await p.waitForTimeout(700);
// pendant la construction : images dessinées et plus long trou, en défilant
const r=await p.evaluate(()=>new Promise(f=>{const t0=performance.now();let av=t0,g=[],y=0;const k=t=>{g.push(performance.now()-av);av=performance.now();y=(y+12)%600;scrollTo(0,y);if(av-t0<5000)requestAnimationFrame(k);else f({images:g.length,pires:g.sort((a,b)=>b-a).slice(0,5).map(Math.round),texte:document.querySelector('main').innerText.match(/Préparation[^\n]*/)?.[0]})};requestAnimationFrame(k)}));
console.log(JSON.stringify(r));
// quitter en plein chargement, puis revenir
await p.evaluate(()=>scrollTo(0,0));await p.locator('nav a[href*="exercices"]').last().click();await p.waitForTimeout(1500);console.log(p.url(),await p.locator('canvas').count());
await p.goBack();await p.waitForTimeout(3000);console.log(p.url(),await p.evaluate(()=>document.querySelector('main').innerText.match(/Préparation[^\n]*/)?.[0]));
await b.close()})()
