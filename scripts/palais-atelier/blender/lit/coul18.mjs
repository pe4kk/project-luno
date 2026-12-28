import { NodeIO } from "@gltf-transform/core"; import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read("/home/user/project-luno/public/documents/palais/modeles/pull.glb");
for (const n of doc.getRoot().listNodes()) { const me = n.getMesh(); if (!me) continue; const w = n.getWorldMatrix();
 for (const p of me.listPrimitives()) { const P = p.getAttribute("POSITION"), C = p.getAttribute("COLOR_0"); if (!C) continue; let s=[0,0,0],k=0,t=[0,0,0]; const a=[],c=[];
  for (let i=0;i<P.getCount();i++){P.getElement(i,a);C.getElement(i,c);const y=a[1]*w[5]+w[13],z=a[2]*w[10]+w[14]; for(let q=0;q<3;q++)t[q]+=c[q]; if(y<1.2&&z>2.15){k++;for(let q=0;q<3;q++)s[q]+=c[q];}}
  console.log(p.getMaterial().getName(),k,s.map(v=>v/k),t.map(v=>v/P.getCount())); } }
