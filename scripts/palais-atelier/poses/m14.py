from po import *
G,D,V,P,L='biblio_gone','depuis_porte','vers_porte','pc_caisse','depuis_lit'
print('coin v (xmax zmax)',tri((G,(1585,1862),1),(D,(616,1496),1),(V,(2286,1713),1)))
print(' G+D',tri((G,(1585,1862),1),(D,(616,1496),1)),' D+V',tri((D,(616,1496),1),(V,(2286,1713),1)))
print('coin x (xmax zmin)',tri((G,(2118,1838),1),(D,(594,1416),1)))
c1=tri((G,(1585,1862),1),(D,(616,1496),1),(V,(2286,1713),1))[0]; c2=tri((G,(2118,1838),1),(D,(594,1416),1))[0]
print('largeur',np.linalg.norm(c1-c2))
# bord arriere: points sur biblio (1462,1487)->(1830,1465)
for y in (.4,.43,.46,.5,.55): print(y,pl(G,(1830,1470),'y',y,1),pl(G,(1450,1490),'y',y,1), pl(V,(2540,1605),'y',y,1))
# lit: dessus arriere / avant
L1=lambda u,v:(1200+(u-1660)/(2*.9161),1300+v/(2*.9161))
print('depuis_lit coin droit',L1(2012,145)); 
print(tri((L,L1(2012,140),1),(D,(594,1416),1),(G,(2118,1838),1)))
# bleu
B=lambda u,v:(u/1.1,700+v/1.1)
print('bleu pc_caisse', [pl(P,(x),'y',y,1) for x in (B(190,985),B(20,500)) for y in (.3,.35,.4,.45)])
