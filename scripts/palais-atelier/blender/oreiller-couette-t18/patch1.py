import re
P='/home/user/project-luno/components/palais/chambre-lit.ts'
s=open(P).read()
def r(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)
r('import { ajouterPercale, cotonRepasse } from "./coton";','import { ajouterPercale, ajouterPlis, cotonRepasse } from "./coton";')

# ——— vannerie moins saturee
r('''        const q = (j * N + i) * 4;
        img.data[q] = Math.min(255, rgb[0]);
        img.data[q + 1] = Math.min(255, rgb[1]);
        img.data[q + 2] = Math.min(255, rgb[2]);
        img.data[q + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  });''','''        const q = (j * N + i) * 4;
        // Jonc brun beige, saturation × 0,65 (tour 18 : sur vers_porte, il est bien moins jaune)
        const gris = 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2];
        for (let c = 0; c < 3; c++) img.data[q + c] = Math.min(255, gris + 0.65 * (rgb[c] - gris));
        img.data[q + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  });''')

# ——— mailles : relief a part, couleur tiree du meme relief
a=s.index('/** Grosse maille en côtes (pull noir)'); b=s.index('/** Normales lissées entre sommets confondus')
s=s[:a]+'''/** Grosse maille en côtes (pull noir) : une colonne de mailles en V en relief, une colonne envers en creux. */
function reliefGrosseMaille(x: number, y: number) {
  const colonnes = 12;
  const rangs = 14;
  const cx = x * colonnes;
  const c = Math.floor(cx);
  const fx = cx - c - 0.5;
  if (c % 2 === 0) {
    const fy = (y * rangs + Math.abs(fx) * 0.9) % 1;
    const jambe = Math.max(0, 1 - Math.abs(Math.abs(fx) - 0.2) / 0.28);
    return 0.6 + 0.4 * jambe * Math.sin(Math.PI * fy);
  }
  const fy = (y * rangs * 2) % 1;
  return 0.34 + 0.1 * Math.sin(Math.PI * fy) * (1 - Math.abs(fx) * 2);
}

/**
 * Côtes du pull crème (photo de la penderie) : une colonne de mailles endroit bombée (mailles en V) et un sillon
 * envers étroit ; pas de torsade. La tuile fait 6 cm : 12 côtes et 24 rangs. Les côtes ondulent un peu.
 */
function reliefCotes(x: number, y: number) {
  const cotes = 12;
  const rangs = 24;
  const X = x * cotes + 0.04 * Math.sin(y * Math.PI * 4);
  const c = Math.floor(X);
  const f = X - c;
  if (f < 0.68) {
    // Colonne endroit : bombée, deux jambes de maille en V par rang
    const fx = f / 0.68 - 0.5;
    const bombe = Math.sqrt(Math.max(0, 1 - (fx / 0.5) ** 2));
    const fy = (y * rangs + Math.abs(fx) * 1.1 + (c % 3) * 0.07) % 1;
    const jambe = Math.max(0, 1 - Math.abs(Math.abs(fx) - 0.24) / 0.27);
    return 0.08 + 0.6 * bombe + 0.26 * jambe * bombe * Math.sin(Math.PI * fy);
  }
  // Sillon envers : creux, petites bosses horizontales (les boucles envers)
  const fe = (f - 0.68) / 0.32;
  const fy = (y * rangs * 2) % 1;
  return 0.08 + 0.08 * Math.sin(Math.PI * fy) * Math.sin(Math.PI * fe);
}

/** Couleur d'une maille d'après son relief : du creux (`bas`) à la crête (`haut`), deux couleurs sRGB. */
function couleurMaille(N: number, relief: (x: number, y: number) => number, bas: Trio, haut: Trio, r0: number, r1: number) {
  return texture(N, N, (g) => {
    const img = g.createImageData(N, N);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const t = lisse(r0, r1, relief(i / N, j / N));
        const k = (j * N + i) * 4;
        for (let c = 0; c < 3; c++) img.data[k + c] = Math.round(bas[c] + (haut[c] - bas[c]) * t);
        img.data[k + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  });
}

'''+s[b:]
r('  const tricotNoir = grosseMaille();\n  const tricotCreme = grossesCotes();\n','''  const tricotNoir = carteNormales(256, reliefGrosseMaille, 6);
  const tricotCreme = carteNormales(256, reliefCotes, 7);
  // Côtes du pull noir dans la couleur (tour 18, les deux juges : un aplat noir sans côtes) : à la lumière du ciel, un
  // relief noir sur noir ne se voit pas ; sur depuis_porte, les crêtes sont gris foncé et les creux noirs
  const couleurNoir = couleurMaille(256, reliefGrosseMaille, [10, 10, 10], [44, 43, 42], 0.36, 0.85);
''')
r('normalMap: tricotCreme, normalScale: new THREE.Vector2(0.8, 0.8), sheen: 0.5','normalMap: tricotCreme, normalScale: new THREE.Vector2(0.4, 0.4), sheen: 0.5')
r('graine: 3.1, tuile: 0.12, revers','graine: 3.1, tuile: 0.06, revers')
r('const pull = tissu("#141414", { roughness: 0.95, side: THREE.DoubleSide, normalMap: tricotNoir, normalScale: new THREE.Vector2(0.7, 0.7), sheen: 0.12,','const pull = tissu("#ffffff", { map: couleurNoir, roughness: 0.95, side: THREE.DoubleSide, normalMap: tricotNoir, normalScale: new THREE.Vector2(0.7, 0.7), sheen: 0.12,')
r('''en bas. UV en mètres (grosse maille : 13 cm ; côtes : 12 cm)''','''en bas. UV en mètres (grosse maille : 10 cm, une côte tous les 1,7 cm ; côtes du crème : 6 cm)''')
r('''      for (const [t, l] of [[tricotNoir, 0.13], [tricotCreme, 0.12]] as [THREE.Texture, number][]) {''','''      for (const [t, l] of [[tricotNoir, 0.1], [couleurNoir, 0.1], [tricotCreme, 0.06]] as [THREE.Texture, number][]) {''')
r('''      habiller(modelePull, { tricot: pull, "tricot-creme": pullCreme });''','''      // Revers de la manche côté lit (tour 18, juge A) : 5 cm de tricot retourné vers le haut, plus large que la manche,
      // bords arrondis. Sa matière est une copie : celle du pull lit une couleur de sommet que l'anneau n'a pas (0,52 ici).
      const revers = pullCreme.clone();
      revers.color.multiplyScalar(0.66);
      tubeParam(
        penderie,
        28,
        12,
        (u, v) => {
          const th = u * Math.PI * 2;
          const e = 0.007 * Math.pow(Math.max(0, 1 - (2 * v - 1) ** 8), 0.5) * (1 + 0.1 * Math.sin(th * 3 + 1));
          const evase = 1 + 0.05 * v;
          return [2.279 + (0.026 * evase + e) * Math.sin(th), 1.153 - 0.052 * v + 0.003 * Math.sin(th * 2 + 1), 2.251 + (0.064 * evase + e) * Math.cos(th) - 0.004 * v];
        },
        revers,
        0.31,
        0.052,
      );
      habiller(modelePull, { tricot: pull, "tricot-creme": pullCreme });''')

