from outils_pose import *
np.set_printoptions(precision=3,suppress=True)
print('bout droit du bureau (AE, y bureau) :',plan('armoire_etageres',(285,1733),'y',V['bur_y']), plan('armoire_etageres',(297,1763),'z',V['bur_z']))
print('suspension : bas', tri(('depuis_porte',(1480,286)),('vers_lit',(1030,200)),('depuis_lit',(1600,322))))
D=2212/2576
def o(u,v): return (u/D,v/D)
print('interrupteur centre',plan('vers_porte',o(838,617),'z',V['D']-.02))
print('chevet haut : ',)
