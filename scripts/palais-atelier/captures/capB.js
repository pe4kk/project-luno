// node cap.js <dossier> <poses,> <objets,> [json vues libres {nom:[[c],[t]]}]
const { chromium } = require('playwright'); const fs=require('fs'); const B='/tmp/atelier';
(async()=>{ const [,,dossier,noms,objs,vues]=process.argv; fs.mkdirSync(dossier+'/0',{recursive:true}); const t0=Date.now();
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await b.newPage({viewport:{width:1100,height:1000},deviceScaleFactor:+(process.env.DSF||2)}); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,400))});
 await p.route('**/test-photos.jpg',r=>r.fulfill({path:B+'/chambre-photos.jpg',contentType:'image/jpeg'}));
 if(process.env.MURS) await p.route('**/murs.png*',r=>r.fulfill({path:process.env.MURS,contentType:'image/png'}));
 await p.goto('http://localhost:3000/palais'+(process.env.Q||''),{timeout:120000}); await p.waitForFunction(()=>window.__palais,null,{timeout:900000}); await p.waitForFunction(()=>window.__palais.lumiere()===-1,null,{timeout:600000,polling:1000});
 await p.evaluate(()=>window.__palais.photos('/test-photos.jpg')); await p.evaluate(()=>document.querySelectorAll('[aria-label="Ta chambre en 3D"] ~ *').forEach(e=>e.style.display='none'));
 const bb=await p.locator('canvas').first().boundingBox(); const poses=JSON.parse(fs.readFileSync(B+'/pose/poses.json'));
 for(const n of (noms||'').split(',').filter(Boolean)){ const r=await p.evaluate(q=>window.__palais.photo(q.c,q.m,q.f,q.l,q.h),poses[n]); await p.waitForTimeout(400); await p.screenshot({path:`${dossier}/0/${n}.png`,clip:{x:bb.x+(bb.width-r.l)/2,y:bb.y+(bb.height-r.h)/2,width:r.l,height:r.h}}); }
 const toile=p.locator('canvas').first();
 await p.evaluate(()=>window.__palais.voir([1.2,1.5,3],[1.2,1,0]));
 for(const id of (objs||'').split(',').filter(Boolean)){ await p.evaluate(id=>window.__palais.cadrer(id),id); await p.waitForTimeout(400); await toile.screenshot({path:`${dossier}/objet-${id}.png`}); }
 for(const [n,[c,t]] of Object.entries(JSON.parse(vues||'{}'))){ await p.evaluate(([c,t])=>window.__palais.voir(c,t),[c,t]); await p.waitForTimeout(400); await toile.screenshot({path:`${dossier}/vue-${n}.png`}); }
 console.log(errs.slice(0,8).join('\n')||'aucune erreur'); console.log('fini',(Date.now()-t0)/1000|0,'s'); await b.close(); })();
