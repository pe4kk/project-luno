"""Ajustement simultané des photos et de la pièce (échelle : vantail 2,04 m, écran 60,5 cm)."""
import numpy as np, sys
from scipy.optimize import least_squares
from pose import R
from multi import base
W,H=2576,1932
# géométrie : nom -> (valeur de départ = modèle 3D actuel, sigma du rappel en m)
G = dict(
 L=(2.65,1), D=(3.45,1), Hp=(2.60,1), res=(0.025,0.01), xr=(1.09,.5),
 px0=(0.06,.3), px1=(0.89,.3), ph=(2.04,0.004),
 af=(3.13,1), an=(2.60,1), ab=(1.25,1), ah=(1.972,1), ax=(0.015,0.003),   # affiche : loin (vers la porte), près
 P=(0.30,.1), eb0=(0.30,.3), eb1=(0.598,.3), ezs=(2.37,1), et1=(0.918,.3), et0=(0.90,.3), ez1=(2.46,1), ez0=(1.30,1), cz1=(1.94,1),
 bx=(1.69,.5), bh=(0.56,.3), bz=(1.56,1), th=(0.72,.3), tz=(3.405,1), tv1=(0.43,.3), tv2=(0.31,.3), tvx=(0.035,.02),
 by0=(0.30,.5), bur_y=(0.752,.3), bur_e=(0.045,.03), bur_z=(0.68,.5),
 ax0=(1.99,.5), az1=(1.50,1),
 fx1=(0.95,.5), fh=(2.32,.5), fb=(0.8,.5), fz=(-0.1,.15), fcx=(0.045,.05), fch=(0.05,.05),
 sx=(0.95,1), sy=(1.0,1), sz=(0.3,.5), syaw=(0.0,.3), sl=(0.605,0.003), sh=(0.352,0.01),
 inx=(1.03,.3), iny=(1.16,.3), inl=(0.08,.004),
)
noms=list(G); idx={n:i for i,n in enumerate(noms)}
def geo(g):
    v={n:g[i] for n,i in idx.items()}
    s=lambda **k: None
    Dp=v['D']-v['res']
    c,sn=np.cos(v['syaw']),np.sin(v['syaw'])
    ec=lambda u,w:(v['sx']+u*v['sl']/2*c, v['sy']+w*v['sh']/2, v['sz']-u*v['sl']/2*sn)
    return {
     'vHG':(v['px1'],v['ph'],Dp),'vHD':(v['px0'],v['ph'],Dp),'vBG':(v['px1'],0,Dp),'vBD':(v['px0'],0,Dp),
     'coinSolBib':(0.012,0,Dp),'coinPlafLit':(v['L'],v['Hp'],v['D']),'coinPlafBib':(0,v['Hp'],Dp),'resPlaf':(v['xr'],v['Hp'],Dp),
     'aLH':(v['ax'],v['ah'],v['af']),'aLB':(v['ax'],v['ab'],v['af']),'aPH':(v['ax'],v['ah'],v['an']),'aPB':(v['ax'],v['ab'],v['an']),
     'eBas':(v['P'],v['eb0'],v['ezs']),'eHaut':(v['P'],v['eb1'],v['ezs']),'eHautMur':(0,v['eb1'],v['ezs']),'eBasMur':(0,v['eb0'],v['ezs']),
     'tPorte':(v['P'],v['et1'],v['ez1']),'tPorteB':(v['P'],v['et0'],v['ez1']),'tPorteMur':(0,v['et1'],v['ez1']),'tPorteMurB':(0,v['et0'],v['ez1']),'tFen':(v['P'],v['et1'],v['ez0']),
     'cube':(v['P'],0,v['cz1']),
     'pied':(v['bx'],v['bh'],v['bz']),'tete':(v['bx'],v['th'],v['tz']),'vis1':(v['bx']+v['tvx'],v['tv1'],v['bz']),'vis2':(v['bx']+v['tvx'],v['tv2'],v['bz']),
     'bur':(v['by0'],v['bur_y'],v['bur_z']),'burB':(v['by0'],v['bur_y']-v['bur_e'],v['bur_z']),
     'armPiedSol':(v['ax0'],0,v['bz']),'armPiedHaut':(v['ax0'],v['bh'],v['bz']),
     'fHD':(v['fx1'],v['fh'],v['fz']),'fBD':(v['fx1'],v['fb'],v['fz']),
     'sHG':ec(-1,1),'sHD':ec(1,1),'sBG':ec(-1,-1),'sBD':ec(1,-1),
     'int':(v['inx'],v['iny'],Dp),'intHG':(v['inx']+v['inl']/2,v['iny']+v['inl']/2,Dp),'intBG':(v['inx']+v['inl']/2,v['iny']-v['inl']/2,Dp),
     # droites verticales (u seulement) : bord avant du montant de l'armoire côté porte
     }
