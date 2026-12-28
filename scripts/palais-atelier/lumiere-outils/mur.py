# python3 mur.py <dossier> [z0 z1] : le mur de la bibliothèque (x=0) redressé vu par chaque photo et par la 3D ; out mur-<pose>.jpg (photo en haut, 3D en bas)
import sys,json,numpy as np
from PIL import Image,ImageOps
B='/tmp/atelier/'; P=json.load(open(B+'pose/poses.json'))
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def redresse(im,q,z0,z1,y0,y1,px=200,x=0.):
    a=np.asarray(im.resize((q['l'],q['h'])) if im.size!=(q['l'],q['h']) else im,float); Z,Y=np.meshgrid(np.arange(z0,z1,1/px),np.arange(y1,y0,-1/px)); W=np.stack([np.full_like(Z,x),Y,Z],-1)-np.array(q['c']); m=np.array(q['m']); C=W@m.T
    u=q['l']/2+q['f']*C[...,0]/C[...,2]; v=q['h']/2+q['f']*C[...,1]/C[...,2]; ok=(C[...,2]>.05)&(u>1)&(u<q['l']-2)&(v>1)&(v<q['h']-2); o=np.zeros(Z.shape+(3,)); o[ok]=a[v[ok].astype(int),u[ok].astype(int)]; return o,ok
if __name__=='__main__':
    d=sys.argv[1]; z0,z1=(float(sys.argv[2]),float(sys.argv[3])) if len(sys.argv)>3 else (1.,4.4)
    for n in P:
        ph=ImageOps.exif_transpose(Image.open(f'{B}ph/{n}.jpg')).convert('RGB'); 
        try: t=Image.open(f'{d}/{n}.png').convert('RGB')
        except Exception: continue
        a,ok=redresse(ph,P[n],z0,z1,0,2.4); b,_=redresse(t,P[n],z0,z1,0,2.4)
        if ok.mean()<.15: continue
        Image.fromarray(np.concatenate([a,b]).astype(np.uint8)).save(f'mur-{n}.jpg',quality=92); L=lambda im,z,y:float(lin(im[int((2.4-y)*200)-4:int((2.4-y)*200)+5,int((z-z0)*200)-4:int((z-z0)*200)+5]/255).mean())
        for y in(1.15,.95,.62,.45,.3): print(n,'y',y,'photo',[round(L(a,z,y),3) for z in np.arange(2.72,3.7,.08) if 2.72<z<z1],'3D',[round(L(b,z,y),3) for z in np.arange(2.72,3.7,.08)])
