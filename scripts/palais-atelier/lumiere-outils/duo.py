# python3 duo.py <dossier> <sortie> <nom> … : 3D à gauche, photo à droite
import sys
from PIL import Image,ImageOps
d,out,noms=sys.argv[1],sys.argv[2],sys.argv[3:]; L=[]
for n in noms:
    n,*bx=n.split(':'); a=Image.open(f'{d}/{n}.png').convert('RGB'); b=ImageOps.exif_transpose(Image.open(f'../ph/{n}.jpg')).convert('RGB').resize(a.size,Image.LANCZOS)
    if bx: w,h=a.size; x0,y0,x1,y1=[float(v) for v in bx[0].split(',')]; c=(int(x0*w),int(y0*h),int(x1*w),int(y1*h)); a,b=a.crop(c),b.crop(c)
    o=Image.new('RGB',(a.width*2+3,a.height),'red'); o.paste(a,(0,0)); o.paste(b,(a.width+3,0)); L.append(o.resize((1500,int(o.height*1500/o.width)),Image.LANCZOS))
o=Image.new('RGB',(1500,sum(i.height for i in L))); y=0
for i in L: o.paste(i,(0,y)); y+=i.height
o.save(out,quality=92); print(o.size)
