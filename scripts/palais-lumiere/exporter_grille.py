# python3 exporter_grille.py <grille.npz> <sortie.bin> [gamma] [k] : points de mesure -> harmoniques sphériques lues par LightProbeGridWebGL
import sys,numpy as np
from exporter import flou
d=np.load(sys.argv[1]); gam=float(sys.argv[3]) if len(sys.argv)>3 else .7; k=float(sys.argv[4]) if len(sys.argv)>4 else 14.5
nx,ny,nz=[int(v) for v in d['res']]; D=d['dir']; E=d['E'].astype(float)+(np.load(sys.argv[5])['M'] if len(sys.argv)>5 else 0); ded=d['dedans']
c=np.array([0xf2,0xee,0xe8])/255; BL=((c+.055)/1.055)**2.4
I=np.pi*k*np.maximum(E,0)**gam/BL
ok=(ded<.3)&(E.sum((1,2))>1e-5)
I=I.reshape(nz,ny,nx,20,3); ok=ok.reshape(nz,ny,nx)
# points pris dans la matière : moyenne des voisins libres, de proche en proche
rest=~ok
while rest.any():
    s=np.zeros_like(I); n=np.zeros(ok.shape)
    for dz in(-1,0,1):
        for dy in(-1,0,1):
            for dx in(-1,0,1):
                w=1/(1+dz*dz+dy*dy+dx*dx)
                zz=np.clip(np.arange(nz)+dz,0,nz-1); yy=np.clip(np.arange(ny)+dy,0,ny-1); xx=np.clip(np.arange(nx)+dx,0,nx-1); ix=np.ix_(zz,yy,xx); m=ok[ix]*w; s+=I[ix]*m[...,None,None]; n+=m
    q=rest&(n>0); I[q]=(s[q]/n[q][:,None,None]); ok=ok|q; rest=rest&~q
x,y,z=D.T; B=np.stack([.886227*np.ones(20),1.023328*y,1.023328*z,1.023328*x,.858086*x*y,.858086*y*z,.743125*z*z-.247708,.858086*x*z,.429043*(x*x-y*y)],1)
C=np.einsum('ij,zyxjc->zyxic',np.linalg.pinv(B),I); R=np.einsum('ij,zyxjc->zyxic',B,C)
print('écart relatif médian',np.median(np.abs(R-I)/(I+.02)).round(3),'négatifs',(R<0).mean().round(4),'max',I.max().round(1))
A=np.zeros((7*(nz+2),ny,nx,4)); F=np.concatenate([C.reshape(nz,ny,nx,27),np.zeros((nz,ny,nx,1))],-1)
for t in range(7):
    b=F[...,4*t:4*t+4]; o=t*(nz+2); A[o+1:o+1+nz]=b; A[o]=b[0]; A[o+1+nz]=b[-1]
A=A.astype(np.float16); assert np.isfinite(A).all()
open(sys.argv[2],'wb').write(np.array([nx,ny,nz,1],np.uint16).tobytes()+A.tobytes()); print(A.shape,A.nbytes)
