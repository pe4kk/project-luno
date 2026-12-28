// node masques.js : masque des murs (rouge = mur, vert/bleu = position) pour chaque photo calibrée + maillage de la pièce
const { chromium } = require('playwright'); const fs=require('fs');
const B='/tmp/atelier';
(async()=>{
  const poses=JSON.parse(fs.readFileSync(B+'/pose/poses.json'));
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:1100,height:1000},deviceScaleFactor:1}); p.on('pageerror',e=>console.log('ERR',e.message));
  await p.goto('http://localhost:3000/palais?croquis&cuisson=0');
  await p.waitForFunction(()=>window.__palais,null,{timeout:600000});
  // Maillage
  const n=await p.evaluate(()=>{
    const {scene,THREE}=window.__palais; scene.updateMatrixWorld(true);
    const out=[]; const v=new THREE.Vector3();
    const visible=(o)=>{for(let q=o;q;q=q.parent) if(!q.visible) return false; return true;};
    scene.traverse((o)=>{ if(!o.isMesh||!visible(o)) return; const mats=Array.isArray(o.material)?o.material:[o.material];
      const g=o.geometry, P=g.attributes.position; if(!P) return; g.computeBoundingBox(); const bb=g.boundingBox.clone().applyMatrix4(o.matrixWorld); if(bb.max.z<-0.25||bb.min.z<-1) return;
      let id=''; for(let q=o;q;q=q.parent) if(q.userData&&q.userData.id){id=q.userData.id;break;}
      const pos=new Float32Array(P.count*3); for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);pos[i*3]=v.x;pos[i*3+1]=v.y;pos[i*3+2]=v.z;}
      const idx=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:P.count},(_,i)=>i);
      const groupes=g.groups.length&&mats.length>1?g.groups.map(x=>[x.start,x.count,x.materialIndex]):[[0,idx.length,0]];
      const m=mats.map((x)=>{ if(!x) return null; const c=x.color?[x.color.r,x.color.g,x.color.b]:[.5,.5,.5]; const t=x.userData&&x.userData.moyenne; return {c:t?c.map((y,k)=>y*t[k]):c,op:x.transparent?(x.type==="MeshBasicMaterial"?0:x.opacity):1,type:x.type};});
      out.push({id,miroir:!!o.isReflector,pos,idx,groupes,m,forme:g.type});
    });
    window.__m=out; return out.length;
  });
  console.log('maillages',n);
  const f=fs.openSync(B+'/gi/scene.jsonl','w');
  for(let i=0;i<n;i++){ const j=await p.evaluate((i)=>{const o=window.__m[i]; const b64=(a)=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let k=0;k<u.length;k+=32768)s+=String.fromCharCode.apply(null,u.subarray(k,k+32768));return btoa(s);}; return JSON.stringify({...o,pos:b64(o.pos),idx:b64(o.idx)});},i); fs.writeSync(f,j+'\n'); }
  fs.closeSync(f);
  // Masques : murs, sol et plafond en couleur, le reste en noir
  const murs=await p.evaluate(()=>{
    const {scene,THREE}=window.__palais; let k=0; const noms=[];
    scene.traverse((o)=>{ if(!o.isMesh) return; const g=o.geometry; g.computeBoundingBox(); const bb=g.boundingBox.clone().applyMatrix4(o.matrixWorld); const t=bb.getSize(new THREE.Vector3()); const aire=Math.max(t.x*t.y,t.y*t.z,t.x*t.z);
      const mur=(g.type==='ShapeGeometry'||g.type==='PlaneGeometry')&&aire>5&&bb.min.z>-0.1;
      o.material=new THREE.MeshBasicMaterial({color:mur?new THREE.Color().setRGB(1,(++k)/10,0,THREE.SRGBColorSpace):0,toneMapped:false,side:2}); if(mur) noms.push([k,bb.min.toArray(),bb.max.toArray()]);});
    scene.background=new THREE.Color(0); return noms; });
  console.log(JSON.stringify(murs));
  await p.evaluate(()=>document.querySelectorAll('[aria-label="Ta chambre en 3D"] ~ *').forEach(e=>e.style.display='none'));
  const bb=await p.locator('canvas').first().boundingBox();
  for(const n of Object.keys(poses)){const q=poses[n];const r=await p.evaluate(q=>window.__palais.photo(q.c,q.m,q.f,q.l,q.h),q);await p.waitForTimeout(250);await p.screenshot({path:`${B}/gi/masque-${n}.png`,clip:{x:bb.x+(bb.width-r.l)/2,y:bb.y+(bb.height-r.h)/2,width:r.l,height:r.h}});}
  await b.close();
})();
