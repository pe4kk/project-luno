import json
from outils_pose import *
out={}
for n in S['cams']:
    C,M=cam(n); W,H=T(n); out[n]=dict(c=C.tolist(),m=M.tolist(),f=f,l=W,h=H)
json.dump(out,open('poses.json','w'))
