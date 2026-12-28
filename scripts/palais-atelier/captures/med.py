import sys
from PIL import Image
import numpy as np
# usage: med.py file x0 y0 x1 y1 [label] ...  (multiple boxes separated by file)
args=sys.argv[1:]
f=args[0]; im=np.asarray(Image.open(f).convert('RGB')).astype(float)
i=1
while i+3 < len(args)+0:
    x0,y0,x1,y1=map(int,args[i:i+4]); lab=args[i+4] if i+4<len(args) and not args[i+4].lstrip('-').isdigit() else ''
    z=im[y0:y1,x0:x1].reshape(-1,3)
    m=np.median(z,axis=0); s=z.std(axis=0)
    print(f"{lab:14s} box({x0},{y0},{x1},{y1}) med={tuple(int(v) for v in m)} std={tuple(round(v,1) for v in s)}")
    i+= 5 if lab else 4
