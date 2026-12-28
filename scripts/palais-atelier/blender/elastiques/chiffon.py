# Chiffon en microfibre : nappe pliée en deux, lâchée sur la pile de BD, poussée contre le montant (z = 2,498)
import sys,time,numpy as np
sys.path.insert(0,'/tmp/atelier/t17/agents/bas/py')
from scipy.spatial import cKDTree
D='/tmp/atelier/t17/agents/bas/el/'
rng=np.random.default_rng(int(sys.argv[2]) if len(sys.argv)>2 else 5)
YB=.0436
def sol(x,z):
    return np.where((x>.017)&(x<.3)&(z<2.733),YB,0.)
d=.005; nu,nv=48,48     # u le long du bord visible, v en travers
o=np.array([.172,2.668]); e1=np.array([.137,-.155]); e1/=np.linalg.norm(e1); e2=np.array([-e1[1],e1[0]])*-1  # e2 vers le mur et le montant
if e2[0]>0: e2=-e2
print('axes',e1,e2)
U,Vv=np.meshgrid(np.arange(nu)*d,np.arange(nv)*d,indexing='ij')
r=.012; L1=.125
def pli(s):
    # chemin en coupe : aller L1, demi-cercle de rayon r, retour
    a=np.where(s<L1,s,np.where(s<L1+np.pi*r,L1+r*np.sin(np.clip((s-L1)/r,0,np.pi)),L1-(s-L1-np.pi*r)))
    h=np.where(s<L1,0,np.where(s<L1+np.pi*r,r-r*np.cos(np.clip((s-L1)/r,0,np.pi)),2*r)); return a,h
a,h=pli(Vv); a=a*.95; u=U*.95-.008
a=a+.004*np.sin(U*38+.5)*(h>0); th=.10*(h/(2*r)); uu=u+0*th
# le pan du dessus tourne un peu (6°) autour du pli
c,s_=np.cos(th),np.sin(th); du=uu-.11; dv=a-L1; uu=.11+du*c-dv*s_; a=L1+du*s_+dv*c
X=np.zeros((nu,nv,3)); X[...,0]=o[0]+uu*e1[0]+a*e2[0]; X[...,2]=o[1]+uu*e1[1]+a*e2[1]
bosse=sum(rng.uniform(.2,.6)*np.sin(U*rng.uniform(25,75)+Vv*rng.uniform(-60,60)+rng.uniform(0,6)) for _ in range(7))
X[...,1]=YB+.014+h+.0025*bosse
sh=X.shape; X=X.reshape(-1,3); g=np.arange(nu*nv).reshape(nu,nv)
C=[]
def aj(p,q,rr,k,cle):
    for c in np.unique(cle):
        m=(cle==c).ravel(); C.append((p.ravel()[m],q.ravel()[m],rr,k))
iu,iv=np.meshgrid(np.arange(nu),np.arange(nv),indexing='ij')
for p,k in((1,1.),(2,.10),(4,.03)):
    aj(g[:-p],g[p:],p*d,k,(iu[:-p]//p)%2); aj(g[:,:-p],g[:,p:],p*d,k,(iv[:,:-p]//p)%2)
aj(g[:-1,:-1],g[1:,1:],d*2**.5,.25,(iu[:-1,:-1]%2)); aj(g[:-1,1:],g[1:,:-1],d*2**.5,.25,(iu[:-1,1:]%2))
V=np.zeros_like(X); dt=1/240; dmin=.0043; I=iu.ravel(); J=iv.ravel(); T=int(sys.argv[1]); t0=time.time()
for it in range(T):
    V[:,1]-=9.81*dt; V*=.98 if it<T*.6 else .93; vm=np.linalg.norm(V,axis=1); V*=np.minimum(1,.4/np.maximum(vm,1e-9))[:,None]
    P0=X.copy(); X=X+V*dt
    if it%3==0:
        pr=cKDTree(X).query_pairs(dmin+.005,output_type='ndarray'); a,b=pr[:,0],pr[:,1]; ok=np.maximum(np.abs(I[a]-I[b]),np.abs(J[a]-J[b]))>2; a,b=a[ok],b[ok]
    for k in range(8):
        for p,q,rr,s in C:
            dd=X[q]-X[p]; l=np.sqrt((dd*dd).sum(1))+1e-12; e=(l-rr)/l*.5*s
            if s<.2: e=np.where(l<rr,e,0)
            dd*=e[:,None]; X[p]+=dd; X[q]-=dd
        dd=X[b]-X[a]; l=np.sqrt((dd*dd).sum(1))+1e-12; s=l<dmin
        if s.any():
            pa,pb=a[s],b[s]; c=dd[s]*((dmin-l[s])/l[s]*.5)[:,None]; idx=np.r_[pa,pb]; cnt=np.maximum(1,np.bincount(idx,minlength=len(X)))
            for ax in range(3): X[:,ax]+=np.bincount(idx,np.r_[-c[:,ax],c[:,ax]],len(X))/(cnt*.6).clip(1)
            if k==7:
                rel=((X[pb]-P0[pb])-(X[pa]-P0[pa]))*.3
                for ax in(0,2): X[:,ax]+=np.bincount(idx,np.r_[rel[:,ax],-rel[:,ax]],len(X))/cnt
        y=sol(X[:,0],X[:,2])+.0008; s=X[:,1]<y
        # bord de l'album : un point passé dessous et tout près du bord est repoussé dehors
        cote=s&(X[:,0]>.294)&(X[:,1]<YB-.006); X[cote,0]=np.maximum(X[cote,0],.3015); s=s&~cote
        X[s,1]=y[s]
        if k==7: X[s,0]-=.85*(X[s,0]-P0[s,0]); X[s,2]-=.85*(X[s,2]-P0[s,2])
        X[:,2]=np.maximum(X[:,2],2.5025)
    V=(X-P0)/dt
    if it%300==0 or it==T-1: print(it,round(time.time()-t0),'s',np.linalg.norm(V,axis=1).mean().round(4),X.min(0).round(3),X.max(0).round(3),flush=True)
np.save(D+'chiffon.npy',X.reshape(sh))