# ——— linge mou
r('type OptionsLinge = { l: number; larg: number; ep: number; plis?: number; affaisse?: number; bombe?: number };','type OptionsLinge = { l: number; larg: number; ep: number; plis?: number; affaisse?: number; bombe?: number; coin?: number; mou?: number };')
r('''  const { l, larg: W, ep } = o;
  const g = entre(0, 10);''','''  const { l, larg: W, ep } = o;
  const coin = o.coin ?? COIN_LINGE;
  const g = entre(0, 10);''')
r('''      if (reste < COIN_LINGE) {
        const recul = COIN_LINGE - Math.sqrt(Math.max(0, COIN_LINGE ** 2 - (COIN_LINGE - reste) ** 2));
        x += recul * (1 - lisse(0, (2 * COIN_LINGE) / l, xn)) - recul * lisse(1 - (2 * COIN_LINGE) / l, 1, xn);
      }''','''      if (reste < coin) {
        const recul = coin - Math.sqrt(Math.max(0, coin ** 2 - (coin - reste) ** 2));
        x += recul * (1 - lisse(0, (2 * coin) / l, xn)) - recul * lisse(1 - (2 * coin) / l, 1, xn);
      }
      // `mou` (tour 18) : un vêtement posé sans être repassé, dessus en vagues, bord de devant qui serpente
      if (o.mou) {
        y += o.mou * yn * (0.6 * Math.sin(z * 22 + x * 12 + g) + 0.7 * crete(z * 27 - x * 21 + 2 * g) - 0.3) * Math.cos(1.4 * zn);
        x += o.mou * (Math.sin(z * 18 + 1.7 * g) + 0.5 * Math.sin(z * 43 + g)) * (1 - xn);
      }''')
