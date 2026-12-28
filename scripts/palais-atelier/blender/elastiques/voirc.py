exec(open('/tmp/atelier/t17/agents/bas/mm.py').read())
from PIL import Image,ImageDraw
D='/tmp/atelier/t17/agents/bas/'
X=np.load(D+'el/chiffon.npy'); X=X.copy(); X[...,1]=np.where(X[...,1]>.0436,.0436+(X[...,1]-.0436)*.5,X[...,1])
F=[]
for a in range(14):
    for b in range(12):
        F.append((np.array([(.017+.282*(a+u)/14,.0425,2.5075+.225*(b+v)/12) for u,v in((0,0),(1,0),(1,1),(0,1))]),(170,155,140)))
nu,nv,_=X.shape
for i in range(nu-1):
    for j in range(nv-1): F.append((np.array([X[i,j],X[i,j+1],X[i+1,j+1],X[i+1,j]]),(120,175,180) if (j//6)%2 else (150,200,205)))
def rendu(cam,pr,W,Hh):
    o=Image.new('RGB',(W,Hh),(150,110,70)); d=ImageDraw.Draw(o); L=np.array([.8,.45,-.4]); L/=np.linalg.norm(L); G=[]
    for p,c in F:
        nn=np.cross(p[1]-p[0],p[3]-p[0]); nn/=np.linalg.norm(nn)+1e-12; s=.35+.65*abs(nn@L); G.append((-np.linalg.norm(p.mean(0)-cam),p,tuple(int(v*s) for v in c)))
    G.sort(key=lambda g:g[0])
    for _,p,c in G: d.polygon([pr(q) for q in p],fill=c)
    return o
q=Q['vers_porte']; M=np.array(q['m']); C=np.array(q['c'])
def pr1(X):
    d=M@(np.array(X)-C); x=q['f']*d[0]/d[2]+q['l']/2; y=q['f']*d[1]/d[2]+q['h']/2; return ((x-1760)/.24*.6,(y-1540)/.24*.6)
cam=np.array([.7,.45,2.45]); ci=np.array([.2,.04,2.6]); f=ci-cam; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f)
def pr2(X):
    d=np.array(X)-cam; return (450+1500*(d@r)/(d@f),325-1500*(d@u)/(d@f))
a=rendu(C,pr1,900,650); b=rendu(cam,pr2,900,650); p=Image.open(D+'a.jpg').resize((900,650)); o=Image.new('RGB',(2710,650)); o.paste(p,(0,0)); o.paste(a,(905,0)); o.paste(b,(1810,0)); o.save(D+'b.jpg',quality=88)
