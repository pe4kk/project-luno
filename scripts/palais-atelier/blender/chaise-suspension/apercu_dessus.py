import json, numpy as np
from PIL import Image, ImageDraw
src=json.load(open('ao/couette.json'))[0]; I=np.array(src['idx']).reshape(-1,3)
outs=[]
for nom,f in [('t11','r11/couette_plis.json'),('t12','r12/couette_plis.json')]:
    d=json.load(open(f)); P=np.array(d['pos']).reshape(-1,3); N=np.array(d['nor']).reshape(-1,3)
    Ld=np.array([-0.25,0.55,-0.8]); Ld/=np.linalg.norm(Ld)
    sh=np.clip(N@Ld,0,1)
    im=Image.new('L',(int(1.65*500),int(1.1*500)),0); dr=ImageDraw.Draw(im)
    a,b,c=P[I[:,0]],P[I[:,1]],P[I[:,2]]; fn=np.cross(b-a,c-a)
    for fi in np.argsort(P[I,1].mean(1)):
        if fn[fi,1]<=0: continue
        X=(P[I[fi],2]-1.38)*500; Y=(P[I[fi],0]-1.55)*500
        cen=(X.mean(),Y.mean())
        for k in range(3):
            k2=(k+1)%3; m=((X[k]+X[k2])/2,(Y[k]+Y[k2])/2)
            dr.polygon([cen,(X[k],Y[k]),m],fill=int(np.clip((sh[I[fi,k]]-0.35)*3.0,0,1)*255))
            dr.polygon([cen,m,(X[k2],Y[k2])],fill=int(np.clip((sh[I[fi,k2]]-0.35)*3.0,0,1)*255))
    outs.append(im)
a,b=outs
im=Image.new('L',(a.width,a.height*2+10),255); im.paste(a,(0,0)); im.paste(b,(0,a.height+10)); im.save('r12/dessus_avant_apres.png')