r('''{ l, larg, ep, plis: 2, affaisse: 0.016, bombe: 0.016 }, coton(c), r);''','''{ l, larg, ep, plis: 2, affaisse: 0.016, bombe: 0.016, coin: 0.055, mou: 0.011 }, noirMat(c), r);''')
r('''  {
    let yt = YT;''','''  {
    // Jersey noir mat (tour 18 : avec le reflet des autres linges, la pile sortait gris bleu ; noire sur la photo)
    const noirMat = (c: string) => tissu(c, { roughness: 0.96, normalMap: ridesLinge(), normalScale: new THREE.Vector2(0.6, 0.6), sheen: 0.12, sheenRoughness: 0.8, sheenColor: new THREE.Color("#5b5957") });
    let yt = YT;''')
r('{ l, larg: pr, ep, plis: 2 }, coton(c), r);','{ l, larg: pr, ep, plis: 2, coin: 0.03, mou: 0.005 }, coton(c), r);',2)

# ——— tiroirs : teintes et hauteurs variees
a=s.index('  const contenus: Case[][] = ['); b=s.index('  // Emprise d\'une chose une fois rangée')
s=s[:a]+'''  // (tour 18, juge A : piles toutes grises et de même hauteur ; teintes prises sur armoire_etageres et armoire_penderie,
  // hauteurs de 5 à 9 cm, toujours pliées et droites)
  const contenus: Case[][] = [
    [
      { p: 0.2, pile: [["#d9d4c6", 0.022], ["#6d2a35", 0.022], ["#efece4", 0.017]] },
      { p: 0.2, pile: [["#5d7694", 0.024], ["#e6e2d8", 0.021], ["#8c9aa8", 0.026], ["#f0ede5", 0.02]] },
      { p: 0.2, rangs: [[{ t: "rouleau", c: "#a9adb3", r: 0.026, l: 0.18 }], [CH("#e7e4dd", "bandes"), CH("#303a55")]] },
    ],
    [
      { p: 0.21, pile: [["#eeeae0", 0.024], ["#d5cdb9", 0.024], ["#7f7c52", 0.022], ["#ece8dd", 0.018]] },
      { p: 0.19, pile: [["#ffffff", 0.024, rayures], ["#2b3a5c", 0.03]] },
      { p: 0.2, pile: [["#2c2d33", 0.024], ["#7d3039", 0.022], ["#242429", 0.031]] },
    ],
    [
      { p: 0.2, pile: [["#2c3a58", 0.028], ["#ffffff", 0.02, rayures], ["#2f3036", 0.022], ["#e9e5da", 0.019]] },
      { p: 0.2, pile: [["#566f8e", 0.03], ["#2b2f3a", 0.024]] },
      { p: 0.2, rangs: [[{ t: "rouleau", c: "#85805f", r: 0.025, l: 0.19, sur: { c: "#4b5f7c", r: 0.02, l: 0.17, dx: 0.02 } }], [{ t: "rouleau", c: "#3a4150", r: 0.028, l: 0.19 }]] },
    ],
    [
      { p: 0.13, rangs: [[CH("#262d44")], [CH("#2c2b30", undefined, true)]] },
      { p: 0.23, rangs: [[{ t: "rouleau", c: "#cbc4b0", r: 0.024, l: 0.215, sur: { c: "#9db0c4", r: 0.021, l: 0.2, dx: 0.022 } }], [{ t: "rouleau", c: "#93a1b0", r: 0.025, l: 0.21, sur: { c: "#dfdcd3", r: 0.021, l: 0.19, dx: 0.01 } }]] },
      { p: 0.2, pile: [["#26272c", 0.026], ["#f0ede5", 0.018], ["#7a2f38", 0.021]] },
    ],
  ];
'''+s[b:]

