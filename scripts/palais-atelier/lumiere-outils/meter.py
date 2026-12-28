import numpy as np,json
from PIL import Image,ImageOps
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
b=open('/home/user/project-luno/public/documents/palais/sondes.bin','rb').read(); nx,ny,nz,_=np.frombuffer(b[:8],np.uint16); G=np.frombuffer(b[8:],np.float16).reshape(7*(nz+2),ny,nx,4).astype(float)
C=np.concatenate([G[t*(nz+2)+1:t*(nz+2)+1+nz] for t in range(7)],-1)[...,:27].reshape(nz,ny,nx,9,3)
def recue(p,d):
    M=.02; q=[np.clip((v+M)/(t+2*M)*n-.5,0,n-1) for v,n,t in zip(p,(nx,ny,nz),(2.434,2.482,4.485))]; i=[min(n-2,int(v)) for v,n in zip(q,(nx,ny,nz))]; f=[a-k for a,k in zip(q,i)]
    c=0
    for a in(0,1):
        for e in(0,1):
            for g in(0,1): c=c+(f[0] if a else 1-f[0])*(f[1] if e else 1-f[1])*(f[2] if g else 1-f[2])*C[i[2]+g,i[1]+e,i[0]+a]
    x,y,z=d; B=np.array([.886227,1.023328*y,1.023328*z,1.023328*x,.858086*x*y,.858086*y*z,.743125*z*z-.247708,.858086*x*z,.429043*(x*x-y*y)])
    return float((B[:,None]*c).sum(0)@np.ones(3)/3)
poses=json.load(open('../pose/poses.json')); R=[]
for n in ['vers_porte','vers_lit','depuis_porte','depuis_lit','pc_caisse','miroirs','armoire_etageres','biblio_gone','biblio_cosmos']:
    q=poses[n]; r=recue(q['c'],q['m'][2]); e=np.clip(1.06*(1.3/r)**.55,.62,1.15)
    a=Image.open(f'ex/{n}.png').convert('RGB'); a=a.resize((160,120) if a.width>a.height else (120,160),Image.BOX); p=ImageOps.exif_transpose(Image.open(f'../ph/{n}.jpg')).convert('RGB').resize(a.size,Image.BOX)
    A,B=[lin(np.asarray(i,float)/255).mean(-1) for i in(a,p)]; m=(A>.06)&(A<.8)&(B<.85); d=np.median(np.log2((B+.01)/(A+.01))[m]); 
    R.append((n,r,e,d,A.mean()/e,np.exp(np.log(A+.01).mean())/e)); print(n,'reçue',round(r,2),'expo',round(e,2),'écart',round(d,2),'expo voulue',round(e*2**d,2),'moyenne sans expo',round(A.mean()/e,3),'géom',round(R[-1][5],3))
v=np.log2([r[2]*2**r[3] for r in R])
for k,nom in((1,'recue'),(4,'moyenne'),(5,'géom')):
    x=np.log2([r[k] for r in R]); X=np.stack([np.ones(9),x],1); s,res,_,_=np.linalg.lstsq(X,v,rcond=None); print(nom,s,'reste',np.round(v-X@s,2),'rms',np.sqrt(np.mean((v-X@s)**2)).round(2))
print('constante',2**v.mean(),'rms',v.std())
