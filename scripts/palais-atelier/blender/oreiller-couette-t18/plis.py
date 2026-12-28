"""Carte de hauteur des plis de percale (gris, 0,5 = plat), couette et taie. Lignes = v croissant (pied -> tete)."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
W='/tmp/atelier/t18/agents/lit/g/'
ECH=0.006   # etendue totale de la hauteur (m) codee sur 0..1
def champ(L,H,nx,ny,germe,familles,fils=True):
    r=np.random.default_rng(germe); h=np.zeros((ny,nx)); du,dv=L/nx,H/ny
    U=(np.arange(nx)+.5)*du; V=(np.arange(ny)+.5)*dv
    def pli(u0,v0,th,l,w,a,k,asy):
        R=l+4*w*asy+.01
        i0,i1=max(0,int((u0-R)/du)),min(nx,int((u0+R)/du)+1); j0,j1=max(0,int((v0-R)/dv)),min(ny,int((v0+R)/dv)+1)
        if i0>=i1 or j0>=j1: return
        X=U[i0:i1][None]-u0; Y=V[j0:j1][:,None]-v0
        c,s=np.cos(th),np.sin(th); le=X*c+Y*s; pe=-X*s+Y*c-k*le*le
        # ondule un peu
        pe=pe+.35*w*np.sin(le/(.35*l+.004)+u0*37)
        t=np.clip(le/l,-1,1); env=np.cos(t*np.pi/2)**1.5
        q=np.where(pe>0,pe/(w*asy),-pe/w)
        # crete assez vive, puis creux leger de part et d'autre
        pr=np.exp(-(q**1.35))-.32*np.exp(-((q-1.9)/.9)**2)
        h[j0:j1,i0:i1]+=a*env*pr*(np.abs(le)<l)
    for f in familles:
        for _ in range(f['n']):
            u0=r.uniform(*f['u']); v0=r.uniform(*f['v']); th=f['th'](u0,v0)+r.normal(0,f['dth'])
            l=r.uniform(*f['l']); w=r.uniform(*f['w']); a=w*r.uniform(*f['p'])*(1 if r.random()<f.get('pos',.75) else -.7)
            k=r.normal(0,1.2); asy=r.uniform(1,2.4)
            pli(u0,v0,th,l,w,a,k,asy)
            if r.random()<f.get('fils',0):   # le pli se divise a un bout
                b=r.choice([-1,1]); e=.75*l*b; u1,v1=u0+e*np.cos(th),v0+e*np.sin(th)
                for s in (-1,1): pli(u1+.3*l*b*np.cos(th),v1+.3*l*b*np.sin(th),th+s*r.uniform(.2,.5),l*.5,w*.75,a*.7,k,asy)
    n=G(r.normal(size=(ny,nx)),4e-3/dv); n/=n.std(); h+=.00006*n
    n=G(r.normal(size=(ny,nx)),9e-3/dv); n/=n.std(); h+=.00016*n
    return h
def sauver(h,nom):
    print(nom,'hauteur mm',np.percentile(h*1000,[1,50,99]).round(2),'max',(h.max()*1000).round(2),h.min()*1000)
    im=(np.clip(.5+(h-np.median(h))/ECH,0,1)*255+.5).astype(np.uint8); Image.fromarray(im).save(W+nom)
L,H=1.3401,1.753; n=1024
# eventail : les plis partent du milieu du lit et s'ouvrent vers les bords et le pied
def dessus(u,v): return .55*np.arctan2(v-.95,(.5-u)*1.0+np.sign(.5-u)*.55)*np.sign(1) if True else 0
def ev(u,v): return -.5*np.tanh((v-.9)*1.6)*np.tanh((u-.45)*2.5)
h=champ(L,H,n,n,18,[
  dict(n=70,u=(.02,.98),v=(.03,1.70),th=ev,dth=.28,l=(.07,.2),w=(.0045,.009),p=(.16,.30),fils=.5),
  dict(n=230,u=(.0,1.0),v=(.0,1.75),th=ev,dth=.5,l=(.03,.085),w=(.0024,.0045),p=(.14,.26),fils=.3,pos=.65),
  dict(n=34,u=(.98,1.30),v=(.02,1.72),th=lambda u,v:0,dth=.2,l=(.07,.19),w=(.005,.010),p=(.14,.28),fils=.5),
  dict(n=90,u=(.95,1.33),v=(.0,1.75),th=lambda u,v:0,dth=.42,l=(.025,.08),w=(.0024,.0045),p=(.12,.24),pos=.65),
])
sauver(h,'plis_couette.png')
# taie : plis courts qui partent des coins, ourlet piqué a 2 cm du bord ouvert (u = 0, cote chambre)
Lt,Ht=.69,.47
def coin(u,v):
    cu=0 if u<Lt/2 else Lt; cv=0 if v<Ht/2 else Ht
    return np.arctan2(cv-v,cu-u)
bords=[]
for (a,b) in (((.03,.17),(.02,.13)),((.52,.66),(.02,.13)),((.03,.17),(.33,.45)),((.52,.66),(.33,.45))):
    bords.append(dict(n=9,u=a,v=b,th=coin,dth=.22,l=(.03,.09),w=(.003,.006),p=(.14,.26),fils=.3))
ht=champ(Lt,Ht,704,480,7,bords+[
  dict(n=16,u=(.05,.64),v=(.04,.43),th=lambda u,v:.25*np.sin(u*9),dth=.6,l=(.03,.10),w=(.0028,.006),p=(.10,.2),fils=.3),
  dict(n=50,u=(.0,.69),v=(.0,.47),th=coin,dth=.7,l=(.012,.04),w=(.0016,.003),p=(.10,.2),pos=.6)])
uu=(np.arange(704)+.5)*Lt/704; vv=(np.arange(480)+.5)*Ht/480
for d,a in ((.030,-.0009),(.0325,.0005)): ht+=a*np.exp(-((uu-d)/.0012)**2)[None]
# petits points de la couture
ht+=(-.0004*np.exp(-((uu-.030)/.0012)**2)[None]*np.sin(2*np.pi*vv/.004)[:,None])
sauver(ht,'plis_taie.png')
def vue(h,d):
    gy,gx=np.gradient(h,d); return np.clip(.5+gx*.9-gy*1.4,0,1)
a=vue(h,H/n); b=vue(ht,Ht/480); o=np.zeros((1024,1024+710)); o[:,:1024]=a; o[:480,1030:1734]=b
Image.fromarray((o*255).astype(np.uint8)).save(W+'../plis.jpg')
