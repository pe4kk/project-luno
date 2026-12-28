# python3 cote.py <dossier> <noms> <sortie> : 3D à gauche, photo à droite
import sys; from PIL import Image,ImageOps
L=[]
for n in sys.argv[2].split(','):
    a=Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB'); b=ImageOps.exif_transpose(Image.open(f'/tmp/atelier/ph/{n}.jpg')).convert('RGB').resize(a.size)
    o=Image.new('RGB',(a.width*2+6,a.height),(255,0,0)); o.paste(a,(0,0)); o.paste(b,(a.width+6,0)); L.append(o)
w=max(o.width for o in L)*(2 if len(L)>1 else 1); c=2 if len(L)>1 else 1
rows=[L[i:i+c] for i in range(0,len(L),c)]; H=sum(max(o.height for o in r) for r in rows); O=Image.new('RGB',(w,H)); y=0
for r in rows:
    x=0
    for o in r: O.paste(o,(x,y)); x+=w//c
    y+=max(o.height for o in r)
O.thumbnail((2000,2000)); O.save(sys.argv[3],quality=92); print(O.size)
