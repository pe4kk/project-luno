import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = ["x", "--", "modele=" + os.environ.get("MOD", "chaise"), "apercu=0"]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "construire.py")).read())
import numpy as np
me = ob.data

neg = {}
for p in me.polygons:
    nm = me.materials[p.material_index].name
    m = sum((me.corner_normals[li].vector for li in p.loop_indices), p.normal * 0)
    d = m.dot(p.normal)
    neg.setdefault(nm, [0, 0])
    neg[nm][0 if d >= 0 else 1] += 1
print("accord normales (ok, inverse) :", neg)
