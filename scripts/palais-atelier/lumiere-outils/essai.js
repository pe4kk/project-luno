// node essai.js <dossier> <poses> '<json: [{"ciel":4.2,"satine":7}, …]>' : plusieurs réglages dans une seule session
const { chromium } = require('playwright'); const fs=require('fs'); const B='/tmp/atelier';
(async()=>{ const [,,dossier,noms,regs]=process.argv; fs.mkdirSync(dossier,{recursive:true}); const R=JSON.parse(regs||'[{}]');
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await b.newPage({viewport:{width:1100,height:1000},deviceScaleFactor:+(process.env.DSF||1)}); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,300))});
 await p.route('**/test-photos.jpg',r=>r.fulfill({path:B+'/chambre-photos.jpg',contentType:'image/jpeg'}));
 await p.goto('http://localhost:3000/palais'+(process.env.Q||'')); await p.waitForFunction(()=>window.__palais,null,{timeout:900000}); await p.waitForFunction(()=>window.__palais.lumiere()===-1,null,{timeout:600000,polling:1000});
 await p.evaluate(()=>window.__palais.photos('/test-photos.jpg')); await p.evaluate(()=>document.querySelectorAll('[aria-label="Ta chambre en 3D"] ~ *').forEach(e=>e.style.display='none'));
 const bb=await p.locator('canvas').first().boundingBox(); const poses=JSON.parse(fs.readFileSync(B+'/pose/poses.json'));
 for(let i=0;i<R.length;i++){ await p.evaluate(r=>window.__palais.scene.traverse(o=>{ if(o.isRectAreaLight&&r.ciel!=null)o.intensity=r.ciel; const m=o.material; if(m&&m.userData&&m.userData.satineSol&&r.satine!=null)m.userData.satineSol.value=r.satine; if(m&&r.env!=null&&m.isMeshStandardMaterial)window.__palais.scene.environmentIntensity=r.env; }),R[i]);
  for(const n of noms.split(',')){ const r=await p.evaluate(q=>window.__palais.photo(q.c,q.m,q.f,q.l,q.h),poses[n]); await p.waitForTimeout(400); fs.mkdirSync(`${dossier}/${i}`,{recursive:true}); await p.screenshot({path:`${dossier}/${i}/${n}.png`,clip:{x:bb.x+(bb.width-r.l)/2,y:bb.y+(bb.height-r.h)/2,width:r.l,height:r.h}}); } }
 console.log(errs.slice(0,8).join('\n')||'aucune erreur'); console.log('fini'); await b.close(); })();
