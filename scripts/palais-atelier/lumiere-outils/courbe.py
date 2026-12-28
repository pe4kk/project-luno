# python3 courbe.py <dossier> <préfixe> pose… : médiane de la photo selon la valeur de la 3D (linéaire), par zones de 1/48
import sys,numpy as np
from PIL import Image,ImageOps
D='/tmp/atelier/'
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
srgb=lambda a:(np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,1e-9)**(1/2.4)-.055)*255).round()
d,pre=sys.argv[1:3]; tout=[]
for n in sys.argv[3:]:
    a=Image.open(f'{d}/{pre}{n}.png').convert('RGB'); b=ImageOps.exif_transpose(Image.open(f'{D}ph/{n}.jpg')).convert('RGB').resize(a.size,Image.BOX)
    c=48 if a.width>a.height else 36; W,H=c,int(c*a.height/a.width)
    f=lambda i:lin(np.asarray(i,float)/255); 
    def red(x): h,w,_=x.shape; x=x[:h//H*H,:w//W*W]; return x.reshape(H,h//H,W,w//W,3).mean((1,3)),x.reshape(H,h//H,W,w//W,3).std((1,3)).mean(-1)
    A,sa=red(f(a)); B,sb=red(f(b)); ok=(sa<.05)&(sb<.05); A,B=A[ok],B[ok]; tout.append((A,B)); 
    y=lambda x:x@[.2126,.7152,.0722]; r=np.log2((y(B)+.002)/(y(A)+.002)); print(n,len(A),'écart médian (diaph)',np.median(r).round(2),'écart absolu médian',np.median(abs(r-np.median(r))).round(2), 'centiles photo',srgb(np.percentile(y(f(b)),[5,25,50,75,95])).astype(int),'3D',srgb(np.percentile(y(f(a)),[5,25,50,75,95])).astype(int))
A=np.concatenate([t[0] for t in tout]); B=np.concatenate([t[1] for t in tout]); ya=A@[.2126,.7152,.0722]; yb=B@[.2126,.7152,.0722]
print('  3D sRGB → photo sRGB (médiane, 25 %, 75 %)   saturation 3D / photo')
sat=lambda x:1-x.min(1)/np.maximum(x.max(1),1e-4)
for lo,hi in zip([0,.003,.008,.02,.04,.08,.15,.25,.35,.45,.55,.65,.75,.85,.95],[.003,.008,.02,.04,.08,.15,.25,.35,.45,.55,.65,.75,.85,.95,2]):
    q=(ya>=lo)&(ya<hi)
    if q.sum()>8: print(f'{lo:5.3f}-{hi:5.3f} n={q.sum():4d}  {int(srgb(np.median(ya[q])))} → {[int(srgb(v)) for v in np.percentile(yb[q],[50,25,75])]}   {np.median(sat(A[q])):.2f} / {np.median(sat(B[q])):.2f}')
