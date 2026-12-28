exec(open('/tmp/atelier/t17/agents/bas/mm.py').read())
from PIL import Image,ImageDraw
D='/tmp/atelier/t17/agents/bas/'
z=np.load(D+'el/sim.npz'); h=np.load(D+'el/h.npz',allow_pickle=True)
X=z['X']; COL={'violet':(168,152,210),'vert':(150,220,180),'rose':(207,95,110)}
F=[]
sv=h['sv'].astype(float)
for f in h['sf']: F.append((sv[list(f)],(60,56,54)))
t=np.array([[.035,.03,2.755],[.325,.03,2.755],[.325,.03,3.335],[.035,.03,3.335]])
for a in range(8):
    for b in range(12):
        p=[(.035+.29*(a+u)/8,.03,2.755+.58*(b+v)/12) for u,v in((0,0),(1,0),(1,1),(0,1))]; F.append((np.array(p)-[0,.004,0],(80,82,86)))
for n,c in COL.items():
    b0,N,m=z[n]; P=X[b0:b0+N*m].reshape(N,m,3)
    for i in range(N):
        for j in range(m-1): F.append((np.array([P[i,j],P[i,j+1],P[(i+1)%N,j+1],P[(i+1)%N,j]]),c))
def rendu(cam,pr,W,Hh):
    o=Image.new('RGB',(W,Hh),(150,120,90)); d=ImageDraw.Draw(o); L=np.array([.6,.7,-.4]); L/=np.linalg.norm(L)
    G=[]
    for p,c in F:
        nn=np.cross(p[1]-p[0],p[2]-p[0]); nn/=np.linalg.norm(nn)+1e-12; s=.55+.45*abs(nn@L)
        G.append((-np.linalg.norm(p.mean(0)-cam),p,tuple(int(v*s) for v in c)))
    G.sort(key=lambda g:g[0])
    for _,p,c in G: d.polygon([pr(q) for q in p],fill=c)
    return o
q=Q['vers_porte']; M=np.array(q['m']); C=np.array(q['c'])
def pr1(X):
    d=M@(np.array(X)-C); x=q['f']*d[0]/d[2]+q['l']/2; y=q['f']*d[1]/d[2]+q['h']/2; return ((x-1500)*1.5,(y-1240)*1.5)
a=rendu(C,pr1,900,600)
cam=np.array([.75,.75,2.75]); ci=np.array([.2,.05,3.08]); f=ci-cam; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f)
def pr2(X):
    d=np.array(X)-cam; return (450+1300*(d@r)/(d@f),300-1300*(d@u)/(d@f))
b=rendu(cam,pr2,900,600)
p=Image.open(D+'a.jpg').resize((900,600))
o=Image.new('RGB',(1820,1210)); o.paste(p,(0,0)); o.paste(a,(910,0)); o.paste(b,(0,610)); o.paste(Image.blend(a,p,.5),(910,610)); o.save(D+'b.jpg',quality=88)
