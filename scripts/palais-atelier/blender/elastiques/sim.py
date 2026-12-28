# Élastiques : rubans de latex lâchés sur le tapis et le sac (dynamique par positions), tracés relevés sur vers_porte
import sys,json,time,numpy as np
sys.path.insert(0,'/tmp/atelier/t17/agents/bas/py')
from scipy.spatial import cKDTree
from scipy.interpolate import CubicSpline
D='/tmp/atelier/t17/agents/bas/el/'
z=np.load(D+'h.npz',allow_pickle=True); H,xs,zs=z['H'],z['xs'],z['zs']
gx,gz=np.gradient(H,.004); 
def sol(x,y):
    i=np.clip((x-xs[0])/.004,0,len(xs)-1.001); j=np.clip((y-zs[0])/.004,0,len(zs)-1.001)
    a=i.astype(int);b=j.astype(int);u=i-a;v=j-b
    f=lambda M:M[a,b]*(1-u)*(1-v)+M[a+1,b]*u*(1-v)+M[a,b+1]*(1-u)*v+M[a+1,b+1]*u*v
    return f(H),f(gx),f(gz)
ds=.006; dmin=.0044
LARG={'violet':.0135,'vert':.031,'rose':.0255}
tr=json.load(open(D+'traces.json'))
X=[];B=[];I=[];J=[];SW=[];base=0;meta={}
etage={'violet':(.012,.045),'vert':(.05,.10),'rose':(.105,.165)}
for bi,n in enumerate(['violet','vert','rose']):
    c=np.array(tr[n]); c[:,0]=np.maximum(c[:,0],.05)
    c=np.vstack([c,c[:1]]); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1)**.5)]
    s=CubicSpline(t,c,bc_type='periodic'); q=s(np.linspace(0,t[-1],4000)); q[:,0]=np.maximum(q[:,0],.05)
    l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q[:,[0,2]],axis=0),axis=1))]; N=int(round(l[-1]/ds)); u=np.arange(N)/N*l[-1]
    x=np.interp(u,l,q[:,0]); zz=np.interp(u,l,q[:,2])
    m=int(round(LARG[n]/.0055))+1; w=np.linspace(-LARG[n]/2,LARG[n]/2,m)
    a,b=etage[n]; k=np.arange(N)/N
    haut=a+(b-a)*np.where(k<.94,k/.94,(1-k)/.06)
    tx=np.roll(x,-3)-np.roll(x,3); tz=np.roll(zz,-3)-np.roll(zz,3); r=np.hypot(tx,tz)+1e-9; nx,nz=-tz/r,tx/r
    P=np.zeros((N,m,3)); P[...,0]=x[:,None]+nx[:,None]*w; P[...,2]=zz[:,None]+nz[:,None]*w
    P[...,0]=np.maximum(P[...,0],.02)
    y0=sol(x,zz)[0]; y0=np.maximum(.03,y0)
    P[...,1]=(y0+haut)[:,None]
    meta[n]=(base,N,m); X.append(P.reshape(-1,3)); B+=[bi]*(N*m); I+=list(np.repeat(np.arange(N),m)); J+=list(np.tile(np.arange(m),N)); base+=N*m
    print(n,'N',N,'m',m,'L',round(N*ds,2))
X=np.vstack(X);X_INIT=X.copy();B=np.array(B);I=np.array(I);J=np.array(J);NB=np.array([meta[n][1] for n in meta])[B]
# contraintes : (a,b,repos,raideur) par paquets sans sommet commun
C=[]
def paquet(a,b,r,k,cle):
    for c in np.unique(cle): 
        s=cle==c; C.append((a[s],b[s],np.broadcast_to(r,a.shape)[s].copy(),k))
