import sys
from PIL import Image
fs=sys.argv[2:]; ims=[Image.open(f) for f in fs]
W,H=ims[0].size; c=2 if len(ims)>1 else 1; r=(len(ims)+c-1)//c
o=Image.new('RGB',(W*c,H*r))
for k,im in enumerate(ims): o.paste(im,((k%c)*W,(k//c)*H))
o.save(sys.argv[1])
