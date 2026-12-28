from multi import *
import runpy
z = 3.425
porte = [
 ('vantail haut gauche', (0.89, 2.04, z), (1022,178)), ('vantail haut droit', (0.06, 2.04, z), (1394,190)),
 ('vantail bas gauche', (0.89, 0.004, z-0.02), (1077,1242)), ('vantail bas droit', (0.06, 0.004, z-0.02), (1398,1188)),
 ('chambranle haut gauche', (0.935, 2.105, z-0.04), (987,136)) ]
reste = [
 ('poster loin haut', (0.015, 1.972, 3.13), (1702,101)), ('poster loin bas', (0.015, 1.25, 3.13), (1692,583)),
 ('poster près haut', (0.015, 1.972, 2.60), (1942,12)), ('poster près bas', (0.015, 1.25, 2.60), (1914,619)),
 ('interrupteur haut gauche', (1.05, 1.2, z), (954,698)),
 ('étagère boîtes bout bas', (0.3, 0.3, 2.37), (1808,1420)), ('étagère boîtes bout haut', (0.3, 0.598, 2.37), (1822,1181)),
 ('tête de lit coin', (1.69, 0.72, 3.405), (690,912)), ('pied de lit coin', (1.69, 0.56, 1.56), (950,1597)), ('vis haute', (1.725, 0.43, 1.558), (941,1677)) ]
W,H=2576,1932
Cs=[(1.2,1.5,0.6),(1.8,1.5,0.4),(1.0,1.6,1.0),(1.6,1.6,1.2)]; cib=[(0.8,1.0,3.4),(1.2,0.8,3.4)]
r=multi(porte+reste,W,H,Cs,cib,roulis=(-0.1,0,0.1)); dire('tous',porte+reste,W,H,r)
r=multi(porte,W,H,Cs,cib,roulis=(-0.1,0,0.1),fprior=0.75); dire('porte seule, f 26 mm',porte,W,H,r)
r=multi(porte,W,H,Cs,cib,roulis=(-0.1,0,0.1)); dire('porte seule, f libre',porte,W,H,r)
