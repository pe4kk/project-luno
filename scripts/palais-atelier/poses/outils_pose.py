import json, numpy as np
from pose import R
from ajuste4 import P as PHOTOS
S=json.load(open('solution.json')); f=S['f']; V=S['geo']
def cam(n): p=np.array(S['cams'][n]); return p[:3], R.from_rotvec(p[3:6]).as_matrix()
def T(n): return PHOTOS[n].get('T',(2576,1932)) if n in PHOTOS else (2576,1932)
def rayon(n,uv,miroir=None):
    C,M=cam(n); W,H=T(n); r=M.T@np.array([(uv[0]-W/2)/f,(uv[1]-H/2)/f,1]); r/=np.linalg.norm(r); C=C.copy()
    if miroir: X=V['xA']+(V['dAB'] if miroir=='B' else 0); t=(X-C[0])/r[0]; C=C+t*r; r=r*[-1,1,1]
    return C,r
def plan(n,uv,axe,val,miroir=None):
    C,r=rayon(n,uv,miroir); a='xyz'.index(axe); return C+r*(val-C[a])/r[a]
def tri(*obs):
    """obs : (photo,(u,v)[,miroir]) -> point le plus proche des rayons, écart en m"""
    A=np.zeros((3,3)); b=np.zeros(3); L=[]
    for o in obs:
        C,r=rayon(*o); Pm=np.eye(3)-np.outer(r,r); A+=Pm; b+=Pm@C; L.append((C,Pm))
    X=np.linalg.solve(A,b); return X,[round(float(np.linalg.norm(Pm@(X-C))),3) for C,Pm in L]
def proj(n,X):
    C,M=cam(n); W,H=T(n); Y=M@(np.array(X,float)-C); return (W/2+f*Y[0]/Y[2],H/2+f*Y[1]/Y[2])
