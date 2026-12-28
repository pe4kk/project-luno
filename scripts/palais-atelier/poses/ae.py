import json,numpy as np
from scipy.optimize import least_squares
import ajuste4 as A
S=json.load(open('solution3.json')); v=S['geo']; v['bx1']=2.25; f=S['f']; v.update(zi0=v['az0']+.02,fw=.71)
d=A.P['armoire_etageres']; c0=np.array(S['cams']['armoire_etageres'])
def go(excl,nom):
    dd=dict(d,pts=[q for q in d['pts'] if q[0] not in excl])
    def r(p):
        w=dict(v,bx1=p[6],xs=p[7],ys1=p[8],ys4=p[9]); return np.r_[np.clip(A.erreurs(p[:6],p[10]*1000,dd,A.geo(w),w).ravel()/4,-200,200),(p[7]-2.12)/.04,(p[10]-1.936)/.01]
    best=None
    for dx in(-.3,0,.3):
      for dz in(-.3,0,.3):
        s=least_squares(r,np.r_[c0+[dx,0,dz,0,0,0],2.25,2.12,1.85,.92,f/1000],loss='soft_l1',f_scale=2)
        if best is None or s.cost<best.cost: best=s
    p=best.x; w=dict(v,bx1=p[6],xs=p[7],ys1=p[8],ys4=p[9]); e=A.erreurs(p[:6],p[10]*1000,d,A.geo(w),w)
    print('##',nom,'coût',round(best.cost,1),'C',np.round(p[:3],2),'bx1 xs ys1 ys4 f',np.round(p[6:],3)); print('  ',' '.join(f"{q[0]}({a[0]:+.0f},{a[1]:+.0f})" for q,a in zip(d['pts'],e)))
go((),'tout'); go(('/plinL','/plinLH'),'sans plinthe'); go(('/Abas',),'sans bas de porte'); go(('burD',),'sans bureau'); go(('/arAvF',),'sans montant'); go(('s1G','s1D','s4G','s4D'),'sans étagères'); go(('A:aPB','A:eHaut','A:eBas','A:cube'),'sans reflets')
