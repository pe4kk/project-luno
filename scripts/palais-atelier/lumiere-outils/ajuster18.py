# Retrouve l'émission de chaque bande du ciel (couleur) d'après les murs des photos
import json,numpy as np,sys
from scipy.optimize import nnls
from scipy.ndimage import map_coordinates, gaussian_filter
from atlas_gi import *
LISSE=float(__import__('os').environ.get('LISSE','1.5')); d=np.load('bandes18.npz'); B=d['bornes']; res=float(d['res']); K=[k for k in d if k.startswith('b') and k!='bornes']; E=[]
_C={k:v for k,v in CASES.items() if k in('biblio','lit','plafond','sol','fenetre','porte')}
for k in K:
    a=d[k].copy(); o=np.zeros_like(a)
    for (x0,y0,l,h) in _C.values():
        i0,i1,j0,j1=int(np.ceil(y0/res)),int((y0+h)/res),int(np.ceil(x0/res)),int((x0+l)/res); b=a[i0:i1,j0:j1]; m=(b.sum(-1)>0).astype(float); g=lambda z: gaussian_filter(z,LISSE)
        o[i0:i1,j0:j1]=np.stack([g(b[...,c])/np.maximum(g(m),1e-3) for c in range(3)],-1)
    E.append(o)
E=np.stack(E)
R=json.load(open('mesures.json'))
S={1:'sol',2:'plafond',3:'fenetre',4:'porte',5:'biblio',6:'lit'}
def ech(s,X):
    x0,y0,_,_=CASES[s]; x,y,z=X
    a,b={'biblio':(z,y),'lit':(z,y),'plafond':(z,x),'sol':(z,x),'fenetre':(x,y),'porte':(x,y)}[s]
    u,v=(x0+a)/res-.5,(y0+b)/res-.5
    return np.array([[map_coordinates(E[i,...,c],[[v],[u]],order=1)[0] for c in range(3)] for i in range(len(K))])
murs=[r for r in R if r[1] in(2,4,5,6) and r[8]<.12 and max(r[5:8])<.86 and min(r[5:8])>.004]
murs=[r for r in murs if not(r[1]==5 and r[4]>2.9 and r[4]<3.55 and 1.28<r[3]<2.1)]
# le ressaut et la porte : retirer la porte (laquée) du mur de la porte
murs=[r for r in murs if not(r[1]==4 and r[2]<.86 and r[3]<2.13)]
rng=np.random.default_rng(1); print(len(murs))
A=np.array([ech(S[r[1]],r[2:5]) for r in murs]) # (N,n,3)
Y=np.array([r[5:8] for r in murs])
# courbe du téléphone à l'envers (outils.ts) : épaule dès 0,45, plafond 1,1 ; le pied est déjà compensé dans le shader
def inverse(c):
    m=c.max(-1,keepdims=True); d=.65; t=np.linspace(.45,40,200000); f=1.1-d*d/(t+d-.45); mm=np.interp(m[:,0],f,t)[:,None]; g=1-1/(.15*(mm-m)+1); return np.where(m<.45,c,np.maximum((c-g*m)/(1-g),1e-4)*mm/m)
Y=inverse(Y); Pn=sorted(set(r[0] for r in murs)); ph=np.array([Pn.index(r[0]) for r in murs]); su=np.array([r[1] for r in murs])
# poids : même importance par (photo, surface)
W=np.ones(len(murs))
for p in range(len(Pn)):
    for s in set(su): 
        k=(ph==p)&(su==s)
        if k.sum(): W[k]=1/np.sqrt(k.sum())
REG=float(__import__('os').environ.get('REG','0.3'))
def fit(gam,verbose=False):
    y=Y**(1/gam); g=np.ones((len(Pn),3)); bon=np.ones(len(murs),bool); 
    for it in range(40):
        w=np.zeros((len(K),3))
        for c in range(3):
            wt=(W*bon/np.maximum(y[:,c],.02))
            AA=A[...,c]*g[ph,c][:,None]*wt[:,None]; ech_=np.linalg.norm(AA)/len(K)*REG; n_=len(K); D=np.zeros((1,n_)); D[0,n_-2:]=[ech_,-ech_]
            w[:,c],_=nnls(np.vstack([AA,D]),np.concatenate([y[:,c]*wt,[0]]))
        mod=np.einsum('nic,ic->nc',A,w)
        for p in range(len(Pn)):
            k=(ph==p)&bon
            if k.sum()<15: k=(ph==p)
            q=np.exp(np.average(np.log(y[k]/np.maximum(mod[k],1e-6)),axis=0,weights=W[k]**2)); g[p]=q.mean() if not BAL else q
        g/=np.exp(np.log(g).mean())
        e=np.log(y/np.maximum(mod*g[ph],1e-6)); bon=(np.abs(e).max(1)<.45)
    return w,g,e,bon
BAL=sys.argv[1]=='1'
for gam in(.5,.6,.7,.85,1.0):
    w,g,e,bon=fit(gam); print('gamma',gam,'erreur (log, ramenée au pixel)',round(float(np.sqrt(np.average((e[bon]*gam)**2,axis=0,weights=W[bon]**2).mean())),4),'gardés',bon.mean().round(3))
gam=float(sys.argv[2]) if len(sys.argv)>2 else .85
w,g,e,bon=fit(gam); print(np.round(w/w.max(),3)); print(dict(zip(Pn,g.round(3).tolist())))
for p in range(len(Pn)):
    for s in sorted(set(su)):
        k=(ph==p)&(su==s)
        if k.sum()>30: print(Pn[p],S[s],k.sum(),'biais',(e[k]*gam).mean(0).round(3),'écart',(e[k]*gam).std(0).round(3))
np.savez('fit18.npz',w=w,g=g,gam=gam,B=B)
