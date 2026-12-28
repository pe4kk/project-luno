import sys, json, numpy as np
from PIL import Image
def coeffs(src_pts, w, h):
    dst=[(0,0),(w,0),(w,h),(0,h)]
    A=[];B=[]
    for (X,Y),(x,y) in zip(src_pts,dst):
        A.append([x,y,1,0,0,0,-X*x,-X*y]); B.append(X)
        A.append([0,0,0,x,y,1,-Y*x,-Y*y]); B.append(Y)
    return np.linalg.solve(np.array(A,float),np.array(B,float)).tolist()
def rectifie(src, pts, w, h, out, q=90):
    im=Image.open(src)
    r=im.transform((w,h), Image.PERSPECTIVE, coeffs(pts,w,h), Image.BICUBIC)
    r.save(out, quality=q)
    return r
if __name__=='__main__':
    src,out=sys.argv[1],sys.argv[2]; pts=json.loads(sys.argv[3]); w,h=int(sys.argv[4]),int(sys.argv[5])
    rectifie(src,pts,w,h,out)