PH={
 'vers_porte':dict(C=(1.4,1.55,0.4),t=(0.9,1.0,3.4),pts=[
  ('vHG',(1022,178)),('vHD',(1394,190)),('vBG',(1077,1242)),('vBD',(1398,1188)),('coinSolBib',(1409,1187)),
  ('aLH',(1695,104),.5),('aLB',(1685,592),.5),('aPH',(1938,12)),('aPB',(1911,619)),
  ('eBas',(1808,1420)),('eHaut',(1822,1181)),('tete',(685,906),.5),('pied',(950,1585)),('vis1',(941,1677)),
  ('intHG',(954,698)),('intBG',(956,744))]),
 'vers_lit':dict(C=(1.0,1.5,0.6),t=(1.5,0.9,3.4),ro=0.12,pts=[
  ('vHG',(1818,610)),('vHD',(2233,665)),('vBG',(1610,1640)),('coinPlafLit',(1100,324)),('coinPlafBib',(2308,421)),('resPlaf',(1745,372)),
  ('aPH',(2388,388)),('aPB',(2257,1063)),('pied',(708,1460)),('vis1',(691,1541)),('vis2',(673,1627)),('tete',(1360,1170),.5),('int',(1645,1074))]),
 'depuis_porte':dict(C=(1.2,1.6,3.2),t=(1.2,1.1,0.2),pts=[
  ('bur',(505,980)),('burB',(506,1004)),('tFen',(497,1032)),('tPorte',(500,1456)),('tPorteB',(500,1482)),('tPorteMur',(90,1503)),
  ('eHaut',(513,1850)),('fHD',(728,206)),('fBD',(716,834)),('pied',(1657,1510),.5),
  ('sHG',(727,719)),('sHD',(1030,729)),('sBG',(727,896)),('sBD',(1029,899))]),
 'depuis_lit':dict(C=(2.1,1.1,3.2),t=(0.7,0.9,0.8),pts=[
  ('aLH',(26,271),.5),('aPH',(463,338),.7),('aPB',(526,908)),('aLB',(64,922),.7),
  ('tPorteMur',(672,1183)),('tPorteMurB',(672,1200)),('tPorte',(781,1172)),('tFen',(1312,1078)),
  ('eHautMur',(702,1407),.7),('eHaut',(818,1424),.7),('eBas',(845,1685)),('eBasMur',(732,1655)),('cube',(1055,1829),.7),
  ('bur',(1625,1113)),('burB',(1625,1131)),('fHD',(1893,460)),
  ('sHG',(1884,893)),('sHD',(2174,856),.7),('sBG',(1896,1049)),('sBD',(2190,1028),.5)]),
}
def camera(p):
    return p[:3], R.from_rotvec(p[3:6]).as_matrix()
def resoudre(photos, f0=0.72, partage=True, roulis=(-0.15,0,0.15), libre_f=False, verbeux=True, G=G, sig=4.0):
    ph=[(n,PH[n]) for n in photos]; ng=len(noms)
    g0=np.array([G[n][0] for n in noms]); sg=np.array([G[n][1] for n in noms])
    def proj(cam,f,X):
        C,M=camera(cam); Y=(X-C)@M.T; z=np.maximum(Y[:,2],0.05)
        return np.c_[W/2+f*W*Y[:,0]/z, H/2+f*W*Y[:,1]/z], Y[:,2]
    def res(p):
        g=p[:ng]; fs=p[ng:ng+len(ph)]; P=geo(g); out=[(g-g0)/sg]
        for k,(n,d) in enumerate(ph):
            X=np.array([P[q[0]] for q in d['pts']]); U=np.array([q[1] for q in d['pts']],float); w=np.array([q[2] if len(q)>2 else 1 for q in d['pts']])
            u,z=proj(p[ng+len(ph)+6*k:ng+len(ph)+6*k+6],fs[k],X); e=(u-U)*w[:,None]/sig
            e[z<0.1]=200
            out.append(np.clip(e,-300,300).ravel())
        out.append((fs-fs.mean())/ (0.5 if libre_f else 0.004)); out.append([(fs.mean()-0.72)/0.3])
        return np.concatenate(out)
    # départ : pose de chaque photo avec la géométrie actuelle, plusieurs roulis
    cams=[]
    for n,d in ph:
        best=None; P=geo(g0); X=np.array([P[q[0]] for q in d['pts']]); U=np.array([q[1] for q in d['pts']],float)
        for ro in roulis:
            c0=np.r_[d['C'],base(np.array(d['C'],float),d['t'],ro)]
            def r1(c):
                u,z=proj(c,f0,X); e=u-U; e[z<0.1]=2000; return np.clip(e,-3000,3000).ravel()
            s=least_squares(r1,c0,loss='soft_l1',f_scale=30,max_nfev=500)
            if best is None or s.cost<best.cost: best=s
        cams.append(best.x)
    p0=np.r_[g0,np.full(len(ph),f0),np.concatenate(cams)]
    s=least_squares(res,p0,loss='soft_l1',f_scale=20,max_nfev=2000,x_scale='jac'); s=least_squares(res,s.x,loss='soft_l1',f_scale=2,max_nfev=4000,x_scale='jac')
    p=s.x; g=p[:ng]; fs=p[ng:ng+len(ph)]
    # incertitudes
    J=s.jac; cov=np.linalg.pinv(J.T@J); sd=np.sqrt(np.diag(cov))[:ng]
    if verbeux:
        print('coût',round(s.cost,1))
        vus={q[0] for _,d in ph for q in d['pts']}
        for n in noms: 
            i=idx[n]; print(f'  {n:6s} {G[n][0]:6.3f} -> {g[i]:6.3f} ± {sd[i]:.3f}   {100*(g[i]-G[n][0]):+6.1f} cm')
        P=geo(g)
        for k,(n,d) in enumerate(ph):
            c=p[ng+len(ph)+6*k:ng+len(ph)+6*k+6]; print(f'== {n} C={np.round(c[:3],2)} f={fs[k]*W:.0f}px = {fs[k]*W/np.hypot(W,H)*43.27:.1f} mm éq.')
            u,_=proj(c,fs[k],np.array([P[q[0]] for q in d['pts']]))
            print('   '+' '.join(f"{q[0]}({a[0]-q[1][0]:+.0f},{a[1]-q[1][1]:+.0f})" for q,a in zip(d['pts'],u)))
    return s,p,sd
if __name__=='__main__':
    resoudre(['vers_porte','vers_lit','depuis_porte','depuis_lit'])
