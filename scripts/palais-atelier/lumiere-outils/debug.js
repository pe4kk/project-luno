const { chromium } = require('playwright'); const B='/tmp/atelier';
(async()=>{ const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await b.newPage({viewport:{width:500,height:500}}); p.on('console',m=>/error|warn/.test(m.type())&&console.log(m.text().slice(0,200))); p.on('pageerror',e=>console.log('ERR',e.message));
 await p.route('**/test-photos.jpg',r=>r.fulfill({path:B+'/chambre-photos.jpg',contentType:'image/jpeg'}));
 await p.goto('http://localhost:3000/palais?croquis&cuisson=0'); await p.waitForFunction(()=>window.__palais,null,{timeout:110000});
 console.log('n', await p.evaluate(()=>window.__palais.photos('/test-photos.jpg')));
 console.log(JSON.stringify(await p.evaluate(()=>{const r=[];window.__palais.scene.traverse(o=>{if(o.isMesh&&o.material&&o.material.map&&Math.abs(o.position.z+20)<1||o.position.z===-4){const t=o.material.map;r.push([o.position.z,o.visible,o.parent.visible,t&&JSON.stringify(t.userData).slice(0,80),t&&typeof t.userData.apresPhotos,t&&t.image&&t.image.width])}});return r;})));
 const q=JSON.parse(require('fs').readFileSync(B+'/pose/poses.json')).depuis_porte; await p.evaluate(q=>window.__palais.photo(q.c,q.m,q.f,q.l,q.h),q); await p.waitForTimeout(1500);
 const i=await p.evaluate(()=>{const o=[];const w=window.__palais; for(const [x,y] of [[.225,.35],[.24,.3]]) o.push(w.quoi(x,y)); return o;}); console.log(JSON.stringify(i,null,0)); await p.screenshot({path:B+'/gi/debug.png'}); await b.close();})();
