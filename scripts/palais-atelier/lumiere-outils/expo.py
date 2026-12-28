import json,numpy as np,subprocess,re
d=np.load('grille1.npz'); D=d['dir'];E=d['E'].astype(float);ded=d['dedans'];nx,ny,nz=d['res']; L,H,P=2.434,2.482,4.485;M=.02
g=[(-M+(np.arange(n)+.5)/n*(t+2*M)) for n,t in((nx,L),(ny,H),(nz,P))]; PT=np.array([(x,y,z) for z in g[2] for y in g[1] for x in g[0]]); ok=(ded<.3)&(E.sum((1,2))>1e-5)
x,y,z=D.T; base=lambda x,y,z:np.stack([.886227*np.ones_like(x),1.023328*y,1.023328*z,1.023328*x,.858086*x*y,.858086*y*z,.743125*z*z-.247708,.858086*x*z,.429043*(x*x-y*y)],-1)
B=np.linalg.pinv(base(x,y,z))
def eval_(c,dr,g_):
    r=np.linalg.norm(PT-c,axis=1); r[~ok]=9; i=np.argsort(r)[:8]; w=1/(r[i]+.03)**2; I=np.einsum('i,ijc->jc',w,np.maximum(E[i],0)**g_)/w.sum(); return float((base(*[np.array(v) for v in dr])@(B@I)).mean())
Q=json.load(open('../pose/poses.json')); out=subprocess.run(['python3','verif.py','mursp.npz','.7'],capture_output=True,text=True).stdout
ks={m[1]:np.mean([float(v) for v in m[2].split()]) for m in re.finditer(r'^(\w+)\s+k \[([^\]]+)\]',out,re.M)}
R=[]
for n,k in ks.items():
    q=Q[n]; m=np.array(q['m'],float).ravel(); c=np.array(q['c'],float)
    if len(m)==9: f=m.reshape(3,3)[2]; f2=f+0
    else: m=m.reshape(4,4); f=-m[2,:3]; f2=-m[:3,2]
    R.append((n,k,eval_(c,f/np.linalg.norm(f),.7),eval_(c,f2/np.linalg.norm(f2),.7),f.round(2),f2.round(2),c.round(2)))
for r in R: print(r)
if 1:
  for G in(.35,.7,1):
    a=np.log([eval_(r[6],r[4],G) for r in R]); b=np.log([r[1] for r in R]); p=np.polyfit(a,b,1); print(G,p.round(3),(b-np.polyval(p,a)).std().round(3),dict(zip([r[0] for r in R],np.exp(b-np.polyval(p,a)).round(2))))
for j in(2,3):
    a=np.log([r[j] for r in R]); b=np.log([r[1] for r in R]); p=np.polyfit(a,b,1); print('pente',p.round(3),'écart-type résidu',(b-np.polyval(p,a)).std().round(3),'avant',b.std().round(3))