# ——— faces tournees vers un mur
r('''/**
 * Place l'image d'ombre d'un tissu simulé''','''/**
 * Copie d'un matériau dont les faces plaquées à un mur, ou au-dessus de l'armoire, gardent une lumière (tour 18) : en
 * vue d'ensemble on les voit par-derrière, et leur point de mesure est dans le mur ou le plafond, donc noir (dos du
 * chevet et de la tête de lit) ou taché (dessus de l'armoire). Une même copie par matériau : la fusion reste possible.
 */
const dosClairs = new Map<THREE.Material, THREE.Material>();
aOublier(() => dosClairs.clear());
function dosClair<T extends THREE.Material>(m: T): T {
  const deja = dosClairs.get(m);
  if (deja) return deja as T;
  const c = m.clone() as T;
  const avant = m.onBeforeCompile;
  const cle = m.customProgramCacheKey.call(m);
  c.onBeforeCompile = (sh, rendu) => {
    avant.call(c, sh, rendu);
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <lights_fragment_end>",
      `#include <lights_fragment_end>
  {
    vec3 ici = cameraPosition - vViewPosition * mat3( viewMatrix );
    vec3 dehors = inverseTransformDirection( normal, viewMatrix );
    float cache = max( max( smoothstep( 0.5, 0.9, dehors.z ) * step( ${(PIECE.p - 0.13).toFixed(3)}, ici.z ), smoothstep( 0.5, 0.9, dehors.x ) * step( ${(PIECE.l - 0.05).toFixed(3)}, ici.x ) ), smoothstep( 0.5, 0.9, dehors.y ) * step( 2.3, ici.y ) );
    reflectedLight.indirectDiffuse = mix( reflectedLight.indirectDiffuse, material.diffuseContribution * vec3( 0.52, 0.51, 0.49 ), cache );
  }`,
    );
  };
  c.customProgramCacheKey = () => `${cle}+dos`;
  dosClairs.set(m, c);
  return c;
}

/** Carte des plis d'un tissu simulé (hauteur en gris), livrée dans son modèle à la place de l'occlusion. */
function carteDesPlis(o: THREE.Object3D) {
  let plis: THREE.Texture | null = null;
  o.traverse((x) => {
    const m = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m?.aoMap) plis = m.aoMap;
  });
  return plis as THREE.Texture | null;
}

/**
 * Plis de repassage et trame de percale (tour 18) : `l` × `h` mètres comme l'ombre cuite. Sans la carte (ancien modèle),
 * le relief doux d'avant.
 */
function plisser(m: THREE.MeshStandardMaterial, plis: THREE.Texture | null, l: number, h: number, relief: number, ombre: number, cle: string) {
  if (!plis) {
    m.normalMap = cotonRepasse();
    m.normalScale.set(0.25, 0.25);
    percale(m, cle);
    return;
  }
  plis.wrapS = plis.wrapT = THREE.ClampToEdgeWrapping;
  plis.repeat.set(1 / l, 1 / h);
  plis.offset.set(0, (h - 1) / h);
  plis.anisotropy = 8;
  m.normalMap = plis;
  m.onBeforeCompile = (sh) => ajouterPlis(sh, { l, h, relief, ombre });
  m.customProgramCacheKey = () => `${cle}-plis`;
}

/**
 * Place l'image d'ombre d'un tissu simulé''')
r('sheenColor: new THREE.Color("#6b7183"), side: THREE.DoubleSide, normalMap: cotonRepasse(), normalScale: new THREE.Vector2(0.2, 0.2) });\n  habiller(modele, { couette: m });','sheenColor: new THREE.Color("#6b7183"), side: THREE.DoubleSide });\n  const plis = carteDesPlis(modele);\n  habiller(modele, { couette: m });')
r('  percale(m, "couette-percale");','  plisser(m, plis, 1.3401, 1.753, 1, 1.1, "couette-percale");')
r('sheenColor: new THREE.Color("#666b7b"), normalMap: cotonRepasse(), normalScale: new THREE.Vector2(0.3, 0.3) });\n  habiller(modele, { taie: m });','sheenColor: new THREE.Color("#666b7b") });\n  const plis = carteDesPlis(modele);\n  habiller(modele, { taie: m });')
r('  percale(m, "taie-percale");','  plisser(m, plis, 0.69, 0.47, 1, 1, "taie-percale");')

# ——— armoire
r('pave(armoire, [xi - 0.006, xi + 0.001], [0.02, A.h - 0.045], [A.z1 - 0.021, A.z1 + 0.0015], mat("#b4b6b7", { metalness: 0.25, roughness: 0.42 }));','''pave(armoire, [xi - 0.006, xi + 0.001], [0.02, A.h - 0.045], [A.z1 - 0.021, A.z1 + 0.0015], mat("#e4e4e1", { metalness: 0.1, roughness: 0.38 }));
  // (tour 18 : une bande gris bleu plate, juge B ; sur depuis_porte, un profil presque blanc, sa gorge et son ombre)
  pave(armoire, [xi - 0.0064, xi - 0.0058], [0.02, A.h - 0.045], [A.z1 - 0.0125, A.z1 - 0.0113], mat("#8b8c8b", { roughness: 0.6 }), false);
  pave(armoire, [xi - 0.0025, xi + 0.0008], [0.02, A.h - 0.045], [A.z1 - 0.0222, A.z1 - 0.021], mat("#6d6e6e", { roughness: 0.7 }), false);''')
