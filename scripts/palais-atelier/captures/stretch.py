import sys
from PIL import Image
import numpy as np
# stretch.py in out x0 y0 x1 y1 scale lo hi  (map luminance lo..hi to 0..255)
f,o=sys.argv[1],sys.argv[2]; x0,y0,x1,y1=map(int,sys.argv[3:7]); s=float(sys.argv[7]); lo,hi=float(sys.argv[8]),float(sys.argv[9])
im=np.asarray(Image.open(f).convert('RGB').crop((x0,y0,x1,y1))).astype(float)
im=np.clip((im-lo)/(hi-lo)*255,0,255).astype(np.uint8)
I=Image.fromarray(im); I=I.resize((int((x1-x0)*s),int((y1-y0)*s)),Image.LANCZOS); I.save(o)
