import json,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
S='/tmp/atelier/'; W=S+'t18/agents/lit/g/'
m=json.load(open(W+'oreiller.json'))[0]
P=np.array(m['pos']).reshape(-1,3); I=np.array(m['idx']).reshape(-1,3)
c=P.mean(0); w,V=np.linalg.eigh(np.cov((P-c).T))
e1=V[:,2]*np.sign(V[0,2]); e2=V[:,1]*np.sign(V[1,1]); e3=np.cross(e1,e2)
def lis(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
a,b,n=(P-c)@e1,(P-c)@e2,(P-c)@e3
# 1. haut : du V (9 cm de creux) a un creux de 1,5 cm
xs=np.linspace(-.29,.35,60); haut=np.array([b[np.abs(a-x)<.012].max() for x in xs])
from numpy import interp
haut=G(haut,1.2)
def cible(x):
    t=(x+.29)/.64; droite=.222+(.178-.222)*t
    creux=.015*np.sin(np.pi*np.clip(t,0,1))**1.0
    # coins : quart de rond de 3,5 cm
    r=.04; d=np.minimum(x+.29,.345-x); d=np.clip(d,0,r); return droite-creux-(r-np.sqrt(np.maximum(0,r*r-(r-d)**2)))
H=interp(a,xs,haut); C=cible(a); bas=-.05
k=np.clip((b-bas)/np.maximum(H-bas,.03),0,1.05)
b2=b+(C-H)*k**1.6*lis(-.30,-.26,a)*(1-lis(.33,.36,a))
# un peu de garnissage remonte avec le haut : le milieu du haut reste plein
n2=n*(1+.25*np.exp(-((a-.03)/.12)**2)*lis(.05,.16,b2))
# 2. oreilles raccourcies (de 5 a 2 cm)
a2=a.copy(); g=a<-.29; a2[g]=-.29+(a[g]+.29)*.42; d=a>.29; a2[d]=.29+(a[d]-.29)*.45
Q=c+np.outer(a2,e1)+np.outer(b2,e2)+np.outer(n2,e3)
# ne pas entrer dans le mur ni la tete de lit plus qu'avant
print('avant',P.min(0).round(3),P.max(0).round(3),'apres',Q.min(0).round(3),Q.max(0).round(3))
Q[:,2]=np.minimum(Q[:,2],P[:,2].max()); 
for x in np.linspace(-.3,.32,14): kk=np.abs(a2-x)<.015; print(round(x,2),b2[kk].max().round(3),end=' | ')
print()
# normales (sommets confondus reunis)
cle=np.round(P*20000).astype(int); _,inv=np.unique(cle,axis=0,return_inverse=True); inv=inv.ravel()
N=np.zeros((inv.max()+1,3)); t=np.cross(Q[I[:,1]]-Q[I[:,0]],Q[I[:,2]]-Q[I[:,0]])
for i in range(3): np.add.at(N,inv[I[:,i]],t)
N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12; N=N[inv]
N0=np.array(m['nor']).reshape(-1,3); print('accord normales',np.mean((N*N0).sum(1)))
json.dump(dict(pos=Q.ravel().round(6).tolist(),nor=N.ravel().round(5).tolist()),open(W+'oreiller-geo.json','w'))
# ombre : l'entaille du V effacee
im=np.asarray(Image.open(S+'t17/agents/lit/out/ombre_taie.png').convert('L')).astype(float); h,wd=im.shape
x=np.arange(wd)/wd; y=np.arange(h)/h
x0,x1=.22,.74; ga=im[:, int(.17*wd):int(.23*wd)].mean(1); dr=im[:, int(.72*wd):int(.80*wd)].mean(1)
t=np.clip((x-x0)/(x1-x0),0,1); inter=ga[:,None]*(1-t)[None]+dr[:,None]*t[None]
masque=(lis(.16,.28,x)*(1-lis(.68,.80,x)))[None]*(1-lis(.30,.42,y))[:,None]
o=im*(1-masque)+G(inter,3)*masque
# plancher : le bord n'est plus noir
Image.fromarray(np.clip(o,0,255).astype(np.uint8)).save(W+'ombre_taie.png')
