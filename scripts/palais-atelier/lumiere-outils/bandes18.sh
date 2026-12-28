cd /tmp/atelier/gi
python3 - <<'P'
import json
B=[-90,-10,5,25,90]
for i in range(4): json.dump([[B[j],B[j+1],[1,1,1] if i==j else [0,0,0]] for j in range(4)],open(f'bd{i}.json','w'))
P
for i in 0 1 2 3; do python3 miroir.py murs .05 bd$i.json bm$i.npz 2 | tail -1; done
for i in 0 1 2 3; do python3 cuire18.py bd$i.npz .05 400 bd$i.json 3 bm$i.npz 2>/dev/null | grep "^cuit"; done
python3 - <<'P'
import numpy as np
r={f'b{i}':np.load(f'bd{i}.npz')['E'] for i in range(4)}; np.savez('bandes18.npz',bornes=np.array([-90,-10,5,25,90]),res=.05,**r); print('bandes18 pretes')
P
