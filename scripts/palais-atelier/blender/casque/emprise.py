import numpy as np, rubans as B
res=B.calculer(verbose=False)
for r,b in zip(res,B.BANDES):
    w=r['w']; out=[]
    for e in (-1,1):
        x=r['X']+e*w/2*r['Lx']; z=r['Z']+e*w/2*r['Lz']
        lx,lz=B.local(x,z)
        out.append([(lx<-0.016).sum(),(lx>0.229).sum(),(np.abs(lz-0.003)>0.190).sum(),((x<0.306)&(z<2.468)).sum(), lz.min().round(3), lz.max().round(3)])
    print(b['nom'], 'arr/avant/bouts/biblio/lzmin/lzmax', out)
