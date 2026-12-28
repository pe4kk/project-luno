# python3 ecart.py <dossier> <noms> : murs de la 3D contre ceux des photos (valeurs sRGB 0-255, médianes par morceau de mur)
import sys,numpy as np; from PIL import Image,ImageOps
N={2:'plafond',4:'porte',5:'biblio',6:'lit'}; D=[]
for n in sys.argv[2].split(','):
    m=np.asarray(Image.open(f'masque-{n}.png').convert('RGB')).astype(int); h,w=m.shape[:2]; ids=np.where(m[...,0]>200,np.round(m[...,1]/25.5).astype(int),0)
    a=np.asarray(Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB').resize((w,h),Image.BOX)).astype(float); b=np.asarray(ImageOps.exif_transpose(Image.open(f'../ph/{n}.jpg')).convert('RGB').resize((w,h),Image.BOX)).astype(float)
    for i,nom in N.items():
        for ty,t in(('haut',0),('milieu',1),('bas',2)):
            k=ids==i
            if k.sum()<1500: continue
            y=np.where(k)[0]; q=np.percentile(y,[0,33,67,100]); yy=np.arange(h)[:,None]*np.ones(w)[None]; z=k&(yy>=q[t])&(yy<=q[t+1]); A=np.median(a[z],0); B=np.median(b[z],0); D.append(A-B)
            print(f'{n:13s}{nom:8s}{ty:7s} 3D {A.astype(int)} photo {B.astype(int)} écart {(A-B).astype(int)}')
D=np.array(D); print('écart moyen',D.mean(0).round(1),'absolu',np.abs(D).mean().round(1))
