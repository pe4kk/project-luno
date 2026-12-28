"""Ajustement simultané de 7 photos (points, droites, reflets dans les miroirs) et de la pièce."""
import numpy as np, sys, json
from scipy.optimize import least_squares
from pose import R
from multi import base
import ajuste
G=dict(ajuste.G)
G.update(D=(4.4,1),L=(2.45,.5),Hp=(2.5,.3),px1=(0.77,.3),
 bz=(2.37,1),tz=(4.40,1),af=(3.4,1),an=(2.9,1),ezs=(2.7,1),ez1=(2.72,1),ez0=(1.63,1),cz1=(2.4,1),fz=(-0.05,.5),bur_z=(0.65,.5),sz=(0.2,.5),
 plh=(0.07,.05), bur_zb=(0.05,.3),
 axc=(1.80,.5), az1=(2.35,1), xA=(1.75,.5), dAB=(0.035,.03), hA=(2.30,.3), yb=(0.03,.05), az0=(0.40,1), zm=(1.35,1), zmB=(1.35,1), zAr=(1.4,1), zAr2=(1.4,1),
 bx1=(2.25,.3), xs=(2.12,.06), zi0=(0.40,1), fw=(0.96,.3), ys1=(1.9,1), ys4=(0.9,1),
)
for k in ('ax0','fcx','fch'): G.pop(k,None)
noms=list(G); idx={n:i for i,n in enumerate(noms)}
def geo(v):
    Dp=v['D']-v['res']; c,sn=np.cos(v['syaw']),np.sin(v['syaw'])
    ec=lambda u,w:(v['sx']+u*v['sl']/2*c, v['sy']+w*v['sh']/2, v['sz']-u*v['sl']/2*sn)
    xA,xB=v['xA'],v['xA']+v['dAB']
    return {
     'vHG':(v['px1'],v['ph'],Dp),'vHD':(v['px0'],v['ph'],Dp),'vBG':(v['px1'],0,Dp),'vBD':(v['px0'],0,Dp),
     'coinSolBib':(0.012,0,Dp),'coinPlafLit':(v['L'],v['Hp'],v['D']),'coinPlafBib':(0,v['Hp'],Dp),'resPlaf':(v['xr'],v['Hp'],Dp),
     'aLH':(v['ax'],v['ah'],v['af']),'aLB':(v['ax'],v['ab'],v['af']),'aPH':(v['ax'],v['ah'],v['an']),'aPB':(v['ax'],v['ab'],v['an']),
     'eBas':(v['P'],v['eb0'],v['ezs']),'eHaut':(v['P'],v['eb1'],v['ezs']),'eHautMur':(0,v['eb1'],v['ezs']),'eBasMur':(0,v['eb0'],v['ezs']),
     'tPorte':(v['P'],v['et1'],v['ez1']),'tPorteB':(v['P'],v['et0'],v['ez1']),'tPorteMur':(0,v['et1'],v['ez1']),'tPorteMurB':(0,v['et0'],v['ez1']),'tFen':(v['P'],v['et1'],v['ez0']),
     'cube':(v['P'],0,v['cz1']),
     'pied':(v['bx'],v['bh'],v['bz']),'tete':(v['bx'],v['th'],v['tz']),'vis1':(v['bx']+v['tvx'],v['tv1'],v['bz']),'vis2':(v['bx']+v['tvx'],v['tv2'],v['bz']),
     'bur':(v['by0'],v['bur_y'],v['bur_z']),'burB':(v['by0'],v['bur_y']-v['bur_e'],v['bur_z']),
     'fHD':(v['fx1'],v['fh'],v['fz']),'fBD':(v['fx1'],v['fb'],v['fz']),
     'sHG':ec(-1,1),'sHD':ec(1,1),'sBG':ec(-1,-1),'sBD':ec(1,-1),'logo':ec(0,-0.97),
     'int':(v['inx'],v['iny'],Dp),'intHG':(v['inx']+v['inl']/2,v['iny']+v['inl']/2,Dp),'intBG':(v['inx']+v['inl']/2,v['iny']-v['inl']/2,Dp),
     'AHG':(xA,v['hA'],v['az0']),'ABG':(xA,v['yb'],v['az0']),'AHD':(xA,v['hA'],v['zm']),'ABD':(xA,v['yb'],v['zm']),
     'BHG':(xB,v['hA'],v['zmB']),'BBG':(xB,v['yb'],v['zmB']),'AHDd':(xA,v['hA'],v['zAr']),'AHDp':(xA,v['hA'],v['zAr2']),
     's1G':(v['xs'],v['ys1'],v['zi0']),'s1D':(v['xs'],v['ys1'],v['zi0']+v['fw']),'s4G':(v['xs'],v['ys4'],v['zi0']),'s4D':(v['xs'],v['ys4'],v['zi0']+v['fw']),
     'burD':(v['bx1'],v['bur_y']-v['bur_e']/2,v['bur_z']),
     '/arAvF':((v['axc'],1,v['az0']),(0,1,0)),'/plinL':((v['L']-0.012,0,1),(0,0,1)),'/plinLH':((v['L']-0.010,v['plh'],1),(0,0,1)),
     # droites : (point, direction)
     '/plinB':((0.012,0,1),(0,0,1)),'/plinH':((0.010,v['plh'],1),(0,0,1)),'/plinF':((1,0,0.012),(1,0,0)),
     '/burAv':((1,v['bur_y'],v['bur_z']),(1,0,0)),'/burAr':((1,v['bur_y'],v['bur_zb']),(1,0,0)),'/burG':((v['by0'],v['bur_y'],0.3),(0,0,1)),
     '/arAr':((v['L'],1,v['az1']),(0,1,0)),'/arAv':((v['axc'],1,v['az1']),(0,1,0)),
     '/Abas':((xA,v['yb'],1),(0,0,1)),'/AG':((xA,1,v['az0']),(0,1,0)),'/ADp':((xA,1,v['zAr2']),(0,1,0)),
     '/plafBib':((0,v['Hp'],1),(0,0,1)),'/coinV':((0,1,Dp),(0,1,0)),
    }
