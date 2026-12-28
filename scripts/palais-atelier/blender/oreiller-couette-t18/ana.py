import json,numpy as np
W='/tmp/atelier/t18/agents/lit/g/'
for f in ('couette','oreiller','pull'):
    for m in json.load(open(W+f+'.json')):
        P=np.array(m['pos']).reshape(-1,3); U=np.array(m['uv']).reshape(-1,2)
        print(f,m['mat'],len(P),'min',P.min(0).round(3),'max',P.max(0).round(3),'uv',U.min(0).round(3),U.max(0).round(3))
        if f!='pull':
            for i in range(3):
                for j in range(2): print('  corr',i,j,np.corrcoef(P[:,i],U[:,j])[0,1].round(3),end='')
            print()
            for uu in np.linspace(U[:,0].min(),U[:,0].max(),7)[:-1]:
                k=np.abs(U[:,0]-uu-.05)<.03; print('   u',round(uu+.05,2),P[k].mean(0).round(3))
