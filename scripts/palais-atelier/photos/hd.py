import sys;sys.path.insert(0,'.')
from PIL import Image
from rectifie import rectifie
src=open('atlas.py').read(); a=src.index("B='ph/boites.jpg'"); b=src.index('slots ='); exec(src[a:b])
o=Image.new('RGB',(1600,2000),(20,20,22))
for n,q in lids.items(): o.paste(rectifie(B,q,800,400,'tex/_hd.jpg'),((n%2)*800,n//2*400))
o.save('coffrets-hd-v1.jpg',quality=86,optimize=True,progressive=True)
