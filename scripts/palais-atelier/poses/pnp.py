# pose d'une photo de détail d'après des points connus de la pièce (px de la planche 1500 -> px d'origine)
import json, sys, numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as R
P=.247
PH={
'biblio_gone':(2576,1932,[((1237,365),(P,.954,1.672)),((1237,388),(P,.932,1.672)),((110,407),(P,.932,2.505)),((134,407),(P,.932,2.487)),((149,800),(P,.635,2.505)),((173,800),(P,.635,2.487)),((1208,772),(P,.635,1.672)),((1208,795),(P,.615,1.672)),((851,805),(P,.615,1.955)),((829,805),(P,.615,1.975))]),
'biblio_cosmos':(2576,1932,[((357,207),(P,.954,2.791)),((360,231),(P,.932,2.791)),((723,246),(P,.932,2.505)),((747,246),(P,.932,2.487)),((702,660),(P,.635,2.505)),((723,663),(P,.635,2.487)),((363,607),(P,.635,2.780)),((365,632),(P,.615,2.780)),((372,990),(P,.299,2.780)),((371,966),(P,.32,2.780)),((684,1045),(P,.299,2.50)),((706,1047),(P,.299,2.48)),((1475,783),(P,.615,1.975))]),
}
def solve(n,init):
    W,H,pts=PH[n]; k=1500/max(W,H); uv=np.array([p[0] for p in pts])/k; X=np.array([p[1] for p in pts],float)
    def res(p,brut=False):
        M=R.from_rotvec(p[3:6]).as_matrix(); Y=(X-p[:3])@M.T; f=p[6]*1000
        q=np.c_[W/2+f*Y[:,0]/Y[:,2],H/2+f*Y[:,1]/Y[:,2]]; d=(q-uv)
        return d if brut else np.r_[d.ravel()/4,(p[6]-1.937)/.05]
    best=None
    for C,T in init:
        z=np.array(T,float)-C; z/=np.linalg.norm(z); x=np.cross(z,[0,1,0]); x/=np.linalg.norm(x); y=np.cross(z,x)
        s=least_squares(res,np.r_[C,R.from_matrix(np.array([x,y,z])).as_rotvec(),1.937],loss='soft_l1')
        if best is None or s.cost<best.cost: best=s
    p=best.x; e=res(p,True); print(n,'coût',round(best.cost,1),'C',np.round(p[:3],3),'f',round(p[6]*1000),'résidus',[f"{a[0]:+.0f},{a[1]:+.0f}" for a in e])
    return dict(c=p[:3].tolist(),m=R.from_rotvec(p[3:6]).as_matrix().tolist(),f=p[6]*1000,l=W,h=H)
if __name__=='__main__':
    poses=json.load(open('poses.json'))
    poses['biblio_gone']=solve('biblio_gone',[((1.,1.1,2.0),(0,.7,2.0)),((.9,1.2,2.2),(0,.7,2.0))])
    poses['biblio_cosmos']=solve('biblio_cosmos',[((1.1,1.2,2.4),(0,.6,2.4)),((1.,1.2,2.2),(0,.6,2.4))])
    json.dump(poses,open('poses.json','w'))