r('  pave(armoire, [xi, A.x1], [A.h - 0.02, A.h], [A.z0, A.z1], blancMeuble);\n  pave(armoire, [A.x1 - 0.012, A.x1], [0, A.h], [A.z0, A.z1], mat("#efeee9", { roughness: 0.6 }));','  pave(armoire, [xi, A.x1], [A.h - 0.02, A.h], [A.z0, A.z1], dosClair(blancMeuble));\n  pave(armoire, [A.x1 - 0.012, A.x1], [0, A.h], [A.z0, A.z1], dosClair(mat("#efeee9", { roughness: 0.6 })));')
r('[A.h - 0.045, A.h], [A.z0, A.z1], mat("#d2d3d2", { metalness: 0.2, roughness: 0.42 }));','[A.h - 0.045, A.h], [A.z0, A.z1], dosClair(mat("#dfdedb", { metalness: 0.05, roughness: 0.45 })));')

# ——— lit
r('const laque = mat("#f6f5f2", { roughness: 0.38 });','const laque = dosClair(mat("#f6f5f2", { roughness: 0.38 }));')
r('const drap = tissu("#f2f1ec", { roughness: 0.9, bumpMap: trame(4), bumpScale: 0.15 });','const drap = dosClair(tissu("#f2f1ec", { roughness: 0.9, bumpMap: trame(4), bumpScale: 0.15 }));')
r('    arrondi(lit, [L.x0 + 0.043, L.x1 - 0.019], [0.4, MATELAS + 0.0015], [L.z0 + 0.0335, L.z0 + 0.4], 0.05,','''    // (tour 18 : il couvre aussi le longeron, dont le haut blanc se voyait dans le jour au coin du pied)
    arrondi(lit, [L.x0 - 0.003, L.x1 - 0.019], [0.4, MATELAS + 0.0015], [L.z0 + 0.0335, L.z0 + 0.4], 0.05,''')

# ——— chevet
r('''  const boisHuile = new THREE.MeshStandardMaterial({ map: bois, color: "#ffffff", roughness: 0.6 });
  const fondBois = new THREE.MeshStandardMaterial({ map: bois, color: "#7a5c48", roughness: 0.7 });''','''  // Tour 18, mesuré sur vers_porte : un bois gris brun mat, pas du chêne miel ; les trois couleurs corrigent le scan
  const boisHuile = dosClair(new THREE.MeshStandardMaterial({ map: bois, color: new THREE.Color(0.78, 0.86, 1.12), roughness: 0.68 }));
  const fondBois = dosClair(new THREE.MeshStandardMaterial({ map: bois, color: new THREE.Color(0.25, 0.3, 0.52), roughness: 0.8 }));''')
r('    const ep = 0.024;\n    const contour','    const contour')
r('  const largC = C.x1 - C.x0;\n','  const largC = C.x1 - C.x0;\n  const ep = 0.014; // 1,2 cm une fois le meuble à l\'échelle (tour 18 : 2,1 cm, deux fois trop épais, juge B)\n  const yTab = 0.226; // dessus de la tablette, plancher de la niche (vers_porte, chevet)\n')
r('''    const forme = new THREE.Shape(contour(0, 0, largC, C.h, 0.065, 0.02).getPoints(12));
    forme.holes.push(contour(ep, ep, largC - 2 * ep, C.h - 2 * ep, 0.045, 0.008));
    extrusion(chevet, forme, C.prof, boisHuile, [C.x0, 0, zc0], undefined, 0.003);''','''    const tour = contour(0, 0, largC, C.h, 0.065, 0.02).getPoints(12);
    const forme = new THREE.Shape(tour);
    forme.holes.push(contour(ep, ep, largC - 2 * ep, C.h - 2 * ep, 0.051, 0.008));
    uvContour(extrusion(chevet, forme, C.prof, boisHuile, [C.x0, 0, zc0], undefined, 0.002), tour);''')
