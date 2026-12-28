import sys
from PIL import Image, ImageOps, ImageEnhance
# crop.py in out x0 y0 x1 y1 scale [contrast]
f,o=sys.argv[1],sys.argv[2]; x0,y0,x1,y1=map(int,sys.argv[3:7]); s=float(sys.argv[7]); c=float(sys.argv[8]) if len(sys.argv)>8 else 1
im=Image.open(f).convert('RGB').crop((x0,y0,x1,y1))
im=im.resize((int((x1-x0)*s),int((y1-y0)*s)),Image.LANCZOS)
if c!=1:
    im=ImageOps.autocontrast(im,cutoff=1)
    im=ImageEnhance.Contrast(im).enhance(c)
im.save(o)
