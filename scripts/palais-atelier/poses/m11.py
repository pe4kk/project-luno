from po import *
import json
q=Q['biblio_gone']; print('taille',q['l'],q['h'])
G='biblio_gone'; k=2576/q['l']
print(k)
for y in (.36,.40,.43,.46):
    c=[pl(G,uv,'y',y,k) for uv in ((1480,1480),(1850,1470),(2115,1835),(1590,1865))]
    print(y,*c,'larg av',np.linalg.norm(c[2]-c[3]),'prof',np.linalg.norm(c[2]-c[1]))
print('carton haut (mur x=.01)',[pl(G,uv,'x',.01,k) for uv in ((2085,1225),(2430,1225),(2365,1740),(1510,1375))])
P='pc_caisse'; k=2576/Q[P]['l']; print('pc',k,Q[P]['c'])
print('carton',[pl(P,uv,'x',.01,k) for uv in ((0,898),(420,787),(500,1155))])
print('PC haut: coin av G',[pl(P,(1130,778),'y',y,k) for y in (.40,.434,.46)],'av D',[pl(P,(1290,900),'y',y,k) for y in (.40,.434,.46)])
print('PC bas av G',pl(P,(1107,1110),'y',.01,k))
for n,uv in dict(trav_G=(1375,1205),trav_D=(1600,1498),trav_arr=(1880,1310)).items(): print(n,pl(P,uv,'y',0,k))
print('caisse coin av D bas',pl(P,(890,1545),'y',0,k),'haut',[pl(P,(890,1370),'y',y,k) for y in (.2,.25,.3)],'coin arr D haut',[pl(P,(855,1305),'y',y,k) for y in (.2,.25,.3)])
print('caisse arr haut',[pl(P,(545,1150),'y',y,k) for y in (.2,.25,.3)], 'av G',[pl(P,(100,1330),'y',y,k) for y in (.2,.25,.3)])
print('sac bas G',pl(P,(990,1700),'y',0,k),'bas D',pl(P,(1380,1690),'y',0,k),'haut dos',[pl(P,(1190,1140),'y',y,k) for y in (.4,.45,.5)],'epaule G',[pl(P,(950,1360),'y',y,k) for y in (.2,.3,.35)],'epaule D',[pl(P,(1410,1290),'y',y,k) for y in (.2,.3,.35)])
f=3.02
print('casque base',pl(P,(740*f,265*f),'y',.78,k),'manette',pl(P,(578*f,190*f),'y',.78,k),'airpods',pl(P,(825*f,345*f),'y',.78,k),'trousse a',pl(P,(630*f,220*f),'y',.78,k),'b',pl(P,(712*f,170*f),'y',.78,k))
print('jaune',[pl(P,(u*f,v*f),'y',.79,k) for u,v in ((625,140),(635,82),(745,120),(735,180))],'bleu',[pl(P,(u*f,v*f),'y',.785,k) for u,v in ((580,130),(645,85),(765,130))])
print('clavier',[pl(P,(u*f,v*f),'y',.80,k) for u,v in ((793,265),(850,210))])
D='depuis_porte'; k=2576/Q[D]['l']; xf=2.073-.0
print('penderie, plan x=',xf)
for n,uv in dict(etag_G=(1745,1055),etag_D=(2073,1193),t1h_G=(1745,1072),t1h_D=(2065,1212),t1b_G=(1728,1170),t1b_D=(2048,1335),t2h_G=(1728,1187),t2h_D=(2047,1355),t2b_G=(1713,1283),t3h_G=(1713,1300),t3b_G=(1700,1395),t4h_G=(1700,1410),t4b_G=(1688,1505),boite_bG=(1758,1040),boite_bD=(1833,1072),boite_hD=(1840,1000),boite_hG=(1772,975)).items(): print(n,pl(D,uv,'x',xf,k))
