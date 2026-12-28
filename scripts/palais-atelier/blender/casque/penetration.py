import math, numpy as np, sys; sys.path.insert(0,'.')
import rubans as B
res=B.calculer(verbose=False)
ch=B.Champ(0.20,0.56,2.33,2.83,K=6)
def peindre(r,bi):
    m=r['m']
    for i in range(m):
        c,s=math.cos(r['th'][i]),math.sin(r['th'][i])
        for f in (0.0,0.5):
            j=(i+1)%m
            xx=r['X'][i]+f*(r['X'][j]-r['X'][i]); zz=r['Z'][i]+f*(r['Z'][j]-r['Z'][i])
            lq=np.linspace(-r['w']/2*0.85,r['w']/2*0.85,max(5,int(r['w']*c/0.0008)))
            hh=r['Y'][i]+lq*s+B.EP/2*c
            ch.poser(xx+lq*c*r['Lx'][i], zz+lq*c*r['Lz'][i], hh, i, bi)
for bi,r in enumerate(res): peindre(r,bi)
for bi,(r,b) in enumerate(zip(res,B.BANDES)):
    m=r['m']; ll=np.linspace(-r['w']/2*0.85,r['w']/2*0.85,7); excl=int(max(0.045,2.6*r['w'])/B.DS)
    pen=[]
    for i in range(m):
        c,s=math.cos(r['th'][i]),math.sin(r['th'][i])
        px=r['X'][i]+ll*c*r['Lx'][i]; pz=r['Z'][i]+ll*c*r['Lz'][i]
        sup=ch.appui(px,pz,i,bi,m,excl)
        bas=r['Y'][i]+ll*s-B.EP/2*c
        # ne compter que ce qui est dessous (un appui qui dépasse le dessus de la bande = ce qui est posé dessus)
        haut=r['Y'][i]+ll*s+B.EP/2*c
        d=np.where(sup<haut-0.001, sup-bas, 0)
        pen.append(d.max())
    pen=np.array(pen)
    print(b['nom'], 'pénétration max mm', round(pen.max()*1000,2), 'p99', round(np.percentile(pen,99)*1000,2), 'n>1mm', int((pen>0.001).sum()))
    idx=np.where(pen>0.001)[0]
    if len(idx):
        groups=np.split(idx, np.where(np.diff(idx)>3)[0]+1)
        for g in groups:
            i=g[len(g)//2]
            print('   zone', g[0], '-', g[-1], 'de', m, 'x z', r['X'][i].round(3), r['Z'][i].round(3), 'y', round(r['Y'][i]*1000,1), 'th', round(math.degrees(r['th'][i]),1), 'pen', round(pen[g].max()*1000,2))
