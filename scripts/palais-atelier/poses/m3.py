from outils_pose import *
np.set_printoptions(precision=3,suppress=True)
for u,v in ((2480,500),(2520,520),(2455,500),(2540,541),(2500,488)): print('PC',(u,v),plan('pc_caisse',(u,v),'y',.76),plan('pc_caisse',(u,v),'y',.70),plan('pc_caisse',(u,v),'z',-.1))
for u,v in ((700,905),(690,868),(773,212),(773,330),(712,200),(712,232),(712,460),(710,716),(708,757),(708,840)): print('DP',(u,v),plan('depuis_porte',(u,v),'z',V['fz']))
for u,v in ((498,300),(490,700),(484,880)): print('vitre gauche visible',plan('depuis_porte',(u,v),'z',V['fz']),plan('depuis_porte',(u,v),'z',.1))
