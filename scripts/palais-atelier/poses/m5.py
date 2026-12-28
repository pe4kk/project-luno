from outils_pose import *
np.set_printoptions(precision=3,suppress=True)
D=1659/1932
def o(u,v): return (u/D,v/D)
E=2212/2576
def w(u,v): return (u/E,v/E)
for nom,uv in [('tréteau D pied 1 (MI)',(100,1755)),('tréteau D pied 2',(198,1860)),('corbeille bas',(310,1870)),('butée miroir porte A bas G',(362,1880))]: print(nom,plan('miroirs',o(*uv),'y',0))
for nom,uv in [('DP tréteau D pied avant G',(1062,1080)),('DP pied avant D',(1125,1140)),('DP haut tréteau D (sous plateau)',(1130,852)),('DP haut D (1210,852)',(1210,852))]:
    print(nom,plan('depuis_porte',w(*uv),'y',0 if 'pied' in nom else .74))
print('AE haut tréteau',plan('armoire_etageres',o(60,1790),'y',.70))
print('lampe DP : haut/bas/G',*(plan('depuis_porte',w(*q),'z',.50) for q in ((1240,735),(1240,825),(1210,780))))
print('lampe MI ',*(plan('miroirs',o(*q),'y',.78) for q in ((330,1330),)))
print('lampe AE G/D/bas/haut',*(plan('armoire_etageres',o(*q),'z',.55) for q in ((0,1450),(190,1450),(100,1580),(60,1345))))
# bureau : bord droit vu dans AE, coin en y=.76
print('coin D bureau AE',plan('armoire_etageres',(296,1762),'y',.76),plan('armoire_etageres',(296,1762),'z',.70))
print('bord avant bureau au ras porte A (MI)',plan('miroirs',o(345,1370),'y',.74),plan('miroirs',o(0,1410),'y',.76),plan('miroirs',o(0,1455),'y',.74))
print('bord avant (DP) gauche/droite',plan('depuis_porte',w(440,852),'y',.76),plan('depuis_porte',w(1000,850),'y',.76),plan('depuis_porte',w(1240,848),'y',.76))
print('tapis MI (reflet A)',plan('miroirs',o(425,1312),'y',.78,'A'),plan('miroirs',o(650,1250),'y',.78,'A'))
print('carnet MI',plan('miroirs',o(80,1340),'y',.785),plan('miroirs',o(160,1357),'y',.785),plan('miroirs',o(200,1330),'y',.785))
print('prise multiprise MI reflet',plan('miroirs',o(480,1690),'y',.02,'A'),plan('miroirs',o(580,1640),'y',.02,'A'))
print('chaise pieds MI reflet B',plan('miroirs',o(832,1770),'y',0,'B'),plan('miroirs',o(990,1690),'y',0,'B'))
print('sac MI reflet B',plan('miroirs',o(1010,1590),'y',0,'B'),plan('miroirs',o(1165,1630),'y',0,'B'),'caisse',plan('miroirs',o(1183,1598),'y',0,'B'),plan('miroirs',o(1278,1628),'y',0,'B'))
print('PC MI reflet',plan('miroirs',o(1000,1510),'y',0,'B'))
