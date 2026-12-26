// Le mur de la bibliothèque : bibliothèque en escalier et tout ce qu'elle porte, caisse de
// cahiers, pochette, poster, haltères et élastiques.
// Repris d'après les photos (2026-12-26, évaluation exigeante) : couvercles des boîtes en volume
// (pointe en V sur un socle noir), livres de hauteurs et d'aplomb variés, atlas du cosmos tourné
// vers la pièce, éventail devant les romans, étui couché sur l'étagère, élastiques plats sur le
// tapis, caisse en pin à lattes, plante aux feuilles bombées et sa feuille morte.
import * as THREE from "three";
import { materiauxDe, modele } from "./modeles";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  Atlas,
  alea,
  choix,
  cylindre,
  ecrire,
  entre,
  grain,
  imageScannee,
  mat,
  maille,
  objet,
  pave,
  paveAtlas,
  texture,
  tissu,
  toile,
  type Bornes,
  type Rect,
  type Trio,
} from "./outils";
import { affichePorquerolles, dessinCouvercle } from "./textures";
import { avecPhoto, caseAvecPhoto, type NomPhoto } from "./photos";

type Dessin = (g: CanvasRenderingContext2D, w: number, h: number) => void;

type Livre = {
  ep: number;
  h: number;
  fond: string;
  texte?: string;
  encre?: string;
  bandeau?: string;
  prof?: number;
  /** Petit texte en bas de la tranche (auteur, éditeur). */
  bas?: string;
  /** Petit texte en haut (numéro de tome). */
  haut?: string;
  style?: "wof" | "gone" | "cherub" | "poche" | "serif";
  /** Étiquette code-barres collée sur le dos. */
  code?: boolean;
  /** Livre appuyé sur le précédent (radians). */
  penche?: number;
  /** Livre sorti du rang vers la pièce (m). */
  sorti?: number;
};

// ——— Outils propres à ce mur ———

/** Case d'atlas aux bords prolongés de quelques pixels : de loin, les images voisines ne bavent plus. */
function caseNette(atlas: Atlas, w: number, h: number, dessin: Dessin, pad = 3) {
  const L = Math.max(2, Math.round(w));
  const H = Math.max(2, Math.round(h));
  const bord = atlas.case(L + 2 * pad, H + 2 * pad, (g) => {
    const t = g.getTransform();
    g.save();
    g.translate(pad, pad);
    g.beginPath();
    g.rect(0, 0, L, H);
    g.clip();
    dessin(g, L, H);
    g.restore();
    const c = atlas.canvas;
    const ox = t.e + pad;
    const oy = t.f + pad;
    g.drawImage(c, ox, oy, L, 1, pad, 0, L, pad);
    g.drawImage(c, ox, oy + H - 1, L, 1, pad, pad + H, L, pad);
    g.drawImage(c, ox, oy - pad, 1, H + 2 * pad, 0, 0, pad, H + 2 * pad);
    g.drawImage(c, ox + L - 1, oy - pad, 1, H + 2 * pad, pad + L, 0, pad, H + 2 * pad);
  });
  const du = pad / atlas.l;
  const dv = pad / atlas.h;
  const r: Rect = { u0: bord.u0 + du, u1: bord.u1 - du, v0: bord.v0 + dv, v1: bord.v1 - dv };
  return { r, bord };
}

/** Morceau d'une case (fractions de 0 à 1, v vers le haut). */
function sous(r: Rect, u0: number, u1: number, v0: number, v1: number): Rect {
  return { u0: r.u0 + (r.u1 - r.u0) * u0, u1: r.u0 + (r.u1 - r.u0) * u1, v0: r.v0 + (r.v1 - r.v0) * v0, v1: r.v0 + (r.v1 - r.v0) * v1 };
}

/**
 * Éclaircit l'image d'un matériau dans le shader (courbe douce : les sombres remontent, les blancs
 * restent blancs). Pour les photos prises dans un coin sombre, plaquées sur des objets bien éclairés.
 */
function eclaircir<M extends THREE.Material>(m: M, k: number, gain = 1, contraste = 1, teinte: [number, number, number] = [1, 1, 1]) {
  const f = (x: number) => x.toFixed(3);
  const glsl = `{
    vec3 c = sampledDiffuseColor.rgb;
    c = c * ${f(k)} / (1.0 + ${f(k - 1)} * c);
    vec3 s = pow(max(c, vec3(0.0)), vec3(0.4545));
    s = clamp(((s - 0.5) * ${f(contraste)} + 0.5) * ${f(gain)} * vec3(${teinte.map(f).join(", ")}), 0.0, 1.0);
    sampledDiffuseColor.rgb = pow(s, vec3(2.2));
  }
  diffuseColor *= sampledDiffuseColor;`;
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", THREE.ShaderChunk.map_fragment.replace("diffuseColor *= sampledDiffuseColor;", glsl));
  };
  m.customProgramCacheKey = () => ["eclairci", k, gain, contraste, ...teinte].join(":");
  return m;
}

/** Pavé aux arêtes arrondies dont chaque face prend une case d'atlas (ordre : +x, −x, +y, −y, +z, −z). */
function paveAtlasArrondi(parent: THREE.Object3D, x: Bornes, y: Bornes, z: Bornes, m: THREE.Material, faces: (Rect | undefined)[], defaut: Rect, rayon: number, ombre = true) {
  const [l, h, p] = [x[1] - x[0], y[1] - y[0], z[1] - z[0]];
  const geo = new RoundedBoxGeometry(l, h, p, 1, Math.min(rayon, l / 2.2, h / 2.2, p / 2.2));
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const parFace = uv.count / 6;
  for (let i = 0; i < uv.count; i++) {
    const r = faces[Math.floor(i / parFace)] ?? defaut;
    uv.setXY(i, r.u0 + uv.getX(i) * (r.u1 - r.u0), r.v0 + uv.getY(i) * (r.v1 - r.v0));
  }
  return maille(parent, geo, m, [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2], undefined, ombre);
}

