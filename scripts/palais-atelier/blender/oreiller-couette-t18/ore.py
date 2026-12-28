import json,numpy as np
W='/tmp/atelier/t18/agents/lit/g/'
m=json.load(open(W+'oreiller.json'))[0]
P=np.array(m['pos']).reshape(-1,3); U=np.array(m['uv']).reshape(-1,2)
c=P.mean(0); w,V=np.linalg.eigh(np.cov((P-c).T)); print(c,w,V.round(3))
e1=V[:,2]*np.sign(V[0,2]); e2=V[:,1]*np.sign(V[1,1]); e3=np.cross(e1,e2)
a,b,n=(P-c)@e1,(P-c)@e2,(P-c)@e3
print('e1',e1.round(3),'e2',e2.round(3),'e3',e3.round(3))
for x in np.linspace(a.min(),a.max(),20):
    k=np.abs(a-x)<.02; print(round(x,3),'bas',b[k].min().round(3),'haut',b[k].max().round(3),'ep',n[k].min().round(3),n[k].max().round(3))
for y in np.linspace(b.min(),b.max(),12):
    k=np.abs(b-y)<.02; print('b',round(y,3),a[k].min().round(3),a[k].max().round(3))
