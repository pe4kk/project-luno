# python compare.py <dossier> <photo> [x0 y0 x1 y1 en fraction] [zoom] : photo | 3D | mélange
import sys
from PIL import Image, ImageOps
B='/tmp/atelier'
d,n=sys.argv[1:3]; r=[float(v) for v in sys.argv[3:7]] or [0,0,1,1]; z=float(sys.argv[7]) if len(sys.argv)>7 else 1
g=Image.open(f'{B}/{d}/{n}.png').convert('RGB'); p=ImageOps.exif_transpose(Image.open(f'{B}/ph/{n}.jpg')).convert('RGB')
W,H=g.size; bx=(int(r[0]*W),int(r[1]*H),int(r[2]*W),int(r[3]*H)); T=(int((bx[2]-bx[0])*z),int((bx[3]-bx[1])*z))
gp=g.crop(bx).resize(T,3); k=p.width/W; pp=p.crop(tuple(int(v*k) for v in bx)).resize(T,3)
m=Image.blend(gp,pp,.5); o=Image.new('RGB',(T[0]*3+20,T[1]))
for i,x in enumerate((pp,gp,m)): o.paste(x,(i*(T[0]+10),0))
o.save(f'{B}/{d}/cmp-{n}.jpg',quality=88); print(o.size)