/** Bruit en niveaux de gris qui se répète (rugosité, relief). */
function textureBruit(taille: number, ampleur: number, pas = 1) {
  const t = texture(taille, taille, (g, l, h) => grain(g, l, h, 128, ampleur, pas), false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/**
 * Ruban plat fermé (élastique) le long d'une courbe : `haut[i]` est la normale de la surface où il
 * repose (le plat du ruban s'y couche), `torsion[i]` le fait pivoter autour de sa ligne médiane.
 * Section rectangulaire, normales lisses le long du ruban.
 */
function geoBande(pts: THREE.Vector3[], haut: THREE.Vector3[], torsion: ArrayLike<number>, largeur: number, epaisseur: number) {
  const n = pts.length;
  const pos: number[] = [];
  const nor: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  const T = new THREE.Vector3();
  const S = new THREE.Vector3();
  const Sprec = new THREE.Vector3(1, 0, 0);
  const N = new THREE.Vector3();
  const s = new THREE.Vector3();
  const nn = new THREE.Vector3();
  let l = 0;
  for (let i = 0; i < n; i++) {
    T.subVectors(pts[(i + 1) % n], pts[(i - 1 + n) % n]).normalize();
    S.crossVectors(T, haut[i]);
    if (S.lengthSq() < 1e-8) S.copy(Sprec);
    S.normalize();
    Sprec.copy(S);
    N.crossVectors(S, T).normalize();
    const th = torsion[i];
    s.copy(S).multiplyScalar(Math.cos(th)).addScaledVector(N, Math.sin(th));
    nn.copy(N).multiplyScalar(Math.cos(th)).addScaledVector(S, -Math.sin(th));
    if (i > 0) l += pts[i].distanceTo(pts[i - 1]);
    const p = pts[i];
    const w = largeur / 2;
    const e = epaisseur / 2;
    const coin = (cs: number, cn: number) => pos.push(p.x + s.x * cs * w + nn.x * cn * e, p.y + s.y * cs * w + nn.y * cn * e, p.z + s.z * cs * w + nn.z * cn * e);
    // Dessus, dessous, côté +, côté − (sommets séparés : arêtes nettes en travers, lisses en long)
    coin(1, 1);
    coin(-1, 1);
    coin(-1, -1);
    coin(1, -1);
    coin(1, -1);
    coin(1, 1);
    coin(-1, 1);
    coin(-1, -1);
    for (let k = 0; k < 2; k++) nor.push(nn.x, nn.y, nn.z);
    for (let k = 0; k < 2; k++) nor.push(-nn.x, -nn.y, -nn.z);
    for (let k = 0; k < 2; k++) nor.push(s.x, s.y, s.z);
    for (let k = 0; k < 2; k++) nor.push(-s.x, -s.y, -s.z);
    for (let k = 0; k < 8; k++) uvs.push(l * 4, k % 2);
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (const [a, b] of [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
    ])
      idx.push(i * 8 + a, j * 8 + a, j * 8 + b, i * 8 + a, j * 8 + b, i * 8 + b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  return geo;
}

/** Feuille ovale et pointue, pliée le long de la nervure, qui retombe vers la pointe. Base à l'origine, pointe vers +z. */
function geoFeuille(L: number, W: number, pli: number, chute: number, froisse = 0) {
  const geo = new THREE.PlaneGeometry(1, 1, 4, 7);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const t = uv.getX(i) * 2 - 1;
    const s = uv.getY(i);
    const larg = W * Math.pow(Math.sin(Math.PI * Math.pow(Math.max(s, 0.001), 0.72)), 0.8) * (1 - 0.15 * s);
    let y = pli * Math.abs(t) * larg * 0.5 - chute * L * s * s;
    let x = (t * larg) / 2;
    if (froisse) {
      y += froisse * larg * (Math.sin(s * 21 + t * 6) * 0.6 + Math.sin(t * 17 - s * 9) * 0.4);
      x *= 1 - froisse * 2.2 * Math.abs(Math.sin(s * 7));
    }
    pos.setXYZ(i, x, y, s * L);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Prisme à huit côtés (rectangle aux coins coupés), face avant vers +x, de y0 à y1.
 * Côtés dans l'ordre : chanfrein avant gauche, avant, chanfrein avant droit, droite (−z),
 * chanfrein arrière droit, arrière, chanfrein arrière gauche, gauche (+z).
 */
function geoOcto(l: number, p: number, c: number, y0: number, y1: number, cote: (k: number) => Rect, dessus: Rect, dessous: Rect) {
  const P: [number, number][] = [
    [p / 2 - c, l / 2],
    [p / 2, l / 2 - c],
    [p / 2, -l / 2 + c],
    [p / 2 - c, -l / 2],
    [-p / 2 + c, -l / 2],
    [-p / 2, -l / 2 + c],
    [-p / 2, l / 2 - c],
    [-p / 2 + c, l / 2],
  ];
  const pos: number[] = [];
  const nor: number[] = [];
  const uvs: number[] = [];
  const tri = (a: Trio, b: Trio, cc: Trio, n: Trio, ua: [number, number], ub: [number, number], uc: [number, number]) => {
    pos.push(...a, ...b, ...cc);
    for (let k = 0; k < 3; k++) nor.push(...n);
    uvs.push(...ua, ...ub, ...uc);
  };
  for (let k = 0; k < 8; k++) {
    const [ax, az] = P[k];
    const [bx, bz] = P[(k + 1) % 8];
    const d = new THREE.Vector3(bx - ax, 0, bz - az).normalize();
    const n = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0));
    const r = cote(k);
    const N: Trio = [n.x, n.y, n.z];
    tri([ax, y0, az], [bx, y0, bz], [bx, y1, bz], N, [r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1]);
    tri([ax, y0, az], [bx, y1, bz], [ax, y1, az], N, [r.u0, r.v0], [r.u1, r.v1], [r.u0, r.v1]);
  }
  const uvDe = (r: Rect, x: number, z: number): [number, number] => [r.u0 + ((l / 2 - z) / l) * (r.u1 - r.u0), r.v0 + ((p / 2 - x) / p) * (r.v1 - r.v0)];
  for (let k = 0; k < 8; k++) {
    const [ax, az] = P[k];
    const [bx, bz] = P[(k + 1) % 8];
    tri([0, y1, 0], [ax, y1, az], [bx, y1, bz], [0, 1, 0], uvDe(dessus, 0, 0), uvDe(dessus, ax, az), uvDe(dessus, bx, bz));
    tri([0, y0, 0], [bx, y0, bz], [ax, y0, az], [0, -1, 0], uvDe(dessous, 0, 0), uvDe(dessous, bx, bz), uvDe(dessous, ax, az));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

/** Profil tourné autour de l'axe y, avec des UV projetées sur la face (pour un relief dessiné). */
function geoTour(profil: [number, number][], segments: number, rayonUV: number) {
  const geo = new THREE.LatheGeometry(
    profil.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  );
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / (2 * rayonUV), 0.5 - pos.getZ(i) / (2 * rayonUV));
  return geo;
}

/** Disque d'haltère en fonte : lèvre extérieure épaisse, plateau en creux, moyeu, alésage. Axe y. */
function geoDisque(rExt: number, lip: number, rec: number, hub: number, rHub: number, rTrou: number) {
  const rLip = rExt - 0.012;
  const b = 0.003;
  const profil: [number, number][] = [
    [rTrou, -hub / 2],
    [rHub, -hub / 2],
    [rHub, -hub / 2],
    [rHub + 0.004, -rec / 2],
    [rHub + 0.004, -rec / 2],
    [rLip - 0.004, -rec / 2],
    [rLip - 0.004, -rec / 2],
    [rLip, -lip / 2],
    [rExt - b, -lip / 2],
    [rExt, -lip / 2 + b],
    [rExt, lip / 2 - b],
    [rExt - b, lip / 2],
    [rLip, lip / 2],
    [rLip - 0.004, rec / 2],
    [rLip - 0.004, rec / 2],
    [rHub + 0.004, rec / 2],
    [rHub + 0.004, rec / 2],
    [rHub, hub / 2],
    [rHub, hub / 2],
    [rTrou, hub / 2],
    [rTrou, hub / 2],
    [rTrou, -hub / 2],
  ];
  return geoTour(profil, 28, rExt);
}

export function construireBibliotheque(scene: THREE.Scene) {
  // Mélaminé blanc satiné : chants un peu plus gris, rugosité légèrement irrégulière.
  const grainFin = textureBruit(128, 70);
  grainFin.repeat.set(3, 3);
  const blancMeuble = mat("#f6f5f1", { roughness: 0.72, roughnessMap: grainFin });
  const chantMeuble = mat("#e6e4de", { roughness: 0.5 });
  const noir = mat("#18191c", { roughness: 0.45 });

  // ——— Atlas des tranches de livres ———
  const atlas = new Atlas(2048, 2048);
  const atlasMat = new THREE.MeshStandardMaterial({ map: atlas.texture, roughness: 0.7 });
  const pagesR = caseNette(atlas, 96, 96, (g, w, h) => {
    g.fillStyle = "#eee6d2";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 1.5) {
      g.fillStyle = `rgba(140,120,90,${entre(0.04, 0.2)})`;
      g.fillRect(0, y, w, 0.8);
    }
  }).r;
  const ppm = 1500; // pixels par mètre sur les tranches
  const codeBarres = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
    g.fillStyle = "#f6f4ee";
    g.fillRect(x, y, w, h);
    g.fillStyle = "#1a1a1a";
    for (let k = x + w * 0.12; k < x + w * 0.88; k += entre(1, 2.6)) g.fillRect(k, y + h * 0.12, entre(0.6, 1.6), h * 0.62);
  };
  const tranche = (l: Livre): Rect =>
    caseNette(atlas, l.ep * ppm, l.h * ppm, (g, w, h) => {
      g.fillStyle = l.fond;
      g.fillRect(0, 0, w, h);
      const encre = l.encre ?? "#ffffff";
      const vertical = (texte: string, cy: number, longueur: number, police: string, taille: number, couleur: string, versLeBas = false) => {
        g.save();
        g.translate(w / 2, cy);
        g.rotate(versLeBas ? Math.PI / 2 : -Math.PI / 2);
        g.textAlign = "left";
        ecrire(g, texte, -longueur / 2, 0, longueur, police, taille, couleur, true);
        g.restore();
      };
      switch (l.style) {
        case "wof": {
          // Wings of Fire (Scholastic) : dos sombre illustré (photo), teinté de la couleur du tome, une
          // bande de couleur franche de 2 cm, écailles, dragon esquissé, médaillon, titre doré.
          g.fillStyle = "#1f2a33";
          g.fillRect(0, 0, w, h);
          g.globalAlpha = 0.42;
          g.fillStyle = l.fond;
          g.fillRect(0, 0, w, h);
          g.globalAlpha = 1;
          g.fillStyle = l.fond;
          g.fillRect(0, h * 0.15, w, 0.02 * ppm);
          g.strokeStyle = "rgba(240,230,200,0.35)";
          g.lineWidth = 1.2;
          g.beginPath();
          g.moveTo(w * 0.2, h * 0.9);
          g.bezierCurveTo(w * 0.9, h * 0.8, w * 0.1, h * 0.68, w * 0.75, h * 0.6);
          g.moveTo(w * 0.3, h * 0.74);
          g.lineTo(w * 0.85, h * 0.7);
          g.lineTo(w * 0.6, h * 0.78);
          g.stroke();
          const d = g.createLinearGradient(0, 0, 0, h);
          d.addColorStop(0, "rgba(0,0,0,0.05)");
          d.addColorStop(0.6, "rgba(0,0,0,0.25)");
          d.addColorStop(1, "rgba(0,0,0,0.55)");
          g.fillStyle = d;
          g.fillRect(0, 0, w, h);
          g.strokeStyle = "rgba(255,255,255,0.12)";
          g.lineWidth = 1;
          for (let y = h * 0.2; y < h; y += 6)
            for (let x = (y / 6) % 2 ? 0 : 3; x < w; x += 6) {
              g.beginPath();
              g.arc(x, y, 3, 0, Math.PI);
              g.stroke();
            }
          // Silhouette de dragon, plus sombre
          g.fillStyle = "rgba(0,0,0,0.3)";
          g.beginPath();
          g.moveTo(w * 0.1, h * 0.95);
          g.quadraticCurveTo(w * 0.9, h * 0.75, w * 0.4, h * 0.55);
          g.quadraticCurveTo(w * 1.1, h * 0.5, w * 0.7, h * 0.3);
          g.lineTo(w, h * 0.6);
          g.lineTo(w, h);
          g.closePath();
          g.fill();
          // Médaillon
          g.fillStyle = "#f3efe4";
          g.beginPath();
          g.arc(w / 2, h * 0.075, w * 0.34, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = l.fond;
          g.beginPath();
          g.moveTo(w * 0.3, h * 0.09);
          g.lineTo(w / 2, h * 0.05);
          g.lineTo(w * 0.72, h * 0.09);
          g.lineTo(w / 2, h * 0.08);
          g.fill();
          vertical(l.texte ?? "WINGS OF FIRE", h * 0.5, h * 0.62, "italic bold %px Georgia, serif", Math.min(w * 0.7, 30), "#1b1208", true);
          vertical(l.texte ?? "WINGS OF FIRE", h * 0.5 - 1, h * 0.62, "italic bold %px Georgia, serif", Math.min(w * 0.7, 30), l.encre ?? "#f2c94c", true);
          g.fillStyle = "#c4302b";
          g.fillRect(w * 0.2, h * 0.93, w * 0.6, h * 0.035);
          ecrire(g, l.bas ?? "", w * 0.1, h * 0.885, w * 0.8, "bold %px Arial", Math.min(w * 0.5, 13), "#f5f0e0", true);
          break;
        }
        case "gone": {
          // Gone (PKJ) : grand titre blanc de bas en haut, sous-titre, auteur, logo de l'éditeur.
          vertical("GONE", h * 0.62, h * 0.42, "900 %px Arial, sans-serif", Math.min(w * 0.82, 44), encre);
          if (l.texte) vertical(l.texte, h * 0.32, h * 0.22, "bold %px Arial", Math.min(w * 0.3, 12), encre);
          vertical("MICHAEL GRANT", h * 0.13, h * 0.16, "%px Arial", Math.min(w * 0.24, 10), "rgba(255,255,255,0.85)");
          g.fillStyle = "rgba(255,255,255,0.9)";
          g.fillRect(w * 0.25, h * 0.945, w * 0.5, h * 0.035);
          ecrire(g, "PKJ", w * 0.25, h * 0.962, w * 0.5, "bold %px Arial", Math.min(w * 0.3, 11), l.fond, true);
          break;
        }
        case "cherub": {
          // Cherub (Casterman) : dos noir, titre de couleur, numéro du tome en haut.
          g.fillStyle = encre;
          g.fillRect(w * 0.12, h * 0.025, w * 0.76, h * 0.07);
          ecrire(g, l.haut ?? "", w * 0.12, h * 0.06, w * 0.76, "900 %px Arial", Math.min(w * 0.6, 26), "#121214", true);
          vertical("CHERUB", h * 0.48, h * 0.4, "900 %px Arial Black, Arial, sans-serif", Math.min(w * 0.72, 34), encre);
          vertical(l.texte ?? "", h * 0.77, h * 0.18, "bold %px Arial", Math.min(w * 0.26, 10), "#e9e9e9");
          vertical("ROBERT MUCHAMORE", h * 0.2, h * 0.2, "%px Arial", Math.min(w * 0.22, 9), "#cfcfcf");
          ecrire(g, "casterman", w * 0.08, h * 0.965, w * 0.84, "italic %px Georgia", Math.min(w * 0.3, 9), "#bdbdbd", true);
          break;
        }
        case "poche": {
          if (l.bandeau) {
            g.fillStyle = l.bandeau;
            g.fillRect(0, h * 0.045, w, h * 0.09);
          }
          if (l.texte) vertical(l.texte, h * 0.55, h * 0.58, "bold %px Georgia, serif", Math.min(w * 0.58, 22), encre);
          if (l.bas) {
            g.fillStyle = encre === "#ffffff" ? "rgba(255,255,255,0.85)" : "rgba(30,30,32,0.85)";
            g.fillRect(w * 0.2, h * 0.93, w * 0.6, h * 0.04);
            ecrire(g, l.bas, w * 0.2, h * 0.95, w * 0.6, "bold %px Arial", Math.min(w * 0.4, 9), l.fond, true);
          }
          break;
        }
        default: {
          if (l.bandeau) {
            g.fillStyle = l.bandeau;
            g.fillRect(0, h * 0.06, w, h * 0.06);
            g.fillRect(0, h * 0.88, w, h * 0.06);
          }
          if (l.texte) vertical(l.texte, h * 0.5, h * 0.7, (l.style === "serif" ? "%px Georgia, serif" : "bold %px Arial, sans-serif"), Math.min(w * 0.6, 30), encre);
          if (l.bas) ecrire(g, l.bas, w * 0.05, h * 0.955, w * 0.9, "%px Arial", Math.min(w * 0.36, 11), encre, true);
          if (l.haut) ecrire(g, l.haut, w * 0.05, h * 0.05, w * 0.9, "bold %px Arial", Math.min(w * 0.45, 13), encre, true);
        }
      }
      if (l.code) codeBarres(g, w * 0.08, h * 0.13, w * 0.84, h * 0.07);
      // Relief du dos : clair au milieu, plus sombre aux bords
      const d = g.createLinearGradient(0, 0, w, 0);
      d.addColorStop(0, "rgba(0,0,0,0.3)");
      d.addColorStop(0.16, "rgba(255,255,255,0.07)");
      d.addColorStop(0.5, "rgba(255,255,255,0.0)");
      d.addColorStop(0.86, "rgba(0,0,0,0.07)");
      d.addColorStop(1, "rgba(0,0,0,0.34)");
      g.fillStyle = d;
      g.fillRect(0, 0, w, h);
      // Usure : coins frottés, petites éraflures claires, haut un peu poussiéreux
      for (let k = 0; k < 7; k++) {
        g.fillStyle = `rgba(255,255,255,${entre(0.05, 0.14)})`;
        g.fillRect(alea() < 0.5 ? entre(0, 2) : w - entre(1, 3), alea() * h, 1, entre(3, 14));
      }
      g.fillStyle = "rgba(255,255,255,0.1)";
      g.fillRect(0, 0, w, 2);
      g.fillRect(0, h - 2, w, 2);
    }).r;
  const couvertures = new Map<string, Rect>();
  const couv = (c: string) => {
    if (!couvertures.has(c)) couvertures.set(c, caseNette(atlas, 12, 12, (g, w, h) => {
      g.fillStyle = c;
      g.fillRect(0, 0, w, h);
    }).r);
    return couvertures.get(c)!;
  };

  /**
   * Une rangée de livres debout, tranches vers la pièce (+x), de zDebut vers zFin. Les fronts ne
   * sont pas parfaitement alignés ; un livre « penche » s'appuie sur le précédent.
   */
  const rangee = (parent: THREE.Object3D, zDebut: number, zFin: number, y0: number, xFront: number, livres: Livre[], jeu = 0.0045) => {
    let z = zDebut;
    const sens = zFin > zDebut ? 1 : -1;
    for (const l of livres) {
      const ph = l.penche ?? 0;
      const pas = ph ? l.h * Math.sin(ph) + l.ep * Math.cos(ph) : l.ep;
      if ((zFin - z) * sens < pas) break;
      const prof = l.prof ?? 0.19;
      // Pas rangés au cordeau : chaque livre dépasse un peu plus ou un peu moins
      const x1 = Math.min(0.299, xFront + entre(-jeu, jeu * 0.8) + (l.sorti ?? 0));
      const faces = [tranche(l), pagesR, pagesR, pagesR, couv(l.fond), couv(l.fond)];
      const rayon = l.ep > 0.03 ? 0.0025 : 0.0016;
      if (!ph) {
        const za = sens > 0 ? z : z - l.ep;
        const m = paveAtlasArrondi(parent, [x1 - prof, x1], [y0, y0 + l.h], [za, za + l.ep], atlasMat, faces, pagesR, rayon);
        m.rotation.y = entre(-0.012, 0.012);
      } else {
        // Pivot sur l'arête du bas du côté où il penche ; le coin du haut touche le livre précédent.
        const pivot = new THREE.Group();
        const zp = z + sens * l.h * Math.sin(ph);
        pivot.position.set(0, y0, zp);
        pivot.rotation.x = -sens * ph;
        parent.add(pivot);
        const za = sens > 0 ? 0 : -l.ep;
        paveAtlasArrondi(pivot, [x1 - prof, x1], [0, l.h], [za, za + l.ep], atlasMat, faces, pagesR, rayon);
      }
      z += (pas + 0.0007) * sens;
    }
    return z;
  };

  // ——— Bibliothèque en escalier ———
  // Vue de la pièce, de bas en haut : un cube au ras du sol (1,43 à 1,94), puis une étagère plus
  // large dont le bout côté porte est en porte-à-faux (la BD est par terre dessous), puis les romans
  // et, côté porte, le cube des boîtes en métal ouvert sur le côté, enfin le dessus.
  const biblio = objet(scene, "bibliotheque");
  const P = 0.3; // profondeur
  const ep = 0.018;
  // Dessus des planches laqués (photos : ils reflètent les boîtes et la fenêtre)
  const laque = new THREE.MeshPhysicalMaterial({ color: "#f6f6f3", roughness: 0.2, roughnessMap: grainFin, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  const facesPlanche = [chantMeuble, chantMeuble, laque, blancMeuble, chantMeuble, chantMeuble];
  const facesMontant = [chantMeuble, chantMeuble, chantMeuble, chantMeuble, blancMeuble, blancMeuble];
  const planche = (y: number, z0: number, z1: number) => pave(biblio, [0.0, P], [y, y + ep], [z0, z1], facesPlanche);
  const montant = (z: number, y0: number, y1: number) => pave(biblio, [0.0, P], [y0, y1], [z - ep / 2, z + ep / 2], facesMontant);
  const N = { bas: 0.0, b2: 0.3, b3: 0.58, haut: 0.9 };
  montant(1.43, 0, N.b2);
  montant(1.94, 0, N.b2);
  planche(0.02, 1.439, 1.931);
  pave(biblio, [0.272, 0.29], [0, 0.02], [1.439, 1.931], chantMeuble, false);
  planche(N.b2, 1.32, 2.37);
  montant(1.33, N.b2 + ep, N.b3);
  montant(2.36, N.b2 + ep, N.b3);
  planche(N.b3, 1.32, 2.37);
  montant(1.33, N.b3 + ep, N.haut);
  montant(1.99, N.b3 + ep, N.haut);
  planche(N.haut, 1.3, 2.46);
  // Caches des excentriques, sur l'étagère du milieu
  for (const z of [1.6, 2.1]) cylindre(biblio, 0.0045, 0.0045, 0.0012, mat("#ecebe7", { roughness: 0.4 }), [0.24, N.b2 + ep + 0.0006, z], 10);

  // ——— Romans (troisième niveau, entre le cube des boîtes en métal et le bout côté fenêtre) ———
  const romans = objet(scene, "romans");
  const yRomans = N.b3 + ep;
  const wof = ["#b0603a", "#3d7552", "#3d6d86", "#a2463a", "#6a4a86", "#b88a3e", "#386a70", "#80404a", "#4a7845"];
  // Au bout côté fenêtre, quatre livres penchés vers le montant, parallèles, appuyés les uns sur les autres
  const penches: Livre[] = [
    { ep: 0.042, h: 0.206, fond: "#a6252a", texte: "LE SEIGNEUR DES ANNEAUX", encre: "#f3e6c8", bas: "J.R.R. TOLKIEN", style: "serif", prof: 0.14 },
    { ep: 0.021, h: 0.178, fond: "#2a5f9a", texte: "LA COMMUNAUTÉ DE L'ANNEAU", encre: "#ffffff", bas: "10/18", prof: 0.11 },
    { ep: 0.022, h: 0.179, fond: "#1e5f86", texte: "L'ÉTOILE", encre: "#ffffff", bas: "10/18", prof: 0.11 },
    { ep: 0.026, h: 0.186, fond: "#232a3a", texte: "UNIES", encre: "#d9c58a", style: "serif", prof: 0.13 },
  ];
  const angle = 0.13;
  let pivotP = 1.339 + 0.003 + penches[0].h * Math.sin(angle);
  for (const l of penches) {
    const g = new THREE.Group();
    g.position.set(0, yRomans, pivotP);
    g.rotation.x = -angle;
    romans.add(g);
    const x1 = 0.283 + entre(-0.004, 0.003);
    paveAtlasArrondi(g, [x1 - (l.prof ?? 0.19), x1], [0, l.h], [0, l.ep], atlasMat, [tranche(l), pagesR, pagesR, pagesR, couv(l.fond), couv(l.fond)], pagesR, l.ep > 0.03 ? 0.0025 : 0.0016);
    pivotP += l.ep / Math.cos(angle) + 0.0004;
  }
  const finPenches = pivotP - 0.0004 + 0.001;
  rangee(romans, 1.981, finPenches, yRomans, 0.283, [
    { ep: 0.034, h: 0.232, fond: "#17181c", texte: "LES IMPOSTEURS", encre: "#e9e2d0", bas: "JOHN GRISHAM", style: "serif", prof: 0.2 },
    { ep: 0.037, h: 0.225, fond: "#b3262e", texte: "L'ÉPIDÉMIE", style: "gone", code: true, prof: 0.2 },
    { ep: 0.04, h: 0.226, fond: "#1f3e66", texte: "", style: "gone", code: true, prof: 0.2 },
    { ep: 0.041, h: 0.224, fond: "#1f4a44", texte: "MENSONGES", style: "gone", prof: 0.2 },
    { ep: 0.029, h: 0.178, fond: "#16171a", texte: "JOHN GRISHAM", encre: "#e9e2d0", bas: "Pocket", style: "serif", prof: 0.11 },
    { ep: 0.027, h: 0.179, fond: "#203f63", texte: "LA FAIM", style: "gone", prof: 0.11 },
    { ep: 0.026, h: 0.178, fond: "#1e5a62", texte: "LA PLAIE", style: "gone", prof: 0.11 },
    ...wof.map((c, i): Livre => ({ ep: 0.024 + ((i * 7) % 3) * 0.003, h: 0.195 + ((i * 5) % 3) * 0.002, fond: c, style: "wof", bas: String(i + 1), prof: 0.135 })),
    { ep: 0.025, h: 0.19, fond: "#2b2f3a", texte: "LA PROMESSE", encre: "#d8c48a", style: "serif", prof: 0.13 },
  ], 0.008);
  // The Hawthorne Legacy, couché sur les livres de poche et les premiers Wings of Fire
  const hawthorneDos = caseNette(atlas, 0.21 * ppm, 0.032 * ppm, (g, w, h) => {
    g.fillStyle = "#1c2848";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#c9a85a";
    g.lineWidth = 2;
    g.strokeRect(3, 3, w - 6, h - 6);
    ecrire(g, "THE HAWTHORNE LEGACY", 14, h / 2, w * 0.7, "bold %px Georgia, serif", h * 0.55, "#e4c77a");
    ecrire(g, "BARNES", w * 0.8, h / 2, w * 0.16, "%px Georgia", h * 0.38, "#e8e2d4", true);
  }).r;
  const hawthorneCouv = caseNette(atlas, 0.21 * 900, 0.14 * 900, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, w, h);
    d.addColorStop(0, "#2a3a64");
    d.addColorStop(1, "#141c34");
    g.fillStyle = d;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#c9a85a";
    g.lineWidth = 3;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(-Math.PI / 2);
    ecrire(g, "THE HAWTHORNE", -h * 0.4, -12, h * 0.8, "bold %px Georgia", 18, "#e4c77a", true);
    ecrire(g, "LEGACY", -h * 0.4, 12, h * 0.8, "bold %px Georgia", 22, "#e4c77a", true);
    g.restore();
  }).r;
  const hw = new THREE.Group();
  hw.position.set(0.212, yRomans + 0.2 + 0.016, 1.69);
  hw.rotation.set(0, 0.05, 0.012);
  romans.add(hw);
  paveAtlasArrondi(hw, [-0.072, 0.072], [-0.016, 0.016], [-0.105, 0.105], atlasMat, [hawthorneDos, pagesR, hawthorneCouv, couv("#1c2848"), pagesR, pagesR], pagesR, 0.002);

  // ——— Cartes postales : appuyées contre les romans, un peu bombées, carton de 0,5 mm ———
  const cartePostale = objet(scene, "carte-postale");
  /** Carte : recto (photo) et verso blanc, légèrement cintrée ; pied posé sur l'étagère, penchée en arrière. */
  const carte = (l: number, h: number, tex: THREE.Texture, pied: Trio, rotY: number, penche: number, roulis: number) => {
    const g = new THREE.Group();
    g.position.set(...pied);
    g.rotation.set(0, rotY, 0, "YXZ");
    cartePostale.add(g);
    const inner = new THREE.Group();
    inner.rotation.set(-penche, 0, roulis);
    // Penchée dans son plan, elle repose sur un coin
    inner.position.y = (l / 2) * Math.sin(Math.abs(roulis));
    g.add(inner);
    const bomber = (geo: THREE.PlaneGeometry, dz: number) => {
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) / (l / 2);
        p.setZ(i, dz + 0.0022 * (1 - u * u) - 0.0022);
        p.setY(i, p.getY(i) + h / 2);
      }
      geo.computeVertexNormals();
      return geo;
    };
    maille(inner, bomber(new THREE.PlaneGeometry(l, h, 8, 1), 0.00025), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }), [0, 0, 0]);
    const dos = bomber(new THREE.PlaneGeometry(l, h, 8, 1), -0.00025);
    dos.rotateY(Math.PI);
    // Après la rotation, la courbure est inversée : on la remet du même côté que le recto.
    const p = dos.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / (l / 2);
      p.setZ(i, -0.00025 + 0.0022 * (1 - u * u) - 0.0022);
    }
    dos.computeVertexNormals();
    maille(inner, dos, mat("#f3f1ea", { roughness: 0.8 }), [0, 0, 0]);
    // Tranche blanche du carton (0,5 mm), qui suit la courbure
    const tour: [number, number][] = [];
    for (let k = 0; k <= 8; k++) tour.push([-l / 2 + (k / 8) * l, 0]);
    tour.push([l / 2, h]);
    for (let k = 8; k >= 0; k--) tour.push([-l / 2 + (k / 8) * l, h]);
    tour.push([-l / 2, 0]);
    const pos: number[] = [];
    for (let k = 0; k < tour.length - 1; k++) {
      const [xa, ya] = tour[k];
      const [xb, yb] = tour[k + 1];
      const za = 0.0022 * (1 - (xa / (l / 2)) ** 2) - 0.0022;
      const zb = 0.0022 * (1 - (xb / (l / 2)) ** 2) - 0.0022;
      pos.push(xa, ya, za + 0.00025, xb, yb, zb + 0.00025, xb, yb, zb - 0.00025, xa, ya, za + 0.00025, xb, yb, zb - 0.00025, xa, ya, za - 0.00025);
    }
    const tr = new THREE.BufferGeometry();
    tr.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    tr.computeVertexNormals();
    maille(inner, tr, mat("#f6f4ee", { roughness: 0.8, side: THREE.DoubleSide }), [0, 0, 0], undefined, false);
  };
  const photoNB = texture(300, 200, (g, L, H) => {
    g.fillStyle = "#f4f2ee";
    g.fillRect(0, 0, L, H);
    const ciel = g.createLinearGradient(0, 10, 0, H - 10);
    ciel.addColorStop(0, "#d9d7d2");
    ciel.addColorStop(1, "#9b9892");
    g.fillStyle = ciel;
    g.fillRect(10, 10, L - 20, H - 20);
    g.fillStyle = "#5f5c57";
    g.beginPath();
    g.moveTo(110, H - 10);
    g.lineTo(140, 50);
    g.lineTo(165, 28);
    g.lineTo(190, 60);
    g.lineTo(215, H - 10);
    g.closePath();
    g.fill();
    g.fillStyle = "#86837d";
    g.beginPath();
    g.moveTo(10, H - 10);
    g.lineTo(70, 110);
    g.lineTo(120, H - 10);
    g.closePath();
    g.fill();
    g.fillStyle = "#3e3b37";
    g.fillRect(10, H - 40, L - 20, 30);
    for (let k = 0; k < 30; k++) {
      g.fillStyle = "rgba(40,40,40,0.5)";
      g.fillRect(14 + k * 9, H - 52 + Math.sin(k) * 4, 5, 14);
    }
  });
  carte(0.15, 0.1, avecPhoto(photoNB, "carte-nb"), [0.2995, yRomans, 1.905], Math.PI / 2, 0.12, -0.015);
  const photoCouleur = texture(140, 200, (g, L, H) => {
    g.fillStyle = "#fbfaf6";
    g.fillRect(0, 0, L, H);
    const d = g.createLinearGradient(0, 8, 0, H - 8);
    d.addColorStop(0, "#7fb8e0");
    d.addColorStop(1, "#e7cf8a");
    g.fillStyle = d;
    g.fillRect(8, 8, L - 16, H - 16);
    g.fillStyle = "#b38a58";
    g.beginPath();
    g.moveTo(30, H - 8);
    g.lineTo(62, 40);
    g.lineTo(78, 32);
    g.lineTo(110, H - 8);
    g.fill();
    g.fillStyle = "#e9d9a8";
    g.fillRect(8, H - 40, L - 16, 32);
  });
  carte(0.075, 0.105, avecPhoto(photoCouleur, "carte-couleur"), [0.294, yRomans, 1.372], Math.PI / 2 - 0.12, 0.08, -0.22);

  // ——— Éventail (uchiwa) : debout devant les Wings of Fire, appuyé contre les tranches, manche vers la porte ———
  const eventail = objet(scene, "eventail");
  const feuilleEv = texture(400, 400, (g) => {
    // Même cadrage que la photo : pale un peu tournée, bout du manche à gauche.
    g.save();
    g.translate(205, 200);
    g.scale(1.3, 1.3);
    g.rotate(-0.12);
    g.fillStyle = "#f6f2e8";
    g.beginPath();
    g.moveTo(-95, -150);
    g.quadraticCurveTo(0, -168, 95, -150);
    g.quadraticCurveTo(140, -110, 135, -60);
    g.quadraticCurveTo(150, 0, 135, 60);
    g.quadraticCurveTo(140, 110, 95, 145);
    g.quadraticCurveTo(0, 162, -95, 145);
    g.quadraticCurveTo(-140, 110, -135, 60);
    g.quadraticCurveTo(-150, 0, -135, -60);
    g.quadraticCurveTo(-140, -110, -95, -150);
    g.fill();
    g.fillStyle = "#c9a26a";
    g.fillRect(-165, 15, 40, 22);
    g.strokeStyle = "#141414";
    g.lineCap = "round";
    const trait = (pts: number[][], w: number) => {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (const q of pts.slice(1)) g.lineTo(q[0], q[1]);
      g.stroke();
    };
    trait([[-20, -95], [-32, -65]], 6);
    trait([[-26, -81], [18, -85]], 5);
    trait([[-4, -91], [-4, -51]], 6);
    trait([[-22, -35], [16, -37]], 5);
    trait([[-4, -43], [-6, -1]], 6);
    trait([[-20, -17], [12, -19]], 4);
    trait([[-26, 13], [18, 11]], 5);
    trait([[-4, 13], [-4, 49]], 6);
    trait([[-22, 51], [16, 49]], 5);
    g.fillStyle = "#c9232f";
    g.font = "13px Arial";
    g.fillText("UnionPay Your Way", 20, 128);
    g.restore();
  });
  // Masque (gris) dessiné aussi, pour la transparence sans photo
  const pale = new THREE.PlaneGeometry(0.21, 0.21, 10, 10);
  {
    // Papier légèrement bombé
    const p = pale.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / 0.105;
      const v = p.getY(i) / 0.105;
      // Bombé d'un centimètre vers la pièce
      p.setZ(i, 0.01 * (1 - u * u) * (1 - 0.35 * v * v));
    }
    pale.computeVertexNormals();
  }
  // Papier blanc crème (photo à l'ombre, éclaircie), qui laisse passer un peu de jour
  const matPale = eclaircir(
    new THREE.MeshStandardMaterial({ map: avecPhoto(feuilleEv, "eventail", "eventail-masque"), alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.8, emissive: "#f2efe6", emissiveIntensity: 0.05 }),
    2.4,
  );
  {
    // Sans photo : la transparence vient du dessin (le fond du canevas est transparent).
    const ev = maille(eventail, pale, matPale, [0, 0, 0], undefined, true);
    ev.userData.garder = true;
    // Debout sur l'étagère (le bas de la pale touche la planche), penché de 10° contre les tranches.
    const support = new THREE.Group();
    support.position.set(0.297, yRomans, 1.575);
    support.rotation.set(0, Math.PI / 2, 0, "YXZ");
    eventail.add(support);
    const penche = new THREE.Group();
    penche.rotation.x = -0.06;
    support.add(penche);
    ev.removeFromParent();
    penche.add(ev);
    // La pale descend jusqu'au bas de l'image : le bas de l'image est sur l'étagère
    ev.position.set(0, 0.105, 0);
    // Manche en bambou plat, qui prolonge le bout visible sur la photo et descend un peu vers son bout
    const manche = new THREE.Group();
    manche.position.set(-0.102, 0.078, 0.001);
    manche.rotation.z = 0.2;
    penche.add(manche);
    pave(manche, [-0.11, 0.0], [-0.005, 0.005], [-0.002, 0.002], mat("#d4b17c", { roughness: 0.6 }));
    // Pompon rouge : cordon qui passe devant le bord de l'étagère, nœud, houppe
    const rouge = mat("#b81d29", { roughness: 0.85 });
    const attache = new THREE.Vector3(-0.111, -0.016, 0.017);
    const cordon = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.107, 0, 0.002), new THREE.Vector3(-0.111, -0.006, 0.011), attache]);
    maille(manche, new THREE.TubeGeometry(cordon, 8, 0.0011, 5, false), rouge, [0, 0, 0]);
    const pompon = new THREE.Group();
    pompon.position.copy(attache);
    manche.add(pompon);
    support.updateMatrixWorld(true);
    pompon.quaternion.copy(manche.getWorldQuaternion(new THREE.Quaternion()).invert());
    cylindre(pompon, 0.0034, 0.0034, 0.006, rouge, [0, -0.003, 0], 8);
    const houppe = tissu("#b81d29", { normalMap: null });
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      cylindre(pompon, 0.0011, 0.0006, 0.034, houppe, [Math.cos(a) * 0.0022, -0.023, Math.sin(a) * 0.0022], 4, [Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08]);
    }
  }

  // ——— Cube de gauche : deux boîtes en métal à huit pans, protège-cartes, bouchons d'oreille ———
  const tins = objet(scene, "tins");
  const atlasTins = new Atlas(1024, 512);
  const fondKoraidon: Dessin = (g, w, h) => {
    // Repli : beige doré, dragon rouge et blanc, bandeau sombre du couvercle en haut
    const d = g.createLinearGradient(0, 0, w, 0);
    d.addColorStop(0, "#c9b48a");
    d.addColorStop(0.5, "#e6d6b2");
    d.addColorStop(1, "#b9a074");
    g.fillStyle = d;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(120,90,50,0.35)";
    for (let k = 0; k < 9; k++) {
      g.beginPath();
      g.ellipse(entre(0, w), entre(h * 0.3, h), entre(10, 26), entre(8, 18), alea() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#b8242c";
    g.beginPath();
    g.moveTo(w * 0.3, h * 0.55);
    g.quadraticCurveTo(w * 0.45, h * 0.3, w * 0.62, h * 0.5);
    g.quadraticCurveTo(w * 0.75, h * 0.7, w * 0.6, h * 0.85);
    g.quadraticCurveTo(w * 0.42, h * 0.95, w * 0.3, h * 0.55);
    g.fill();
    g.fillStyle = "#f4f1ec";
    for (let k = 0; k < 7; k++) {
      const x = w * (0.3 + k * 0.05);
      g.beginPath();
      g.moveTo(x, h * 0.35);
      g.lineTo(x + 14, h * 0.22 - (k % 2) * 10);
      g.lineTo(x + 22, h * 0.4);
      g.fill();
    }
    g.fillStyle = "#3d5a9a";
    g.fillRect(w * 0.47, h * 0.5, w * 0.06, h * 0.3);
    // Couvercle : bande sombre rayée
    g.fillStyle = "#23242a";
    g.fillRect(0, 0, w, h * 0.27);
    for (let x = 0; x < w; x += 18) {
      g.fillStyle = choix(["#5a7fb0", "#c9b48a", "#7a3a5a", "#3a6a5a"]);
      g.fillRect(x, h * 0.12, 6, h * 0.15);
    }
  };
  const fondMiraidon: Dessin = (g, w, h) => {
    const d = g.createLinearGradient(0, 0, w, h);
    d.addColorStop(0, "#2a4f6a");
    d.addColorStop(1, "#3f7a7a");
    g.fillStyle = d;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#8a8f9a";
    g.beginPath();
    g.ellipse(w * 0.62, h * 0.5, w * 0.3, h * 0.18, -0.4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#4a2a5a";
    g.beginPath();
    g.ellipse(w * 0.3, h * 0.7, w * 0.22, h * 0.2, 0.3, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#e8eef4";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(w * 0.3, h * 0.7, w * 0.2, Math.PI, Math.PI * 1.9);
    g.stroke();
    g.fillStyle = "#26272c";
    g.fillRect(0, 0, w, h * 0.2);
    for (let x = 0; x < w; x += 16) {
      g.fillStyle = choix(["#c9d24a", "#5a9a8a", "#e8e0c8"]);
      g.fillRect(x, h * 0.08, 5, h * 0.12);
    }
  };
  const koraidon = caseNette(atlasTins, 448, 218, fondKoraidon);
  caseAvecPhoto(atlasTins, koraidon.bord, "boite-metal-2");
  const miraidon = caseNette(atlasTins, 224, 200, fondMiraidon);
  caseAvecPhoto(atlasTins, miraidon.bord, "boite-metal-1");
  // Dessus des couvercles : métal gris imprimé d'un décor pâle (photo : gris clair, motif à peine visible)
  const dessusTin = caseNette(atlasTins, 200, 120, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, w, h);
    f.addColorStop(0, "#a3a6ab");
    f.addColorStop(1, "#8f9398");
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(225,232,228,0.35)";
    g.lineWidth = 9;
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      g.arc(w * entre(0.2, 0.8), h * entre(0.2, 0.8), entre(18, 50), entre(0, 3), entre(3, 6));
      g.stroke();
    }
    g.strokeStyle = "rgba(60,64,70,0.25)";
    g.lineWidth = 2;
    g.strokeRect(6, 6, w - 12, h - 12);
  }).r;
  // Fer-blanc imprimé : l'encre reste mate et claire ; photos prises à l'ombre, éclaircies
  const tinMat = eclaircir(new THREE.MeshPhysicalMaterial({ map: atlasTins.texture, metalness: 0.05, roughness: 0.36, clearcoat: 0.45, clearcoatRoughness: 0.2 }), 2.1);
  /** Boîte en métal : corps à huit pans, couvercle un peu plus large ; la photo couvre les faces avant. */
  const boiteMetal = (cx: number, cz: number, rot: number, l: number, p: number, c: number, h: number, photo: Rect, facesPhoto: number[]) => {
    const g = new THREE.Group();
    g.position.set(cx, N.b3 + ep, cz);
    g.rotation.y = rot;
    tins.add(g);
    const diag = c * Math.SQRT2;
    const longueurs = facesPhoto.map((k) => (k % 2 === 0 ? diag : k === 1 || k === 5 ? l - 2 * c : p - 2 * c));
    const total = longueurs.reduce((a, b) => a + b, 0);
    const bornes = new Map<number, [number, number]>();
    let acc = 0;
    facesPhoto.forEach((k, i) => {
      bornes.set(k, [acc / total, (acc + longueurs[i]) / total]);
      acc += longueurs[i];
    });
    const hCouv = 0.26;
    // Faces cachées : morceaux de la même image, retournés (le décor du tour continue)
    const cote = (vb: number, vh: number) => (k: number) => {
      const b = bornes.get(k);
      if (b) return sous(photo, b[0], b[1], vb, vh);
      const d = 0.08 + ((k * 0.23) % 0.5);
      return sous(photo, d + 0.35, d, vb, vh);
    };
    maille(g, geoOcto(l, p, c, 0, h * (1 - hCouv) + 0.002, cote(0, 1 - hCouv), dessusTin, dessusTin), tinMat, [0, 0, 0]);
    const d = 0.0018;
    maille(g, geoOcto(l + 2 * d, p + 2 * d, c + d * 0.6, h * (1 - hCouv), h, cote(1 - hCouv, 1), dessusTin, dessusTin), tinMat, [0, 0, 0]);
    return g;
  };
  // Derrière, côté porte : la boîte bleu-vert (on n'en voit que la gauche) ; devant, Koraidon.
  boiteMetal(0.085, 2.255, 0.06, 0.17, 0.11, 0.032, 0.085, miraidon.r, [0, 1]);
  const devant = boiteMetal(0.19, 2.108, -0.1, 0.18, 0.115, 0.034, 0.088, koraidon.r, [0, 1, 2]);
  // Protège-cartes gris posés en vrac sur le couvercle, qui débordent
  const gris = ["#a3a7ac", "#b4b7bb", "#93979c"].map((c) => mat(c, { roughness: 0.55, side: THREE.DoubleSide }));
  for (let k = 0; k < 6; k++) {
    // Sachets de cartes souples : un peu gondolés
    const geoS = new THREE.PlaneGeometry(0.066, 0.092, 4, 5);
    geoS.rotateX(-Math.PI / 2);
    const ps = geoS.attributes.position as THREE.BufferAttribute;
    const ph1 = alea() * 6;
    for (let i = 0; i < ps.count; i++) ps.setY(i, 0.0018 * Math.sin(ps.getX(i) * 60 + ph1) + 0.0012 * Math.sin(ps.getZ(i) * 45 + ph1));
    geoS.computeVertexNormals();
    maille(devant, geoS, gris[k % 3], [entre(-0.014, 0.012), 0.0905 + k * 0.0016, entre(-0.045, 0.0) - (k > 3 ? 0.035 : 0)], [0, entre(-0.6, 0.6), 0], false);
  }
  // Bouchons d'oreille en mousse orange, couchés devant la boîte du fond
  const mousse = mat("#e8763f", { roughness: 0.95 });
  for (const [dx, dz, r] of [
    [0, 0, 0.3],
    [0.012, 0.03, -0.25],
  ])
    cylindre(tins, 0.0052, 0.0058, 0.023, mousse, [0.2 + dx, N.b3 + ep + 0.0056, 2.255 + dz], 12, [0, r, Math.PI / 2]);

  // ——— Deuxième niveau : encyclopédies et atlas tourné, deux boîtes couchées, livres de poche, étui ———
  const encyclopedies = objet(scene, "encyclopedies");
  const yb2 = N.b2 + ep;
  rangee(encyclopedies, 2.349, 2.29, yb2, 0.283, [
    { ep: 0.022, h: 0.255, fond: "#121318", texte: "Mon encyclopédie du ciel et de l'espace", encre: "#5fb4ff", bas: "Mes grandes découvertes", prof: 0.25 },
    { ep: 0.027, h: 0.254, fond: "#1a1b21", texte: "Encyclopédie de l'espace", encre: "#ffffff", bas: "Les yeux de la découverte", style: "serif", prof: 0.25 },
  ]);
  // L'atlas du cosmos : dos tourné vers la porte, couverture vers la pièce et la fenêtre (on voit les deux).
  const couvCosmos = texture(380, 500, (g, L, H) => {
    g.fillStyle = "#08090c";
    g.fillRect(0, 0, L, H);
    for (let k = 0; k < 160; k++) {
      g.fillStyle = `rgba(255,255,255,${entre(0.1, 0.7)})`;
      g.fillRect(alea() * L, alea() * H, 1, 1);
    }
    // Planète bleutée qui sort du bord droit
    const pl = g.createRadialGradient(L * 1.05, H * 0.62, 10, L * 1.05, H * 0.62, 150);
    pl.addColorStop(0, "#5f8fb0");
    pl.addColorStop(0.85, "#2c4f6a");
    pl.addColorStop(1, "rgba(20,40,60,0)");
    g.fillStyle = pl;
    g.beginPath();
    g.arc(L * 1.05, H * 0.62, 150, 0, Math.PI * 2);
    g.fill();
    // Étoile éclatante
    const e = g.createRadialGradient(L * 0.3, H * 0.47, 2, L * 0.3, H * 0.47, 120);
    e.addColorStop(0, "#ffffff");
    e.addColorStop(0.08, "#fff6c8");
    e.addColorStop(0.3, "rgba(240,190,90,0.45)");
    e.addColorStop(1, "rgba(120,80,30,0)");
    g.fillStyle = e;
    g.fillRect(0, 0, L, H);
    g.strokeStyle = "rgba(255,250,220,0.8)";
    g.lineWidth = 1.5;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.2;
      g.beginPath();
      g.moveTo(L * 0.3, H * 0.47);
      g.lineTo(L * 0.3 + Math.cos(a) * (k % 2 ? 40 : 80), H * 0.47 + Math.sin(a) * (k % 2 ? 40 : 80));
      g.stroke();
    }
    ecrire(g, "ATLAS DU", L * 0.36, H * 0.07, L * 0.5, "bold %px Arial", 26, "#e9eef4", true);
    ecrire(g, "COSMOS", L * 0.22, H * 0.15, L * 0.74, "900 %px Arial", 70, "#f4f6f8", true);
    ecrire(g, "LE SYSTÈME SOLAIRE", L * 0.3, H * 0.22, L * 0.6, "bold %px Arial", 18, "#e2e6ea", true);
  });
  const dosCosmos = tranche({ ep: 0.026, h: 0.252, fond: "#0d0e12", texte: "LE SYSTÈME SOLAIRE  ·  ATLAS DU COSMOS", encre: "#f0f0f0", bas: "" });
  {
    const a = 1.0; // couverture tournée de 57° vers la fenêtre
    const g = new THREE.Group();
    const dosX = 0.26;
    const dosZ = 2.285;
    const larg = 0.19;
    // Centre du livre = milieu du dos reculé d'une demi-largeur le long de la couverture
    g.position.set(dosX - (larg / 2) * Math.sin(a), yb2, dosZ - (larg / 2) * Math.cos(a));
    g.rotation.y = a;
    encyclopedies.add(g);
    const couvMat = new THREE.MeshPhysicalMaterial({ map: couvCosmos, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.15 });
    const tr = mat("#0d0e12", { roughness: 0.5 });
    const pagesM = mat("#ece5d3", { roughness: 0.85 });
    const geo = new RoundedBoxGeometry(0.026, 0.252, larg, 1, 0.0025);
    const m = maille(g, geo, [couvMat, tr, pagesM, pagesM, tr, pagesM], [0, 0.126, 0]);
    void m;
    // Dos : petite face +z (vers la porte), avec son titre
    paveAtlas(g, [-0.0125, 0.0125], [0.001, 0.251], [larg / 2, larg / 2 + 0.0008], atlasMat, [undefined, undefined, undefined, undefined, dosCosmos, undefined], couv("#0d0e12"), false);
  }

  const petitesBoites = objet(scene, "petites-boites");
  const atlasBoites = new Atlas(1024, 1024);
  const boiteMat = new THREE.MeshPhysicalMaterial({
    map: atlasBoites.texture,
    roughness: 0.3,
    metalness: 0.06,
    clearcoat: 0.6,
    clearcoatRoughness: 0.28,
    iridescence: 0.22,
    iridescenceIOR: 1.35,
    iridescenceThicknessMinimum: 180,
    iridescenceThicknessMaximum: 420,
  });
  const socleMat = mat("#111214", { roughness: 0.6 });
  const dessins: [string, string, string][] = [
    ["#2b67c4", "#141c3c", "#e3c13a"],
    ["#3b5fbe", "#a8d4ec", "#ffffff"],
    ["#1f6d6b", "#123030", "#7fe0c4"],
    ["#1f2340", "#3a3f6a", "#e3d53a"],
    ["#e8f0ea", "#6fd08a", "#e06ac0"],
    ["#2f5a2f", "#7fd06a", "#0f1a0f"],
    ["#3a4fb8", "#a85fc9", "#e9e4ff"],
    ["#f4f2f8", "#c8d0ea", "#6a5aa8"],
    ["#7fc6ea", "#f2d86a", "#c9902a"],
    ["#f0eef5", "#b7c3e8", "#6f6aa8"],
    ["#4a4fb8", "#8b5fc9", "#e9e4ff"],
  ];
  const faces = dessins.map(([a, b, t], i) => {
    // Dessin de repli plus haut que la case : sa pointe noire tombe hors de la case (le socle est en volume).
    const c = caseNette(atlasBoites, 320, 160, (g, w, h) => dessinCouvercle(a, b, t, i)(g, w, h * 1.45));
    caseAvecPhoto(atlasBoites, c.bord, `boite-${i}` as NomPhoto);
    return c.r;
  });
  /** Bord du bas du couvercle (fractions de la hauteur, depuis le haut) : [côté gauche, pointe x, pointe y, côté droit], relevés sur les photos. */
  const formes: [number, number, number, number][] = [
    [0.74, 0.45, 0.93, 0.74],
    [0.7, 0.14, 0.93, 0.78],
    [0.84, 0.55, 0.98, 0.8],
    [0.78, 0.42, 0.97, 0.86],
    [0.8, 0.45, 0.98, 0.84],
    [0.84, 0.5, 0.98, 0.76],
    [0.72, 0.35, 0.97, 0.86],
    [0.84, 0.12, 0.97, 0.82],
    [0.8, 0.5, 0.97, 0.76],
    [0.73, 0.45, 0.98, 0.84],
    [0.8, 0.4, 0.98, 0.8],
  ];
  // Flancs : bleu nuit avec le logo, ou noirs « Crown Zenith »
  const flancLogo = caseNette(atlasBoites, 160, 90, (g, w, h) => {
    g.fillStyle = "#15182a";
    g.fillRect(0, 0, w, h);
    g.lineJoin = "round";
    g.font = "bold 30px Arial Black, Arial";
    g.lineWidth = 5;
    g.strokeStyle = "#2a55a8";
    g.strokeText("Pokémon", 14, h * 0.42);
    g.fillStyle = "#f6cf3a";
    g.fillText("Pokémon", 14, h * 0.42);
  }).r;
  const flancZenith = caseNette(atlasBoites, 160, 90, (g, w, h) => {
    g.fillStyle = "#121316";
    g.fillRect(0, 0, w, h);
    ecrire(g, "CROWN ZENITH", 10, h * 0.42, w - 20, "italic bold %px Georgia", 22, "#d8b45a");
  }).r;
  const flancNuit = caseNette(atlasBoites, 32, 32, (g, w, h) => {
    g.fillStyle = "#17192b";
    g.fillRect(0, 0, w, h);
  }).r;
  /**
   * Boîte de cartes : socle noir, couvercle qui coiffe le haut et descend devant en pointe (photo
   * sur la face avant seulement, dessus prolongeant le haut de l'image), flancs bleu nuit ou noirs.
   * Face avant vers +x ; x, y, z = encombrement.
   */
  const boiteCartes = (
    parent: THREE.Object3D,
    i: number,
    x: Bornes,
    y: Bornes,
    z: Bornes,
    rotY = 0,
    flanc = flancNuit,
    dessusPhoto = 0,
    plus: { dessus?: Rect; matiere?: THREE.Material } = {},
  ) => {
    const mBoite = plus.matiere ?? boiteMat;
    const W = z[1] - z[0];
    const H = y[1] - y[0];
    const D = x[1] - x[0];
    const g = new THREE.Group();
    g.position.set((x[0] + x[1]) / 2, y[0], (z[0] + z[1]) / 2);
    g.rotation.y = rotY;
    parent.add(g);
    const e = 0.0022; // épaisseur du carton du couvercle
    // Socle noir, un peu en retrait
    pave(g, [-D / 2 + 0.001, D / 2 - e - 0.0004], [0, H * 0.985], [-W / 2 + 0.0015, W / 2 - 0.0015], socleMat);
    // Face avant du couvercle : pentagone extrudé, image de la photo
    const [fl, px, py, fr] = formes[i];
    const s = new THREE.Shape();
    s.moveTo(0, H);
    s.lineTo(0, H * (1 - fl));
    s.lineTo(W * px, H * (1 - py));
    s.lineTo(W, H * (1 - fr));
    s.lineTo(W, H);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005, bevelSegments: 1, curveSegments: 1 });
    // Si la photo montre aussi le dessus (prise d'en haut), la face avant n'en prend que le bas
    const r = sous(faces[i], 0, 1, 0, 1 - dessusPhoto);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) {
      const u = THREE.MathUtils.clamp(pos.getX(k) / W, 0, 1);
      const v = THREE.MathUtils.clamp(pos.getY(k) / H, 0, 1);
      uv.setXY(k, r.u0 + u * (r.u1 - r.u0), r.v0 + v * (r.v1 - r.v0));
    }
    // Repère de la forme : x vers −z (la gauche de l'image côté porte), épaisseur vers +x
    maille(g, geo, mBoite, [D / 2 - e, 0, W / 2], [0, Math.PI / 2, 0]);
    // Dessus : case dessinée (lisible depuis l'avant), sinon bande du haut de la photo, étirée
    const dessus = new THREE.BufferGeometry();
    const rf = faces[i];
    const dv = rf.v1 - rf.v0;
    const vb = dessusPhoto ? r.v1 + dv * 0.01 : r.v1 - dv * 0.07;
    const vh = dessusPhoto ? r.v1 + dv * dessusPhoto * 0.6 : r.v1 - dv * 0.004;
    dessus.setAttribute("position", new THREE.Float32BufferAttribute([D / 2, H, W / 2, D / 2, H, -W / 2, -D / 2, H, -W / 2, D / 2, H, W / 2, -D / 2, H, -W / 2, -D / 2, H, W / 2], 3));
    dessus.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    const d = plus.dessus;
    dessus.setAttribute(
      "uv",
      new THREE.Float32BufferAttribute(
        d ? [d.u0, d.v0, d.u1, d.v0, d.u1, d.v1, d.u0, d.v0, d.u1, d.v1, d.u0, d.v1] : [r.u0, vh, r.u1, vh, r.u1, vb, r.u0, vh, r.u1, vb, r.u0, vb],
        2,
      ),
    );
    maille(g, dessus, mBoite, [0, 0.0004, 0]);
    // Côtés et dos du couvercle (carton)
    const hg = H * fl;
    const hd = H * fr;
    paveAtlas(g, [-D / 2, D / 2 - 0.0004], [H - hg, H], [W / 2 - e, W / 2], mBoite, [flanc, flanc, flancNuit, flancNuit, flanc, flancNuit], flancNuit);
    paveAtlas(g, [-D / 2, D / 2 - 0.0004], [H - hd, H], [-W / 2, -W / 2 + e], mBoite, [flanc, flanc, flancNuit, flancNuit, flancNuit, flanc], flancNuit);
    paveAtlas(g, [-D / 2, -D / 2 + e], [H - Math.min(hg, hd), H], [-W / 2 + e, W / 2 - e], mBoite, [], flancNuit, false);
    return g;
  };
  // Les deux boîtes du rayon sont les mêmes que deux du dessus (Évoli blanche, « Aventures ensemble »
  // bleue) : on reprend leurs photos nettes, prises en pleine lumière (celles du rayon, à l'ombre,
  // donnaient des boîtes grises). Carton pelliculé mat, sans reflets irisés ; dessus dessinés.
  const boiteRayon = new THREE.MeshPhysicalMaterial({ map: atlasBoites.texture, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.3 });
  const losanges = (g: CanvasRenderingContext2D, w: number, h: number, encre: string) => {
    g.fillStyle = encre;
    for (let y = 0; y < h * 0.5; y += 12)
      for (let x = (y / 12) % 2 ? 6 : 0; x < w; x += 12) {
        const t = 3.4 * (1 - y / (h * 0.5));
        g.beginPath();
        g.moveTo(x, y + 6 - t);
        g.lineTo(x + t, y + 6);
        g.lineTo(x, y + 6 + t);
        g.lineTo(x - t, y + 6);
        g.fill();
      }
  };
  const dessusEvoli = caseNette(atlasBoites, 320, 262, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, w, h);
    f.addColorStop(0, "#e6e5e9");
    f.addColorStop(1, "#d3d3d9");
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(0, h);
    g.scale(1, -1);
    losanges(g, w, h, "rgba(150,150,165,0.55)");
    g.restore();
    ecrire(g, "COFFRET DRESSEUR D'ÉLITE", 0, h * 0.5, w, "bold %px Arial", 15, "rgba(110,110,125,0.8)", true);
  }).r;
  const dessusAventures = caseNette(atlasBoites, 320, 262, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h);
    f.addColorStop(0, "#263f86");
    f.addColorStop(1, "#2f56a8");
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.lineWidth = 2;
    for (let k = 0; k < 12; k++) {
      g.strokeStyle = `rgba(${k % 3 ? "70,200,200" : "150,120,220"},0.45)`;
      g.beginPath();
      g.arc(w * 0.5, h * 1.6, 120 + k * 22, Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
    }
    ecrire(g, "AVENTURES", 0, h * 0.62, w, "italic 900 %px Arial", 40, "#f2f4fa", true);
    ecrire(g, "ENSEMBLE", 0, h * 0.8, w, "italic 900 %px Arial", 34, "#f2f4fa", true);
  }).r;
  const flancBlanc = caseNette(atlasBoites, 32, 32, (g, w, h) => {
    g.fillStyle = "#dcdce1";
    g.fillRect(0, 0, w, h);
  }).r;
  boiteCartes(petitesBoites, 1, [0.07, 0.24], [yb2, yb2 + 0.125], [1.958, 2.166], 0.015, flancBlanc, 0, { dessus: dessusEvoli, matiere: boiteRayon });
  boiteCartes(petitesBoites, 0, [0.07, 0.24], [yb2, yb2 + 0.125], [1.738, 1.948], -0.02, flancNuit, 0, { dessus: dessusAventures, matiere: boiteRayon });

  const poches = objet(scene, "poches");
  const titres = ["HERNANI", "CANDIDE", "LE CID", "BEL-AMI", "PHÈDRE", "ANTIGONE", "LES FAUX-MONNAYEURS", "L'ÉTRANGER", "MADAME BOVARY", "LE HORLA", "GERMINAL", "LA PESTE", "NOTRE-DAME DE PARIS", "LA PRINCESSE DE CLÈVES", "BARJAVEL", "ZOLA"];
  const fondsPoche = ["#efe9dc", "#a83a3a", "#ece5d6", "#86302f", "#e6dfcf", "#efe9dc", "#b85a2a", "#e6c95a", "#ece5d6", "#2a4568", "#efe9dc", "#e6dfcf", "#ebe4d4", "#35603f", "#efe9dc", "#d8d2c4"];
  // Rangés depuis le montant côté fenêtre : les derniers, près de la boîte, s'affaissent sur les autres (photo)
  rangee(
    poches,
    1.345,
    1.725,
    yb2,
    0.225,
    titres.map((t, i): Livre => {
      const fond = fondsPoche[i % fondsPoche.length];
      const clair = ["#efe9dc", "#ece5d6", "#e6dfcf", "#e6c95a", "#ebe4d4", "#d8d2c4"].includes(fond);
      return {
        ep: 0.012 + ((i * 7) % 4) * 0.004,
        h: 0.175 + ((i * 5) % 5) * 0.003,
        fond,
        texte: t,
        encre: clair ? "#2a2a2d" : "#ffffff",
        bandeau: clair && i % 2 === 0 ? "#b3262e" : undefined,
        prof: 0.11 + ((i * 3) % 3) * 0.004,
        bas: clair ? (i % 3 ? "FOLIO" : "Larousse") : "Poche",
        style: "poche",
        // Les quatre derniers penchent de 5 à 12°
        penche: i >= 12 ? 0.09 + (i - 12) * 0.04 : undefined,
      };
    }),
    0.01,
  );

  // Étui à lunettes rigide en similicuir noir, couché sur l'étagère devant les livres de poche
  const etui = objet(scene, "etui");
  const cuir = texture(128, 128, (g, l, h) => {
    grain(g, l, h, 128, 60, 2);
    g.globalAlpha = 0.35;
    for (let k = 0; k < 400; k++) {
      g.fillStyle = alea() > 0.5 ? "#606060" : "#a0a0a0";
      g.beginPath();
      g.arc(alea() * l, alea() * h, entre(0.8, 2), 0, Math.PI * 2);
      g.fill();
    }
  }, false);
  cuir.wrapS = cuir.wrapT = THREE.RepeatWrapping;
  cuir.repeat.set(3, 3);
  const similicuir = mat("#1d1d20", { roughness: 0.6, bumpMap: cuir, bumpScale: 0.5 });
  // Étui façon Ray-Ban : debout sur sa tranche plate, profil en miche (dessus bombé, bouts arrondis),
  // plus épais en bas qu'en haut ; il s'appuie en arrière contre les livres de poche, son médaillon
  // doré vers la pièce, côté porte.
  {
    const prof = new THREE.Shape();
    prof.moveTo(-0.066, 0);
    prof.lineTo(0.066, 0);
    prof.bezierCurveTo(0.074, 0, 0.074, 0.014, 0.07, 0.026);
    prof.bezierCurveTo(0.062, 0.041, 0.03, 0.044, 0, 0.044);
    prof.bezierCurveTo(-0.03, 0.044, -0.062, 0.041, -0.07, 0.026);
    prof.bezierCurveTo(-0.074, 0.014, -0.074, 0, -0.066, 0);
    let geo: THREE.BufferGeometry = new THREE.ExtrudeGeometry(prof, { depth: 0.018, bevelEnabled: true, bevelSize: 0.011, bevelThickness: 0.0135, bevelSegments: 6, curveSegments: 16 });
    geo.deleteAttribute("normal");
    geo.deleteAttribute("uv");
    geo = mergeVertices(geo, 1e-5);
    geo.center();
    geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const uvs: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      // Plus mince vers le haut (la coque se referme en biseau)
      const t = (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y);
      pos.setZ(i, pos.getZ(i) * (1 - 0.5 * Math.pow(t, 1.4)));
      uvs.push(pos.getX(i) * 8, pos.getY(i) * 8 + pos.getZ(i) * 8);
    }
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    // L'épaisseur (z de l'extrusion) devient x ; la longueur (x du profil) devient z ; puis il penche
    geo.rotateY(-Math.PI / 2);
    geo.rotateZ(0.26);
    geo.computeBoundingBox();
    const b2 = geo.boundingBox!;
    geo.translate(0, -b2.min.y, 0);
    geo.computeVertexNormals();
    const g = new THREE.Group();
    // Le haut touche le devant des livres de poche (x = 0,228)
    g.position.set(0.229 - b2.min.x, yb2, 1.518);
    g.rotation.y = 0.05;
    etui.add(g);
    const coque = maille(g, geo, similicuir, [0, 0, 0]);
    // Médaillon : anneau doré et signature, posé sur la face avant (trouvée par un rayon)
    g.updateMatrixWorld(true);
    const rayon = new THREE.Raycaster(new THREE.Vector3(0.4, yb2 + 0.045, 1.518 + 0.052), new THREE.Vector3(-1, 0, 0));
    const touche = rayon.intersectObject(coque)[0];
    if (touche?.face) {
      const n = touche.face.normal.clone().transformDirection(coque.matrixWorld);
      const logo = texture(128, 128, (c, l, h) => {
        c.clearRect(0, 0, l, h);
        c.strokeStyle = "#c9a85a";
        c.lineWidth = 5;
        c.beginPath();
        c.arc(l / 2, h / 2, l / 2 - 6, 0, Math.PI * 2);
        c.stroke();
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(l / 2, h / 2, l / 2 - 13, 0, Math.PI * 2);
        c.stroke();
        c.save();
        c.translate(l / 2, h / 2);
        c.rotate(-0.25);
        c.font = "italic bold 30px Georgia, serif";
        c.textAlign = "center";
        c.fillStyle = "#d4b468";
        c.fillText("Ray-Ban", 0, 10);
        c.restore();
      });
      const disque = new THREE.Mesh(
        new THREE.PlaneGeometry(0.026, 0.026),
        new THREE.MeshStandardMaterial({ map: logo, transparent: true, depthWrite: false, metalness: 0.6, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }),
      );
      disque.position.copy(touche.point).addScaledVector(n, 0.0004);
      disque.lookAt(disque.position.clone().add(n));
      disque.userData.garder = true;
      etui.add(disque);
    }
  }

  // ——— Par terre sous le porte-à-faux : albums « Les enfants de la Résistance », chiffon turquoise ———
  const bd = objet(scene, "bd");
  // Couverture (24 × 32 cm réduite à 22,5 × 30) : titre en haut, illustration peinte en sépia
  const couvBd = texture(480, 640, (g, L, H) => {
    const fond = g.createLinearGradient(0, 0, 0, H);
    fond.addColorStop(0, "#cbbfa8");
    fond.addColorStop(1, "#b5a78f");
    g.fillStyle = fond;
    g.fillRect(0, 0, L, H);
    // Illustration : ciel pâle, toits d'un village, trois enfants, un casque allemand
    const ciel = g.createLinearGradient(0, 150, 0, 560);
    ciel.addColorStop(0, "#d8ccb2");
    ciel.addColorStop(1, "#a89880");
    g.fillStyle = ciel;
    g.fillRect(22, 150, L - 44, 430);
    g.fillStyle = "#7d6e58";
    g.beginPath();
    g.moveTo(22, 420);
    for (const [x, y] of [[60, 380], [95, 395], [120, 350], [160, 372], [200, 330], [235, 360], [270, 345], [300, 372], [350, 340], [400, 380], [458, 360]]) g.lineTo(x, y);
    g.lineTo(458, 580);
    g.lineTo(22, 580);
    g.fill();
    // Clocher
    g.fillRect(196, 250, 22, 100);
    g.beginPath();
    g.moveTo(190, 252);
    g.lineTo(207, 205);
    g.lineTo(224, 252);
    g.fill();
    // Les enfants : têtes, vestes, un béret
    const enfant = (x: number, y: number, s: number, veste: string, peau: string) => {
      g.fillStyle = veste;
      g.beginPath();
      g.moveTo(x - 40 * s, y + 170 * s);
      g.quadraticCurveTo(x - 44 * s, y + 50 * s, x, y + 40 * s);
      g.quadraticCurveTo(x + 44 * s, y + 50 * s, x + 40 * s, y + 170 * s);
      g.fill();
      g.fillStyle = peau;
      g.beginPath();
      g.ellipse(x, y, 22 * s, 27 * s, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#3e352c";
      g.beginPath();
      g.ellipse(x, y - 18 * s, 23 * s, 12 * s, 0, Math.PI, Math.PI * 2);
      g.fill();
    };
    enfant(140, 420, 1.05, "#5b4b3b", "#d9b896");
    enfant(250, 400, 1.15, "#4d5560", "#dcbc9a");
    enfant(355, 430, 1.0, "#6e5a3e", "#d4b28e");
    g.fillStyle = "#5d6352";
    g.beginPath();
    g.ellipse(395, 215, 52, 30, -0.15, Math.PI, Math.PI * 2);
    g.fill();
    g.fillRect(340, 210, 112, 9);
    // Touches de pinceau sur toute l'image
    for (let k = 0; k < 500; k++) {
      g.fillStyle = `rgba(${choix(["70,58,44", "236,226,204", "120,104,82"])},${entre(0.04, 0.12)})`;
      g.fillRect(entre(22, L - 44), entre(150, 570), entre(4, 18), entre(2, 7));
    }
    // Titre, lettres sombres cernées de clair, comme sur la photo
    ecrire(g, "LES ENFANTS DE LA", 30, 52, L - 60, "bold %px Arial Narrow, Arial, sans-serif", 34, "#3a342d", true);
    g.font = "900 92px Arial Narrow, Arial, sans-serif";
    g.textAlign = "center";
    g.lineWidth = 7;
    g.strokeStyle = "#e9e1cf";
    g.strokeText("RÉSISTANCE", L / 2, 132, L - 40);
    g.fillStyle = "#35302b";
    g.fillText("RÉSISTANCE", L / 2, 132, L - 40);
    g.textAlign = "left";
    ecrire(g, "Dugomier · Ers", 26, H - 30, 200, "%px Arial", 20, "#3a342d");
    ecrire(g, "LE LOMBARD", L - 150, H - 30, 130, "bold %px Arial", 18, "#3a342d");
    // Usure : coins et bords frottés, voile de poussière
    for (let k = 0; k < 900; k++) {
      const bordX = alea() < 0.5;
      const x = bordX ? (alea() < 0.5 ? entre(0, 14) : entre(L - 14, L)) : entre(0, L);
      const y = bordX ? entre(0, H) : alea() < 0.5 ? entre(0, 14) : entre(H - 14, H);
      g.fillStyle = `rgba(238,230,214,${entre(0.1, 0.4)})`;
      g.fillRect(x, y, 2, 2);
    }
    g.fillStyle = "rgba(220,214,200,0.08)";
    g.fillRect(0, 0, L, H);
  });
  const bdCouv = new THREE.MeshStandardMaterial({ map: couvBd, roughness: 0.62 });
  const bdCarton = mat("#b3a68f", { roughness: 0.7 });
  const bdDos = mat("#a3957d", { roughness: 0.65 });
  // Tranche des pages : crème, avec les lignes des cahiers
  const lignesPages = texture(256, 16, (g, l, h) => {
    g.fillStyle = "#e8e0cc";
    g.fillRect(0, 0, l, h);
    for (let y = 0; y < h; y++) {
      g.fillStyle = `rgba(120,104,80,${entre(0.04, 0.2)})`;
      g.fillRect(0, y, l, 0.6);
    }
  });
  lignesPages.wrapS = THREE.RepeatWrapping;
  const pagesBd = mat("#ffffff", { map: lignesPages, roughness: 0.9 });
  // Albums couchés, cartonnés : deux plats qui débordent de 3 mm, le bloc des pages en retrait, le dos
  // côté porte. Le haut de la couverture est vers le mur, le titre se lit vers la fenêtre.
  const epBd = 0.0108;
  for (let k = 0; k < 4; k++) {
    const a = new THREE.Group();
    a.position.set(0.168 + entre(-0.006, 0.006), k * epBd, 2.072 + entre(-0.005, 0.005));
    a.rotation.y = Math.PI / 2 + entre(-0.03, 0.03);
    bd.add(a);
    const plat = 0.0017;
    pave(a, [-0.1125, 0.1125], [epBd - plat, epBd], [-0.15, 0.15], [bdCarton, bdCarton, bdCouv, bdCarton, bdCarton, bdCarton]);
    pave(a, [-0.1125, 0.1125], [0, plat], [-0.15, 0.15], bdCarton);
    pave(a, [-0.1125, -0.1098], [plat, epBd - plat], [-0.15, 0.15], bdDos);
    pave(a, [-0.1098, 0.1095], [plat, epBd - plat], [-0.147, 0.147], pagesBd, false);
  }
  const dessusBd = 4 * epBd;
  // Chiffon en microfibre plié, posé à plat sur la moitié côté fenêtre de l'album du dessus : bords
  // irréguliers, deux ou trois plis larges et quelques ondulations ; il ne flotte nulle part.
  {
    const motif = texture(512, 512, (g, l, h) => {
      g.fillStyle = "#5d9fa6";
      g.fillRect(0, 0, l, h);
      for (let k = 0; k < 2500; k++) {
        g.fillStyle = `rgba(${alea() < 0.5 ? "255,255,255" : "20,60,70"},${entre(0.02, 0.07)})`;
        g.fillRect(entre(0, l), entre(0, h), entre(1, 4), entre(1, 4));
      }
      // Grand logo blanc imprimé, coupé par le pli
      g.save();
      g.translate(l * 0.55, h * 0.55);
      g.rotate(-0.5);
      g.font = "italic 900 150px Arial, sans-serif";
      g.textAlign = "center";
      g.fillStyle = "rgba(226,236,236,0.8)";
      g.fillText("ARTENGO", 0, 40);
      g.restore();
    });
    const chiffon = tissu("#ffffff", { map: motif, roughness: 0.96, sheen: 0.35, sheenColor: new THREE.Color("#8fc4c9"), side: THREE.DoubleSide, normalScale: new THREE.Vector2(0.9, 0.9) });
    // Rectangle de 17 × 15 cm, bords déformés ; repère : u vers la pièce (x), v vers la porte (z)
    const x0 = 0.075;
    const z0 = 1.948;
    const lx = 0.17;
    const lz = 0.15;
    const bordAlbum = { z: 1.962, x: 0.318 };
    const ph = [alea() * 6, alea() * 6, alea() * 6, alea() * 6];
    const plis: [number, number, number, number, number][] = [
      // centre u, centre v, direction, hauteur (m), largeur
      [0.45, 0.4, 0.7, 0.006, 0.09],
      [0.7, 0.72, -0.4, 0.004, 0.07],
      [0.25, 0.75, 1.9, 0.003, 0.06],
    ];
    const geoC = new THREE.PlaneGeometry(1, 1, 40, 40);
    const p = geoC.attributes.position as THREE.BufferAttribute;
    const uv = geoC.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      // Contour irrégulier : les bords ondulent de ±1 cm
      const du = 0.012 * Math.sin(v * 7 + ph[0]) * (u < 0.5 ? 1 - 2 * u : 2 * u - 1);
      const dv = 0.012 * Math.sin(u * 6 + ph[1]) * (v < 0.5 ? 1 - 2 * v : 2 * v - 1);
      const x = x0 + u * lx + du;
      let z = z0 + (1 - v) * lz + dv;
      let y = dessusBd + 0.0012;
      for (const [cu, cv, a, hh, w] of plis) {
        const trav = -(u - cu) * Math.sin(a) + (v - cv) * Math.cos(a);
        const long = (u - cu) * Math.cos(a) + (v - cv) * Math.sin(a);
        y += hh * Math.exp(-(trav * trav) / (w * w)) * Math.exp(-(long * long) / 0.12);
      }
      y += 0.0012 * Math.sin(u * 23 + v * 9 + ph[2]) * Math.sin(v * 17 - u * 5 + ph[3]);
      // Un coin qui rebique un peu
      y += 0.004 * Math.max(0, u + v - 1.55) / 0.45;
      // Au-delà du bord de l'album (côté fenêtre), le tissu retombe à la verticale dans le jour
      const deborde = bordAlbum.z - z;
      if (deborde > 0) {
        y -= deborde * 1.6;
        z = bordAlbum.z - deborde * 0.25;
      }
      const debordeX = x - bordAlbum.x;
      if (debordeX > 0) y -= debordeX * 1.8;
      p.setXYZ(i, x, Math.max(0.003, y), z);
    }
    geoC.computeVertexNormals();
    maille(bd, geoC, chiffon, [0, 0, 0]);
  }
  // ——— Niveau du bas : série Cherub, La Voie lactée, boîtes en plastique ———
  const yBas = 0.02 + ep;
  const cherub = objet(scene, "cherub");
  const titresCherub = ["#f2c230", "#5fbf6a", "#e05a9a", "#5fc9c4", "#f28a3a", "#9a7fe0", "#e05a5a", "#7fd06a", "#5fa8e0", "#f2c230", "#e05a9a"];
  const sousTitres = ["100 JOURS EN ENFER", "TRAFIC", "ARMES", "LA VAGUE", "PROFIL", "LE CLAN", "CODE ROUGE", "L'ÉPREUVE", "CRASH", "LE COMMANDO", "BLACK FRIDAY"];
  rangee(cherub, 1.928, 1.57, yBas, 0.282, [
    // Tomes un peu inégaux (épaisseur, hauteur ±3 mm), le 7e sorti d'un centimètre
    ...titresCherub.map((c, i): Livre => ({ ep: 0.024 + ((i * 7) % 3) * 0.0012, h: 0.195 + (((i * 7) % 5) - 2) * 0.0015, fond: "#121214", texte: sousTitres[i], encre: c, haut: String(i + 1), style: "cherub", prof: 0.135, sorti: i === 6 ? 0.01 : 0 })),
    { ep: 0.032, h: 0.21, fond: "#1b1c22", texte: "LA VOIE LACTÉE", encre: "#f2f2f2", style: "serif", prof: 0.19 },
    { ep: 0.02, h: 0.19, fond: "#2c3a52", texte: "ATLAS", encre: "#e8d9b8", prof: 0.15, penche: 0.07 },
  ]);

  // Deux boîtes en plastique transparent empilées, au bout côté fenêtre
  const boitePlastique = objet(scene, "boite-plastique");
  const plastique = new THREE.MeshPhysicalMaterial({ color: "#e6edf2", roughness: 0.1, transparent: true, opacity: 0.22, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.08 });
  // Les arêtes du plastique moulé paraissent plus épaisses et plus opaques
  const areteP = new THREE.MeshPhysicalMaterial({ color: "#dfe6ec", roughness: 0.15, transparent: true, opacity: 0.6, depthWrite: false, clearcoat: 1 });
  const couvercleP = new THREE.MeshPhysicalMaterial({ color: "#dfe7ee", roughness: 0.18, transparent: true, opacity: 0.5, depthWrite: false, clearcoat: 1 });
  const boiteP = (y0: number, contenu: (y: number) => void) => {
    const x: Bornes = [0.045, 0.27];
    const z: Bornes = [1.446, 1.566];
    maille(boitePlastique, new RoundedBoxGeometry(x[1] - x[0], 0.062, z[1] - z[0], 2, 0.009), plastique, [(x[0] + x[1]) / 2, y0 + 0.031, (z[0] + z[1]) / 2], undefined, false).userData.garder = true;
    // Couvercle à rebord, plus opaque
    maille(boitePlastique, new RoundedBoxGeometry(x[1] - x[0] + 0.006, 0.008, z[1] - z[0] + 0.006, 2, 0.003), couvercleP, [(x[0] + x[1]) / 2, y0 + 0.066, (z[0] + z[1]) / 2], undefined, false).userData.garder = true;
    // Arêtes verticales et du bas, 3 mm
    const a = 0.003;
    for (const xx of [x[0] + 0.004, x[1] - 0.004])
      for (const zz of [z[0] + 0.004, z[1] - 0.004]) pave(boitePlastique, [xx - a / 2, xx + a / 2], [y0 + 0.004, y0 + 0.058], [zz - a / 2, zz + a / 2], areteP, false).userData.garder = true;
    for (const zz of [z[0] + 0.0015, z[1] - 0.0015]) pave(boitePlastique, [x[0] + 0.006, x[1] - 0.006], [y0, y0 + a], [zz - a / 2, zz + a / 2], areteP, false).userData.garder = true;
    for (const xx of [x[0] + 0.0015, x[1] - 0.0015]) pave(boitePlastique, [xx - a / 2, xx + a / 2], [y0, y0 + a], [z[0] + 0.006, z[1] - 0.006], areteP, false).userData.garder = true;
    contenu(y0 + 0.002);
  };
  boiteP(yBas, (y) => {
    // Paquets de cartes, câble enroulé, petit chargeur blanc
    for (let k = 0; k < 4; k++) pave(boitePlastique, [0.06 + k * 0.004, 0.125 + k * 0.004], [y, y + 0.022 + (k % 2) * 0.008], [1.455 + k * 0.022, 1.474 + k * 0.022], mat(choix(["#2f4f8a", "#e9e4da", "#7a2c2c", "#c9c4ba"]), { roughness: 0.6 }));
    const cable = maille(boitePlastique, new THREE.TorusGeometry(0.03, 0.0025, 6, 28), mat("#151517", { roughness: 0.5 }), [0.2, y + 0.004, 1.505], [Math.PI / 2, 0, 0]);
    cable.scale.set(1, 1.3, 1);
    maille(boitePlastique, new THREE.TorusGeometry(0.024, 0.0025, 6, 28), mat("#151517", { roughness: 0.5 }), [0.205, y + 0.009, 1.502], [Math.PI / 2 + 0.1, 0, 0.3]);
    pave(boitePlastique, [0.15, 0.175], [y, y + 0.025], [1.52, 1.548], mat("#f2f2f0", { roughness: 0.4 }));
    // Câble blanc en vrac et cartes à jouer éparses
    const fil = new THREE.CatmullRomCurve3(
      [
        [0.07, 0.003, 1.535],
        [0.1, 0.012, 1.555],
        [0.14, 0.006, 1.535],
        [0.12, 0.016, 1.505],
        [0.165, 0.009, 1.49],
        [0.235, 0.004, 1.52],
        [0.25, 0.012, 1.55],
      ].map(([a, b, c]) => new THREE.Vector3(a, y + b, c)),
    );
    maille(boitePlastique, new THREE.TubeGeometry(fil, 40, 0.0018, 5, false), mat("#ecebe6", { roughness: 0.45 }), [0, 0, 0], undefined, false);
    for (let k = 0; k < 3; k++) {
      const c = pave(boitePlastique, [-0.0315, 0.0315], [0, 0.0004], [-0.044, 0.044], mat(choix(["#f4f1ea", "#e8e2d2"]), { roughness: 0.7 }), false);
      // Posées en éventail sur les câbles enroulés, sans dépasser des parois
      c.position.set(0.21 + (k - 1) * 0.004, y + 0.016 + k * 0.0006, 1.505 + (k - 1) * 0.004);
      c.rotation.set(0.03, Math.PI / 2 + (k - 1) * 0.15, 0.02);
    }
  });
  boiteP(yBas + 0.075, (y) => {
    for (let k = 0; k < 3; k++) {
      const f = pave(boitePlastique, [-0.07, 0.07], [0, 0.003], [-0.045, 0.045], mat(choix(["#f4f1ea", "#dfe8f0", "#f2d86a"]), { roughness: 0.8 }), false);
      f.position.set(0.13 + k * 0.02, y + k * 0.004, 1.505);
      f.rotation.y = entre(-0.3, 0.3);
    }
    pave(boitePlastique, [0.2, 0.25], [y, y + 0.03], [1.47, 1.54], mat("#3a6a9a", { roughness: 0.5 }));
  });

  // ——— Dessus : neuf boîtes de cartes, pièce, dés, boîte ronde, support, Zweig, plante ———
  const boites = objet(scene, "boites");
  const yh = N.haut + ep;
  const W = 0.25;
  const Hb = 0.13;
  const placement = [
    [2.47, 0.0, -0.01],
    [2.22, 0.01, 0.015],
    [1.97, 0.005, -0.01],
    [2.46, 0.0, 0.012],
    [2.21, 0.0, -0.008],
    [1.96, 0.0, 0.01],
    [2.5, 0.0, 0.02],
    [2.25, 0.0, -0.012],
    [1.98, 0.0, 0.008],
  ];
  const flancsHaut = [flancLogo, flancNuit, flancNuit, flancZenith, flancNuit, flancNuit, flancLogo, flancNuit, flancLogo];
  // Dessus de la rangée du haut (les seuls visibles) : la couleur du bord et un motif, sans étirer la photo
  const dessusHoOh = caseNette(atlasBoites, 320, 262, (g, w, h) => {
    const f = g.createLinearGradient(0, h, w, 0);
    f.addColorStop(0, "#8fc3e6");
    f.addColorStop(1, "#b9dcf0");
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(240,200,90,0.55)";
    g.lineWidth = 3;
    for (let k = 0; k < 9; k++) {
      g.beginPath();
      g.moveTo(w * (0.1 + k * 0.1), h);
      g.quadraticCurveTo(w * (0.3 + k * 0.08), h * 0.55, w * (0.55 + k * 0.05), h * 0.25);
      g.stroke();
    }
    g.strokeStyle = "rgba(200,40,70,0.5)";
    g.lineWidth = 2;
    g.strokeRect(10, 10, w - 20, h - 20);
  }).r;
  const dessusHaut: Record<number, Rect> = { 0: dessusAventures, 1: dessusEvoli, 2: dessusHoOh };
  placement.forEach(([zHaut, dx, rot], i) => {
    const rang = Math.floor(i / 3);
    const y0 = yh + rang * (Hb + 0.0015);
    const n = [6, 7, 8, 3, 4, 5, 0, 1, 2][i];
    boiteCartes(boites, n, [0.035 + dx, 0.175 + dx], [y0, y0 + Hb], [zHaut - W, zHaut - 0.004], rot, flancsHaut[i], 0, rang === 2 ? { dessus: dessusHaut[n] } : {});
  });

  // Jeton noir à bord relevé, sachet zip de dés, petite pastille blanche
  const piece = objet(scene, "piece");
  const faceJeton = texture(256, 256, (g, l, h) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, l, h);
    g.strokeStyle = "#b0b0b0";
    g.lineWidth = 3;
    for (const r of [0.62, 0.66]) {
      g.beginPath();
      g.arc(l / 2, h / 2, (r * l) / 2, 0, Math.PI * 2);
      g.stroke();
    }
    // Emblème en relief : boule partagée en deux
    g.fillStyle = "#c0c0c0";
    g.beginPath();
    g.arc(l / 2, h / 2, l * 0.18, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#606060";
    g.fillRect(l * 0.32, h / 2 - 5, l * 0.36, 10);
    g.beginPath();
    g.arc(l / 2, h / 2, l * 0.06, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#c0c0c0";
    g.beginPath();
    g.arc(l / 2, h / 2, l * 0.035, 0, Math.PI * 2);
    g.fill();
  }, false);
  // Jeton en plastique noir mat (pas du métal), Poké Ball en relief
  const jetonMat = mat("#222326", { metalness: 0, roughness: 0.62, bumpMap: faceJeton, bumpScale: 1.6 });
  {
    const r = 0.031;
    const profil: [number, number][] = [
      [0, 0],
      [r - 0.002, 0],
      [r, 0.0012],
      [r, 0.0042],
      [r - 0.0012, 0.0048],
      [r - 0.004, 0.0048],
      [r - 0.0048, 0.0036],
      [0.0001, 0.0036],
    ];
    maille(piece, geoTour(profil, 36, r), jetonMat, [0.236, yh, 2.31]);
  }
  // Dés de dégâts (d6 de 14 mm marbrés gris-vert, chiffres blancs : 10, 50, 60…) et un d6 bleu nuit à
  // points blancs, couchés en deux rangs dans un sachet zip transparent (photo du dessus)
  const atlasDes = new Atlas(512, 256);
  const marbrer = (g: CanvasRenderingContext2D, w: number, h: number) => {
    g.fillStyle = "#5e9693";
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 9; k++) {
      g.strokeStyle = `rgba(${choix(["190,222,216", "52,92,94", "140,186,180", "120,132,138"])},${entre(0.25, 0.6)})`;
      g.lineWidth = entre(2, 6);
      g.beginPath();
      let x = alea() * w;
      let y = alea() * h;
      g.moveTo(x, y);
      for (let j = 0; j < 4; j++) {
        x += entre(-20, 20);
        y += entre(-20, 20);
        g.quadraticCurveTo(x + entre(-10, 10), y + entre(-10, 10), x, y);
      }
      g.stroke();
    }
  };
  const facesMarbre = ["10", "50", "60", "70", "100", "110"].map((n) =>
    caseNette(atlasDes, 64, 64, (g, w, h) => {
      marbrer(g, w, h);
      ecrire(g, n, 4, h * 0.64, w - 8, "bold %px Arial", n.length > 2 ? 26 : 32, "#f4f4f0", true);
    }).r,
  );
  const facesBleues = [1, 2, 3, 4, 5, 6].map((n) =>
    caseNette(atlasDes, 64, 64, (g, w, h) => {
      g.fillStyle = "#1f3270";
      g.fillRect(0, 0, w, h);
      const points: Record<number, [number, number][]> = {
        1: [[0.5, 0.5]],
        2: [[0.28, 0.28], [0.72, 0.72]],
        3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]],
        4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
        5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]],
        6: [[0.28, 0.22], [0.72, 0.22], [0.28, 0.5], [0.72, 0.5], [0.28, 0.78], [0.72, 0.78]],
      };
      g.fillStyle = "#f2f2ee";
      for (const [x, y] of points[n]) {
        g.beginPath();
        g.arc(x * w, y * h, w * 0.075, 0, Math.PI * 2);
        g.fill();
      }
    }).r,
  );
  const deMat = new THREE.MeshPhysicalMaterial({ map: atlasDes.texture, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.15 });
  const cote = 0.0145;
  const sacX = 0.232;
  const sacZ = 2.19;
  // Deux rangs serrés (x vers la pièce, z vers la porte), le bleu dans un coin
  const posDes: [number, number, number][] = [
    [-0.012, -0.016, 0.2],
    [-0.012, 0.0, -0.1],
    [-0.012, 0.016, 0.35],
    [0.004, -0.018, -0.25],
    [0.004, -0.002, 0.05],
    [0.004, 0.015, -0.4],
    [0.02, -0.008, 0.15],
    [0.021, 0.009, -0.05],
  ];
  posDes.forEach(([dx, dz, rot], k) => {
    const faces = k === 2 ? facesBleues : facesMarbre;
    // Chaque dé montre une face différente sur le dessus
    const tour = k % 6;
    const ordre = [0, 1, 2, 3, 4, 5].map((j) => faces[(j + tour) % 6]);
    const x = sacX + dx + entre(-0.0015, 0.0015);
    const z = sacZ + dz + entre(-0.0015, 0.0015);
    const de = paveAtlasArrondi(piece, [x - cote / 2, x + cote / 2], [yh, yh + cote], [z - cote / 2, z + cote / 2], deMat, ordre, ordre[0], 0.0022);
    de.rotation.y = rot;
    posDes[k] = [x, z, rot];
  });
  // Sachet zip : film qui retombe sur les dés et se plisse autour, bande de fermeture blanche
  {
    const L = 0.085;
    const Pz = 0.095;
    const geoSac = new THREE.PlaneGeometry(L, Pz, 34, 38);
    geoSac.rotateX(-Math.PI / 2);
    const p = geoSac.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = sacX + 0.004 + p.getX(i);
      const z = sacZ + p.getZ(i);
      let y = 0.0009;
      for (const [cx, cz, rot] of posDes) {
        const lx = (x - cx) * Math.cos(rot) - (z - cz) * Math.sin(rot);
        const lz = (x - cx) * Math.sin(rot) + (z - cz) * Math.cos(rot);
        const d = Math.max(Math.abs(lx), Math.abs(lz)) - cote / 2;
        y = Math.max(y, (cote + 0.0005) * (d < 0 ? 1 : Math.exp(-(d * d) / (2 * 0.005 * 0.005))));
      }
      y += 0.0007 * Math.sin(x * 900 + 1) * Math.sin(z * 700) + 0.0004 * Math.sin(x * 2300 + z * 1700);
      p.setXYZ(i, x, yh + Math.max(0.0006, y), z);
    }
    geoSac.computeVertexNormals();
    const film = new THREE.MeshPhysicalMaterial({ color: "#f4f6f7", roughness: 0.15, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1 });
    maille(piece, geoSac, film, [0, 0, 0], undefined, false).userData.garder = true;
    // Bande de fermeture (côté porte) et étiquette imprimée sur le film
    const zZip = sacZ + Pz / 2 - 0.006;
    pave(piece, [sacX + 0.004 - L / 2, sacX + 0.004 + L / 2], [yh + 0.0006, yh + 0.0022], [zZip - 0.003, zZip + 0.003], new THREE.MeshStandardMaterial({ color: "#eef0f1", roughness: 0.35, transparent: true, opacity: 0.7, depthWrite: false }), false).userData.garder = true;
  }
  maille(piece, new THREE.SphereGeometry(0.0055, 14, 8), mat("#f6f6f4", { roughness: 0.5 }), [0.24, yh + 0.0018, 2.065]).scale.set(1, 0.34, 1);

  // Boîte ronde en acier poli, fermée, un anneau et une clé posés dessus ; support noir en L plus loin
  const boiteRonde = objet(scene, "boite-ronde");
  // Acier brossé satiné : stries concentriques (le v du tour suit le profil) et quelques rayures
  const stries = texture(64, 512, (g, l, h) => {
    for (let y = 0; y < h; y++) {
      const v = Math.round(entre(195, 255));
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, y, l, 1);
    }
    g.strokeStyle = "rgb(130,130,130)";
    for (let k = 0; k < 14; k++) {
      g.lineWidth = entre(0.5, 1.2);
      g.beginPath();
      const x = entre(0, l);
      const y = entre(0, h);
      g.moveTo(x, y);
      g.lineTo(x + entre(-20, 20), y + entre(-30, 30));
      g.stroke();
    }
  }, false);
  stries.wrapS = stries.wrapT = THREE.RepeatWrapping;
  const acier = new THREE.MeshPhysicalMaterial({ color: "#c9ccd0", metalness: 1, roughness: 0.34, roughnessMap: stries, bumpMap: stries, bumpScale: 0.05, anisotropy: 0.6 });
  {
    const bx = 0.218;
    const bz = 1.885;
    const r = 0.036;
    const profil: [number, number][] = [
      [0, 0],
      [r - 0.002, 0],
      [r, 0.0018],
      [r, 0.0185],
      [r - 0.0009, 0.0192],
      [r - 0.0009, 0.0198],
      [r + 0.0006, 0.0203],
      [r + 0.0006, 0.0272],
      [r - 0.0012, 0.029],
      [r - 0.004, 0.029],
      [r - 0.0048, 0.0284],
      [0.0001, 0.0284],
    ];
    maille(boiteRonde, geoTour(profil, 40, r), acier, [bx, yh, bz]);
    const metal = mat("#a9adb2", { metalness: 1, roughness: 0.42 });
    maille(boiteRonde, new THREE.TorusGeometry(0.0125, 0.0008, 6, 30), metal, [bx - 0.004, yh + 0.0292, bz + 0.006], [Math.PI / 2, 0, 0]);
    // Clé plate : anneau de tête percé, tige, dents
    const cle = new THREE.Shape();
    cle.absarc(0, 0, 0.0105, 0, Math.PI * 2, false);
    const trou = new THREE.Path();
    trou.absarc(-0.004, 0, 0.0028, 0, Math.PI * 2, true);
    cle.holes.push(trou);
    const tige = new THREE.Shape();
    tige.moveTo(0.008, -0.0035);
    tige.lineTo(0.046, -0.0035);
    tige.lineTo(0.05, 0);
    tige.lineTo(0.046, 0.0035);
    for (let k = 0; k < 5; k++) {
      const x = 0.042 - k * 0.006;
      tige.lineTo(x, 0.0035 + (k % 2 ? 0.0018 : 0.003));
      tige.lineTo(x - 0.003, 0.0035);
    }
    tige.lineTo(0.008, 0.0035);
    tige.closePath();
    const laiton = mat("#b8bcc0", { metalness: 1, roughness: 0.4 });
    for (const sh of [cle, tige]) {
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.0018, bevelEnabled: true, bevelSize: 0.0004, bevelThickness: 0.0003, bevelSegments: 1, curveSegments: 14 });
      maille(boiteRonde, geo, laiton, [bx + 0.0058, yh + 0.0290, bz + 0.003], [-Math.PI / 2, 0, 2.3]);
    }
  }
  // Support noir en L (support de téléphone), entre les boîtes et les livres
  pave(boiteRonde, [0.03, 0.09], [yh, yh + 0.008], [1.61, 1.64], noir);
  const dos = pave(boiteRonde, [-0.004, 0.004], [0, 0.05], [-0.015, 0.015], noir);
  dos.position.set(0.04, yh + 0.025, 1.625);
  dos.rotation.z = 0.35;

  // Zweig, Le Joueur d'échecs (poche, couverture rouge mate) sur un autre livre blanc
  const zweig = objet(scene, "zweig");
  const atlasZ = new Atlas(512, 512);
  const couvZweig = caseNette(atlasZ, 220, 340, (g, L, H) => {
    g.fillStyle = "#a9524b";
    g.fillRect(0, 0, L, H);
    ecrire(g, "Stefan Zweig", 20, 34, L - 40, "%px Georgia, serif", 22, "#f3ead8");
    ecrire(g, "Le Joueur", 20, 70, L - 40, "bold %px Georgia, serif", 34, "#f3ead8");
    ecrire(g, "d'échecs", 20, 104, L - 40, "bold %px Georgia, serif", 34, "#f3ead8");
    g.fillStyle = "#6f8a6a";
    g.fillRect(22, 138, L - 44, 170);
    g.fillStyle = "#3e4a3a";
    for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) if ((k + j) % 2) g.fillRect(36 + k * 38, 152 + j * 38, 38, 38);
    g.fillStyle = "#1d1d1d";
    g.fillRect(L - 60, H - 26, 40, 14);
    // Usure : coins blanchis
    g.fillStyle = "rgba(255,255,255,0.25)";
    for (const [x, y] of [
      [0, 0],
      [L - 6, 0],
      [0, H - 6],
      [L - 6, H - 6],
    ])
      g.fillRect(x, y, 6, 6);
  }).r;
  const dosZweig = caseNette(atlasZ, 220, 18, (g, L, H) => {
    g.fillStyle = "#a83c36";
    g.fillRect(0, 0, L, H);
    ecrire(g, "ZWEIG  Le Joueur d'échecs", 6, H / 2, L * 0.8, "bold %px Arial", 11, "#f3ead8");
  }).r;
  const tranchePages = caseNette(atlasZ, 120, 24, (g, L, H) => {
    g.fillStyle = "#efe7d4";
    g.fillRect(0, 0, L, H);
    for (let y = 0; y < H; y += 1.2) {
      g.fillStyle = `rgba(130,110,80,${entre(0.05, 0.25)})`;
      g.fillRect(0, y, L, 0.7);
    }
  }).r;
  const couvBlanc = caseNette(atlasZ, 220, 320, (g, L, H) => {
    g.fillStyle = "#ece8de";
    g.fillRect(0, 0, L, H);
    ecrire(g, "FOLIO", 20, 30, 80, "bold %px Arial", 16, "#2a2a2d");
    g.fillStyle = "#c9c2b2";
    g.fillRect(20, 60, L - 40, 160);
  }).r;
  const matZ = new THREE.MeshStandardMaterial({ map: atlasZ.texture, roughness: 0.86 });
  {
    const b = paveAtlasArrondi(zweig, [-0.0625, 0.0625], [0, 0.018], [-0.099, 0.099], matZ, [tranchePages, dosZweig, couvBlanc, couvBlanc, tranchePages, tranchePages], tranchePages, 0.0018);
    b.position.set(0.193, yh + 0.009, 1.556);
    b.rotation.y = Math.PI / 2 + 0.02;
    const z = paveAtlasArrondi(zweig, [-0.055, 0.055], [0, 0.011], [-0.089, 0.089], matZ, [tranchePages, dosZweig, couvZweig, couvZweig, tranchePages, tranchePages], tranchePages, 0.0012);
    z.position.set(0.198, yh + 0.018 + 0.0055, 1.558);
    z.rotation.y = Math.PI / 2 + 0.1;
  }

  // ——— Plante : pot en terre cuite à bord roulé, soucoupe, tiges nues, feuilles bombées, feuille morte ———
  const plante = objet(scene, "plante");
  const px = 0.17;
  const pz = 1.398;
  // Terre cuite poussiéreuse, moins orange (photo : rouge/bleu = 3,2 seulement)
  const terreCuite = texture(512, 128, (g, l, h) => {
    g.fillStyle = "#94604d";
    g.fillRect(0, 0, l, h);
    // Variations de cuisson
    for (let k = 0; k < 90; k++) {
      g.fillStyle = `rgba(${choix(["110,66,50", "170,118,96", "140,90,72"])},${entre(0.08, 0.2)})`;
      g.beginPath();
      g.ellipse(alea() * l, alea() * h, entre(6, 30), entre(3, 10), 0, 0, Math.PI * 2);
      g.fill();
    }
    // Traces blanches de calcaire sous le bord (v ~ 0,5 à 0,75 du profil)
    for (let k = 0; k < 110; k++) {
      g.fillStyle = `rgba(235,228,215,${entre(0.06, 0.22)})`;
      g.beginPath();
      g.ellipse(alea() * l, h * entre(0.12, 0.42), entre(4, 22), entre(1.5, 6), 0, 0, Math.PI * 2);
      g.fill();
    }
  });
  const potMat = new THREE.MeshStandardMaterial({ map: terreCuite, roughness: 1 });
  terreCuite.wrapS = THREE.RepeatWrapping;
  {
    // Profil du pot (rayon, hauteur) : fond, paroi évasée, bord roulé, intérieur jusqu'à la terre
    const profil: [number, number][] = [
      [0.0001, 0.0075],
      [0.058, 0.0075],
      [0.06, 0.0095],
      [0.077, 0.15],
      [0.077, 0.15],
      [0.086, 0.153],
      [0.088, 0.16],
      [0.088, 0.178],
      [0.085, 0.182],
      [0.078, 0.182],
      [0.076, 0.178],
      [0.073, 0.163],
      [0.067, 0.163],
    ];
    const geo = new THREE.LatheGeometry(
      profil.map(([r, y]) => new THREE.Vector2(r, y)),
      36,
    );
    // v suit la hauteur : le calcaire tombe sur la paroi, juste sous le bord
    const pp0 = geo.attributes.position as THREE.BufferAttribute;
    const uv0 = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pp0.count; i++) uv0.setY(i, pp0.getY(i) / 0.19);
    maille(plante, geo, potMat, [px, yh, pz]);
    // Soucoupe plus pâle
    const sProfil: [number, number][] = [
      [0.0001, 0.0],
      [0.08, 0.0],
      [0.088, 0.004],
      [0.096, 0.019],
      [0.092, 0.02],
      [0.086, 0.007],
      [0.0001, 0.007],
    ];
    maille(plante, new THREE.LatheGeometry(sProfil.map(([r, y]) => new THREE.Vector2(r, y)), 36), mat("#9c6a55", { roughness: 1 }), [px, yh, pz]);
    // Terre, un peu sous le bord
    const terre = new THREE.CircleGeometry(0.069, 24);
    terre.rotateX(-Math.PI / 2);
    const pp = terre.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pp.count; i++) pp.setY(i, 0.003 * Math.sin(pp.getX(i) * 180) * Math.cos(pp.getZ(i) * 150));
    terre.computeVertexNormals();
    maille(plante, terre, mat("#3a2a1c", { roughness: 1 }), [px, yh + 0.1645, pz]);
    // Étiquette de prix collée sur le bord, côté porte
    const etiquette = texture(96, 40, (g, l, h) => {
      g.fillStyle = "#f6f6f2";
      g.fillRect(0, 0, l, h);
      g.fillStyle = "#1a1a1a";
      for (let x = 8; x < l * 0.6; x += entre(1.5, 3)) g.fillRect(x, 6, entre(0.8, 1.8), h * 0.5);
      g.font = "bold 11px Arial";
      g.fillText("3,99", l * 0.64, h * 0.55);
    });
    const et = maille(plante, new THREE.PlaneGeometry(0.036, 0.015, 4, 1), new THREE.MeshStandardMaterial({ map: etiquette, roughness: 0.6 }), [0, 0, 0], undefined, false);
    const ep2 = et.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < ep2.count; i++) {
      const a = ep2.getX(i) / 0.0886;
      ep2.setXYZ(i, Math.sin(a) * 0.0886, ep2.getY(i), Math.cos(a) * 0.0886);
    }
    et.geometry.computeVertexNormals();
    et.position.set(px, yh + 0.169, pz);
    et.rotation.y = 0.7;
  }
  // Feuillage : 3 tiges nues et brunes qui montent, feuilles bombées groupées en haut
  const feuilleTex = texture(128, 256, (g, l, h) => {
    const d = g.createLinearGradient(0, 0, l, 0);
    d.addColorStop(0, "#9ab870");
    d.addColorStop(0.5, "#c9dca0");
    d.addColorStop(1, "#9ab870");
    g.fillStyle = d;
    g.fillRect(0, 0, l, h);
    g.strokeStyle = "rgba(235,245,210,0.75)";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(l / 2, h);
    g.lineTo(l / 2, 0);
    g.stroke();
    g.lineWidth = 1.4;
    for (let k = 1; k < 7; k++) {
      const y = h * (1 - k / 7.5);
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(l / 2, y);
        g.quadraticCurveTo(l / 2 + s * l * 0.25, y - 18, l / 2 + s * l * 0.45, y - 34);
        g.stroke();
      }
    }
    g.fillStyle = "rgba(60,80,30,0.25)";
    g.fillRect(0, 0, 6, h);
    g.fillRect(l - 6, 0, 6, h);
  });
  const vertsFeuilles = ["#7aa84c", "#86b356", "#6c9a42", "#93bd62"].map((c) => mat(c, { map: feuilleTex, roughness: 0.55, side: THREE.DoubleSide }));
  const tigeMat = mat("#5a4a2e", { roughness: 0.85 });
  const petioleMat = mat("#6f7a3a", { roughness: 0.7 });
  const yTerre = yh + 0.165;
  const tiges: Trio[][] = [
    [
      [px - 0.004, yTerre, pz + 0.006],
      [px - 0.012, yTerre + 0.08, pz + 0.01],
      [px - 0.008, yTerre + 0.17, pz + 0.02],
      [px - 0.02, yTerre + 0.24, pz + 0.025],
    ],
    [
      [px + 0.008, yTerre, pz - 0.004],
      [px + 0.018, yTerre + 0.07, pz - 0.014],
      [px + 0.03, yTerre + 0.15, pz - 0.03],
      [px + 0.038, yTerre + 0.21, pz - 0.05],
    ],
    [
      [px + 0.002, yTerre, pz],
      [px - 0.002, yTerre + 0.05, pz - 0.006],
      [px + 0.006, yTerre + 0.11, pz - 0.012],
    ],
  ];
  // Feuillage de Pilea téléchargé (feuilles rondes, comme la vraie), teinté du vert terne des photos.
  const pilea = modele("pilea", { pos: [px - 0.004, yTerre - 0.012, pz + 0.004], hauteur: 0.25, rotation: [0, 0.6, 0] });
  if (pilea) {
    for (const m of materiauxDe(pilea)) {
      const n = m.name.toLowerCase();
      if (n.includes("lambert4")) m.color.setRGB(0.5, 0.54, 0.42);
      else if (n.includes("lambert5")) m.color.setRGB(0.5, 0.42, 0.36);
      else m.color.set("#6f7a3a");
      m.roughness = 0.62;
    }
    plante.add(pilea);
  }
  if (!pilea) for (const t of tiges) {
    const courbe = new THREE.CatmullRomCurve3(t.map((q) => new THREE.Vector3(...q)));
    maille(plante, new THREE.TubeGeometry(courbe, 16, 0.0028, 5, false), tigeMat, [0, 0, 0]);
  }
  // Feuilles : [tige, position le long, direction (rad), montée, longueur, largeur]
  const feuilles: [number, number, number, number, number, number][] = [
    [0, 1.0, 2.6, 0.55, 0.07, 0.045],
    [0, 0.98, 0.9, 0.35, 0.064, 0.04],
    [0, 0.95, -1.8, 0.25, 0.06, 0.038],
    [0, 0.9, 1.9, 0.1, 0.055, 0.034],
    [1, 1.0, -0.9, 0.6, 0.068, 0.044],
    [1, 0.97, -2.4, 0.35, 0.062, 0.04],
    [1, 0.93, 0.4, 0.2, 0.058, 0.037],
    [1, 0.86, -0.2, 0.05, 0.05, 0.032],
    [2, 1.0, 3.6, 0.3, 0.05, 0.033],
    [2, 0.96, 1.2, 0.4, 0.044, 0.029],
  ];
  const q = new THREE.Vector3();
  if (!pilea) feuilles.forEach(([ti, s, dir, monte, L, Wf], k) => {
    const courbe = new THREE.CatmullRomCurve3(tiges[ti].map((p) => new THREE.Vector3(...p)));
    courbe.getPointAt(Math.min(1, s), q);
    // Pétiole qui part de la tige
    const lp = 0.035 + (k % 3) * 0.012;
    const bout: Trio = [q.x + Math.sin(dir) * lp * Math.cos(monte), q.y + lp * Math.sin(monte) + 0.006, q.z + Math.cos(dir) * lp * Math.cos(monte)];
    const pet = new THREE.CatmullRomCurve3([q.clone(), new THREE.Vector3((q.x + bout[0]) / 2, Math.max(q.y, bout[1]) + 0.006, (q.z + bout[2]) / 2), new THREE.Vector3(...bout)]);
    maille(plante, new THREE.TubeGeometry(pet, 6, 0.0013, 4, false), petioleMat, [0, 0, 0]);
    const f = maille(plante, geoFeuille(L * 1.45, Wf * 1.6, 0.3, 0.26 + (k % 3) * 0.06), vertsFeuilles[k % 4], bout);
    f.rotation.set(-monte * 0.6 + 0.15, dir, (k % 2 ? 1 : -1) * 0.25, "YXZ");
  });
  // Feuille morte, brune et recroquevillée, qui pend par-dessus le bord côté fenêtre
  {
    const brun = mat("#3b2c1a", { roughness: 0.9, side: THREE.DoubleSide });
    const attache: Trio = [px + 0.062, yh + 0.185, pz - 0.07];
    const pet = new THREE.CatmullRomCurve3([new THREE.Vector3(px + 0.02, yTerre + 0.004, pz - 0.02), new THREE.Vector3(px + 0.046, yh + 0.19, pz - 0.052), new THREE.Vector3(...attache)]);
    maille(plante, new THREE.TubeGeometry(pet, 8, 0.0012, 4, false), mat("#4a3a22", { roughness: 0.9 }), [0, 0, 0]);
    const f = maille(plante, geoFeuille(0.068, 0.046, 0.8, 0.1, 0.1), brun, attache);
    // Pointe vers le bas, en dehors du pot
    f.rotation.set(1.35, 2.4, 0.4, "YXZ");
  }
  // Deux feuilles du bas jaunies (vert-jaune), qui pendent sur leur pétiole au-dessus du bord du pot
  const jaunie = mat("#9aa04a", { map: feuilleTex, roughness: 0.6, side: THREE.DoubleSide });
  for (const [dir, pend, roulis] of [
    [0.55, 0.85, 0.2],
    [1.55, 1.0, -0.25],
  ] as [number, number, number][]) {
    // Pétiole qui sort de la terre, passe un centimètre au-dessus du bord (r = 0,088) et retombe dehors
    const ux = Math.sin(dir);
    const uz = Math.cos(dir);
    const depart = new THREE.Vector3(px + ux * 0.012, yTerre + 0.004, pz + uz * 0.012);
    const milieu = new THREE.Vector3(px + ux * 0.06, yTerre + 0.04, pz + uz * 0.06);
    const bout = new THREE.Vector3(px + ux * 0.1, yTerre + 0.028, pz + uz * 0.1);
    const pet = new THREE.CatmullRomCurve3([depart, milieu, bout]);
    maille(plante, new THREE.TubeGeometry(pet, 8, 0.0012, 4, false), petioleMat, [0, 0, 0]);
    const f = maille(plante, geoFeuille(0.046, 0.043, 0.3, 0.12), jaunie, [bout.x, bout.y, bout.z]);
    f.rotation.set(pend, dir, roulis, "YXZ");
  }
  // Feuille verte tombée sur l'étagère, à côté de la soucoupe
  maille(plante, geoFeuille(0.034, 0.022, 0.3, -0.05), vertsFeuilles[3], [px + 0.108, yh + 0.0035, pz - 0.035], [0.04, -2.6, 0.06]);
  cylindre(plante, 0.012, 0.012, 0.0018, mat("#c9a64a", { metalness: 0.9, roughness: 0.3 }), [px + 0.105, yh + 0.0009, pz + 0.06], 18);

  // ——— Caisse en pin à lattes espacées (coin de la fenêtre), cahiers en vrac, carton derrière ———
  const caisse = objet(scene, "caisse");
  const pin = texture(512, 128, (g, l, h) => {
    g.fillStyle = "#dcb47e";
    g.fillRect(0, 0, l, h);
    // Fil du bois : lignes ondulées, quelques nœuds
    for (let k = 0; k < 26; k++) {
      const y0 = alea() * h;
      g.strokeStyle = `rgba(${choix(["170,120,70", "190,140,85", "150,100,55"])},${entre(0.15, 0.45)})`;
      g.lineWidth = entre(0.6, 2.2);
      g.beginPath();
      for (let x = 0; x <= l; x += 16) g.lineTo(x, y0 + Math.sin(x / entre(40, 90) + k) * entre(1, 5));
      g.stroke();
    }
    for (let k = 0; k < 2; k++) {
      const x = entre(60, l - 60);
      const y = entre(30, h - 30);
      g.fillStyle = "rgba(120,75,35,0.55)";
      g.beginPath();
      g.ellipse(x, y, entre(5, 9), entre(3, 5), 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "rgba(140,95,50,0.35)";
      g.lineWidth = 1;
      for (let r = 8; r < 26; r += 5) {
        g.beginPath();
        g.ellipse(x, y, r * 1.6, r * 0.7, 0, 0, Math.PI * 2);
        g.stroke();
      }
    }
  });
  // Pin miel : le placage de chêne scanné, tourné (fil le long des lattes) et teinté (photo : brun miel,
  // plus jaune et plus soutenu que le chêne). Chaque latte en prend une bande différente.
  const scan = imageScannee("bois-bureau-couleur");
  const toilePin = scan
    ? toile(1024, 1024, (g, l, h) => {
        g.save();
        g.translate(l, 0);
        g.rotate(Math.PI / 2);
        g.drawImage(scan, 0, 0, scan.width, scan.height, 0, 0, h, l);
        g.restore();
        const img = g.getImageData(0, 0, l, h);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          // Teinte pin et fil un peu moins contrasté que le chêne
          const v = (d[i] + d[i + 1] + d[i + 2]) / 3;
          d[i] = Math.min(255, (d[i] * 0.8 + v * 0.2) * 1.07 + 6);
          d[i + 1] = Math.min(255, (d[i + 1] * 0.8 + v * 0.2) * 0.98 + 2);
          d[i + 2] = Math.min(255, (d[i + 2] * 0.8 + v * 0.2) * 0.82);
        }
        g.putImageData(img, 0, 0);
      })
    : null;
  const bandesPin: THREE.MeshStandardMaterial[] = [];
  const latte = (k: number, debout = false) => {
    if (!toilePin) return mat("#ffffff", { map: pin, roughness: 0.82 });
    const cle = (k % 8) + (debout ? 8 : 0);
    if (!bandesPin[cle]) {
      const t = new THREE.CanvasTexture(toilePin);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      // Une latte de 40 cm × 8 cm prend un huitième de la hauteur de l'image
      t.repeat.set(0.55, 0.12);
      t.offset.set((k * 0.37) % 0.45, (k % 8) * 0.125);
      if (debout) {
        t.center.set(0.5, 0.5);
        t.rotation = Math.PI / 2;
      }
      bandesPin[cle] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.78 });
    }
    return bandesPin[cle];
  };
  const sapinBout = latte(5, true);
  const cz: Bornes = [0.82, 1.24];
  const cx: Bornes = [0.03, 0.43];
  const el = 0.012; // épaisseur des lattes
  // Fond : trois lattes
  for (let k = 0; k < 3; k++) pave(caisse, [cx[0] + 0.01, cx[1] - 0.01], [0.012, 0.024], [cz[0] + 0.01 + k * 0.138, cz[0] + 0.01 + k * 0.138 + 0.12], latte(k + 12));
  // Quatre montants carrés aux coins, à l'intérieur
  for (const x of [cx[0] + el, cx[1] - el - 0.022])
    for (const z of [cz[0] + el, cz[1] - el - 0.022]) pave(caisse, [x, x + 0.022], [0.0, 0.268], [z, z + 0.022], [sapinBout, sapinBout, sapinBout, sapinBout, sapinBout, sapinBout], false);
  // Trois lattes de 8 cm par côté, jours de 1,4 cm
  for (let k = 0; k < 3; k++) {
    const y0 = 0.004 + k * 0.088;
    const y1 = y0 + 0.08;
    pave(caisse, cx, [y0, y1], [cz[0], cz[0] + el], latte(k));
    pave(caisse, cx, [y0, y1], [cz[1] - el, cz[1]], latte(k + 3));
    pave(caisse, [cx[0], cx[0] + el], [y0, y1], [cz[0] + el, cz[1] - el], latte(k + 6));
    pave(caisse, [cx[1] - el, cx[1]], [y0, y1], [cz[0] + el, cz[1] - el], latte(k + 9));
  }
  // Poignées découpées dans la latte du haut des petits côtés
  for (const z of [cz[0] - 0.0004, cz[1] - el + 0.0118])
    maille(caisse, new THREE.PlaneGeometry(0.09, 0.028), mat("#2a2016", { roughness: 1 }), [(cx[0] + cx[1]) / 2, 0.218, z], [0, z < 1 ? Math.PI : 0, 0], false);
  // Cahiers A4 et A5, couvertures plastique ou carton, debout et penchés les uns sur les autres
  // Couvertures de cahiers d'école : plastiques de couleur, quelques cartons pâles
  const couleursCahiers = ["#d23b35", "#2f62b0", "#e9e4da", "#2f8f55", "#f2c230", "#7b4fa0", "#1f9fc9", "#e98fb0", "#f0ede6", "#e2742c", "#3a3d45", "#9ec7e0", "#5fae7a", "#b5302f", "#f4f1ea"];
  const pagesCahier = mat("#f5f3ee", { roughness: 0.9 });
  const spirale = mat("#a2a6ab", { metalness: 0.8, roughness: 0.35 });
  const zMur = cz[0] + el + 0.002;
  const zFond = cz[1] - el - 0.003;
  const types = [3, 2, 1, 0, 4, 0, 1, 0, 4, 2, 0, 1, 4, 0, 0, 3, 1, 0, 4, 0, 2, 0, 1, 4, 0, 0, 1, 0, 4, 0];
  let prec: { pivot: number; ep: number; ph: number; h: number } | null = null;
  for (let i = 0; i < types.length; i++) {
    const t = types[i];
    // 0 : cahier A4 souple ; 1 : cahier A4 à couverture plastique ; 2 : grand cahier à spirale ; 3 : petit cahier A5 ; 4 : manuel de poche
    const larg = t === 3 ? 0.17 : t === 4 ? 0.165 : 0.24 + (i % 3) * 0.012;
    const haut = t === 3 ? 0.21 : t === 2 ? 0.315 : t === 4 ? 0.24 : 0.297 + ((i * 7) % 3) * 0.004;
    const epc = t === 2 ? 0.012 : t === 1 ? 0.008 : t === 4 ? 0.011 : 0.003 + ((i * 5) % 4) * 0.0015;
    const couleur = couleursCahiers[(i * 4) % couleursCahiers.length];
    const plastiqueC = t === 1 || t === 2;
    const couvM = mat(couleur, plastiqueC ? { roughness: 0.28 } : { roughness: 0.85 });
    // Penchés vers la fenêtre : presque droits contre la paroi, de plus en plus couchés vers la porte
    const ph = Math.min(0.42, 0.035 + i * 0.0135 + entre(-0.006, 0.006));
    // Pivot = arête du bas côté fenêtre. Le coin du haut s'appuie sur le cahier précédent (ou la paroi).
    let pivot: number;
    if (!prec) pivot = zMur + haut * Math.sin(ph);
    else {
      const pied = prec.pivot + prec.ep * Math.cos(prec.ph) + 0.0008;
      const yCoin = haut * Math.cos(ph);
      const yHautPrec = prec.h * Math.cos(prec.ph) + prec.ep * Math.sin(prec.ph);
      const zHautPrec = prec.pivot - prec.h * Math.sin(prec.ph) + prec.ep * Math.cos(prec.ph);
      const appui =
        yCoin <= yHautPrec
          ? prec.pivot + prec.ep * Math.cos(prec.ph) - (yCoin - prec.ep * Math.sin(prec.ph)) * Math.tan(prec.ph) + haut * Math.sin(ph)
          : zHautPrec + yHautPrec * Math.tan(ph);
      pivot = Math.max(pied, appui + 0.0006);
    }
    if (pivot + epc * Math.cos(ph) > zFond) break;
    prec = { pivot, ep: epc, ph, h: haut };
    const g = new THREE.Group();
    const xc = (cx[0] + cx[1]) / 2 + entre(-0.03, 0.03);
    g.position.set(xc, 0.025, pivot);
    g.rotation.set(-ph, entre(-0.05, 0.05), 0);
    caisse.add(g);
    pave(g, [-larg / 2, larg / 2], [0, haut], [0, epc], [couvM, couvM, pagesCahier, pagesCahier, couvM, couvM], false);
    // Étiquette blanche du nom sur la couverture (côté porte), un cahier sur deux
    if ((t === 0 || t === 1) && i % 2 === 0) pave(g, [-0.045, 0.035], [haut * 0.72, haut * 0.72 + 0.032], [epc, epc + 0.0004], mat("#f6f4ee", { roughness: 0.7 }), false);
    if (t === 2) {
      // Spirale le long du bord du haut
      const pts: THREE.Vector3[] = [];
      const tours = 38;
      for (let k = 0; k <= tours * 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        pts.push(new THREE.Vector3(-larg / 2 + 0.01 + (k / (tours * 8)) * (larg - 0.02), haut + 0.0035 * Math.cos(a), epc / 2 + 0.0045 * Math.sin(a)));
      }
      maille(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), tours * 5, 0.0007, 3, false), spirale, [0, 0, 0], undefined, false);
    }
    if (i % 5 === 2) {
      // Une feuille volante qui dépasse
      const f = pave(g, [-larg / 2 + 0.02, larg / 2 - 0.03], [0.05, haut + 0.025], [epc + 0.0002, epc + 0.0006], mat("#fbfaf6", { roughness: 0.9 }), false);
      f.rotation.z = 0.05;
    }
  }
  // Carton kraft déplié, appuyé contre le mur derrière la caisse, pli au milieu, étiquette
  // Une seule feuille pliée en deux : les deux moitiés presque dans le même plan, le pli en léger relief
  const texKraft = texture(256, 512, (g, l, h) => {
    g.fillStyle = "#d3a873";
    g.fillRect(0, 0, l, h);
    for (let k = 0; k < 2500; k++) {
      g.fillStyle = `rgba(${choix(["150,105,60", "230,195,150"])},${entre(0.05, 0.16)})`;
      g.fillRect(alea() * l, alea() * h, entre(1, 3), 1);
    }
    // Cannelures du carton, à peine visibles
    for (let x = 0; x < l; x += 7) {
      g.fillStyle = "rgba(120,80,40,0.05)";
      g.fillRect(x, 0, 3, h);
    }
    // Ligne prédécoupée en zigzag près du bord du haut
    g.strokeStyle = "rgba(110,75,40,0.45)";
    g.lineWidth = 2;
    g.beginPath();
    for (let x = 0; x <= l; x += 10) g.lineTo(x, 26 + (x % 20 ? 6 : -6));
    g.stroke();
  });
  const kraft = new THREE.MeshStandardMaterial({ map: texKraft, roughness: 0.92 });
  for (const [z0, z1, a] of [
    [0.79, 1.022, 0.025],
    [1.022, 1.26, -0.025],
  ] as [number, number, number][]) {
    const pan = pave(caisse, [-0.0015, 0.0015], [0, 0.46], [-(z1 - z0) / 2, (z1 - z0) / 2], kraft);
    pan.position.set(0.02 + Math.sin(Math.abs(a)) * (z1 - z0) * 0.5, 0.23, (z0 + z1) / 2);
    pan.rotation.set(0, a, -0.055);
  }
  const etiquetteC = texture(128, 96, (g, l, h) => {
    g.fillStyle = "#f7f6f2";
    g.fillRect(0, 0, l, h);
    g.fillStyle = "#d22b2b";
    g.fillRect(8, 8, 50, 18);
    g.fillStyle = "#2a2a2a";
    for (let k = 0; k < 5; k++) g.fillRect(8, 36 + k * 10, entre(50, 110), 3);
  });
  maille(caisse, new THREE.PlaneGeometry(0.07, 0.052), new THREE.MeshStandardMaterial({ map: etiquetteC, roughness: 0.6 }), [0.025, 0.4, 0.86], [0, Math.PI / 2 + 0.08, 0.05], false);

  // ——— Pochette Vault X : classeur zippé rembourré gris, penché sur une pochette bleu marine contre la caisse ———
  const classeur = objet(scene, "classeur");
  const toileVx = texture(256, 256, (g, l, h) => {
    grain(g, l, h, 128, 40, 1);
    g.globalAlpha = 0.5;
    for (let y = 0; y < h; y += 3) {
      g.fillStyle = "#5a5a5a";
      g.fillRect(0, y, l, 1);
    }
    for (let x = 0; x < l; x += 3) {
      g.fillStyle = "#a0a0a0";
      g.fillRect(x, 0, 1, h);
    }
  }, false);
  toileVx.wrapS = toileVx.wrapT = THREE.RepeatWrapping;
  toileVx.repeat.set(6, 6);
  // Logo embossé (décalque : les UV de RoundedBoxGeometry écrasent le milieu des faces) : lettres plus
  // sombres, avec un liseré clair dessous (le relief accroche la lumière)
  const logoVx = texture(256, 64, (g, l, h) => {
    g.clearRect(0, 0, l, h);
    ecrire(g, "vaultx", 1, h * 0.75 + 2, l - 2, "bold %px Arial", 60, "rgba(190,194,200,0.45)");
    ecrire(g, "vaultx", 0, h * 0.75, l - 2, "bold %px Arial", 60, "rgba(58,61,66,0.9)");
  });
  // Gris neutre (photo : 104, 104, 104), toile tissée en relief
  const toileM = mat("#6a6e74", { roughness: 0.9, bumpMap: toileVx, bumpScale: 0.7 });
  const faceM = new THREE.MeshStandardMaterial({ map: logoVx, transparent: true, depthWrite: false, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -2 });
  const zip = mat("#202329", { roughness: 0.5 });
  /** Pochette zippée : face (+z) tournée vers la porte, penchée en arrière contre la caisse. */
  const pochette = (lx: number, hy: number, ez: number, rayon: number, cote: THREE.Material, face: THREE.Material, x: number, zPied: number, penche: number, rotY: number) => {
    const g = new THREE.Group();
    // Pied arrière posé au sol ; le dos (−z local) contre la caisse, le dos relié côté mur
    g.position.set(x, 0, zPied);
    g.rotation.set(-penche, rotY, 0, "YXZ");
    classeur.add(g);
    maille(g, new RoundedBoxGeometry(lx, hy, ez, 3, rayon), cote, [0, hy / 2, ez / 2]);
    if (face !== cote) maille(g, new THREE.PlaneGeometry(0.09, 0.0225), face, [-lx / 2 + 0.07, 0.04, ez + 0.0003], undefined, false).userData.garder = true;
    // Fermeture éclair sur trois côtés (haut, côté libre, bas), au milieu de l'épaisseur
    const r = rayon;
    const pts: Trio[] = [
      [-lx / 2 + 0.004, hy - 0.002, ez / 2],
      [lx / 2 - r, hy - 0.001, ez / 2],
      [lx / 2 - 0.001, hy - r, ez / 2],
      [lx / 2 - 0.001, r, ez / 2],
      [lx / 2 - r, 0.001, ez / 2],
      [-lx / 2 + 0.004, 0.002, ez / 2],
    ];
    const tube = maille(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 64, 0.002, 5, false), zip, [0, 0, 0]);
    tube.scale.set(1, 1, Math.min(1, ez / 0.02));
    return g;
  };
  {
    // Pochette bleu marine dessous (derrière), la Vault X grise dessus ; toutes deux penchées de 19°
    // contre le bout de la caisse (arête du haut à 26,8 cm), entre la caisse et la bibliothèque.
    const penche = 0.33;
    const marine = mat("#2a3348", { roughness: 0.82, bumpMap: toileVx, bumpScale: 0.4 });
    const hP = 0.292;
    const zP = 1.2415 + 0.268 * Math.tan(penche);
    pochette(0.305, hP, 0.013, 0.006, marine, marine, 0.168, zP, penche, 0.02);
    const hV = 0.282;
    const zV = zP + 0.0135 / Math.cos(penche) + 0.0005;
    const v = pochette(0.27, hV, 0.044, 0.016, toileM, faceM, 0.182, zV, penche, -0.03);
    // Curseur et tirette, côté libre en haut
    pave(v, [0.27 / 2 - 0.004, 0.27 / 2 + 0.004], [hV - 0.06, hV - 0.044], [0.018, 0.026], mat("#1a1c20", { roughness: 0.35, metalness: 0.4 }), false);
    pave(v, [0.27 / 2 + 0.002, 0.27 / 2 + 0.004], [hV - 0.085, hV - 0.06], [0.019, 0.025], mat("#2a2d33", { roughness: 0.6 }), false);
  }

  // ——— Poster de Porquerolles, cadre blanc en bois et sa vitre ———
  const poster = objet(scene, "poster");
  {
    const cadre = mat("#f9f9f7", { roughness: 0.38 });
    const z0 = 2.6;
    const z1 = 3.13;
    const y0 = 1.25;
    const y1 = 1.972;
    const f = 0.022; // largeur des baguettes
    const d = 0.026; // épaisseur du cadre
    pave(poster, [0, d], [y0, y0 + f], [z0, z1], cadre);
    pave(poster, [0, d], [y1 - f, y1], [z0, z1], cadre);
    pave(poster, [0, d], [y0 + f, y1 - f], [z0, z0 + f], cadre);
    pave(poster, [0, d], [y0 + f, y1 - f], [z1 - f, z1], cadre);
    // Fond blanc (marge de l'affiche), affiche, vitre
    const larg = z1 - z0 - 2 * f;
    const haut = y1 - y0 - 2 * f;
    const yc = (y0 + y1) / 2;
    const zc = (z0 + z1) / 2;
    maille(poster, new THREE.PlaneGeometry(larg, haut), mat("#f7f6f2", { roughness: 0.7 }), [0.012, yc, zc], [0, Math.PI / 2, 0], false);
    maille(poster, new THREE.PlaneGeometry(larg - 0.03, haut - 0.03), eclaircir(new THREE.MeshStandardMaterial({ map: avecPhoto(affichePorquerolles(), "poster"), roughness: 0.6 }), 1, 1.15, 1.1, [0.95, 1.0, 1.07]), [0.0125, yc, zc], [0, Math.PI / 2, 0], false);
    maille(poster, new THREE.PlaneGeometry(larg, haut), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.08, depthWrite: false }), [0.021, yc, zc], [0, Math.PI / 2, 0], false).userData.garder = true;
  }

  // ——— Deux haltères (barre chromée moletée, disques en fonte peinte, écrous à ressort), près de la porte ———
  const halteres = objet(scene, "halteres");
  const chrome = mat("#d3d6da", { metalness: 1, roughness: 0.2 });
  const moletage = texture(64, 64, (g, l, h) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, l, h);
    g.strokeStyle = "#d0d0d0";
    g.lineWidth = 2;
    for (let k = -l; k < l * 2; k += 8) {
      g.beginPath();
      g.moveTo(k, 0);
      g.lineTo(k + h, h);
      g.stroke();
      g.beginPath();
      g.moveTo(k, h);
      g.lineTo(k + h, 0);
      g.stroke();
    }
  }, false);
  moletage.wrapS = moletage.wrapT = THREE.RepeatWrapping;
  moletage.repeat.set(10, 4);
  const poignee = mat("#c4c7cc", { metalness: 1, roughness: 0.38, bumpMap: moletage, bumpScale: 1.2 });
  const filetage = texture(16, 64, (g, l, h) => {
    for (let y = 0; y < h; y += 4) {
      g.fillStyle = "#d8d8d8";
      g.fillRect(0, y, l, 2);
      g.fillStyle = "#505050";
      g.fillRect(0, y + 2, l, 2);
    }
  }, false);
  filetage.wrapS = filetage.wrapT = THREE.RepeatWrapping;
  filetage.repeat.set(1, 4);
  const tige = mat("#cfd2d6", { metalness: 1, roughness: 0.3, bumpMap: filetage, bumpScale: 1 });
  const faceDisque = (texte: string) =>
    texture(256, 256, (g, l, h) => {
      grain(g, l, h, 128, 30, 2);
      g.globalAlpha = 1;
      g.strokeStyle = "#c8c8c8";
      g.lineWidth = 2;
      for (const r of [0.47, 0.5]) {
        g.beginPath();
        g.arc(l / 2, h / 2, r * l * 0.5, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = "#d8d8d8";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = "bold 26px Arial";
      g.fillText(texte, l / 2, h * 0.2);
      g.save();
      g.translate(l / 2, h * 0.8);
      g.rotate(Math.PI);
      g.fillText(texte, 0, 0);
      g.restore();
    }, false);
  const rugueux = textureBruit(64, 90, 2);
  const fonte = (texte: string) => mat("#1c1d20", { roughness: 0.62, metalness: 0.25, bumpMap: faceDisque(texte), bumpScale: 1.4, roughnessMap: rugueux });
  const fonte5 = fonte("5 KG");
  const fonte2 = fonte("2,5 KG");
  const haltere = (hx: number, hz: number, rot: number, incl: number) => {
    const halt = new THREE.Group();
    halt.position.set(hx, 0.088 + 0.093 * Math.sin(incl), hz);
    halt.rotation.set(incl, rot, 0);
    halteres.add(halt);
    // Poignée moletée
    cylindre(halt, 0.0125, 0.0125, 0.13, poignee, [0, 0, 0], 16, [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) {
      // Butée chromée, gros disque, petit disque, écrou à ressort, bout fileté
      cylindre(halt, 0.019, 0.019, 0.012, chrome, [0, 0, s * 0.071], 20, [Math.PI / 2, 0, 0]);
      const gros = maille(halt, geoDisque(0.087, 0.031, 0.02, 0.026, 0.026, 0.0145), fonte5, [0, 0, s * 0.093]);
      gros.rotation.x = Math.PI / 2;
      const petit = maille(halt, geoDisque(0.06, 0.022, 0.015, 0.02, 0.022, 0.0145), fonte2, [0, 0, s * 0.121]);
      petit.rotation.x = Math.PI / 2;
      cylindre(halt, 0.023, 0.023, 0.028, chrome, [0, 0, s * 0.147], 20, [Math.PI / 2, 0, 0]);
      // Écrou à ressort : deux ailettes croisées
      for (const a of [0, Math.PI / 2]) {
        const ail = pave(halt, [-0.031, 0.031], [-0.0035, 0.0035], [-0.006, 0.006], chrome, false);
        ail.position.set(0, 0, s * 0.147);
        ail.rotation.z = a;
      }
      cylindre(halt, 0.0145, 0.0145, 0.05, tige, [0, 0, s * 0.186], 14, [Math.PI / 2, 0, 0]);
    }
  };
  // Haltère téléchargé (fonte et chrome scannés) ; sinon celui dessiné ci-dessus.
  // Les disques (deux par côté) sont à 6,6 cm du milieu de la barre : c'est là qu'ils touchent le sol.
  const ecartDisques = 0.066;
  // Fonte peinte mate (la photo ne montre aucun reflet sur les disques), barre chromée satinée.
  const scanne = (hx: number, hz: number, rot: number, incl: number) => {
    const h = modele("haltere", { pos: [hx, ecartDisques * Math.sin(incl), hz], hauteur: 0.174, rotation: [incl, rot, 0] });
    if (!h) return false;
    for (const m of materiauxDe(h)) {
      if (m.name.startsWith("disk")) {
        m.metalness = 0.15;
        m.roughnessMap = null;
        m.roughness = 0.74;
        m.color.set("#c8c8c8");
      } else m.roughness = 0.6;
      m.needsUpdate = true;
    }
    halteres.add(h);
    return true;
  };
  // L'haltère de devant a un disque posé sur le tapis plié (2 cm) : il penche un peu.
  const inclinaison = Math.asin(0.02 / (2 * ecartDisques));
  const placesHalteres: [number, number, number, number][] = [
    [0.1, 3.16, 0.05, 0],
    [0.28, 2.895, -0.07, inclinaison],
  ];
  for (const [hx, hz, rot, incl] of placesHalteres) if (!scanne(hx, hz, rot, incl)) haltere(hx, hz, rot, incl);
  // Taches de contact sous les disques : la fonte pèse, l'ombre est noire juste sous la jante.
  const degrade = texture(64, 64, (g, l, h) => {
    const d = g.createRadialGradient(l / 2, h / 2, 0, l / 2, h / 2, l / 2);
    d.addColorStop(0, "rgba(0,0,0,1)");
    d.addColorStop(0.3, "rgba(0,0,0,0.8)");
    d.addColorStop(0.65, "rgba(0,0,0,0.25)");
    d.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = d;
    g.fillRect(0, 0, l, h);
  });
  const tache = (parent: THREE.Object3D, x: number, y: number, z: number, lx: number, lz: number, rot: number, force: number) => {
    const m = maille(
      parent,
      new THREE.PlaneGeometry(lx, lz),
      new THREE.MeshBasicMaterial({ map: degrade, transparent: true, opacity: force, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      [x, y, z],
      [-Math.PI / 2, 0, rot],
      false,
    );
    m.receiveShadow = false;
    m.userData.garder = true;
    return m;
  };
  for (const [hx, hz, rot, incl] of placesHalteres)
    for (const s of [-1, 1]) {
      const dx = s * ecartDisques * Math.sin(rot);
      const dz = s * ecartDisques * Math.cos(rot);
      const sol = incl && s < 0 ? 0.0204 : 0.0006;
      tache(halteres, hx + dx, sol, hz + dz, 0.075, 0.05, rot, 0.8);
      tache(halteres, hx + dx, sol + 0.0002, hz + dz, 0.16, 0.1, rot, 0.3);
    }

  // ——— Élastiques de musculation sur le tapis plié et le sac noir, près de la porte ———
  const elastiques = objet(scene, "elastiques");
  // Tapis de sol gris anthracite, plié en deux (deux épaisseurs, pli arrondi côté mur), contre le mur
  const tapisC = { x: 0.27, z: 2.66, a: 0.1, hx: 0.24, hz: 0.2, e: 0.02 };
  const grainTapis = textureBruit(128, 80, 1);
  grainTapis.repeat.set(5, 4);
  {
    const gris = mat("#46474b", { roughness: 0.95, bumpMap: grainTapis, bumpScale: 0.6 });
    const t = new THREE.Group();
    t.position.set(tapisC.x, 0, tapisC.z);
    t.rotation.y = tapisC.a;
    elastiques.add(t);
    maille(t, new RoundedBoxGeometry(2 * tapisC.hx, 0.0102, 2 * tapisC.hz, 2, 0.004), gris, [0, 0.0051, 0]);
    maille(t, new RoundedBoxGeometry(2 * tapisC.hx - 0.012, 0.0098, 2 * tapisC.hz - 0.008, 2, 0.0045), gris, [0.004, 0.0151, 0.003]);
    cylindre(t, 0.0101, 0.0101, 2 * tapisC.hz - 0.012, gris, [-tapisC.hx + 0.008, 0.0101, 0.002], 14, [Math.PI / 2, 0, 0]);
  }
  const surTapis = (x: number, z: number) => {
    const dx = x - tapisC.x;
    const dz = z - tapisC.z;
    const lx = dx * Math.cos(tapisC.a) - dz * Math.sin(tapisC.a);
    const lz = dx * Math.sin(tapisC.a) + dz * Math.cos(tapisC.a);
    const k = Math.min(tapisC.hx - Math.abs(lx), tapisC.hz - Math.abs(lz));
    return k > 0 ? tapisC.e : 0;
  };
  // Sac de sport noir, mou, couché contre le mur sur le tapis : une seule surface lisse, plus haute
  // contre le mur, affaissée côté pièce, avec quelques plis creusés.
  const sac = { x: 0.125, z: 2.665, ax: 0.102, az: 0.158, h: 0.125, y0: tapisC.e };
  // Plis : centre (u, v normalisés), direction, profondeur (m), largeur (normalisée)
  const plisSac: [number, number, number, number, number][] = [
    [-0.1, -0.35, 0.5, 0.012, 0.09],
    [0.25, 0.22, -0.9, 0.01, 0.08],
    [-0.35, 0.45, 1.3, 0.008, 0.07],
    [0.1, -0.05, 2.2, 0.006, 0.12],
  ];
  const sacH = (x: number, z: number) => {
    const u = (x - sac.x) / sac.ax;
    const v = (z - sac.z) / sac.az;
    // Contour en rectangle très arrondi (superellipse)
    const rs = Math.cbrt(Math.abs(u) ** 3 + Math.abs(v) ** 3);
    if (rs > 1) return -1;
    // Bord vertical (comme un coussin) : la surface rejoint le tapis à la verticale
    const bord = Math.sqrt(Math.max(0, 1 - rs ** 4));
    const forme = 1 - 0.28 * Math.max(0, u + 0.1) - 0.12 * v * v + 0.06 * Math.sin(v * 2.2 + 0.4);
    let creux = 0;
    for (const [u0, v0, a, d, w] of plisSac) {
      const long = (u - u0) * Math.cos(a) + (v - v0) * Math.sin(a);
      const trav = -(u - u0) * Math.sin(a) + (v - v0) * Math.cos(a);
      const fondu = Math.exp(-(long * long) / 0.35);
      creux += fondu * (-d * Math.exp(-(trav * trav) / (w * w)) + 0.45 * d * Math.exp(-((trav - 1.6 * w) ** 2) / (w * w)));
    }
    const bosses = 0.006 * Math.sin(u * 2.7 + 0.4) * Math.cos(v * 3.3 - 0.7) + 0.004 * Math.sin(u * 5.1 - v * 4.3 + 1.1);
    return sac.y0 + sac.h * bord * forme + (creux + bosses) * Math.pow(bord, 0.6);
  };
  {
    // Maillage polaire : sommets partagés tout autour (normales lisses, pas de couture)
    const K = 72;
    const J = 26;
    const pos: number[] = [sac.x, sacH(sac.x, sac.z), sac.z];
    const uvs: number[] = [0.5, 0.5];
    for (let j = 1; j <= J; j++) {
      const r = Math.sin(((j / J) * Math.PI) / 2);
      for (let k = 0; k < K; k++) {
        const a = (k / K) * Math.PI * 2;
        const rho = r / Math.cbrt(Math.abs(Math.cos(a)) ** 3 + Math.abs(Math.sin(a)) ** 3);
        const u = rho * Math.cos(a);
        const v = rho * Math.sin(a);
        const x = sac.x + u * sac.ax;
        const z = sac.z + v * sac.az;
        pos.push(x, j === J ? sac.y0 + 0.0004 : sacH(x, z), z);
        uvs.push(0.5 + u * 0.5, 0.5 + v * 0.5);
      }
    }
    const idx: number[] = [];
    for (let k = 0; k < K; k++) idx.push(0, 1 + ((k + 1) % K), 1 + k);
    for (let j = 1; j < J; j++)
      for (let k = 0; k < K; k++) {
        const a = 1 + (j - 1) * K + k;
        const b = 1 + (j - 1) * K + ((k + 1) % K);
        const c = 1 + j * K + k;
        const d = 1 + j * K + ((k + 1) % K);
        idx.push(a, b, c, b, d, c);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    maille(elastiques, geo, tissu("#222327", { roughness: 0.86, sheen: 0.35, sheenRoughness: 0.5, normalScale: new THREE.Vector2(0.8, 0.8) }), [0, 0, 0]);
    // Le sac écrase la mousse du tapis : ombre de contact tout autour
    tache(elastiques, sac.x + 0.004, sac.y0 + 0.0006, sac.z, 2 * sac.ax + 0.05, 2 * sac.az + 0.05, 0, 0.55);
  }

  // Les élastiques (super bandes en latex, 2 m de tour) : rubans plats posés sur ce qui est dessous
  // (tapis, sac, autres bandes), jamais en l'air ; deux demi-torsions par bande, où il passe sur la tranche.
  const surface = (x: number, z: number) => Math.max(0, surTapis(x, z), sacH(x, z));
  const G = { x0: -0.05, z0: 2.25, pas: 0.004, n: 220 };
  const hAutres = new Float32Array(G.n * G.n);
  const hCour = new Float32Array(G.n * G.n);
  const iCour = new Int32Array(G.n * G.n);
  const cellule = (x: number, z: number) => {
    const i = Math.floor((x - G.x0) / G.pas);
    const j = Math.floor((z - G.z0) / G.pas);
    return i < 0 || j < 0 || i >= G.n || j >= G.n ? -1 : j * G.n + i;
  };
  const NB = 380;
  /** Hauteur déjà occupée : bandes précédentes, et la bande en cours sauf ses voisins immédiats. */
  const occupe = (x: number, z: number, i: number) => {
    const c = cellule(x, z);
    if (c < 0) return 0;
    let h = hAutres[c];
    if (iCour[c] >= 0) {
      const d = Math.abs(iCour[c] - i);
      if (Math.min(d, NB - d) > 45) h = Math.max(h, hCour[c]);
    }
    return h;
  };
  const Y = new THREE.Vector3(0, 1, 0);
  // Tracés relevés sur la photo (x vers la pièce, z vers la porte) : boucles allongées, repliées sur
  // elles-mêmes (une super bande fait 2 m de tour), en tas sur le côté porte du tapis et sur le sac.
  // couleur, largeur, points de passage, demi-torsions (fraction du tour)
  const bandes: [string, number, [number, number][], [number, number]][] = [
    [
      "#9585ad",
      0.021,
      [[0.44, 2.52], [0.48, 2.65], [0.47, 2.76], [0.42, 2.8], [0.36, 2.76], [0.35, 2.61], [0.41, 2.5], [0.47, 2.57], [0.5, 2.7], [0.45, 2.79], [0.38, 2.78], [0.31, 2.66], [0.37, 2.54]],
      [0.2, 0.7],
    ],
    [
      "#7fb894",
      0.032,
      [[0.42, 2.83], [0.47, 2.74], [0.46, 2.64], [0.41, 2.56], [0.29, 2.55], [0.2, 2.62], [0.15, 2.75], [0.17, 2.8], [0.33, 2.76], [0.39, 2.67], [0.31, 2.6], [0.24, 2.7]],
      [0.15, 0.6],
    ],
    [
      "#76b08c",
      0.03,
      [[0.4, 2.8], [0.46, 2.72], [0.42, 2.62], [0.32, 2.63], [0.27, 2.72], [0.34, 2.78], [0.44, 2.79], [0.48, 2.68], [0.38, 2.59], [0.28, 2.66]],
      [0.3, 0.8],
    ],
    [
      "#b8636b",
      0.027,
      [[0.05, 2.58], [0.13, 2.53], [0.25, 2.59], [0.29, 2.7], [0.24, 2.77], [0.12, 2.83], [0.06, 2.76], [0.1, 2.66], [0.2, 2.65], [0.26, 2.74], [0.16, 2.8], [0.08, 2.7]],
      [0.25, 0.7],
    ],
  ];
  bandes.forEach(([couleur, larg, passages, torsions]) => {
    const courbe = new THREE.CatmullRomCurve3(
      passages.map(([x, z]) => new THREE.Vector3(x + entre(-0.008, 0.008), 0, z + entre(-0.008, 0.008))),
      true,
      "centripetal",
    );
    // Jamais dans le mur
    const xz: [number, number][] = courbe.getSpacedPoints(NB).slice(0, NB).map((p) => [Math.max(0.014, p.x), p.z]);
    // Demi-torsions sur 8 cm : le ruban passe sur la tranche puis se recouche à l'envers
    const torsion = new Float64Array(NB);
    for (let i = 0; i < NB; i++)
      for (const f of torsions) {
        const s = THREE.MathUtils.clamp((i - f * NB) / 16, 0, 1);
        torsion[i] += Math.PI * s * s * (3 - 2 * s);
      }
    const cotes = xz.map((_, i) => {
      const a = xz[(i + NB - 1) % NB];
      const c = xz[(i + 1) % NB];
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
    });
    const e = 0.0014;
    const brut = new Float64Array(NB);
    const leve = new Float64Array(NB);
    hCour.fill(0);
    iCour.fill(-1);
    const marquer = (x: number, z: number, h: number, i: number, cour: boolean) => {
      const c = cellule(x, z);
      if (c < 0) return;
      if (cour) {
        if (h > hCour[c]) {
          hCour[c] = h;
          iCour[c] = i;
        }
      } else hAutres[c] = Math.max(hAutres[c], h);
    };
    const empreinte = (i: number, h: number, cour: boolean) => {
      const [x, z] = xz[i];
      const [x2, z2] = xz[(i + 1) % NB];
      const [sx, sz] = cotes[i];
      for (const f of [-0.5, -0.25, 0, 0.25, 0.5]) {
        marquer(x + sx * f * larg, z + sz * f * larg, h, i, cour);
        marquer((x + x2) / 2 + sx * f * larg, (z + z2) / 2 + sz * f * larg, h, i, cour);
      }
    };
    for (let i = 0; i < NB; i++) {
      const [x, z] = xz[i];
      const [sx, sz] = cotes[i];
      let dessous = surface(x, z);
      for (const f of [-0.3, 0, 0.3]) dessous = Math.max(dessous, occupe(x + sx * f * larg, z + sz * f * larg, i));
      leve[i] = (larg / 2) * Math.abs(Math.sin(torsion[i]));
      brut[i] = dessous + e / 2 + 0.0003 + leve[i];
      empreinte(i, brut[i] + e / 2, true);
    }
    // Le latex a un peu de raideur : il franchit les petites marches (bord du tapis, autre bande)
    let y = Array.from(brut);
    for (let passe = 0; passe < 24; passe++) {
      const ny = y.slice();
      for (let i = 0; i < NB; i++) {
        let s = 0;
        for (let d = -5; d <= 5; d++) s += y[(i + d + NB) % NB];
        ny[i] = Math.max(brut[i], s / 11);
      }
      y = ny;
    }
    for (let i = 0; i < NB; i++) empreinte(i, y[i] + e / 2, false);
    const pts = xz.map(([x, z], i) => new THREE.Vector3(x, y[i], z));
    // Le plat du ruban suit la surface où il repose (flanc du sac compris) ; à plat s'il franchit un vide
    const brutes = pts.map((p, i) => {
      const d = 0.02;
      const gx = THREE.MathUtils.clamp((surface(p.x + d, p.z) - surface(p.x - d, p.z)) / (2 * d), -1.5, 1.5);
      const gz = THREE.MathUtils.clamp((surface(p.x, p.z + d) - surface(p.x, p.z - d)) / (2 * d), -1.5, 1.5);
      const n = new THREE.Vector3(-gx, 1, -gz).normalize();
      const enLAir = THREE.MathUtils.clamp((p.y - leve[i] - surface(p.x, p.z) - 0.004) / 0.008, 0, 1);
      return n.lerp(Y, enLAir).normalize();
    });
    const hauts = brutes.map((_, i) => {
      const v = new THREE.Vector3();
      for (let d = -8; d <= 8; d++) v.add(brutes[(i + d + NB) % NB]);
      return v.normalize();
    });
    maille(elastiques, geoBande(pts, hauts, torsion, larg, e), mat(couleur, { roughness: 0.58 }), [0, 0, 0]);
  });
}
