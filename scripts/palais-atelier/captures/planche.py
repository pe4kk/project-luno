import sys
from PIL import Image
d,out,cols,W=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); noms=sys.argv[5:]
L=[Image.open(f'{d}/{n}.png').convert('RGB') for n in noms]; L=[i.resize((W,int(i.height*W/i.width)),Image.LANCZOS) for i in L]
r=[L[i:i+cols] for i in range(0,len(L),cols)]; H=[max(i.height for i in q) for q in r]; o=Image.new('RGB',(cols*W,sum(H))); y=0
for q,h in zip(r,H):
    for k,i in enumerate(q): o.paste(i,(k*W,y))
    y+=h
o.save(out,quality=92); print(o.size)