P=dict(ajuste.PH)
def ajoute(n,l): P[n]=dict(P[n],pts=P[n]['pts']+l)
ajoute('depuis_porte',[('/arAr',(2497,0)),('/arAr',(2455,300)),('/arAr',(2263,1395)),('/arAv',(2272,2)),('/arAv',(2232,300)),('/arAv',(2112,1010)),('/arAv',(2090,1170)),
  ('/AG',(1461,885)),('/AG',(1443,1090)),('ABG',(1427,1353)),('AHDd',(1806,37)),('/Abas',(1590,1495))])
ajoute('vers_lit',[('/arAv',(527,40)),('/arAv',(505,150)),('/arAv',(303,1270)),('/arAv',(287,1390))])
ajoute('depuis_lit',[('/arAv',(2371,180)),('/arAv',(2391,320))])
P['depuis_porte']['C']=(0.3,1.6,4.0); P['depuis_lit']['C']=(2.2,1.1,4.1); P['depuis_lit']['t']=(0.7,0.9,1.4)
P['pc_caisse']=dict(C=(1.0,1.75,1.7),t=(0.35,0.4,0.6),pts=[('bur',(1543,508)),('/burG',(1640,478)),('/burAv',(2050,887)),('/burAv',(2310,1065)),('/burAr',(2455,500)),('/burAr',(2540,541)),
  ('/plinB',(855,1207)),('/plinB',(1095,1099)),('/plinH',(826,1157)),('/plinH',(1030,1068)),('/plinF',(2005,1115)),('/plinF',(2180,1258)),('/plinF',(1890,1020)),('sBG',(2523,574))])
P['miroirs']=dict(C=(0.7,1.5,2.4),t=(1.75,1.2,1.2),T=(1932,2576),pts=[('AHG',(338,240)),('ABG',(425,2179)),('AHD',(806,13)),('ABD',(797,2536)),('BHG',(828,36)),('BBG',(830,2510)),
  ('/arAr',(1914,0)),('/arAr',(1735,2250)),('/arAv',(1661,30)),('/arAv',(1540,2330),.3),
  ('B:/plafBib',(1054,518)),('B:/plafBib',(1540,436)),('B:bur',(1174,1376)),('A:logo',(703,1371))])
P['armoire_penderie']=dict(C=(0.5,1.5,2.0),t=(1.8,1.2,1.75),T=(1932,2576),pts=[('/arAr',(1557,60)),('/arAr',(1362,2082)),('/arAv',(1440,20)),('/arAv',(1285,1780)),
  ('AHDp',(503,238)),('/ADp',(500,2140)),('/ADp',(496,2460)),('/Abas',(310,2401)),('/Abas',(380,2436)),('/Abas',(440,2466)),('A:logo',(190,1327))])
P['armoire_etageres']=dict(C=(0.4,1.4,0.9),t=(1.8,1.2,1.0),T=(1932,2576),pts=[('s1G',(284,411)),('s1D',(1340,386)),('s4G',(430,1727)),('s4D',(1328,1682)),
  ('A:aPB',(1862,916)),('A:eHaut',(1782,1352)),('A:eBas',(1772,1543)),('A:cube',(1606,1714)),('burD',(296,1762)),('/arAvF',(206,20)),('/arAvF',(300,840)),('/arAvF',(313,950)),('/arAvF',(396,1720)),('/arAvF',(408,1820)),('/plinL',(400,2363)),('/plinL',(460,2360)),('/plinLH',(230,2301)),('/plinLH',(330,2299)),('/Abas',(1360,2040)),('/Abas',(1700,2020)),('/Abas',(1900,2009))])
