// Le mur de la bibliothèque : bibliothèque en escalier et tout ce qu'elle porte, caisse de
// cahiers, pochette, poster, haltères et élastiques.
// Repris d'après les photos (2026-12-26, évaluation exigeante) : couvercles des boîtes en volume
// (pointe en V sur un socle noir), livres de hauteurs et d'aplomb variés, atlas du cosmos tourné
// vers la pièce, éventail devant les romans, étui couché sur l'étagère, élastiques plats sur le
// tapis, caisse en pin à lattes, plante aux feuilles bombées et sa feuille morte.
import * as THREE from "three";
import { materiauxDe, modele } from "./modeles";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  Atlas,
  alea,
  choix,
  cylindre,
  ecrire,
  entre,
  grain,
  mat,
  maille,
  objet,
  pave,
  paveAtlas,
  texture,
  tissu,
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

/** Ruban plat qui suit une courbe fermée (élastique, sangle) : section rectangulaire, posé à plat. */
function geoRuban(pts: THREE.Vector3[], largeur: number, epaisseur: number, torsion: (i: number) => number, ferme = true) {
  const n = pts.length;
  const pos: number[] = [];
  const nor: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  const Y = new THREE.Vector3(0, 1, 0);
  const T = new THREE.Vector3();
  const S = new THREE.Vector3();
  const N = new THREE.Vector3();
  const s = new THREE.Vector3();
  const nn = new THREE.Vector3();
  let l = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[ferme ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const b = pts[ferme ? (i + 1) % n : Math.min(n - 1, i + 1)];
    T.subVectors(b, a).normalize();
    S.crossVectors(T, Y);
    if (S.lengthSq() < 1e-6) S.set(1, 0, 0);
    S.normalize();
    N.crossVectors(S, T).normalize();
    const th = torsion(i);
    s.copy(S).multiplyScalar(Math.cos(th)).addScaledVector(N, Math.sin(th));
    nn.copy(N).multiplyScalar(Math.cos(th)).addScaledVector(S, -Math.sin(th));
    if (i > 0) l += pts[i].distanceTo(pts[i - 1]);
    const p = pts[i];
    const w = largeur / 2;
    const e = epaisseur / 2;
    const coin = (cs: number, cn: number) => {
      pos.push(p.x + s.x * cs * w + nn.x * cn * e, p.y + s.y * cs * w + nn.y * cn * e, p.z + s.z * cs * w + nn.z * cn * e);
    };
    // Dessus, dessous, côté +, côté − (sommets séparés : arêtes nettes)
    coin(1, 1);
    coin(-1, 1);
    coin(-1, -1);
    coin(1, -1);
    coin(1, -1);
    coin(1, 1);
    coin(-1, 1);
    coin(-1, -1);
    for (const v of [nn, nn]) nor.push(v.x, v.y, v.z);
    for (let k = 0; k < 2; k++) nor.push(-nn.x, -nn.y, -nn.z);
    for (let k = 0; k < 2; k++) nor.push(s.x, s.y, s.z);
    for (let k = 0; k < 2; k++) nor.push(-s.x, -s.y, -s.z);
    for (let k = 0; k < 8; k++) uvs.push(l * 4, k % 2);
  }
  const fin = ferme ? n : n - 1;
  for (let i = 0; i < fin; i++) {
    const j = (i + 1) % n;
    for (const [a, b] of [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
    ]) {
      idx.push(i * 8 + a, j * 8 + a, j * 8 + b, i * 8 + a, j * 8 + b, i * 8 + b);
    }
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
          // Wings of Fire (Scholastic) : dos illustré, écailles, médaillon, titre doré de haut en bas.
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
  const rangee = (parent: THREE.Object3D, zDebut: number, zFin: number, y0: number, xFront: number, livres: Livre[]) => {
    let z = zDebut;
    const sens = zFin > zDebut ? 1 : -1;
    for (const l of livres) {
      const ph = l.penche ?? 0;
      const pas = ph ? l.h * Math.sin(ph) + l.ep * Math.cos(ph) : l.ep;
      if ((zFin - z) * sens < pas) break;
      const prof = l.prof ?? 0.19;
      const x1 = xFront + entre(-0.005, 0.004);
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
  const facesPlanche = [chantMeuble, chantMeuble, blancMeuble, blancMeuble, chantMeuble, chantMeuble];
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
  const wof = ["#c2552a", "#2f7a4a", "#2f6f8f", "#b33a2c", "#6a3f8a", "#d08a2a", "#2a6a72", "#8a2f3a", "#3f7f3a"];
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
  ]);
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
  const pale = new THREE.PlaneGeometry(0.21, 0.21, 6, 6);
  {
    // Papier légèrement bombé
    const p = pale.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / 0.105;
      const v = p.getY(i) / 0.105;
      p.setZ(i, 0.003 * (1 - u * u) * (1 - 0.3 * v * v));
    }
    pale.computeVertexNormals();
  }
  const matPale = new THREE.MeshStandardMaterial({ map: avecPhoto(feuilleEv, "eventail", "eventail-masque"), alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.62 });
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
    pave(manche, [-0.11, 0.0], [-0.0065, 0.0065], [-0.002, 0.002], mat("#d4b17c", { roughness: 0.6 }));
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
  const dessusTin = caseNette(atlasTins, 200, 120, (g, w, h) => {
    g.fillStyle = "#2c2d33";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,0.12)";
    g.lineWidth = 2;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = "rgba(240,200,60,0.5)";
    g.font = "bold 22px Arial";
    g.fillText("Pokémon", w * 0.28, h * 0.58);
  }).r;
  const tinMat = new THREE.MeshPhysicalMaterial({ map: atlasTins.texture, metalness: 0.5, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 });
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
  const gris = ["#3d3f44", "#4b4d53", "#34363a"].map((c) => mat(c, { roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide }));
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
  const mousse = mat("#ff7130", { roughness: 0.95 });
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
    const couvMat = new THREE.MeshStandardMaterial({ map: couvCosmos, roughness: 0.42 });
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
    roughness: 0.34,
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
  const boiteCartes = (parent: THREE.Object3D, i: number, x: Bornes, y: Bornes, z: Bornes, rotY = 0, flanc = flancNuit, dessusPhoto = 0) => {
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
    maille(g, geo, boiteMat, [D / 2 - e, 0, W / 2], [0, Math.PI / 2, 0]);
    // Dessus : bande du haut de la photo, étirée sur la profondeur
    const dessus = new THREE.BufferGeometry();
    const rf = faces[i];
    const dv = rf.v1 - rf.v0;
    const vb = dessusPhoto ? r.v1 + dv * 0.01 : r.v1 - dv * 0.07;
    const vh = dessusPhoto ? r.v1 + dv * dessusPhoto * 0.6 : r.v1 - dv * 0.004;
    dessus.setAttribute("position", new THREE.Float32BufferAttribute([D / 2, H, W / 2, D / 2, H, -W / 2, -D / 2, H, -W / 2, D / 2, H, W / 2, -D / 2, H, -W / 2, -D / 2, H, W / 2], 3));
    dessus.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    dessus.setAttribute("uv", new THREE.Float32BufferAttribute([r.u0, vh, r.u1, vh, r.u1, vb, r.u0, vh, r.u1, vb, r.u0, vb], 2));
    maille(g, dessus, boiteMat, [0, 0.0004, 0]);
    // Côtés et dos du couvercle (carton)
    const hg = H * fl;
    const hd = H * fr;
    paveAtlas(g, [-D / 2, D / 2 - 0.0004], [H - hg, H], [W / 2 - e, W / 2], boiteMat, [flanc, flanc, flancNuit, flancNuit, flanc, flancNuit], flancNuit);
    paveAtlas(g, [-D / 2, D / 2 - 0.0004], [H - hd, H], [-W / 2, -W / 2 + e], boiteMat, [flanc, flanc, flancNuit, flancNuit, flancNuit, flanc], flancNuit);
    paveAtlas(g, [-D / 2, -D / 2 + e], [H - Math.min(hg, hd), H], [-W / 2 + e, W / 2 - e], boiteMat, [], flancNuit, false);
    return g;
  };
  boiteCartes(petitesBoites, 9, [0.07, 0.24], [yb2, yb2 + 0.125], [1.958, 2.166], 0.015, flancNuit, 0.27);
  boiteCartes(petitesBoites, 10, [0.07, 0.24], [yb2, yb2 + 0.125], [1.738, 1.948], -0.02, flancZenith, 0.25);

  const poches = objet(scene, "poches");
  const titres = ["HERNANI", "CANDIDE", "LE CID", "BEL-AMI", "PHÈDRE", "ANTIGONE", "LES FAUX-MONNAYEURS", "L'ÉTRANGER", "MADAME BOVARY", "LE HORLA", "GERMINAL", "LA PESTE", "NOTRE-DAME DE PARIS", "LA PRINCESSE DE CLÈVES", "BARJAVEL", "ZOLA"];
  const fondsPoche = ["#f3f0ea", "#b3262e", "#f3f0ea", "#8a1f24", "#e9e2d4", "#f3f0ea", "#c2410c", "#f4d23a", "#f3f0ea", "#1f3e66", "#f3f0ea", "#e9e2d4", "#efe9dc", "#2f5d3a", "#f3f0ea", "#d8d2c4"];
  rangee(
    poches,
    1.725,
    1.345,
    yb2,
    0.225,
    titres.map((t, i): Livre => {
      const fond = fondsPoche[i % fondsPoche.length];
      const clair = ["#f3f0ea", "#e9e2d4", "#f4d23a", "#efe9dc", "#d8d2c4"].includes(fond);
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
        penche: i >= 14 ? 0.05 + (i - 14) * 0.035 : undefined,
      };
    }),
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
  const similicuir = mat("#141416", { roughness: 0.5, bumpMap: cuir, bumpScale: 0.6 });
  {
    const g = new THREE.Group();
    g.position.set(0.265, yb2, 1.515);
    g.rotation.y = 0.07;
    etui.add(g);
    // Coque rigide arrondie ; la couture des deux moitiés fait un mince trait sombre à mi-hauteur
    maille(g, new RoundedBoxGeometry(0.058, 0.036, 0.162, 3, 0.016), similicuir, [0, 0.018, 0]);
    maille(g, new RoundedBoxGeometry(0.0592, 0.0009, 0.1632, 1, 0.0004), mat("#050506", { roughness: 0.8 }), [0, 0.018, 0], undefined, false);
    // Médaillon doré sur le dessus, côté porte
    cylindre(g, 0.0085, 0.0085, 0.0008, mat("#c9a64a", { metalness: 0.85, roughness: 0.32 }), [0, 0.0362, 0.052], 20);
  }

  // ——— Par terre sous le porte-à-faux : BD Résistance, serviette turquoise froissée ———
  const bd = objet(scene, "bd");
  const couvBd = texture(300, 400, (g, L, H) => {
    g.fillStyle = "#d6c6a6";
    g.fillRect(0, 0, L, H);
    g.fillStyle = "#8a7354";
    g.fillRect(20, 140, L - 40, H - 170);
    g.fillStyle = "#5a4a38";
    for (let k = 0; k < 5; k++) g.fillRect(36 + k * 48, 200 + (k % 2) * 30, 22, 130);
    g.fillStyle = "#b8a17a";
    g.fillRect(20, 300, L - 40, 40);
    ecrire(g, "Les enfants de la", 20, 46, L - 40, "italic %px Georgia, serif", 26, "#2a2a2d");
    ecrire(g, "RÉSISTANCE", 16, 98, L - 32, "bold %px Georgia, serif", 54, "#8a1f24");
    ecrire(g, "Dugomier · Ers", 20, H - 16, L - 40, "%px Arial", 14, "#2a2a2d");
  });
  const bdCouv = new THREE.MeshStandardMaterial({ map: couvBd, roughness: 0.5 });
  const tranchesBd = mat("#efe7d4", { roughness: 0.85 });
  const dosBd = mat("#7a2a2a", { roughness: 0.6 });
  const quatriemeBd = mat("#c9b896", { roughness: 0.6 });
  // Albums couchés : largeur vers la pièce, haut de la couverture vers la porte, dos côté pièce
  for (let k = 0; k < 4; k++) {
    const b = pave(bd, [-0.12, 0.12], [0, 0.0105], [-0.16, 0.16], [tranchesBd, dosBd, bdCouv, quatriemeBd, tranchesBd, tranchesBd], true);
    b.position.set(0.165 + entre(-0.006, 0.006), k * 0.0107, 2.115 + entre(-0.008, 0.008));
    b.rotation.y = Math.PI + entre(-0.05, 0.05);
  }
  const dessusBd = 4 * 0.0107;
  // Serviette en microfibre roulée en boule lâche sur la moitié côté mur, qui retombe vers la porte
  {
    const serv = tissu("#36a3b0", { roughness: 1, sheen: 0.35, side: THREE.DoubleSide, normalScale: new THREE.Vector2(1.2, 1.2) });
    const geoS = new THREE.PlaneGeometry(1, 1, 34, 34);
    const p = geoS.attributes.position as THREE.BufferAttribute;
    const uv = geoS.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      // Carré de 26 cm froissé : bosses, plis, bord qui retombe au-delà du bord de l'album
      const x = 0.05 + u * 0.17;
      let z = 2.02 + v * 0.27;
      // Tissu froissé : quelques gros plis en boudin et des creux, plus un grain de petits plis
      let bosse = 0;
      for (const [bu, bv, h, l] of [
        [0.4, 0.35, 0.04, 12],
        [0.72, 0.62, 0.03, 18],
        [0.25, 0.72, 0.022, 24],
        [0.62, 0.16, 0.018, 26],
        [0.12, 0.3, 0.016, 30],
      ])
        bosse += h * Math.exp(-((u - bu) ** 2 + (v - bv) ** 2) * l);
      const plis = 0.016 * Math.pow(Math.abs(Math.sin(u * 9 + v * 4 + 0.5)), 4) + 0.012 * Math.pow(Math.abs(Math.sin(v * 12 - u * 7)), 6) + 0.003 * Math.sin(u * 31 + v * 23);
      let y = dessusBd + 0.003 + bosse + plis;
      // Au-delà du bord côté porte (z > 2.275), le tissu tombe jusqu'au sol
      if (z > 2.27) {
        const d = z - 2.27;
        y = Math.max(0.003 + plis * 0.5, y - d * 2.2);
        z = 2.27 + d * 0.45;
      }
      p.setXYZ(i, x, y, z);
    }
    geoS.computeVertexNormals();
    maille(bd, geoS, serv, [0, 0, 0]);
    // Marque blanche imprimée, presque à plat sur le dessus
    const marque = texture(200, 60, (g, l, h) => {
      g.clearRect(0, 0, l, h);
      ecrire(g, "ARTENGO", 6, h / 2, l - 12, "bold italic %px Arial", 40, "rgba(250,250,250,0.92)");
    });
    maille(bd, new THREE.PlaneGeometry(0.07, 0.02), new THREE.MeshStandardMaterial({ map: marque, transparent: true, depthWrite: false, roughness: 0.9 }), [0.16, dessusBd + 0.016, 2.2], [-Math.PI / 2 + 0.2, 0, Math.PI / 2 + 0.3], false).userData.garder = true;
  }
  // ——— Niveau du bas : série Cherub, La Voie lactée, boîtes en plastique ———
  const yBas = 0.02 + ep;
  const cherub = objet(scene, "cherub");
  const titresCherub = ["#f2c230", "#5fbf6a", "#e05a9a", "#5fc9c4", "#f28a3a", "#9a7fe0", "#e05a5a", "#7fd06a", "#5fa8e0", "#f2c230", "#e05a9a"];
  const sousTitres = ["100 JOURS EN ENFER", "TRAFIC", "ARMES", "LA VAGUE", "PROFIL", "LE CLAN", "CODE ROUGE", "L'ÉPREUVE", "CRASH", "LE COMMANDO", "BLACK FRIDAY"];
  rangee(cherub, 1.928, 1.57, yBas, 0.282, [
    ...titresCherub.map((c, i): Livre => ({ ep: 0.025 + ((i * 3) % 3) * 0.0015, h: 0.195 + (((i * 7) % 5) - 2) * 0.0015, fond: "#121214", texte: sousTitres[i], encre: c, haut: String(i + 1), style: "cherub", prof: 0.135 })),
    { ep: 0.032, h: 0.21, fond: "#1b1c22", texte: "LA VOIE LACTÉE", encre: "#f2f2f2", style: "serif", prof: 0.19 },
    { ep: 0.02, h: 0.19, fond: "#2c3a52", texte: "ATLAS", encre: "#e8d9b8", prof: 0.15, penche: 0.07 },
  ]);

  // Deux boîtes en plastique transparent empilées, au bout côté fenêtre
  const boitePlastique = objet(scene, "boite-plastique");
  const plastique = new THREE.MeshPhysicalMaterial({ color: "#e6edf2", roughness: 0.1, transparent: true, opacity: 0.26, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.08 });
  const couvercleP = new THREE.MeshPhysicalMaterial({ color: "#dfe7ee", roughness: 0.18, transparent: true, opacity: 0.5, depthWrite: false, clearcoat: 1 });
  const boiteP = (y0: number, contenu: (y: number) => void) => {
    const x: Bornes = [0.045, 0.27];
    const z: Bornes = [1.446, 1.566];
    maille(boitePlastique, new RoundedBoxGeometry(x[1] - x[0], 0.062, z[1] - z[0], 2, 0.009), plastique, [(x[0] + x[1]) / 2, y0 + 0.031, (z[0] + z[1]) / 2], undefined, false).userData.garder = true;
    // Couvercle à rebord, plus opaque
    maille(boitePlastique, new RoundedBoxGeometry(x[1] - x[0] + 0.006, 0.008, z[1] - z[0] + 0.006, 2, 0.003), couvercleP, [(x[0] + x[1]) / 2, y0 + 0.066, (z[0] + z[1]) / 2], undefined, false).userData.garder = true;
    contenu(y0 + 0.002);
  };
  boiteP(yBas, (y) => {
    // Paquets de cartes, câble enroulé, petit chargeur blanc
    for (let k = 0; k < 4; k++) pave(boitePlastique, [0.06 + k * 0.004, 0.125 + k * 0.004], [y, y + 0.022 + (k % 2) * 0.008], [1.455 + k * 0.022, 1.474 + k * 0.022], mat(choix(["#2f4f8a", "#e9e4da", "#7a2c2c", "#c9c4ba"]), { roughness: 0.6 }));
    const cable = maille(boitePlastique, new THREE.TorusGeometry(0.03, 0.0025, 6, 28), mat("#151517", { roughness: 0.5 }), [0.2, y + 0.004, 1.505], [Math.PI / 2, 0, 0]);
    cable.scale.set(1, 1.3, 1);
    maille(boitePlastique, new THREE.TorusGeometry(0.024, 0.0025, 6, 28), mat("#151517", { roughness: 0.5 }), [0.205, y + 0.009, 1.502], [Math.PI / 2 + 0.1, 0, 0.3]);
    pave(boitePlastique, [0.15, 0.175], [y, y + 0.025], [1.52, 1.548], mat("#f2f2f0", { roughness: 0.4 }));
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
  placement.forEach(([zHaut, dx, rot], i) => {
    const rang = Math.floor(i / 3);
    const y0 = yh + rang * (Hb + 0.0015);
    boiteCartes(boites, [6, 7, 8, 3, 4, 5, 0, 1, 2][i], [0.035 + dx, 0.175 + dx], [y0, y0 + Hb], [zHaut - W, zHaut - 0.004], rot, flancsHaut[i]);
  });

  // Pièce noire à bord relevé, sachet zip de dés marbrés, petite pastille blanche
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
  const jetonMat = mat("#232428", { metalness: 0.55, roughness: 0.42, bumpMap: faceJeton, bumpScale: 1.2 });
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
  // Dés : d20, d12, d8, d6, d4… marbrés bleu-vert, chiffres blancs
  const marbre = texture(256, 256, (g, l, h) => {
    g.fillStyle = "#3f9a96";
    g.fillRect(0, 0, l, h);
    for (let k = 0; k < 14; k++) {
      g.strokeStyle = `rgba(${choix(["220,240,235", "20,70,70", "120,200,190"])},${entre(0.25, 0.55)})`;
      g.lineWidth = entre(2, 7);
      g.beginPath();
      let x = alea() * l;
      let y = alea() * h;
      g.moveTo(x, y);
      for (let j = 0; j < 6; j++) {
        x += entre(-40, 40);
        y += entre(-40, 40);
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.fillStyle = "#f4f4f0";
    g.font = "bold 22px Arial";
    for (let k = 0; k < 18; k++) g.fillText(String(1 + Math.floor(alea() * 20)), alea() * l, alea() * h);
  });
  const deMat = new THREE.MeshPhysicalMaterial({ map: marbre, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  const formesDes = [
    () => new THREE.IcosahedronGeometry(0.0095, 0),
    () => new THREE.DodecahedronGeometry(0.0085, 0),
    () => new THREE.OctahedronGeometry(0.0085, 0),
    () => new RoundedBoxGeometry(0.0125, 0.0125, 0.0125, 2, 0.0018),
    () => new THREE.TetrahedronGeometry(0.009, 0),
    () => new THREE.IcosahedronGeometry(0.0095, 0),
    () => new THREE.OctahedronGeometry(0.008, 0),
  ];
  const sacX = 0.232;
  const sacZ = 2.19;
  const posDes: [number, number][] = [];
  formesDes.forEach((f, k) => {
    const dx = (k % 3) * 0.016 - 0.016 + entre(-0.003, 0.003);
    const dz = Math.floor(k / 3) * 0.017 - 0.017 + entre(-0.003, 0.003);
    posDes.push([sacX + dx, sacZ + dz]);
    const de = maille(piece, f(), deMat, [sacX + dx, yh + 0.0072, sacZ + dz]);
    de.rotation.set(alea() * 3, alea() * 3, alea() * 3);
  });
  // Sachet zip : film froissé posé sur les dés, bande de fermeture en haut
  {
    const L = 0.085;
    const Pz = 0.11;
    const geoSac = new THREE.PlaneGeometry(L, Pz, 18, 22);
    geoSac.rotateX(-Math.PI / 2);
    const p = geoSac.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = sacX + p.getX(i);
      const z = sacZ + p.getZ(i) - 0.008;
      let y = 0.0012;
      for (const [dx, dz] of posDes) {
        const d = Math.hypot(x - dx, z - dz);
        y = Math.max(y, 0.016 * Math.exp(-(d * d) / (2 * 0.0085 * 0.0085)));
      }
      y += 0.0012 * Math.sin(x * 900) * Math.sin(z * 700) + 0.0008 * Math.sin(x * 2300 + z * 1700);
      p.setXYZ(i, x, yh + y, z);
    }
    geoSac.computeVertexNormals();
    const film = new THREE.MeshPhysicalMaterial({ color: "#f6f7f8", roughness: 0.12, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1 });
    maille(piece, geoSac, film, [0, 0, 0], undefined, false).userData.garder = true;
    pave(piece, [sacX - L / 2, sacX + L / 2], [yh + 0.0006, yh + 0.0028], [sacZ - 0.008 - Pz / 2 - 0.004, sacZ - 0.008 - Pz / 2 + 0.004], new THREE.MeshStandardMaterial({ color: "#dfe3e6", roughness: 0.3, transparent: true, opacity: 0.55, depthWrite: false }), false).userData.garder = true;
  }
  maille(piece, new THREE.SphereGeometry(0.0055, 14, 8), mat("#f6f6f4", { roughness: 0.5 }), [0.24, yh + 0.0018, 2.065]).scale.set(1, 0.34, 1);

  // Boîte ronde en acier poli, fermée, un anneau et une clé posés dessus ; support noir en L plus loin
  const boiteRonde = objet(scene, "boite-ronde");
  const acier = mat("#cdd0d4", { metalness: 1, roughness: 0.24 });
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
    const metal = mat("#b9bcc1", { metalness: 1, roughness: 0.3 });
    maille(boiteRonde, new THREE.TorusGeometry(0.0125, 0.0011, 6, 30), metal, [bx - 0.004, yh + 0.0296, bz + 0.006], [Math.PI / 2, 0, 0]);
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
    const laiton = mat("#c8ccd0", { metalness: 1, roughness: 0.28 });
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
    g.fillStyle = "#b8463f";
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
  const matZ = new THREE.MeshStandardMaterial({ map: atlasZ.texture, roughness: 0.82 });
  {
    const b = paveAtlasArrondi(zweig, [-0.0625, 0.0625], [0, 0.018], [-0.099, 0.099], matZ, [tranchePages, dosZweig, couvBlanc, couvBlanc, tranchePages, tranchePages], tranchePages, 0.0018);
    b.position.set(0.193, yh + 0.009, 1.556);
    b.rotation.y = Math.PI / 2 + 0.02;
    const z = paveAtlasArrondi(zweig, [-0.055, 0.055], [0, 0.011], [-0.089, 0.089], matZ, [tranchePages, dosZweig, couvZweig, couvZweig, tranchePages, tranchePages], tranchePages, 0.0012);
    z.position.set(0.198, yh + 0.018 + 0.0055, 1.558);
    z.rotation.y = Math.PI / 2 + 0.09;
  }

  // ——— Plante : pot en terre cuite à bord roulé, soucoupe, tiges nues, feuilles bombées, feuille morte ———
  const plante = objet(scene, "plante");
  const px = 0.17;
  const pz = 1.398;
  const terreCuite = texture(512, 128, (g, l, h) => {
    g.fillStyle = "#a65c3b";
    g.fillRect(0, 0, l, h);
    // Variations de cuisson
    for (let k = 0; k < 90; k++) {
      g.fillStyle = `rgba(${choix(["120,60,35", "190,110,75", "150,80,50"])},${entre(0.08, 0.2)})`;
      g.beginPath();
      g.ellipse(alea() * l, alea() * h, entre(6, 30), entre(3, 10), 0, 0, Math.PI * 2);
      g.fill();
    }
    // Traces blanches de calcaire sous le bord (v ~ 0,5 à 0,75 du profil)
    for (let k = 0; k < 70; k++) {
      g.fillStyle = `rgba(235,228,215,${entre(0.04, 0.14)})`;
      g.beginPath();
      g.ellipse(alea() * l, h * entre(0.12, 0.42), entre(4, 22), entre(1.5, 6), 0, 0, Math.PI * 2);
      g.fill();
    }
  });
  const potMat = new THREE.MeshStandardMaterial({ map: terreCuite, roughness: 0.95 });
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
    maille(plante, new THREE.LatheGeometry(sProfil.map(([r, y]) => new THREE.Vector2(r, y)), 36), mat("#b9724e", { roughness: 0.95 }), [px, yh, pz]);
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
      if (n.includes("lambert4")) m.color.setRGB(0.55, 0.62, 0.45);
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
  const sapin = mat("#ffffff", { map: pin, roughness: 0.82 });
  const sapinBout = mat("#c9a06a", { roughness: 0.9 });
  const lattes = [sapin, sapin, sapin, sapin, sapin, sapin];
  const cz: Bornes = [0.82, 1.24];
  const cx: Bornes = [0.03, 0.43];
  const el = 0.012; // épaisseur des lattes
  // Fond : trois lattes
  for (let k = 0; k < 3; k++) pave(caisse, [cx[0] + 0.01, cx[1] - 0.01], [0.012, 0.024], [cz[0] + 0.01 + k * 0.138, cz[0] + 0.01 + k * 0.138 + 0.12], lattes);
  // Quatre montants carrés aux coins, à l'intérieur
  for (const x of [cx[0] + el, cx[1] - el - 0.022])
    for (const z of [cz[0] + el, cz[1] - el - 0.022]) pave(caisse, [x, x + 0.022], [0.0, 0.268], [z, z + 0.022], [sapinBout, sapinBout, sapinBout, sapinBout, sapinBout, sapinBout], false);
  // Trois lattes de 8 cm par côté, jours de 1,4 cm
  for (let k = 0; k < 3; k++) {
    const y0 = 0.004 + k * 0.088;
    const y1 = y0 + 0.08;
    pave(caisse, cx, [y0, y1], [cz[0], cz[0] + el], lattes);
    pave(caisse, cx, [y0, y1], [cz[1] - el, cz[1]], lattes);
    pave(caisse, [cx[0], cx[0] + el], [y0, y1], [cz[0] + el, cz[1] - el], lattes);
    pave(caisse, [cx[1] - el, cx[1]], [y0, y1], [cz[0] + el, cz[1] - el], lattes);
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

  // ——— Pochette Vault X : classeur zippé rembourré gris-bleu, debout contre le bas de la bibliothèque ———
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
  const faceVx = texture(270, 300, (g, l, h) => {
    g.fillStyle = "#4b5463";
    g.fillRect(0, 0, l, h);
    // Rembourrage : bords un peu plus sombres
    const d = g.createRadialGradient(l / 2, h / 2, 40, l / 2, h / 2, l * 0.75);
    d.addColorStop(0, "rgba(255,255,255,0.05)");
    d.addColorStop(1, "rgba(0,0,0,0.22)");
    g.fillStyle = d;
    g.fillRect(0, 0, l, h);
    // Logo embossé, à peine plus sombre
    ecrire(g, "vaultx", l * 0.28, h * 0.8, l * 0.44, "bold %px Arial", 34, "rgba(40,46,56,0.9)", true);
  });
  const toileM = mat("#4b5463", { roughness: 0.88, bumpMap: toileVx, bumpScale: 0.5 });
  const faceM = new THREE.MeshStandardMaterial({ map: faceVx, roughness: 0.88, bumpMap: toileVx, bumpScale: 0.5 });
  {
    const g = new THREE.Group();
    // Le haut s'appuie sur le bord de la caisse (côté fenêtre)
    g.position.set(0.19, 0.0, 1.294);
    g.rotation.set(-0.1, -0.12, 0, "YXZ");
    classeur.add(g);
    const lx = 0.27;
    const hy = 0.3;
    const ez = 0.046;
    maille(g, new RoundedBoxGeometry(lx, hy, ez, 3, 0.014), [toileM, toileM, toileM, toileM, faceM, toileM], [0, hy / 2, 0]);
    // Fermeture éclair sur trois côtés (haut, devant, bas), au milieu de l'épaisseur
    const zip = mat("#23262c", { roughness: 0.5 });
    const r = 0.012;
    const pts: Trio[] = [
      [-lx / 2 + 0.004, hy - 0.002, 0],
      [lx / 2 - r, hy - 0.001, 0],
      [lx / 2 - 0.001, hy - r, 0],
      [lx / 2 - 0.001, r, 0],
      [lx / 2 - r, 0.001, 0],
      [-lx / 2 + 0.004, 0.002, 0],
    ];
    maille(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 64, 0.0022, 5, false), zip, [0, 0, 0]);
    // Curseur et tirette
    pave(g, [lx / 2 - 0.004, lx / 2 + 0.004], [hy - 0.06, hy - 0.044], [-0.004, 0.004], mat("#1a1c20", { roughness: 0.35, metalness: 0.4 }), false);
    pave(g, [lx / 2 + 0.002, lx / 2 + 0.004], [hy - 0.085, hy - 0.06], [-0.003, 0.003], mat("#2a2d33", { roughness: 0.6 }), false);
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
    maille(poster, new THREE.PlaneGeometry(larg - 0.03, haut - 0.03), new THREE.MeshStandardMaterial({ map: avecPhoto(affichePorquerolles(), "poster"), roughness: 0.6 }), [0.0125, yc, zc], [0, Math.PI / 2, 0], false);
    maille(poster, new THREE.PlaneGeometry(larg, haut), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false }), [0.021, yc, zc], [0, Math.PI / 2, 0], false).userData.garder = true;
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
  const haltere = (hx: number, hz: number, rot: number) => {
    const halt = new THREE.Group();
    halt.position.set(hx, 0.088, hz);
    halt.rotation.y = rot;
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
  const scanne = (hx: number, hz: number, rot: number) => {
    const h = modele("haltere", { pos: [hx, 0, hz], hauteur: 0.174, rotation: [0, rot, 0] });
    if (h) halteres.add(h);
    return !!h;
  };
  if (!scanne(0.1, 3.14, 0.05)) haltere(0.1, 3.14, 0.05);
  if (!scanne(0.255, 3.0, -0.05)) haltere(0.255, 3.0, -0.05);

  // ——— Élastiques de musculation sur le tapis plié et le sac noir, près de la porte ———
  const elastiques = objet(scene, "elastiques");
  // Tapis de sol gris foncé, plié en deux (deux épaisseurs décalées), posé de biais
  const tapisC = { x: 0.3, z: 2.62, a: 0.25, hx: 0.25, hz: 0.17, e: 0.02 };
  const grainTapis = textureBruit(128, 80, 1);
  grainTapis.repeat.set(5, 4);
  {
    const gris = mat("#3a3b40", { roughness: 0.95, bumpMap: grainTapis, bumpScale: 0.6 });
    const t = new THREE.Group();
    t.position.set(tapisC.x, 0, tapisC.z);
    t.rotation.y = tapisC.a;
    elastiques.add(t);
    maille(t, new RoundedBoxGeometry(2 * tapisC.hx, 0.0102, 2 * tapisC.hz, 2, 0.004), gris, [0, 0.0051, 0]);
    maille(t, new RoundedBoxGeometry(2 * tapisC.hx - 0.012, 0.0098, 2 * tapisC.hz - 0.008, 2, 0.0045), gris, [-0.004, 0.0151, 0.003]);
  }
  const surTapis = (x: number, z: number) => {
    const dx = x - tapisC.x;
    const dz = z - tapisC.z;
    const lx = dx * Math.cos(tapisC.a) - dz * Math.sin(tapisC.a);
    const lz = dx * Math.sin(tapisC.a) + dz * Math.cos(tapisC.a);
    const k = Math.min(tapisC.hx - Math.abs(lx), tapisC.hz - Math.abs(lz));
    return k > 0 ? tapisC.e : 0;
  };
  // Sac noir mou, contre le mur, en partie caché par les élastiques
  const sac = { x: 0.1, z: 2.66, ax: 0.09, az: 0.15, h: 0.13, y0: tapisC.e };
  const bosses = (x: number, z: number) => 0.008 * Math.sin(x * 47 + 1.3) * Math.sin(z * 39) + 0.006 * Math.sin(x * 91 - z * 73) + 0.004 * Math.sin(x * 160 + z * 130);
  const hauteurSac = (x: number, z: number) => {
    const r2 = ((x - sac.x) / sac.ax) ** 2 + ((z - sac.z) / sac.az) ** 2;
    if (r2 >= 1) return -1;
    const dome = Math.pow(1 - r2, 0.5);
    // Le haut s'affaisse d'un côté, le tissu fait des creux
    const affaisse = 1 - 0.22 * Math.exp(-((x - sac.x - 0.03) ** 2 + (z - sac.z + 0.04) ** 2) * 300);
    return sac.y0 + 0.015 + (sac.h - 0.015) * dome * affaisse + bosses(x, z) * Math.pow(1 - r2, 0.3);
  };
  {
    const geo = new THREE.SphereGeometry(1, 28, 18);
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const ux = p.getX(i);
      const uy = p.getY(i);
      const uz = p.getZ(i);
      if (uy >= 0) {
        const X = sac.x + ux * sac.ax * 0.999;
        const Z = sac.z + uz * sac.az * 0.999;
        p.setXYZ(i, X, Math.max(sac.y0 + 0.015, hauteurSac(X, Z)), Z);
      } else {
        const gonfle = 1 + 0.2 * (1 + uy) * -uy;
        p.setXYZ(i, sac.x + ux * sac.ax * gonfle, sac.y0 + 0.015 * (1 + uy), sac.z + uz * sac.az * gonfle);
      }
    }
    geo.computeVertexNormals();
    maille(elastiques, geo, tissu("#141518", { roughness: 0.85, sheen: 0.3 }), [0, 0, 0]);
  }
  // Les élastiques : grandes boucles plates de 2 à 3 cm de large ; par endroits le ruban se met sur la
  // tranche et fait une arche (surtout le rose, qui monte sur le sac).
  const surface = (x: number, z: number) => Math.max(0, surTapis(x, z), hauteurSac(x, z));
  // couleur, largeur, centre x, centre z, rayon, tours, angle, hauteur des arches, nombre d'arches
  const bandes: [string, number, number, number, number, number, number, number, number][] = [
    ["#8fdcbc", 0.028, 0.28, 2.6, 0.15, 2, 0.5, 0.02, 2],
    ["#a99be0", 0.02, 0.3, 2.66, 0.13, 2, -0.7, 0.012, 2],
    ["#e8879a", 0.026, 0.19, 2.63, 0.13, 2, 1.2, 0.07, 3],
    ["#8fdcbc", 0.024, 0.34, 2.57, 0.11, 1, 2.1, 0.0, 1],
  ];
  bandes.forEach(([c, larg, cxE, czE, R, tours, angle, arche, nArches], k) => {
    const n = 130 * tours;
    const pts: THREE.Vector3[] = [];
    const brut: number[] = [];
    const leve: number[] = [];
    const ph = [alea() * 6, alea() * 6, alea() * 6, alea() * 6, alea() * 6];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const a = t * tours;
      const rx = R * (1 + 0.22 * Math.sin(t * 2 + ph[0]));
      const rz = R * 0.7 * (1 + 0.18 * Math.sin(t * 3 + ph[2]));
      const lx = rx * Math.cos(a) + 0.035 * Math.sin(t + ph[3]);
      const lz = rz * Math.sin(a) + 0.02 * Math.cos(t + ph[1]);
      const x = cxE + lx * Math.cos(angle) - lz * Math.sin(angle);
      const z = czE + lx * Math.sin(angle) + lz * Math.cos(angle);
      pts.push(new THREE.Vector3(x, 0, z));
      const l = Math.pow(Math.max(0, Math.sin(t * nArches + ph[4])), 3);
      leve.push(l);
      brut.push(surface(x, z) + 0.0009 + k * 0.0016 + 0.0018 * (1 - Math.cos(t)) * 0.5 * (tours - 1));
    }
    // Lissage : pas de marche brusque au bord du tapis ou du sac
    let y = brut.slice();
    for (let passe = 0; passe < 14; passe++) {
      const ny = y.slice();
      for (let i = 0; i < n; i++) {
        let s = 0;
        for (let d = -3; d <= 3; d++) s += y[(i + d + n) % n];
        ny[i] = Math.max(brut[i], s / 7);
      }
      y = ny;
    }
    // Sur la tranche dans les arches, à plat ailleurs (avec un peu de vrille) ; le bord du bas reste posé
    const vrille = (i: number) => (Math.PI / 2) * Math.min(1, leve[i] * 1.6) + 0.3 * Math.sin((i / n) * Math.PI * 10 + ph[0]) * (1 - leve[i]);
    pts.forEach((p, i) => (p.y = y[i] + arche * leve[i] + (larg / 2) * Math.abs(Math.sin(vrille(i)))));
    const geo = geoRuban(pts, larg, 0.0013, vrille);
    maille(elastiques, geo, mat(c, { roughness: 0.75 }), [0, 0, 0]);
  });
}
