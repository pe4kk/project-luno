# photo (gain corrigé) et modèle côte à côte dans l'atlas
import json,numpy as np,sys; from PIL import Image; from atlas_gi import *
f=np.load('fit.npz'); d=np.load('bandes.npz'); res=float(d['res']); K=[k for k in d if k[0]=='b' and k!='bornes']; E=sum(d[k]*f['w'][i] for i,k in enumerate(K)); gam=float(f['gam'])
R=json.load(open('mesures.json')); Pn=['biblio_cosmos','biblio_gone','depuis_lit','depuis_porte','miroirs','pc_caisse','vers_lit','vers_porte']; S={1:'sol',2:'plafond',3:'fenetre',4:'porte',5:'biblio',6:'lit'}
H,W=E.shape[:2]; o=[]
for n in(None,)+tuple(Pn):
    a=np.zeros((H,W,3)); c=np.zeros((H,W,1))
    for r in R:
        if (n and r[0]!=n) or r[1]in(1,): continue
        s=S[r[1]]; x0,y0,_,_=CASES[s]; x,y,z=r[2:5]; p,q={'biblio':(z,y),'lit':(z,y),'plafond':(z,x),'fenetre':(x,y),'porte':(x,y)}[s]
        i,j=int((y0+q)/res),int((x0+p)/res); a[i,j]+=np.array(r[5:8])**(1/gam)/f['g'][Pn.index(r[0])]; c[i,j]+=1
    o.append(a/np.maximum(c,1))
s=np.percentile(E,98); vue=lambda a:(np.clip(a[::-1]/s,0,1)**(1/2.2)*255).astype(np.uint8)
t=[vue(E)]+[vue(a) for a in o]; t=np.concatenate([np.concatenate(t[:5],1),np.concatenate(t[5:10],1)],0) if len(t)==10 else None
Image.fromarray(t).resize((t.shape[1]*4,t.shape[0]*4),0).save('carte.png'); print(t.shape)
