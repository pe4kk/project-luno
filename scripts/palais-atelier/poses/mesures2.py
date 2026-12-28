from outils_pose import *
np.set_printoptions(precision=3,suppress=True)
D=2212/2576
def o(u,v): return (u/D,v/D)
def om(u,v): return (u/(1659/1932),v/(1659/1932))
def P_(nom,*a): print(f'{nom:42s}',*a)
S0=('y',0.0)
print('--- sol (y=0)')
for nom,ph,uv in [
 ('chevet avant gauche bas (VP)','vers_porte',o(757,1138)),('chevet avant droit bas (VP)','vers_porte',o(907,1113)),
 ('chevet avant gauche bas (VL)','vers_lit',(1396,1622)),('chevet avant droit bas (VL)','vers_lit',(1520,1652)),('chevet arrière droit bas (VL)','vers_lit',(1552,1622)),
 ('gourde pied (VL)','vers_lit',(1320,1595)),('feuille coin avant (VL)','vers_lit',(1602,1688)),
 ('chaise pied AvG (DP)','depuis_porte',o(740,1200)),('chaise pied ArG','depuis_porte',o(779,1297)),('chaise pied ArD','depuis_porte',o(986,1271)),('chaise pied AvD','depuis_porte',o(922,1183)),
 ('tréteau G pied avant (DP)','depuis_porte',(682,1402)),('tréteau D pied avant (DP)','depuis_porte',(1308,1329)),('tréteau D pied arrière (DP)','depuis_porte',(1238,1262)),
 ('tréteau pied avant (PC)','pc_caisse',(1608,1500)),('tréteau pied arrière G (PC)','pc_caisse',(1368,1206)),('tréteau pied ar (PC)','pc_caisse',(1925,1325)),
 ('corbeille bas milieu (DP)','depuis_porte',o(1196,1165)),('multiprise gauche (DP)','depuis_porte',o(885,1140)),('multiprise droite (DP)','depuis_porte',o(1012,1140)),
 ('PC coin avant bas G (PC)','pc_caisse',(1105,1120)),('sac bas G (PC)','pc_caisse',o(850,1475)),('sac bas D (PC)','pc_caisse',o(1190,1445)),('sac haut','pc_caisse',o(1010,980)),
 ('caisse coin avant droit bas (PC)','pc_caisse',o(765,1320)),('BD coin avant (VP)','vers_porte',o(1665,1500)),('BD coin gauche (VP)','vers_porte',o(1540,1405)),
 ('haltère proche (VP)','vers_porte',o(1420,1180)),('haltère loin (VP)','vers_porte',o(1340,1150)),('élastiques avant (VP)','vers_porte',o(1470,1340)),('pochette coin (VP)','vers_porte',o(1597,1375)),
 ('butée (VP)','vers_porte',(1440,1215)),
 ]: P_(nom,plan(ph,uv,'y',0.0))
print('--- dessus chevet etc.')
P_('chevet haut avant G',tri(('vers_porte',o(752,925)),('vers_lit',(1418,1395))))
P_('chevet haut avant D',tri(('vers_porte',o(903,937)),('vers_lit',(1596,1415))))
print('--- bureau (y=0,78)')
y=V['bur_y']
for nom,ph,uv in [('écran socle ? ','depuis_porte',o(755,780)),('clavier AvG (DP)','depuis_porte',(778,942)),('clavier AvD (DP)','depuis_porte',(952,944)),('clavier ArG (DP)','depuis_porte',(778,916)),('clavier ArD','depuis_porte',(938,914)),
 ('clavier AvG (PC)','pc_caisse',(2398,840)),
 ('tapis ArG','depuis_porte',o(842,790)),('tapis AvG','depuis_porte',o(884,831)),('tapis AvD','depuis_porte',o(1094,828)),('tapis ArD','depuis_porte',o(1036,790)),('souris','depuis_porte',o(985,820)),
 ('AirPods (DP)','depuis_porte',o(737,828)),('AirPods (PC)','pc_caisse',o(2140,900)),('manette (DP)','depuis_porte',o(480,835)),('manette (PC)','pc_caisse',o(1455,500)),('trousse (PC)','pc_caisse',o(1715,580)),('casque (PC)','pc_caisse',o(1910,715)),
 ('casque (DP)','depuis_porte',o(625,826)),('trousse (DP)','depuis_porte',o(545,829)),('lampe bas (MI)','miroirs',om(330,1335)),('cahiers coin av (PC)','pc_caisse',o(1905,480)),
 ('bureau bord avant à la porte A (MI)','miroirs',om(335,1365))]: P_(nom,plan(ph,uv,'y',y))
print('--- étagère dessus (y=0,954)')
y=V['et1']
for nom,ph,uv in [('pot bas G (DP)','depuis_porte',o(250,925)),('soucoupe avant (DP)','depuis_porte',o(320,930)),('clou base','depuis_porte',o(278,1070)),('pièce','depuis_porte',o(282,1220)),('dés','depuis_porte',o(280,1185)),
 ('boîtes coin avant porte','depuis_porte',o(195,1280)),('boîtes coin mur porte','depuis_porte',o(75,1287)),('boîtes coin avant fenêtre (VP)','vers_porte',o(1995,890)),('boîtes coin av porte (VP)','vers_porte',o(1668,790)),
 ('livres pot','depuis_porte',o(397,985))]: P_(nom,plan(ph,uv,'y',y))
print('--- mur bibliothèque')
P_('PC tour haut coin',tri(('pc_caisse',(1132,777)),('depuis_lit',o(1295,1105))))
P_('carton haut D (PC, x=0,02)',plan('pc_caisse',o(360,677),'x',.02))
P_('carton (DL)',plan('depuis_lit',o(1155,1097),'x',.02))
print('--- suspension')
C=tri(('depuis_porte',(1480,286)),('vers_lit',(1030,200)),('depuis_lit',(1600,322)))[0]
for ph,g,d in (('depuis_porte',(1266,60),(1700,60)),('depuis_lit',o(1205,105),o(1517,95))):
    Cc,Mc=cam(ph); ug=rayon(ph,g)[1]; ud=rayon(ph,d)[1]; ang=np.arccos(ug@ud)/2; m=(ug+ud)/2; m/=np.linalg.norm(m); print('  ',ph,'demi-angle',round(np.degrees(ang),2)); 
    # distance horizontale de l'axe
    dx=C-Cc; dist=np.linalg.norm(dx[[0,2]])/np.linalg.norm(m[[0,2]]); print('   rayon',round(dist*np.sin(ang),3),'centre',Cc+m*dist)
print('--- fenêtre')
z=V['fz']
for nom,ph,uv in [('vitre HD','depuis_porte',(694,239)),('vitre BD','depuis_porte',(694,801)),('ouvrant bas D','depuis_porte',(716,834)),('imposte basse haut D','depuis_porte',(696,867)),('ouvrant HD','depuis_porte',(728,206)),('dormant D','depuis_porte',(757,212))]: P_(nom,plan(ph,uv,'z',z))
P_('tringle, anneau (DP/DL)',tri(('depuis_porte',(864,108)),('depuis_lit',(1694,340))))
P_('grand rideau bord G haut (z=.1)',plan('depuis_porte',(795,64),'z',.1),plan('depuis_porte',(727,1180),'z',.1))
P_('petit rideau bord D (z=.1)',plan('depuis_porte',(498,60),'z',.1),plan('depuis_porte',(490,700),'z',.1),'G',plan('depuis_porte',(308,60),'z',.1))