def camera(p): return p[:3], R.from_rotvec(p[3:6]).as_matrix()
def erreurs(cam,f,d,Q,v):
    """f en pixels ; renvoie (n,2) écarts en pixels."""
    W,H=d.get('T',(2576,1932)); C,M=camera(cam); out=[]
    for q in d['pts']:
        n,(u,w)=q[0],q[1]; mir=None
        if n[1:2]==':': mir={'A':v['xA'],'B':v['xA']+v['dAB']}[n[0]]; n=n[2:]
        if n[0]=='/':
            A,dr=(np.array(a,float) for a in Q[n])
            if mir is not None: A[0]=2*mir-A[0]; dr[0]=-dr[0]
            r=M.T@np.array([(u-W/2)/f,(w-H/2)/f,1]); nn=np.cross(A-C,dr); e=f*(r@nn)/(np.linalg.norm(nn)*1.0+1e-9)
            z=1; ee=(e,0)
            # le rayon doit partir vers l'avant de la droite : contrôlé par les autres points
        else:
            A=np.array(Q[n],float)
            if mir is not None: A[0]=2*mir-A[0]
            Y=M@(A-C); z=Y[2]; ee=(W/2+f*Y[0]/max(z,.05)-u, H/2+f*Y[1]/max(z,.05)-w) if z>0.1 else (800*np.sign(Y[0]+1e-9),800)
        out.append(np.array(ee)*(q[2] if len(q)>2 else 1))
    return np.array(out)
def resoudre(photos,sig=4.0,f0=1935.,G=G,verbeux=True,fixef=None):
    ph=[(n,P[n]) for n in photos]; ng=len(noms); K=len(ph)
    g0=np.array([G[n][0] for n in noms]); sg=np.array([G[n][1] for n in noms])
    vv=lambda g:dict(zip(noms,g))
    def res(p):
        g=p[:ng]; v=vv(g); Q=geo(v); f=p[ng]*1000; o=[(g-g0)/sg,[(f-1935)/4,(v['az1']-v['az0']-1.50)/0.004,(v['L']-v['axc']-0.35)/0.01]]
        for k,(n,d) in enumerate(ph): o.append(np.clip(erreurs(p[ng+1+6*k:ng+7+6*k],f,d,Q,v)/sig,-200,200).ravel())
        return np.concatenate(o)
    cams=[]; v0=vv(g0); Q0=geo(v0)
    for n,d in ph:
        best=None
        for dx in (-.4,0,.4):
          for dz in (-.4,0,.4):
            for ro in (-.15,0,.15):
              C0=np.array(d['C'],float)+[dx,0,dz]
              s=least_squares(lambda c:np.clip(erreurs(c,f0,d,Q0,v0),-1500,1500).ravel(),np.r_[C0,base(C0,d['t'],ro)],loss='soft_l1',f_scale=40,max_nfev=60)
              if best is None or s.cost<best.cost: best=s
        cams.append(best.x); print(' départ',n,np.round(best.x[:3],2),round(best.cost))
    p0=np.r_[g0,f0/1000,np.concatenate(cams)]
    s=least_squares(res,p0,loss='soft_l1',f_scale=20,max_nfev=300,x_scale='jac'); s=least_squares(res,s.x,loss='soft_l1',f_scale=2,max_nfev=600,x_scale='jac')
    p=s.x; J=s.jac; sd=np.sqrt(np.diag(np.linalg.pinv(J.T@J))); v=vv(p[:ng]); Q=geo(v)
    print('coût',round(s.cost,1),'f',round(p[ng]*1000,1),'±',round(sd[ng]*1000,1),'->',round(p[ng]*1000/np.hypot(2576,1932)*43.27,2),'mm éq.')
    for n in noms: print(f'  {n:7s} {G[n][0]:6.3f} -> {v[n]:6.3f} ± {sd[idx[n]]:.3f}')
    for k,(n,d) in enumerate(ph):
        c=p[ng+1+6*k:ng+7+6*k]; e=erreurs(c,p[ng]*1000,d,Q,v); print(f'== {n} C={np.round(c[:3],2)}'); print('   '+' '.join(f"{q[0]}({a[0]:+.0f},{a[1]:+.0f})" for q,a in zip(d['pts'],e)))
    json.dump(dict(geo=v,f=p[ng]*1000,cams={n:list(p[ng+1+6*k:ng+7+6*k]) for k,(n,_) in enumerate(ph)}),open('solution.json','w'),indent=1)
    return p,sd
if __name__=='__main__': resoudre(sys.argv[1:] or list(P))