r('chemin.moveTo(xa, 0.214);','chemin.moveTo(xa, yTab);')
r('chemin.lineTo(xb, 0.214);','chemin.lineTo(xb, yTab);')
r('chemin.lineTo(xa, yh - 0.045);\n    chemin.quadraticCurveTo(xa, yh, xa + 0.045, yh);\n    chemin.lineTo(xb - 0.045, yh);\n    chemin.quadraticCurveTo(xb, yh, xb, yh - 0.045);','chemin.lineTo(xa, yh - 0.051);\n    chemin.quadraticCurveTo(xa, yh, xa + 0.051, yh);\n    chemin.lineTo(xb - 0.051, yh);\n    chemin.quadraticCurveTo(xb, yh, xb, yh - 0.051);')
r('    const clair = new THREE.Color("#f2e8de");\n    const sombre = new THREE.Color("#5c4636");','    // (tour 18 : brun gris, comme l\'intérieur du meuble sur vers_porte)\n    const clair = new THREE.Color(0.5, 0.56, 0.74);\n    const sombre = new THREE.Color(0.12, 0.13, 0.19);')
r('''  uvMetres(pave(chevet, [C.x0 + 0.02, C.x1 - 0.02], [0.02, C.h - 0.02], [zc1 - 0.012, zc1], fondBois, false));
  uvMetres(pave(chevet, [C.x0 + 0.024, C.x1 - 0.024], [0.2, 0.214], [zc0 + 0.005, zc1 - 0.012], boisHuile));
  uvMetres(pave(chevet, [C.x0 + 0.024, C.x1 - 0.024], [0.121, 0.131], [zc0 + 0.005, zc0 + 0.02], boisHuile));''','''  uvMetres(pave(chevet, [C.x0 + ep - 0.003, C.x1 - ep + 0.003], [ep - 0.003, C.h - ep + 0.003], [zc1 - 0.012, zc1], fondBois, false));
  uvMetres(pave(chevet, [C.x0 + ep, C.x1 - ep], [yTab - 0.011, yTab], [zc0 + 0.004, zc1 - 0.012], boisHuile));
  // Derrière les tiroirs : le noir du caisson, qu'on voit dans leurs jours de 2 à 3 mm (tour 18 : ils touchent le cadre)
  pave(chevet, [C.x0 + ep, C.x1 - ep], [ep, yTab - 0.011], [zc0 + 0.018, zc0 + 0.03], mat("#17120e", { roughness: 1 }), false);''')
r('c.repeat.set((C.x1 - C.x0 - 0.06) / 0.068, (y1 - y0) / 0.066);','c.repeat.set((C.x1 - C.x0 - 2 * ep - 0.005) / 0.068, (y1 - y0) / 0.066);')
r('roughness: 1, color: "#f7efe4" });\n    arrondi(chevet, [C.x0 + 0.03, C.x1 - 0.03],','roughness: 1, color: "#dcd5cd" });\n    arrondi(chevet, [C.x0 + ep + 0.0025, C.x1 - ep - 0.0025],')
r('  tiroirTresse(0.135, 0.197);\n  tiroirTresse(0.028, 0.118);','  tiroirTresse(0.1185, 0.2125);\n  tiroirTresse(0.0165, 0.1155);')
r('[(C.x0 + C.x1) / 2, 0.118, zc0 + 0.0015]','[(C.x0 + C.x1) / 2, 0.1155, zc0 + 0.0015]')
r('  const yn = 0.214;','  const yn = yTab;')
r('0.012, tissu("#1e2a4a", { roughness: 0.85 }), true, 3);','0.012, tissu("#232a3d", { roughness: 0.85 }), true, 3);')
r('  const xFlanc = C.x1 - 0.024 - 0.004;','  const xFlanc = C.x1 - ep - 0.004;')
r('''      [C.x1 - 0.03, 0.214, zc1 + 0.005],
      [C.x1 - 0.03, 0.09, auMur(0.004)],
      [C.x1 - 0.02, 0.077, auMur(0.004)],
      [xFiche - 0.015, 0.076, auMur(0.005)],
      [xFiche - 0.002, 0.09, auMur(0.005)],
      [xFiche, yFiche - 0.044, auMur(0.006)],
      [xFiche, yFiche - 0.024, auMur(0.018)],
      [xFiche, yFiche - 0.018, auMur(0.026)],''','''      [xFlanc - 0.006, yTab, zc1 + 0.005],
      [C.x1 - 0.03, 0.09, auMur(0.034)],
      [C.x1 - 0.028, 0.02, auMur(0.034)],
      [C.x1 - 0.006, 0.0034, auMur(0.036)],
      [xFiche - 0.03, 0.0034, auMur(0.042)],
      [xFiche - 0.004, 0.016, auMur(0.036)],
      [xFiche + 0.002, 0.07, auMur(0.029)],
      [xFiche + 0.002, 0.18, auMur(0.027)],
      [xFiche, yFiche - 0.044, auMur(0.0265)],
      [xFiche, yFiche - 0.018, auMur(0.026)],''')
r('''derrière le chevet, il
  // descend jusqu'à la plinthe, la longe et monte tout droit à la prise murale''','''derrière le chevet, il
  // descend au sol, en sort devant la plinthe et monte tout droit à la prise murale (tour 18 : il passait dans la plinthe)''')
r('    0.0026,\n    noirCable,\n    48,','    0.0026,\n    noirCable,\n    72,')

