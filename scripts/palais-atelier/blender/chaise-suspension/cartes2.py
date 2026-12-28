import json, sys, numpy as np
from PIL import Image, ImageDraw
nom = sys.argv[1] if len(sys.argv) > 1 else "couette"
d=json.load(open(f"r11/lumiere_{nom}.json"))
P=np.array(d["P"]); I=np.array(d["I"]); c=np.load(f"r11/{nom}_c_soude.npy")
a,b,cc=P[I[:,0]],P[I[:,1]],P[I[:,2]]
fn=np.cross(b-a,cc-a); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12
Ldir=np.array([-0.5,0.5,-0.7]); Ldir/=np.linalg.norm(Ldir)
def rendre(val, proj, keep, W, H, out):
    im=Image.new("L",(W,H),0); dr=ImageDraw.Draw(im)
    X,Y,Dp=proj(P); fd=Dp[I].mean(1)
    for f in np.argsort(fd):
        if not keep[f]: continue
        dr.polygon(list(zip(X[I[f]],Y[I[f]])),fill=int(np.clip(val[f],0,1)*255))
    im.save(out)
cf=c[I].mean(1)
lam=np.clip(fn@Ldir,0,1)*0.85+0.1
if nom=="couette":
    s=700
    pr=lambda Q:((Q[:,2]-1.38)*s,(0.66-Q[:,1])*s,-Q[:,0])
    rendre(lam,pr,fn[:,0]<0,int(1.66*s),int(0.52*s),"r11/geo_retombee.png")
    rendre((cf-0.5)/0.75,pr,fn[:,0]<0,int(1.66*s),int(0.52*s),"r11/c_retombee.png")
    pr2=lambda Q:((Q[:,2]-1.38)*400,(Q[:,0]-1.55)*400,Q[:,1])
    rendre((cf-0.5)/0.75,pr2,fn[:,1]>0,int(2.1*400),int(1.15*400),"r11/c_dessus.png")
else:
    # oreiller : -fn car faces surtout à l'envers ; on montre les deux
    pr2=lambda Q:((Q[:,2]-2.98)*1200,(Q[:,0]-1.80)*1200,Q[:,1])
    rendre((cf-0.5)/0.75,pr2,np.ones(len(I),bool),int(0.46*1200),int(0.72*1200),"r11/c_oreiller_dessus.png")
    pr3=lambda Q:((Q[:,2]-2.98)*1200,(0.75-Q[:,1])*1200,-Q[:,0])
    rendre((cf-0.5)/0.75,pr3,np.ones(len(I),bool),int(0.46*1200),int(0.25*1200),"r11/c_oreiller_cote.png")
