from po import *
P='pc_caisse'; f=3.02
print('sac 3D haut',[pl(P,(403*f,447*f),'y',y,1) for y in (.35,.4,.43)],'base',pl(P,(335*f,582*f),'y',0,1),pl(P,(463*f,570*f),'y',0,1))
V='vers_porte'; k=2576/Q[V]['l']; g=3.02
print('cherub',[pl(V,(u*g,v*g),'x',x,k) for x in (.17,.21) for u,v in ((672,530),(735,575))])
print('petites G/D bas',[pl(V,(u*g,v*g),'x',.1,k) for u,v in ((648,480),(716,528))])
print('oreiller',)
D='depuis_porte'; k=2576/Q[D]['l']
print('pull haut',[pl(D,(u*f,v*f),'x',x,k) for x in (2.12,2.2) for u,v in ((655,130),(600,250),(690,170),(620,335))])
print('tringle',[pl(D,(u*f,v*f),'x',x,k) for x in (2.12,2.2) for u,v in ((690,112),)])
print('tablette haut',[pl(D,(u*f,v*f),'x',2.08,k) for u,v in ((610,108),(735,82))])
