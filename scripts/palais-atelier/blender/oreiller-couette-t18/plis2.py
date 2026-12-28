"""Hauteur des plis de percale : bruit en cretes, etire dans le sens des plis, deforme (gris, 0,5 = plat)."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, map_coordinates as MC
W='/tmp/atelier/t18/agents/lit/g/'
ECH=0.007
r=np.random.default_rng(31)
def bruit(x,y):
    """bruit lisse, moyenne 0, ecart-type 1, une bosse par unite"""
    n=96; g=r.normal(size=(n,n)); g=G(g,.55,mode='wrap'); g/=g.std()
    return MC(g,[np.mod(y+r.uniform(0,n),n),np.mod(x+r.uniform(0,n),n)],order=3,mode='grid-wrap',prefilter=True)
def cretes(n,vif):
    """1 sur la ligne ou le bruit passe par zero, qui retombe de chaque cote"""
    return np.exp(-np.abs(n)*vif)
def grille(L,H,nx,ny):
    return np.meshgrid((np.arange(nx)+.5)*L/nx,(np.arange(ny)+.5)*H/ny)
def lissage(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def couche(U,V,th,pas,etire,vif,amp,masque,warp=.35):
    """lignes de cretes dans la direction th (champ), espacees de `pas`, `etire` fois plus longues"""
    # deformation douce de la place : plis qui ondulent
    wx=bruit(U/(pas*3),V/(pas*3))*pas*warp; wy=bruit(U/(pas*3),V/(pas*3))*pas*warp
    X,Y=U+wx,V+wy
    if np.ndim(th): Y=Y+th; th=0.   # champ : deplacement en travers des plis
    a=X*np.cos(th)+Y*np.sin(th); b=-X*np.sin(th)+Y*np.cos(th)
    n=bruit(a/(pas*etire),b/pas)
    m=lissage(-.2,1.0,bruit(U/(pas*2.2),V/(pas*2.2))+masque)
    return amp*cretes(n,vif)*m
def sauver(h,nom,ech=ECH):
    h=h-np.median(h); print(nom,'mm',np.percentile(h*1000,[1,50,99]).round(2),(h.max()*1000).round(2),(h.min()*1000).round(2))
    im=(np.clip(.5+h/ech,0,1)*255+.5).astype(np.uint8); Image.fromarray(im).save(W+nom); return h
L,H,n=1.3401,1.753,1024
U,V=grille(L,H,n,n)
chute=lissage(.90,1.0,U)
# plis en travers du lit, qui s'ouvrent un peu vers le pied et la tete ; droits sur la retombee
ev=(.22*np.minimum(np.abs(U-.47),.5)**1.5*2*np.tanh((V-.85)*2.2)+.035*bruit(U/.5,V/.5))*(1-.8*chute)
d=(H/n)
h=couche(U,V,ev,.058,3.4,3.0,.0030,.45-.1*chute)
h=np.maximum(h,couche(U,V,.40,.046,3.0,2.8,.0021,.0))
h=np.maximum(h,couche(U,V,-.45,.046,3.0,2.8,.0020,.0))
h+=couche(U,V,ev,.024,3.0,2.2,.0010,.5)
h+=couche(U,V,ev,.013,3.0,1.8,.00042,.3)
h+=couche(U,V,.9,.018,2.4,2.0,.00035,.0)
h=G(h,1.7)
h+=.00012*bruit(U/.008,V/.008)
h=sauver(h,'plis_couette.png')
Lt,Ht=.69,.47
U2,V2=grille(Lt,Ht,704,480)
cu,cv=np.where(U2<Lt/2,0,Lt),np.where(V2<Ht/2,0,Ht); D=np.hypot(U2-cu,V2-cv)
th=np.arctan2(V2-cv,U2-cu)
# plis en eventail aux coins, presque rien au milieu (taie tendue par l'oreiller)
ph=1e-3+np.arctan2(np.abs(V2-cv),np.abs(U2-cu))
ht=.0028*(1-lissage(.13,.19,D))*np.exp(-D/.085)*lissage(.012,.04,D)*cretes(bruit(ph*3.2+ (U2>Lt/2)*20+(V2>Ht/2)*40,D/.12),2.6)
ht=np.maximum(ht,couche(U2,V2,.15,.05,2.8,2.8,.0014,.1))
ht=np.maximum(ht,couche(U2,V2,1.2,.05,2.6,3.2,.0010,-.3))
ht+=couche(U2,V2,.3,.02,2.6,2.2,.0004,.0)
ht=G(ht,.9)+.35*(ht-G(ht,2.2)); ht+=.00010*bruit(U2/.008,V2/.008)
# ourlet de l'ouverture (cote chambre, u = 0) : bord double de 3 cm et sa piqure
ht+=.0007*(1-lissage(.0295,.0315,U2)); ht-=.0008*np.exp(-((U2-.0275)/.0011)**2)*(.75+.25*np.sin(2*np.pi*V2/.0035))
ht=sauver(ht,'plis_taie.png')
def vue(h,d):
    gy,gx=np.gradient(h,d); return np.clip(.5+gx*.9-gy*1.4,0,1)
a=vue(h,H/n); b=vue(ht,Ht/480); o=np.zeros((1024,1024+710)); o[:,:1024]=a; o[:480,1030:1734]=b
Image.fromarray((o*255).astype(np.uint8)).save(W+'../plis.jpg')
for nom,x,dd in (('couette',h,H/n),('taie',ht,Ht/480)):
    gy,gx=np.gradient(x,dd); print(nom,'pente',np.percentile(np.hypot(gx,gy),[50,90,99]).round(3))