# livres : le dos prend le tiers de l'image, texte simple
r('''        const sArc = z < zs + rs + 0.0004 ? d + y : y < ep / 2 ? zf - z : d + ep + (z - zs);
        uv.setXY(i, (w / 2 - x) / w, sArc / tot);''','''        const v = z < zs + rs + 0.0004 ? v0 + (y / ep) * (v1 - v0) : y < ep / 2 ? ((zf - z) / d) * v0 : v1 + ((z - zs) / d) * (1 - v1);
        uv.setXY(i, (w / 2 - x) / w, v);''')
r('''    // bord du dessus en passant par le dos
    const tot = 2 * d + ep;
''','''    // bord du dessus en passant par le dos, qui prend le tiers de l'image (tour 18 : son titre doit se lire)
    const v0 = 0.34;
    const v1 = 0.66;
''')
r('''    const v0 = d / tot;
    const v1 = (d + ep) / tot;
    const jaquette = texture(512, 512, (g, L, H) => {''','''    const jaquette = texture(1024, 512, (g, L, H) => {''')
r('''      if (o.titre) ecrire(g, o.titre, L * 0.2, (yd0 + yd1) / 2, L * 0.62, "600 %px Georgia, serif", Math.round((yd1 - yd0) * 0.62), o.encre);
      o.dos?.(g, L, yd0, yd1);''','''      // Le dos est étiré dans l'image : on dessine à l'échelle du livre pour que les lettres gardent leurs proportions
      const k = (yd1 - yd0) / ep / (L / w);
      g.save();
      g.translate(0, yd0);
      g.scale(1, k);
      if (o.titre) ecrire(g, o.titre, L * 0.2, (yd1 - yd0) / k / 2, L * 0.62, "600 %px Georgia, serif", Math.round(((yd1 - yd0) / k) * 0.62), o.encre);
      o.dos?.(g, L, 0, (yd1 - yd0) / k);
      g.restore();''')
a=s.index('  // Dos imprimés (tour 17) : le titre et l\'auteur en deux lignes'); b=s.index('  const dans = (d: number) => zDos + d / 2;')
s=s[:a]+'''  // Dos imprimés (tour 18 : les mots en pavés se lisaient comme des codes-barres) : un titre en texte simple, l'auteur ou
  // la classe au bout, un filet. On ne connaît pas ces livres : des livres et manuels de Première, au programme.
  const dosTitre = (titre: string, bout: string, encre: string, filet: string, police = "600 %px Georgia, serif") => (g: CanvasRenderingContext2D, L: number, yd0: number, yd1: number) => {
    const hd = yd1 - yd0;
    const ym = (yd0 + yd1) / 2;
    g.fillStyle = filet;
    g.fillRect(L * 0.055, yd0, L * 0.008, hd);
    g.fillRect(L * 0.937, yd0, L * 0.008, hd);
    ecrire(g, titre, L * 0.1, ym, L * 0.54, police, Math.round(hd * 0.52), encre);
    ecrire(g, bout, L * 0.69, ym, L * 0.22, "400 %px Helvetica, Arial, sans-serif", Math.round(hd * 0.34), encre);
  };
'''+s[b:]
r('dos: dosImprime("#4a4d55", "#7d828c")','dos: dosTitre("Physique-Chimie", "Première", "#3c3f48", "#7d828c", "700 %px Helvetica, Arial, sans-serif")')
r('dos: dosImprime("#34364a", "#5f6a9a")','dos: dosTitre("Histoire-Géo HGGSP", "Première", "#2e3044", "#5f6a9a", "700 %px Helvetica, Arial, sans-serif")')
r('dos: dosImprime("#dcd8cc", "#5d8fa8")','dos: dosTitre("Cahiers de Douai", "Rimbaud", "#e4e0d4", "#5d8fa8")')
r('dos: dosImprime("#4a3a2a", "#9c3b30")','dos: dosTitre("Pot-Bouille", "Émile Zola", "#3a2c1f", "#9c3b30")')
for v in ('pagesBlanches','pagesJaunes','pagesOcre'): pass
r('    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });\n  };\n  const pagesBlanches','    return dosClair(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));\n  };\n  const pagesBlanches')

