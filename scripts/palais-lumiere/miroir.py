# Lumière du jour renvoyée par le miroir de l'armoire (la fenêtre vue dedans) : Cycles ne sait pas la trouver, on la calcule à part.
# python3 miroir.py murs <m par texel> <ciel.json> <sortie.npz> [procs]   puis   python3 miroir.py grille <grille.npz> <ciel.json> <sortie.npz> [procs]
import sys,json,base64,time,multiprocessing as mp,numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from atlas_gi import *
genre,arg,fciel,sortie=sys.argv[1:5]; NP=int(sys.argv[5]) if len(sys.argv)>5 else 3
t0=time.time(); V=[];F=[];dec=0; mir=[]
for li in open('scene.jsonl'):
    o=json.loads(li); pos=np.frombuffer(base64.b64decode(o['pos']),np.float32).reshape(-1,3); idx=np.frombuffer(base64.b64decode(o['idx']),np.uint32)
    mn,mx=pos.min(0),pos.max(0); t=mx-mn
    if o['miroir']: mir.append((mn,mx)); continue
    if o['id']=='' and mx[1]<.1 and min(t[0],t[2])<.02: continue # plinthes : éclairées comme le bas du mur
    if o['id'] in('porte','prises','interrupteur'): continue
    if o['forme'] in('ShapeGeometry','PlaneGeometry') and max(t[0]*t[1],t[1]*t[2],t[0]*t[2])>5: continue
    if o['forme']=='ShapeGeometry' and mn[2]>4.4: continue
    for s,c,k in o['groupes']:
        m=o['m'][k] if k<len(o['m']) and o['m'][k] else {'op':1}
        if m['op']<.9 and o['id']!='plante': continue
        tri=idx[s:s+c if c is not None else None].reshape(-1,3); u,inv=np.unique(tri,return_inverse=True); V.append(pos[u]); F.append(inv.reshape(-1,3)+dec); dec+=len(u)
arbre=BVHTree.FromPolygons([Vector(v) for v in np.concatenate(V).astype(float)],[tuple(map(int,f)) for f in np.concatenate(F)])
X=min(float(m[0][0]) for m in mir)-.004; mz0,mz1=float(min(m[0][2] for m in mir)),float(max(m[1][2] for m in mir)); my0,my1=float(min(m[0][1] for m in mir)),float(max(m[1][1] for m in mir))
bandes=json.load(open(fciel)); BR=np.array([z for a,z,c in bandes][:-1]); BC=np.array([c for a,z,c in bandes])*.86 # argenture et verre
NX,NY=12,18; x0,x1,y0,y1=.1,.95,.72,2.25; rng=np.random.default_rng(5)
rx=arbre.ray_cast
def recu(P_,N_): # P_ : points, N_ : normales (listes par point) -> (points, normales, 3)
    out=np.zeros((len(P_),N_.shape[1],3))
    for i,(p0,ns) in enumerate(zip(P_,N_)):
        u=rng.random((NY,NX,2)); W=np.stack([x0+(np.arange(NX)[None]+u[...,0])/NX*(x1-x0),y0+(np.arange(NY)[:,None]+u[...,1])/NY*(y1-y0),np.full((NY,NX),-.02)],-1).reshape(-1,3)
        A=W.copy(); A[:,0]=2*X-A[:,0]; d=A-p0; r=np.linalg.norm(d,axis=1); d/=r[:,None]; co=d@ns.T
        s=(X-p0[0])/np.maximum(d[:,0],1e-6); p=p0+d*s[:,None]; ok=(d[:,0]>1e-3)&(s>0)&(p[:,2]>mz0)&(p[:,2]<mz1)&(p[:,1]>my0)&(p[:,1]<my1)&(co.max(1)>0)
        for j in np.nonzero(ok)[0]:
            q=Vector(p[j]); w=Vector(W[j])-q; l=w.length; w/=l
            if rx(q+w*.002,w,l-.004)[0] is not None: continue
            dj=Vector(d[j])
            if rx(Vector(p0)+dj*.004,dj,s[j]-.01)[0] is not None: continue
            g=abs(d[j,2])/r[j]**2*(x1-x0)*(y1-y0)/(NX*NY)/np.pi
            out[i]+=np.maximum(co[j],0)[:,None]*g*BC[np.searchsorted(BR,np.degrees(np.arcsin(d[j,1])),side='right')]
    return out
def lot(a): return recu(*a)
if genre=='murs':
    res=float(arg); W_,H_=round(LARG/res),round(HAUT/res); M=np.zeros((H_,W_,3),np.float32); pts=[];nn=[];ij=[]
    for nom,(cx,cy,l,h) in CASES.items():
        if nom in('lit','fenetre','bureau'): continue
        n=np.array(NORMALES[nom],float)
        for i in range(int(round(cy/res)),int(round((cy+h)/res))):
            for j in range(int(round(cx/res)),int(round((cx+l)/res))):
                q=np.array(point(nom,min(max((j+.5)*res-cx,.002),l-.002),min(max((i+.5)*res-cy,.002),h-.002)),float)
                if q[2]<.75: continue
                pts.append(q+n*.004); nn.append([n]); ij.append((i,j))
    pts=np.array(pts); nn=np.array(nn)
else:
    d=np.load(arg); pts=d['pt']; nn=np.broadcast_to(d['dir'][None],(len(pts),20,3)); g=d['dedans']<.3
print('points',len(pts),round(time.time()-t0,1),'s',flush=True)
K=NP*8; par=[np.arange(k,len(pts),K) for k in range(K)]
with mp.get_context('fork').Pool(NP) as pool: R=pool.map(lot,[(pts[q],nn[q]) for q in par],1)
E=np.zeros((len(pts),nn.shape[1],3))
for q,r in zip(par,R): E[q]=r
print('fini',round(time.time()-t0,1),'s max',E.max(),flush=True)
if genre=='murs':
    a=np.array(ij); M[a[:,0],a[:,1]]=E[:,0]; np.savez(sortie,M=M,res=res)
else: np.savez(sortie,M=E)
