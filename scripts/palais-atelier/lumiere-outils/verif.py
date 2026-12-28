# python3 verif.py <E.npz> [gamma] : facteur k par photo (photo / modèle) et écarts restants
import sys,json,numpy as np; from atlas_gi import *; import exporter as X
from PIL import Image
f=sys.argv[1]; gam=float(sys.argv[2]) if len(sys.argv)>2 else .7
d=np.load(f); E=d['E'].astype(float); res=float(d['res']); T=np.zeros_like(E)
for n,(x0,y0,l,h) in CASES.items():
    i0,i1,j0,j1=int(round(y0/res)),int(round((y0+h)/res)),int(round(x0/res)),int(round((x0+l)/res)); b=E[i0:i1,j0:j1]; m=(b.mean(-1)>1e-5).astype(float); T[i0:i1,j0:j1]=(X.flou(b*m[...,None],1.2)/np.maximum(X.flou(m,1.2),.05)[...,None])**gam
S={1:'sol',2:'plafond',3:'fenetre',4:'porte',5:'biblio',6:'lit'}; R=json.load(open('mesures.json')); G={}
for r in R:
    if r[1] in(1,3) or max(r[5:8])>.86 or min(r[5:8])<.004 or r[8]>.12: continue
    if r[1]==4 and r[2]<.86 and r[3]<2.13: continue
    if r[1]==5 and 2.9<r[4]<3.55 and 1.28<r[3]<2.1: continue
    s=S[r[1]]; x0,y0,_,_=CASES[s]; x,y,z=r[2:5]; p,q={'biblio':(z,y),'lit':(z,y),'plafond':(z,x),'porte':(x,y)}[s]
    t=T[min(T.shape[0]-1,int((y0+q)/res)),min(T.shape[1]-1,int((x0+p)/res))]
    if t.min()>1e-4: G.setdefault(r[0],[]).append((s,p,q,*(np.array(r[5:8])/t)))
ks=[]
for n,v in G.items():
    a=np.array([x[3:] for x in v]); k=np.exp(np.median(np.log(a),0)); ks.append(k); s=np.array([x[0] for x in v]); print(f'{n:14s} k {k.round(2)} n {len(a)}',{u:(np.exp(np.median(np.log(a[s==u]),0))/k).round(2).tolist()+[round(float(np.log(a[s==u].mean(1)).std()),2)] for u in sorted(set(s))})
print('k moyen',np.exp(np.mean(np.log(ks),0)).round(3))
