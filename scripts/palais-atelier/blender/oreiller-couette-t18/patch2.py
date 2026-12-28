P='/home/user/project-luno/components/palais/chambre-lit.ts'
s=open(P).read()
def r(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:90]); s=s.replace(a,b)
r('[10, 10, 10], [44, 43, 42], 0.36, 0.85)','[8, 9, 10], [35, 35, 38], 0.36, 0.9)')
r('tissu("#303237", { roughness: 0.92, sheen: 0.22','tissu("#34343e", { roughness: 0.92, sheen: 0.22')
r('tissu("#2f3037", { roughness: 0.92, side','tissu("#31313b", { roughness: 0.92, side')
r('plisser(m, plis, 1.3401, 1.753, 1, 1.1,','plisser(m, plis, 1.3401, 1.753, 1.7, 0.4,')
r('plisser(m, plis, 0.69, 0.47, 1, 1,','plisser(m, plis, 0.69, 0.47, 1.5, 0.5,')
r('roughness: 1, color: "#dcd5cd" });','roughness: 1, color: new THREE.Color(1.08, 0.86, 0.98) });')
a=s.index('  pave(armoire, [xi - 0.0064, xi - 0.0058]'); b=s.index('  for (const y of [0.735, 1.535])')
s=s[:a]+'''  pave(armoire, [xi - 0.0066, xi - 0.0058], [0.02, A.h - 0.045], [A.z1 - 0.0135, A.z1 - 0.0095], mat("#bdbebc", { roughness: 0.6 }), false);
'''+s[b:]
r('un profil presque blanc, sa gorge et son ombre)','un profil presque blanc et sa gorge)')
r('''  uvMetres(pave(chevet, [C.x0 + ep - 0.003, C.x1 - ep + 0.003], [ep - 0.003, C.h - ep + 0.003], [zc1 - 0.012, zc1], fondBois, false));''','''  {
    // (coins arrondis comme le caisson : au carré, ils perçaient à l'arrière)
    const f = new THREE.Shape();
    const [xa, xb, ya, yb, rc] = [ep - 0.003, largC - ep + 0.003, ep - 0.003, C.h - ep + 0.003, 0.051];
    f.moveTo(xa, ya);
    f.lineTo(xb, ya);
    f.lineTo(xb, yb - rc);
    f.quadraticCurveTo(xb, yb, xb - rc, yb);
    f.lineTo(xa + rc, yb);
    f.quadraticCurveTo(xa, yb, xa, yb - rc);
    f.closePath();
    uvMetres(extrusion(chevet, f, 0.012, fondBois, [C.x0, 0, zc1 - 0.012])).castShadow = false;
  }''')
open(P,'w').write(s)
