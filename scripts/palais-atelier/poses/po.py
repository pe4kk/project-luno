import json, numpy as np
Q=json.load(open('poses.json')); np.set_printoptions(precision=3,suppress=True)
K={n:1500/2576 for n in Q}
def ray(n,uv,k=None):
    q=Q[n]; k=k or 1; u,v=uv[0]/k,uv[1]/k; M=np.array(q['m']); r=M.T@np.array([(u-q['l']/2)/q['f'],(v-q['h']/2)/q['f'],1]); return np.array(q['c']),r/np.linalg.norm(r)
def pl(n,uv,axe,val,k=1):
    C,r=ray(n,uv,k); a='xyz'.index(axe); return C+r*(val-C[a])/r[a]
def tri(*obs):
    A=np.zeros((3,3)); b=np.zeros(3); L=[]
    for n,uv,k in obs:
        C,r=ray(n,uv,k); Pm=np.eye(3)-np.outer(r,r); A+=Pm; b+=Pm@C; L.append((C,Pm))
    X=np.linalg.solve(A,b); return X,[round(float(np.linalg.norm(Pm@(X-C))),3) for C,Pm in L]
