# python3 sol.py <dossier> : couleur du parquet par point (x,z) dans chaque vue, photo contre 3D (sRGB) et rapport au mur
import sys,json,numpy as np; from PIL import Image,ImageOps
B='/tmp/atelier/'; P=json.load(open(B+'pose/poses.json')); d=sys.argv[1]
PT={'vers_porte':[(1.0,3.0),(1.0,3.5),(1.05,4.0),(.75,3.9),(.8,3.0)],'vers_lit':[(1.1,2.9),(.9,3.3),(1.1,3.6),(.95,3.9)],'depuis_porte':[(1.2,1.6),(1.5,1.4),(1.0,2.2),(1.3,2.0),(1.6,.95),(1.35,2.5)],'pc_caisse':[(.75,1.3),(.9,1.6),(.8,.5)],'depuis_lit':[(.45,2.75)]}
for n,L in PT.items():
    q=P[n]; ph=np.asarray(ImageOps.exif_transpose(Image.open(f'{B}ph/{n}.jpg')).convert('RGB').resize((q['l'],q['h']),Image.BOX),float); t=np.asarray(Image.open(f'{d}/{n}.png').convert('RGB').resize((q['l'],q['h']),Image.BOX),float); m=np.array(q['m'])
    for x,z in L:
        v=m@(np.array([x,0,z])-np.array(q['c'])); u,w=q['l']/2+q['f']*v[0]/v[2],q['h']/2+q['f']*v[1]/v[2]
        if v[2]<.1 or not(25<u<q['l']-25 and 25<w<q['h']-25): continue
        r=max(6,int(.05*q['f']/v[2]*.6)); f=lambda a:np.median(a[int(w)-r//2:int(w)+r//2+1,int(u)-r:int(u)+r+1].reshape(-1,3),0).astype(int); print(n,(x,z),'photo',f(ph),'3D',f(t))
