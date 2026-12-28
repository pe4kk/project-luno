# python3 zones.py <dossier> : mêmes rectangles dans la 3D et la photo prise du même endroit (médianes sRGB ; rapport au mur de l'image)
import sys,numpy as np; from PIL import Image,ImageOps
Z={'depuis_porte':{'mur':(655,120,700,330),'grand rideau':(255,80,400,190),'petit rideau':(100,80,135,240),'sol devant':(230,440,430,520),'sol sous chaise':(200,370,240,420),'coque chaise':(262,305,310,335),'suspension haut':(380,10,460,30),'suspension bas':(385,45,455,68),'côté armoire':(595,150,625,300),'dessus fenêtre':(150,12,210,30),'vitre':(148,75,190,200),'sol rayon':(330,480,365,520),'miroir haut':(435,80,490,120),'couette':(560,440,700,520),'caisson':(560,75,585,95),'pull':(520,130,575,220),'dessus biblio':(105,330,135,400)},
'vers_porte':{'mur':(60,60,180,140),'porte':(300,80,380,260),'sol milieu':(310,400,420,500),'sol fond':(290,350,380,380),'montant lit':(60,430,250,520),'mur biblio':(420,60,470,150)},
'vers_lit':{'mur':(330,120,480,250),'porte':(520,200,600,380),'sol':(330,480,480,530),'suspension':(250,5,340,30),'pot':(590,410,640,460),'tiroirs':(0,320,60,480)},
'depuis_lit':{'mur':(170,100,350,200),'grand rideau':(560,100,650,230),'suspension':(410,30,470,75),'chaise':(520,320,570,360),'planche':(190,300,330,310)}}
for n,zz in Z.items():
    a=Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB'); b=ImageOps.exif_transpose(Image.open(f'../ph/{n}.jpg')).convert('RGB').resize(a.size)
    f=a.size[0]/725
    a,b=[np.asarray(x).astype(float) for x in(a,b)]
    m=None
    for k,(x0,y0,x1,y1) in zz.items():
        x0,y0,x1,y1=[int(v*f) for v in(x0,y0,x1,y1)]; x0,x1=sorted((x0,x1)); A,B=[np.median(x[y0:y1,x0:x1].reshape(-1,3),0) for x in(a,b)]
        if m is None: m=(A.mean(),B.mean())
        lin=lambda v:(v/255)**2.2
        print(f'{n:12s} {k:16s} 3D {A.astype(int)} photo {B.astype(int)}  /mur {A.mean()/m[0]:.2f} {B.mean()/m[1]:.2f}  facteur linéaire {(lin(B)/np.maximum(lin(A),1e-4)*(lin(m[0])/lin(m[1]))).round(2)}')
