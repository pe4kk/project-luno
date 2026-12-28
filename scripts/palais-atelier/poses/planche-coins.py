# découpe des zones de coins agrandies, avec règles en pixels de la photo d'origine
import sys
from PIL import Image, ImageDraw
def zoom(photo, zones, sortie, k=3):
    im = Image.open(f'../ph/{photo}.jpg').convert('RGB')
    pos=[]; x=y=hl=0; LW=2000
    for z in zones:
        w,h=(z[2]-z[0])*k,(z[3]-z[1])*k
        if x+w>LW and x: x=0; y+=hl+10; hl=0
        pos.append((x,y)); x+=w+10; hl=max(hl,h)
    o = Image.new('RGB', (LW, y+hl), 'white')
    for i, (x0,y0,x1,y1) in enumerate(zones):
        t = im.crop((x0,y0,x1,y1)).resize(((x1-x0)*k,(y1-y0)*k), Image.LANCZOS); d = ImageDraw.Draw(t)
        for x in range((x0//20+1)*20, x1, 20):
            d.line([((x-x0)*k,0),((x-x0)*k,t.height)], fill=(255,0,0) if x%100==0 else (255,150,150), width=1); d.text(((x-x0)*k+2,1), str(x), fill=(255,0,0))
        for y in range((y0//20+1)*20, y1, 20):
            d.line([(0,(y-y0)*k),(t.width,(y-y0)*k)], fill=(0,120,255) if y%100==0 else (150,190,255), width=1); d.text((1,(y-y0)*k+1), str(y), fill=(0,90,255))
        o.paste(t, pos[i])
    o.save(sortie, quality=88); print(sortie, o.size)
if __name__ == '__main__':
    import json; zoom(sys.argv[1], json.loads(sys.argv[2]), sys.argv[3], int(sys.argv[4]) if len(sys.argv)>4 else 3)