for n,(b0,N,m) in meta.items():
    g=b0+np.arange(N*m).reshape(N,m); i=np.arange(N); dw=LARG[n]/(m-1)
    def coul(p):  # coloriage le long de la boucle
        c=(i//p)%2
        c=c.copy(); c[i>=N-(N%(2*p))]=2+(i[i>=N-(N%(2*p))]-(N-(N%(2*p))))
        return np.repeat(c[:,None],m,1)
    for p,k in ((1,1.),(2,.35),(4,.22),(8,.10)):
        a=g; b=np.roll(g,-p,0); paquet(a.ravel(),b.ravel(),p*ds,k,coul(p).ravel())
    ja=np.arange(m-1); paquet(g[:,:-1].ravel(),g[:,1:].ravel(),dw,1.,np.repeat((ja%2)[None],N,0).ravel())
    paquet(g[:,0],g[:,-1],dw*(m-1),1.,np.zeros(N))
    b=np.roll(g,-1,0); r=np.hypot(ds,dw); c1=coul(1)[:,:-1]*2+ (ja%2)[None]
    paquet(g[:,:-1].ravel(),b[:,1:].ravel(),r,.6,c1.ravel()); paquet(g[:,1:].ravel(),b[:,:-1].ravel(),r,.6,c1.ravel())
print(len(X),'points',len(C),'paquets')
CEN=np.concatenate([meta[n][0]+np.arange(meta[n][1])*meta[n][2]+meta[n][2]//2 for n in meta])
V=np.zeros_like(X); dt=1/240; pairs=None; t0=time.time(); T=int(sys.argv[1]) if len(sys.argv)>1 else 1200
mur=.013
for it in range(T):
    V[:,1]-=9.81*dt; V*=.985 if it<T*.6 else .95
    vm=np.linalg.norm(V,axis=1); V*=np.minimum(1,.45/np.maximum(vm,1e-9))[:,None]
    P0=X.copy(); X=X+V*dt
    ka=.06 if it<T*.75 else .03
    for ax in (0,2): X[CEN,ax]+=ka*(X_INIT[CEN,ax]-X[CEN,ax])
    if it%3==0:
        pr=cKDTree(X).query_pairs(dmin+.007,output_type='ndarray'); a,b=pr[:,0],pr[:,1]
        di=np.abs(I[a]-I[b]); di=np.minimum(di,NB[a]-di); ok=(B[a]!=B[b])|(di>7); a,b=a[ok],b[ok]
    for k in range(8):
        for (p,q,r,s) in C:
            d=X[q]-X[p]; l=np.sqrt((d*d).sum(1))+1e-12; e=(l-r)/l*.5*s
            if s<1: e=np.where(l<r,e,0) if s<.5 else e
            d*=e[:,None]; X[p]+=d; X[q]-=d
        d=X[b]-X[a]; l=np.sqrt((d*d).sum(1))+1e-12; s=l<dmin
        if s.any():
            pa,pb=a[s],b[s]; c=d[s]*((dmin-l[s])/l[s]*.5)[:,None]
            cnt=np.bincount(np.r_[pa,pb],minlength=len(X)); cor=np.zeros_like(X)
            for ax in range(3): cor[:,ax]=np.bincount(np.r_[pa,pb],np.r_[-c[:,ax],c[:,ax]],len(X))
            X+=cor/np.maximum(1,cnt*.6)[:,None]
            # frottement entre bandes
            if k==7:
                rel=((X[pb]-P0[pb])-(X[pa]-P0[pa]))*.25
                cor=np.zeros_like(X)
                for ax in (0,2): cor[:,ax]=np.bincount(np.r_[pa,pb],np.r_[rel[:,ax],-rel[:,ax]],len(X))
                X+=cor/np.maximum(1,cnt)[:,None]
        h,hx,hz=sol(X[:,0],X[:,2]); r=np.where(h>.0305,.0055,.0022); nn=np.sqrt(1+np.minimum(hx**2+hz**2,9)); pen=(h+r-X[:,1])/nn; s=pen>0
        if s.any():
            pe=pen[s]/nn[s]; X[s,1]+=pe; X[s,0]-=np.clip(hx[s],-3,3)*pe; X[s,2]-=np.clip(hz[s],-3,3)*pe
            if k==7: X[s,0]-=.8*(X[s,0]-P0[s,0]); X[s,2]-=.8*(X[s,2]-P0[s,2])
        X[:,0]=np.maximum(X[:,0],mur)
    V=(X-P0)/dt
    if it%200==0 or it==T-1: print(it,round(time.time()-t0,1),'s vit',np.sqrt((V**2).sum(1)).mean().round(4),'ymax',X[:,1].max().round(3),'paires',len(a),flush=True)
np.savez(D+'sim.npz',X=X,**{n:np.array(meta[n]) for n in meta})
