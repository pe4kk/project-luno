import numpy as np
from atlas_gi import L,H,P
A=np.fromfile('sondes.bin',np.uint16); nx,ny,nz=A[:3]; nx,ny,nz=map(int,(nx,ny,nz)); A=np.frombuffer(A[4:].tobytes(),np.float16).reshape(7*(nz+2),ny,nx,4).astype(float)
BL=((np.array([0xf2,0xee,0xe8])/255+.055)/1.055)**2.4
def irr(pt,n):
    pt=np.array(pt,float); n=np.array(n,float); n/=np.linalg.norm(n); mn=np.array([-.02]*3); sz=np.array([L,H,P])+.04; res=np.array([nx,ny,nz])
    q=pt+n*sz/res*.5; u=np.clip((q-mn)/sz,.5/res,1-.5/res)*res-.5; i=np.floor(u).astype(int); f=u-i; s=0
    for d in np.ndindex(2,2,2):
        j=np.minimum(i+d,res-1); w=np.prod(np.where(d,f,1-f)); v=np.concatenate([A[t*(nz+2)+1+j[2],j[1],j[0]] for t in range(7)])[:27].reshape(9,3); s=s+w*v
    x,y,z=n; b=np.array([.886227,1.023328*y,1.023328*z,1.023328*x,.858086*x*y,.858086*y*z,.743125*z*z-.247708,.858086*x*z,.429043*(x*x-y*y)]); return np.maximum(b@s,0)
srgb=lambda v:np.where(v<=.0031308,12.92*v,1.055*np.maximum(v,0)**(1/2.4)-.055)*255
if __name__=='__main__':
    for nom,p,n in [('côté armoire',(2.1,1.3,2.45),(0,0,1)),('montant lit',(1.9,.4,2.42),(0,0,-1)),('montant lit avant',(1.9,.4,2.5),(0,0,-1)),('porte',(.4,1.2,4.48),(0,0,-1)),('mur porte',(1.4,1.6,4.485),(0,0,-1)),('mur lit',(2.434,1.5,3.2),(-1,0,0)),('chaise dossier avant',(1.05,.75,1.0),(0,.3,1)),('dessus biblio',(.12,1.0,3.0),(0,1,0)),('sol devant',(1.0,0,2.3),(0,1,0)),('rideau',(1.3,1.6,.12),(0,0,1))]:
        T=irr(p,n)/np.pi*BL; print(f'{nom:20s} T {T.round(3)} écran {srgb(T).astype(int)}')
