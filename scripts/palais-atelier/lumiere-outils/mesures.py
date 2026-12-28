import sys,json,numpy as np; sys.path.insert(0,'../pose'); 
from PIL import Image, ImageOps
from scipy import ndimage as nd
Q=json.load(open('../pose/poses.json'))
L,H,P=2.434,2.482,4.485
plans={1:('y',0),2:('y',H),3:('z',0),4:('z',P),5:('x',0),6:('x',L)}
lin=lambda s: np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4)
R=[]
for n,q in Q.items():
    if n in('armoire_etageres',): continue
    m=np.asarray(Image.open(f'masque-{n}.png').convert('RGB')).astype(int); h,w=m.shape[:2]
    ph=lin(np.asarray(ImageOps.exif_transpose(Image.open(f'../ph/{n}.jpg')).convert('RGB').resize((w,h),Image.BOX)).astype(float)/255)
    ids=np.where(m[...,0]>200,np.round(m[...,1]/25.5).astype(int),0)
    k=q['l']/w; M=np.array(q['m']); C=np.array(q['c'])
    for i,(ax,val) in plans.items():
        z=nd.binary_erosion(ids==i,iterations=7)
        for y in range(8,h-8,12):
            for x in range(8,w-8,12):
                if not z[y,x]: continue
                b=ph[y-3:y+4,x-3:x+4].reshape(-1,3); c=np.median(b,0); 
                r=M.T@np.array([((x+.5)*k-q['l']/2)/q['f'],((y+.5)*k-q['h']/2)/q['f'],1]); a='xyz'.index(ax); t=(val-C[a])/r[a]; X=C+t*r
                R.append((n,i,*X,*c,b.std(0).mean()/max(c.mean(),1e-4)))
json.dump(R,open('mesures.json','w'))
import collections
print(len(R),collections.Counter((r[0],r[1]) for r in R))