# uvContour
r('/** Grosse maille en côtes (pull noir) : une colonne','''/**
 * UV d'un caisson extrudé (chevet) : u suit le tour du panneau en mètres, v la profondeur. Le fil du bois court le long de
 * chaque face et tourne avec les coins, au lieu de s'y casser en carreaux.
 */
function uvContour(mesh: THREE.Mesh, tour: THREE.Vector2[]) {
  const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
  const nor = mesh.geometry.attributes.normal as THREE.BufferAttribute;
  const uv = mesh.geometry.attributes.uv as THREE.BufferAttribute;
  const s = [0];
  for (let k = 1; k < tour.length; k++) s.push(s[k - 1] + tour[k].distanceTo(tour[k - 1]));
  const total = s[s.length - 1];
  const abscisse = (x: number, y: number): [number, number] => {
    let u = 0;
    let mieux = Infinity;
    for (let k = 1; k < tour.length; k++) {
      const [a, b] = [tour[k - 1], tour[k]];
      const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1e-12;
      const t = borne(((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / l2, 0, 1);
      const d = Math.hypot(x - a.x - t * (b.x - a.x), y - a.y - t * (b.y - a.y));
      if (d < mieux) {
        mieux = d;
        u = s[k - 1] + t * (s[k] - s[k - 1]);
      }
    }
    return [u, mieux];
  };
  for (let i = 0; i + 2 < pos.count; i += 3) {
    const q = [0, 1, 2].map((k) => abscisse(pos.getX(i + k), pos.getY(i + k)));
    const max = Math.max(...q.map((e) => e[0]));
    q.forEach(([u, d], k) => uv.setXY(i + k, max - u > total / 2 ? u + total : u, Math.abs(nor.getZ(i + k)) > 0.7 ? d : pos.getZ(i + k) + 3 * d));
  }
  uv.needsUpdate = true;
}

/** Grosse maille en côtes (pull noir) : une colonne''')
open('/tmp/atelier/t18/agents/lit/nouveau.ts','w').write(s)

C='/home/user/project-luno/components/palais/coton.ts'
c=open(C).read()
k='/**\n * Normal map d\'un coton repassé'
assert c.count(k)==1
c=c.replace(k,'''/** Hauteur, en mètres, entre le noir et le blanc de la carte des plis. */
const ETENDUE_PLIS = 0.007;

/**
 * Plis de percale d'un lit fait (tour 18) : la carte de hauteur livrée dans le modèle (une seule image pour toute la
 * couette, donc aucune répétition) donne la pente, calculée dans le programme, et assombrit les creux ; la trame de fil
 * s'y ajoute de près. Remplace le relief doux de `cotonRepasse()`, qui faisait « microfibre » (juge A). La carte est la
 * `normalMap` du matériau, et couvre `l` × `h` mètres. `relief` multiplie la pente, `ombre` le contraste des creux.
 */
export function ajouterPlis(sh: { fragmentShader: string }, o: { l: number; h: number; relief: number; ombre: number }) {
  const n = (x: number) => x.toFixed(4);
  sh.fragmentShader = sh.fragmentShader
    .replace(
      "#include <map_fragment>",
      `#include <map_fragment>
  diffuseColor.rgb *= clamp( 1.0 + ${n(o.ombre)} * ( texture2D( normalMap, vNormalMapUv ).r - 0.5 ), 0.6, 1.5 );`,
    )
    .replace(
      "#include <normal_fragment_maps>",
      `{
    vec2 pas = 1.0 / vec2( textureSize( normalMap, 0 ) );
    vec2 taille = vec2( ${n(o.l)}, ${n(o.h)} );
    vec2 pente = vec2(
      texture2D( normalMap, vNormalMapUv + vec2( pas.x, 0.0 ) ).r - texture2D( normalMap, vNormalMapUv - vec2( pas.x, 0.0 ) ).r,
      texture2D( normalMap, vNormalMapUv + vec2( 0.0, pas.y ) ).r - texture2D( normalMap, vNormalMapUv - vec2( 0.0, pas.y ) ).r
    ) * ${n(o.relief * ETENDUE_PLIS)} / ( 2.0 * pas * taille );
    // toile 1/1 : un fil tous les 1,25 mm, visible seulement quand il tient en assez de pixels
    vec2 fils = vNormalMapUv * taille * 800.0;
    float empreinte = max( max( fwidth( fils.x ), fwidth( fils.y ) ), 1e-4 );
    float voile = 1.0 - smoothstep( 0.2, 0.4, empreinte );
    if ( voile > 0.0 ) {
      vec2 s = sin( 3.14159265 * fils );
      vec2 c = cos( 3.14159265 * fils );
      pente += 0.15 * voile * ( vec2( c.x * s.y, s.x * c.y ) + 0.35 * vec2( sin( 6.2831853 * fils.x ), sin( 6.2831853 * fils.y ) ) );
    }
    vec3 tu = tbn[ 0 ] / max( length( tbn[ 0 ] ), 1e-6 );
    vec3 tv = tbn[ 1 ] / max( length( tbn[ 1 ] ), 1e-6 );
    normal = normalize( normal - pente.x * tu - pente.y * tv );
  }`,
    );
}

'''+k)
open(P,'w').write(s); open(C,'w').write(c)
