"""Le fil reste-t-il sous le papier ? Rayon du centre vers chaque sommet du tube : le papier doit être plus loin."""
import sys; sys.path.insert(1,"/tmp/atelier/agents/blender9/scripts")
import numpy as np, suspension16 as s
o = s.construire()
Vp, Fp = o["papier"][0], o["papier"][1]
T = np.array([f[:3] for f in Fp] + [[f[0], f[2], f[3]] for f in Fp if len(f) == 4])
A, B, C = Vp[T[:, 0]], Vp[T[:, 1]], Vp[T[:, 2]]
ok = np.linalg.norm(np.cross(B - A, C - A), axis=1) > 1e-12
A, B, C = A[ok], B[ok], C[ok]
Vf = o["fil"][0]
# seulement l'hélice (pas les anneaux : le papier y est replié dessus)
O = s.CENTRE
pire = 1
n_dehors = 0
e1, e2 = B - A, C - A
nh = len(Vf) - 2 * 44 * 5 - 41 * 4
outs = []
for i in range(0, len(Vf), 1):
    p = Vf[i]
    d = p - O
    dist = np.linalg.norm(d)
    d = d / dist
    h = np.cross(d, e2)
    a = np.einsum('ij,ij->i', e1, h)
    m = np.abs(a) > 1e-14
    f = 1 / a[m]
    sv = O - A[m]
    uu = f * np.einsum('ij,ij->i', sv, h[m])
    q = np.cross(sv, e1[m])
    vv = f * (q @ d)
    t = f * np.einsum('ij,ij->i', e2[m], q)
    hit = (uu >= 0) & (vv >= 0) & (uu + vv <= 1) & (t > 0)
    if not hit.any():
        continue
    tp = t[hit].min()
    marge = tp - dist
    if marge < pire:
        pire = marge
    if marge < 0:
        n_dehors += 1
        outs.append((i, round(marge * 1000, 2), (p - O).round(3).tolist()))
print("sommets du fil", len(Vf), "dehors", n_dehors, "marge mini (mm)", round(pire * 1000, 2))

# où sont-ils ? (hauteur relative)

import collections
print('hélice dehors', sum(1 for i, _, _ in outs if i < nh), 'autres', sum(1 for i, _, _ in outs if i >= nh))
for x in outs[:: max(1, len(outs) // 12)]: print(x)
