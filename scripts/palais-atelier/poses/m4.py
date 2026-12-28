from outils_pose import *
np.set_printoptions(precision=3,suppress=True)
H=V['Hp']
print('ligne plafond DP',plan('depuis_porte',(600,14),'y',H),plan('depuis_porte',(780,43),'y',H)); print('   DL',plan('depuis_lit',(1700,375),'y',H),plan('depuis_lit',(1880,322),'y',H))
print('haut du mur DP',plan('depuis_porte',(600,32),'y',H),plan('depuis_porte',(780,60),'y',H)); print('   DL',plan('depuis_lit',(1740,378),'y',H),plan('depuis_lit',(1880,336),'y',H))
# tringle : même droite x, y, z inconnus : point sur la tringle vu des deux photos a x = .55
import itertools
def rod(z): 
    a=plan('depuis_porte',(640,71),'z',z); b=plan('depuis_lit',(1800,384),'z',z); return a,b
for z in (0,.03,.06,.09,.12,.15): print('tringle z',z,*rod(z))
print('largeur tringle px 5 ->',5*4.1/V['L']/1936*V['L'])
print('gr. rideau bord G haut',plan('depuis_porte',(790,75),'z',.09),plan('depuis_lit',(1892,340),'z',.09)); print('  milieu',plan('depuis_porte',(757,680),'z',.09)); print('  bas',plan('depuis_porte',(727,1180),'z',.05))
print('petit rideau bord D',plan('depuis_porte',(502,75),'z',.09),plan('depuis_lit',(1705,410),'z',.09),plan('depuis_porte',(483,890),'z',.09))
print('tete rideaux : ',plan('depuis_porte',(795,64),'z',.09),plan('depuis_porte',(900,86),'z',.09),plan('depuis_lit',(1675,390),'z',.09))
# bord droit du grand rideau (miroirs)
D=1659/1932
for z in (.06,.1): print('gr rideau bord D (MI)',plan('miroirs',(265/D,320/D),'z',z),plan('miroirs',(330/D,1100/D),'z',z))
print('bord D rideau DL',plan('depuis_lit',(2035/.8587,140/.8587),'z',.09))
print('jour entre pans DP',plan('depuis_porte',(950/.8587,700/.8587),'z',.09))
