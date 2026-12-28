import sys,numpy as np; from PIL import Image
d=np.load(sys.argv[1]); ks=[k for k in d if d[k].ndim==3]; ims=[]
for k in ks:
    a=d[k][::-1]; print(k,a.shape,'moy',a.mean((0,1)).round(4),'p99.9',np.percentile(a,99.9).round(3)); s=np.percentile(a,99); ims.append((np.clip(a/max(s,1e-6),0,1)**(1/2.2)*255).astype(np.uint8))
z=int(sys.argv[2]) if len(sys.argv)>2 else 2
if len(ims)<=4: o=np.concatenate(ims,1)
else:
    o=np.concatenate(ims[:4],1); o=np.concatenate([o,np.concatenate(ims[4:8]+[np.zeros_like(ims[0])]*(4-len(ims[4:8])),1)],0)
Image.fromarray(o).resize((o.shape[1]*z,o.shape[0]*z),0).save('vue.png')
