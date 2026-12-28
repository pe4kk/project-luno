from pose import *
z = 3.45 - 0.025
pts = [
 ('vantail haut gauche', (0.89, 2.04, z), (1022,178)),
 ('vantail haut droit', (0.06, 2.04, z), (1394,190)),
 ('vantail bas gauche', (0.89, 0.004, z-0.02), (1077,1242)),
 ('vantail bas droit', (0.06, 0.004, z-0.02), (1398,1188)),
 ('chambranle haut gauche', (0.935, 2.105, z-0.04), (987,136)),
 ('poster loin haut', (0.015, 1.972, 3.13), (1702,101), 0),
 ('poster loin bas', (0.015, 1.25, 3.13), (1692,583), 0),
 ('poster près haut', (0.015, 1.972, 2.60), (1942,12), 0),
 ('poster près bas', (0.015, 1.25, 2.60), (1914,619), 0),
 ('interrupteur haut gauche', (1.05, 1.2, z), (954,698), 0),
 ('étagère boîtes, bout bas', (0.3, 0.3, 2.37), (1808,1420), 0),
 ('étagère boîtes, bout haut', (0.3, 0.598, 2.37), (1822,1181), 0),
 ('tête de lit coin', (1.69, 0.72, 3.405), (690,912), 0),
 ('pied de lit coin', (1.69, 0.56, 1.56), (950,1597), 0),
 ('vis haute', (1.725, 0.43, 1.558), (941,1677), 0),
]
W, H = 2576, 1932
for d in (False,):
    # d'abord tout avec poids faible sur les contrôles, pour lever l'ambiguïté d'un seul plan
    q = [(a[0], a[1], a[2], a[3] if len(a) > 3 and a[3] else 1) for a in pts]
    p = rapport('vers_porte, tous les points', q, W, H, (1.5, 1.5, 0.8), (0.8, 1.0, 3.4), distorsion=d)
np.save('vers_porte.npy', p)
