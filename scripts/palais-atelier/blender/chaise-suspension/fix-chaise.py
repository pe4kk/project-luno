import json,struct,numpy as np
P='/home/user/project-luno/public/documents/palais/modeles/chaise.glb'
d=bytearray(open(P,'rb').read()); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); B=20+n+8
def acc(i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; o=B+v.get('byteOffset',0)+a['byteOffset']
    return a,o,v.get('byteStride')
def pos(i):
    a,o,s=acc(i); s=s or 6
    return np.array([struct.unpack_from('<3h',d,o+k*s) for k in range(a['count'])],float)/32767*0.41676875576376915+[1.088,0.426,1.037]
def idx(i):
    a,o,s=acc(i); return np.frombuffer(bytes(d[o:o+2*a['count']]),'<u2').reshape(-1,3)
pr=j['meshes'][0]['primitives']
def surf(p):return pos(p['attributes']['POSITION'])[idx(p['indices'])]
T1=surf(pr[0]);T2=surf(pr[1])
def h(T,x,z):  # la plus basse hauteur au-dessus de y=.35 (l'assise)
    a,b,c=T[:,0],T[:,1],T[:,2]
    D=(b[:,2]-c[:,2])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,2]-c[:,2]); D=np.where(abs(D)<1e-12,1e-12,D)
    u=((b[:,2]-c[:,2])*(x-c[:,0])+(c[:,0]-b[:,0])*(z-c[:,2]))/D; v=((c[:,2]-a[:,2])*(x-c[:,0])+(a[:,0]-c[:,0])*(z-c[:,2]))/D; w=1-u-v
    m=(u>=-1e-6)&(v>=-1e-6)&(w>=-1e-6)
    y=(u*a[:,1]+v*b[:,1]+w*c[:,1])[m]; return y.min() if len(y) else None
p=next(q for q in pr if j['materials'][q['material']]['name']=='pieds'); a,o,s=acc(p['attributes']['POSITION']); V=pos(p['attributes']['POSITION'])
c=0;pire=0;ep=[]
for k,(x,y,z) in enumerate(V):
    if y<0.33: continue
    lo,hi=h(T2,x,z),h(T1,x,z)
    if lo is None or hi is None: continue
    if hi<lo: lo,hi=hi,lo
    ep.append(hi-lo); lim=lo+min(0.0015,(hi-lo)*0.35)
    if y>lim:
        pire=max(pire,y-hi); c+=1; struct.pack_into('<h',d,o+k*(s or 6)+2,int(round((lim-0.426)/0.41676875576376915*32767)))
print(c,'sommets rentrés ; dépassement max',pire,'épaisseur',min(ep),max(ep)); open(P,'wb').write(d)
