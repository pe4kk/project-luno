const { chromium } = require('playwright'); const B='/tmp/atelier';
(async()=>{ const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await b.newPage({viewport:{width:900,height:900}});
 await p.route('**/test-photos.jpg',r=>r.fulfill({path:B+'/chambre-photos.jpg',contentType:'image/jpeg'}));
 await p.goto('http://localhost:3000/palais?croquis&cuisson=0'); await p.waitForFunction(()=>window.__palais,null,{timeout:110000});
 await p.evaluate(()=>window.__palais.photos('/test-photos.jpg')); await p.evaluate(()=>document.querySelectorAll('[aria-label="Ta chambre en 3D"] ~ *').forEach(e=>e.style.display='none'));
 const q=JSON.parse(require('fs').readFileSync(B+'/pose/poses.json')).depuis_lit; const pose=()=>p.evaluate(q=>window.__palais.photo(q.c,q.m,q.f,q.l,q.h),q); await pose(); await p.waitForTimeout(800); await p.locator('canvas').first().screenshot({path:B+'/gi/d1.png'});
 console.log(await p.evaluate(()=>{let r=[];window.__palais.scene.traverse(o=>{if(o.isMesh&&Math.abs(o.position.z+20)<.1&&o.material.map){const c=document.createElement('canvas');c.width=c.height=4;const g=c.getContext('2d');g.drawImage(o.material.map.image,0,0,4,4);r.push(o.visible+' '+o.material.uuid.slice(0,4)+' '+o.material.map.uuid.slice(0,4)+' v'+o.material.map.version+' '+[...g.getImageData(0,0,4,4).data].filter((_,i)=>i%4!==3).join(','))} if(o.isMesh&&Math.abs(o.position.z+20.5)<.1){o.visible=false;r.push('ciel caché')}});return r.join('\n')}));
 await pose(); await p.waitForTimeout(800); await p.locator('canvas').first().screenshot({path:B+'/gi/d2.png'}); await b.close();})();
