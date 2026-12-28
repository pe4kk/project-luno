import sys, numpy as np
from PIL import Image
ims=[]
for nom in sys.argv[1:]:
    d=np.load(f'../tmp/{nom}.npz'); H=d['H']; ns,ms=H.shape[:2]
    n=np.cross(np.gradient(H,axis=0),np.gradient(H,axis=1)); n/=np.linalg.norm(n,axis=2,keepdims=True)
    if n[ns//2,ms//4,1]<0: n=-n
    L=np.array([-0.45,0.55,-0.70]); L/=np.linalg.norm(L)
    s=0.35*(0.5+0.5*n[...,1])+0.65*np.clip(n@L,0,1)
    # éclairement égalisé : flanc et dessus à part
    im=np.clip((s-0.25)/0.75,0,1)
    im=im.astype(np.float32); im=np.asarray(Image.fromarray(im).resize((560,730),3)); S_=np.asarray(Image.fromarray(s.astype(np.float32)).resize((560,730),3))
    from numpy.lib.stride_tricks import sliding_window_view as W
    def loc(a): 
        w=W(a,(28,28))[::14,::14]; return (w.std((-1,-2))/w.mean((-1,-2))).mean()
    print(nom,'contraste local dessus %.3f flanc %.3f'%(loc(S_[80:-60,30:330]),loc(S_[80:-60,420:530])))
    ims.append(Image.fromarray((255*im).astype(np.uint8)).resize((560,730),3))
W_=Image.new('L',(sum(i.width+10 for i in ims),max(i.height for i in ims)))
x=0
for i in ims: W_.paste(i,(x,0)); x+=i.width+10
W_.save('../ap/ombre.png'); print(W_.size)
