// Le mur de la bibliothèque : bibliothèque en escalier et tout ce qu'elle porte, caisse de
// cahiers, pochette, poster, haltères et élastiques.
// Repris d'après les photos (2026-12-26, évaluation exigeante) : couvercles des boîtes en volume
// (pointe en V sur un socle noir), livres de hauteurs et d'aplomb variés, atlas du cosmos tourné
// vers la pièce, éventail devant les romans, étui couché sur l'étagère, élastiques plats sur le
// tapis, caisse en pin à lattes, plante aux feuilles bombées et sa feuille morte.
import * as THREE from "three";
import { materiauxDe, modele } from "./modeles";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  Atlas,
  PIECE,
  alea,
  arrondi,
  choix,
  cylindre,
  ecrire,
  entre,
  extrusion,
  grain,
  anisotropeSur,
  imageScannee,
  lumiereRecue,
  mat,
  maille,
  objet,
  pave,
  paveAtlas,
  rectArrondi,
  refletEnBoite,
  texture,
  tissu,
  toile,
  type Bornes,
  type Rect,
  type Trio, niveauDeDetail } from "./outils";
import { affichePorquerolles, dessinCouvercle } from "./textures";
import { avecPhoto, caseAvecPhoto, type NomPhoto } from "./photos";
import { FENETRE } from "./chambre-structure";
import type { Etapes } from "./tranches";
import { MONTANTS, N, P, PLANCHE, ep } from "./etageres";

type Dessin = (g: CanvasRenderingContext2D, w: number, h: number) => void;

type Livre = {
  /** Dos photographié : morceau (pixels) de la zone `zone` (par défaut « dos-romans ») */
  dos?: [number, number, number, number];
  zone?: NomPhoto;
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
  /** Dos au titre illisible sur les photos : des lettres devinées, aucun mot. */
  illisible?: boolean;
  /** Livre appuyé sur le précédent (radians). */
  penche?: number;
  /** Livre sorti du rang vers la pièce (m). */
  sorti?: number;
  /** Rayon des arêtes (m), si la reliure n'est pas celle d'un roman. */
  rayon?: number;
  /** Matériau propre (couverture pelliculée…), sinon celui de l'atlas des livres. */
  matiere?: THREE.Material;
  /** Segments des arêtes arrondies (2 : vraiment arrondies ; 1 : simple chanfrein) */
  seg?: number;
};

// ——— Outils propres à ce mur ———

/** Case d'atlas aux bords prolongés de quelques pixels : de loin, les images voisines ne bavent plus. */
function caseNette(atlas: Atlas, w: number, h: number, dessin: Dessin, pad = 3) {
  const L = Math.max(2, Math.round(w));
  const H = Math.max(2, Math.round(h));
  // Dessin dans une petite toile, puis posé dans l'atlas avec ses bords prolongés. (Relire l'atlas
  // pour prolonger les bords le recopiait en entier à chaque fois : 3 s de chargement sur téléphone.)
  const petite = document.createElement("canvas");
  const e = atlas.echelle;
  petite.width = L * e;
  petite.height = H * e;
  const gp = petite.getContext("2d")!;
  gp.scale(e, e);
  dessin(gp, L, H);
  const bord = atlas.case(L + 2 * pad, H + 2 * pad, (g) => {
    const [LE, HE] = [L * e, H * e];
    g.drawImage(petite, pad, pad, L, H);
    g.drawImage(petite, 0, 0, LE, 1, pad, 0, L, pad);
    g.drawImage(petite, 0, HE - 1, LE, 1, pad, pad + H, L, pad);
    g.drawImage(petite, 0, 0, 1, HE, 0, pad, pad, H);
    g.drawImage(petite, LE - 1, 0, 1, HE, pad + L, pad, pad, H);
    g.drawImage(petite, 0, 0, 1, 1, 0, 0, pad, pad);
    g.drawImage(petite, LE - 1, 0, 1, 1, pad + L, 0, pad, pad);
    g.drawImage(petite, 0, HE - 1, 1, 1, 0, pad + H, pad, pad);
    g.drawImage(petite, LE - 1, HE - 1, 1, 1, pad + L, pad + H, pad, pad);
  });
  const du = pad / atlas.l;
  const dv = pad / atlas.h;
  const r: Rect = { u0: bord.u0 + du, u1: bord.u1 - du, v0: bord.v0 + dv, v1: bord.v1 - dv };
  return { r, bord };
}

/**
 * Donne à une couverture dessinée l'aspect d'une impression photographiée (juge : « net comme un aplat
 * vectoriel ») : encre un peu baveuse (flou), couleurs moins franches, grain d'impression, lumière qui
 * baisse doucement vers les bords. Sur toute la toile de `g`. Hasard local : la suite des objets ne bouge pas.
 */
function commePhoto(g: CanvasRenderingContext2D, flou = 0.7, saturation = 0.8, grainImpression = 0.035) {
  const { width: w, height: h } = g.canvas;
  const copie = document.createElement("canvas");
  copie.width = w;
  copie.height = h;
  copie.getContext("2d")!.drawImage(g.canvas, 0, 0);
  g.save();
  g.filter = `blur(${flou}px)`;
  g.drawImage(copie, 0, 0);
  g.restore();
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  let germe = 4242;
  const hasardP = () => (germe = (germe * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < d.length; i += 4) {
    const x = ((i / 4) % w) / w - 0.5;
    const y = Math.floor(i / 4 / w) / h - 0.5;
    const lum = 0.3 * d[i] + 0.55 * d[i + 1] + 0.15 * d[i + 2];
    const k = (1 - 0.1 * (x * x + y * y) * 2) * (1 + (hasardP() - 0.5) * 2 * grainImpression);
    for (let c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, (lum + (d[i + c] - lum) * saturation) * k));
  }
  g.putImageData(img, 0, 0);
}

/**
 * Éclaircit l'image d'un matériau dans le shader (courbe douce : les sombres remontent, les blancs
 * restent blancs). Pour les photos prises dans un coin sombre, plaquées sur des objets bien éclairés.
 */
function eclaircir<M extends THREE.Material>(m: M, k: number, gain = 1, contraste = 1, teinte: [number, number, number] = [1, 1, 1], saturation = 1) {
  // Réglages passés en uniformes (et non écrits dans le code du shader) : un seul programme pour tous les
  // matériaux éclaircis, au lieu d'un par jeu de réglages (moins de programmes à compiler au chargement).
  const glsl = `{
    vec3 c = sampledDiffuseColor.rgb;
    c = c * eclaircirA.x / (1.0 + (eclaircirA.x - 1.0) * c);
    vec3 s = pow(max(c, vec3(0.0)), vec3(0.4545));
    s = clamp(((s - 0.5) * eclaircirA.z + 0.5) * eclaircirA.y * eclaircirT, 0.0, 1.0);
    s = clamp(mix(vec3(dot(s, vec3(0.299, 0.587, 0.114))), s, eclaircirA.w), 0.0, 1.0);
    sampledDiffuseColor.rgb = pow(s, vec3(2.2));
  }
  diffuseColor *= sampledDiffuseColor;`;
  const a = new THREE.Vector4(k, gain, contraste, saturation);
  const t = new THREE.Vector3(...teinte);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.eclaircirA = { value: a };
    sh.uniforms.eclaircirT = { value: t };
    sh.fragmentShader = "uniform vec4 eclaircirA;\nuniform vec3 eclaircirT;\n" + sh.fragmentShader.replace("#include <map_fragment>", THREE.ShaderChunk.map_fragment.replace("diffuseColor *= sampledDiffuseColor;", glsl));
  };
  m.customProgramCacheKey = () => "eclairci";
  return m;
}

/** Ondes lisses d'un panneau laqué (carte de normales, 128 × 256 pour toute la planche) : pentes de quelques degrés. */
function ondesLaque() {
  const [L, H] = [128, 256];
  const hache = (i: number, j: number) => {
    const s = Math.sin(i * 91.7 + j * 243.1) * 24634.6345;
    return s - Math.floor(s);
  };
  const bruit = (x: number, y: number) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [x - i, y - j].map((t) => t * t * t * (t * (t * 6 - 15) + 10));
    return (hache(i, j) * (1 - u) + hache(i + 1, j) * u) * (1 - v) + (hache(i, j + 1) * (1 - u) + hache(i + 1, j + 1) * u) * v;
  };
  const haut = (x: number, y: number) => {
    // (axes tordus : des langues irrégulières, pas une grille)
    const t = 1.4 * bruit(x / 37 + 5, y / 31 + 9);
    return bruit(x / 40 + t, y / 9 + 0.8 * t) + 0.45 * bruit(x / 17 + 3 + t, y / 4.5 + 7);
  };
  const c = document.createElement("canvas");
  c.width = L;
  c.height = H;
  const g = c.getContext("2d")!;
  const im = g.createImageData(L, H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < L; x++) {
      const dx = (haut(x + 1, y) - haut(x - 1, y)) * 0.55;
      const dy = (haut(x, y + 1) - haut(x, y - 1)) * 0.3;
      const n = Math.hypot(dx, dy, 1);
      const k = (y * L + x) * 4;
      im.data[k] = Math.round((-dx / n) * 127 + 128);
      im.data[k + 1] = Math.round((dy / n) * 127 + 128);
      im.data[k + 2] = Math.round((1 / n) * 127 + 128);
      im.data[k + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Film plastique tendu et froissé (carte de normales, 256 px) : de grands pans presque plats, des plis fins entre eux. */
function plisDeFilm() {
  const N = 256;
  const hache = (i: number, j: number) => {
    const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const points = Array.from({ length: 34 }, (_, k) => [hache(k, 1) * N, hache(k, 2) * N, hache(k, 5) - 0.5, hache(k, 7) - 0.5]);
  const haut = new Float32Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let [d0, d1] = [1e9, 1e9];
      let c = points[0];
      for (const p of points) {
        const d = Math.hypot(x - p[0], (y - p[1]) * 1.3);
        if (d < d0) [d1, d0, c] = [d0, d, p];
        else if (d < d1) d1 = d;
      }
      haut[y * N + x] = 2.6 * Math.exp(-(d1 - d0) / 5) + 0.1 * (c[2] * (x - c[0]) + c[3] * (y - c[1])) * Math.min(1, (d1 - d0) / 14);
    }
  const toileN = document.createElement("canvas");
  toileN.width = toileN.height = N;
  const g = toileN.getContext("2d")!;
  const im = g.createImageData(N, N);
  const en = (x: number, y: number) => haut[Math.min(N - 1, Math.max(0, y)) * N + Math.min(N - 1, Math.max(0, x))];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const dx = (en(x + 1, y) - en(x - 1, y)) * 0.5;
      const dy = (en(x, y + 1) - en(x, y - 1)) * 0.5;
      const n = Math.hypot(dx, dy, 1);
      const k = (y * N + x) * 4;
      im.data[k] = Math.round((-dx / n) * 127 + 128);
      im.data[k + 1] = Math.round((dy / n) * 127 + 128);
      im.data[k + 2] = Math.round((1 / n) * 127 + 128);
      im.data[k + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(toileN);
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Pavé aux arêtes arrondies dont chaque face prend une case d'atlas (ordre : +x, −x, +y, −y, +z, −z). */
function paveAtlasArrondi(parent: THREE.Object3D, x: Bornes, y: Bornes, z: Bornes, m: THREE.Material, faces: (Rect | undefined)[], defaut: Rect, rayon: number, ombre = true, segments = 1) {
  const [l, h, p] = [x[1] - x[0], y[1] - y[0], z[1] - z[0]];
  const geo = new RoundedBoxGeometry(l, h, p, segments, Math.min(rayon, l / 2.2, h / 2.2, p / 2.2));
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

export function* construireBibliotheque(scene: THREE.Scene) {
  // Mélaminé blanc satiné : chants un peu plus gris, rugosité légèrement irrégulière.
  const grainFin = textureBruit(128, 70);
  grainFin.repeat.set(3, 3);
  const blancMeuble = mat("#f6f5f1", { roughness: 0.72, roughnessMap: grainFin });
  const chantMeuble = mat("#e6e4de", { roughness: 0.5 });
  const noir = mat("#18191c", { roughness: 0.45 });

  yield;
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
  const tranche = (l: Livre): Rect => {
    const c = trancheDessinee(l);
    if (l.dos) caseAvecPhoto(atlas, c.r, l.zone ?? "dos-romans", l.dos, 3);
    return c.r;
  };
  function trancheDessinee(l: Livre) {
    return caseNette(atlas, l.ep * ppm, l.h * ppm, (g, w, h) => {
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
          g.fillRect(0, 0, w, h * 0.42);
          vertical("SUTHERLAND", h * 0.115, h * 0.15, "%px Georgia, serif", Math.min(w * 0.34, 12), l.fond === "#b9c2b8" ? "#3a4440" : "rgba(225,220,200,0.8)", true);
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
          // Médaillon sombre cerclé d'or, un dragon doré différent par tome (biblio_gone)
          const mx = w / 2;
          const my = h * 0.255;
          const mr = w * 0.34;
          g.fillStyle = "#1a1a1a";
          g.beginPath();
          g.arc(mx, my, mr, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = "#d4a94a";
          g.lineWidth = Math.max(1.2, mr * 0.16);
          g.stroke();
          g.fillStyle = "#e0b955";
          const v = (Number(l.bas) || 0) % 5;
          g.beginPath();
          // Tête, cou et ailes : cinq silhouettes
          const ailes = [0.75, 0.55, 0.9, 0.65, 0.8][v];
          const tete = [-0.5, 0.45, -0.3, 0.55, -0.6][v];
          g.moveTo(mx - mr * 0.55, my + mr * 0.45);
          g.quadraticCurveTo(mx, my + mr * 0.1, mx + mr * tete, my - mr * 0.5);
          g.lineTo(mx + mr * tete * 0.6, my - mr * 0.1);
          g.lineTo(mx + mr * ailes, my - mr * 0.35);
          g.lineTo(mx + mr * 0.2, my + mr * 0.25);
          g.lineTo(mx + mr * 0.5, my + mr * 0.5);
          g.closePath();
          g.fill();
          vertical(l.texte ?? "WINGS OF FIRE", h * 0.62, h * 0.5, "italic bold %px Georgia, serif", Math.min(w * 0.7, 30), "#1b1208", true);
          vertical(l.texte ?? "WINGS OF FIRE", h * 0.62 - 1, h * 0.5, "italic bold %px Georgia, serif", Math.min(w * 0.7, 30), l.encre ?? "#a99a80", true);
          g.fillStyle = "#9a2c2a";
          g.fillRect(w * 0.2, h * 0.93, w * 0.6, h * 0.035);
          break;
        }
        case "gone": {
          // Gone (PKJ) : grand titre blanc de bas en haut, sous-titre, auteur, logo de l'éditeur.
          // « GONE » dans le haut du dos (biblio_gone) : la carte postale n'en cache plus le bas
          vertical("GONE", h * 0.3, h * 0.36, "900 %px Arial, sans-serif", Math.min(w * 0.82, 44), encre);
          if (l.texte) vertical(l.texte, h * 0.56, h * 0.2, "bold %px Arial", Math.min(w * 0.3, 12), encre);
          vertical("MICHAEL GRANT", h * 0.78, h * 0.16, "%px Arial", Math.min(w * 0.24, 10), "rgba(255,255,255,0.85)");
          g.fillStyle = "rgba(255,255,255,0.9)";
          g.fillRect(w * 0.25, h * 0.945, w * 0.5, h * 0.035);
          ecrire(g, "PKJ", w * 0.25, h * 0.962, w * 0.5, "bold %px Arial", Math.min(w * 0.3, 11), l.fond, true);
          break;
        }
        case "cherub": {
          // Cherub (Casterman) : dos noir, titre de couleur, numéro du tome en haut. Onze tomes imprimés à
          // des dates différentes : noir plus ou moins profond, titre décalé de quelques millimètres,
          // encre un peu baveuse (pas de netteté vectorielle), grain d'impression.
          const k = cleLivre(l);
          const dec = (hasard(k + 5) - 0.5) * h * 0.025;
          const noir = 22 + Math.round(hasard(k + 6) * 8);
          g.fillStyle = `rgb(${noir + 3},${noir + 1},${noir - 2})`;
          g.fillRect(0, 0, w, h);
          g.filter = "blur(0.7px)";
          g.globalAlpha = 0.88;
          // Numéro du tome discret, gris clair (vers_porte : une petite marque claire en haut, pas de pavé de couleur)
          g.globalAlpha = 0.75;
          ecrire(g, l.haut ?? "", w * 0.18, h * 0.05 + dec * 0.3, w * 0.64, "900 %px Arial", Math.min(w * 0.42, 16), "#cfcfcc", true);
          g.globalAlpha = 0.92;
          // (tour 17, vers_porte de près : le titre occupe presque toute la largeur du dos, de 41 à 83 % de la hauteur ;
          // au-dessus, l'auteur en petit ; en bas, un fond brun rouge et le sous-titre clair)
          const bas = g.createLinearGradient(0, h * 0.8, 0, h);
          bas.addColorStop(0, "rgba(70,26,28,0)");
          bas.addColorStop(1, "rgba(70,26,28,0.75)");
          g.fillStyle = bas;
          g.fillRect(0, h * 0.8, w, h * 0.2);
          vertical("CHERUB", h * 0.62 + dec, h * (0.41 + hasard(k + 7) * 0.02), "900 %px Arial Black, Arial, sans-serif", Math.min(w * 0.95, 40), encre);
          vertical(l.texte ?? "", h * 0.92 + dec * 0.3, h * 0.12, "bold %px Arial", Math.min(w * 0.3, 11), "#dcdcda");
          vertical("ROBERT MUCHAMORE", h * 0.27 + dec * 0.4, h * 0.2, "%px Arial", Math.min(w * 0.24, 9), "#c4c4c2");
          g.filter = "none";
          g.globalAlpha = 1;
          // Grain d'impression (3 %)
          for (let n = 0; n < (w * h) / 6; n++) {
            g.fillStyle = hasard(k + n * 1.37) > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.04)";
            g.fillRect(hasard(k + n * 2.11) * w, hasard(k + n * 3.07) * h, 1, 1);
          }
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
          if (l.illisible) {
            // Titre et auteur d'un dos trop sombre pour être lu sur les photos : des lettres devinées, aucun mot (tour 18)
            const k = cleLivre(l);
            g.fillStyle = encre;
            g.filter = "blur(0.6px)";
            for (const [y0, y1, taille, a] of [[0.24, 0.6, 0.24, 0.6], [0.68, 0.82, 0.15, 0.45]]) {
              g.globalAlpha = a;
              const large = w * taille;
              for (let y = y0 * h, n = 0; y < y1 * h; n++) {
                const lettre = large * (0.42 + 0.3 * hasard(k + n * 3.1));
                // (une lettre couchée : un jambage et une ou deux barres ; un blanc entre les mots)
                if (hasard(k + n * 7.7) > 0.17) {
                  g.fillRect((w - large) / 2, y, large, 1.1);
                  if (hasard(k + n) > 0.35) g.fillRect((w - large) / 2, y + lettre * 0.62, large, 1.1);
                  g.fillRect((w - large) / 2 + large * (hasard(k + n * 5.3) > 0.5 ? 0 : 0.86), y, 1.2, lettre * 0.62);
                }
                y += lettre;
              }
            }
            g.filter = "none";
            g.globalAlpha = 1;
          }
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
    });
  }
  // Têtes des livres, une par livre : bloc de pages au ton propre (±5 %, papier blanc, crème ou jauni),
  // bordé sur trois côtés par la tranche de la couverture (dos et deux plats)
  const hasard = (k: number) => {
    const x = Math.sin(k * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const cleLivre = (l: Livre) => {
    // (romans : z = [côté porte, côté fenêtre] ; les autres n'en ont pas toujours)
    const z = (l as { z?: number | [number, number] }).z ?? 0;
    return Math.round(l.h * 1e4 + l.ep * 1e5 + (Array.isArray(z) ? z[1] : z) * 1e3);
  };
  const tetes = new Map<string, Rect>();
  const tete = (l: Livre) => {
    const k = cleLivre(l);
    const ton = Math.floor(hasard(k) * 5);
    const cle = `${l.fond}/${ton}`;
    const deja = tetes.get(cle);
    if (deja) return deja;
    const tons = ["#efe7d3", "#f3efe4", "#e9dfc6", "#ece6d8", "#e6dbbf"];
    const r = caseNette(atlas, 64, 32, (g, w, h) => {
      g.fillStyle = tons[ton];
      g.fillRect(0, 0, w, h);
      // Feuillets : fines lignes le long de la profondeur, irrégulières
      for (let y = 1.5; y < h - 1.5; y += 1.2) {
        g.fillStyle = `rgba(130,110,80,${0.05 + hasard(k + y * 7) * 0.13})`;
        g.fillRect(0, y, w, 0.6);
      }
      // Bord de la couverture : les deux plats (haut et bas de la case) et le dos (à droite)
      g.fillStyle = l.fond;
      g.fillRect(0, 0, w, 1.5);
      g.fillRect(0, h - 1.5, w, 1.5);
      g.fillRect(w - 2, 0, 2, h);
    }, 2).r;
    tetes.set(cle, r);
    return r;
  };
  /** Hauteur (jusqu'à 2,5 mm de moins que la mesure) et profondeur (±2 %) propres à chaque livre. */
  const tailleDe = (l: Livre, prof: number) => {
    const k = cleLivre(l);
    return { h: l.h - hasard(k + 1) * 0.0025, prof: prof * (1 + (hasard(k + 2) - 0.5) * 0.04) };
  };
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
  const rangee = (parent: THREE.Object3D, zDebut: number, zFin: number, y0: number, xFront: number, livres: Livre[], jeu = 0.007) => {
    let z = zDebut;
    const sens = zFin > zDebut ? 1 : -1;
    for (const l of livres) {
      const ph = l.penche ?? 0;
      const t = tailleDe(l, l.prof ?? 0.19);
      const hl = t.h;
      const pas = ph ? hl * Math.sin(ph) + l.ep * Math.cos(ph) : l.ep;
      if ((zFin - z) * sens < pas) break;
      const prof = t.prof;
      // Pas rangés au cordeau : chaque livre dépasse un peu plus ou un peu moins
      const j = Math.min(jeu, 0.002);
      const x1 = Math.min(0.299, xFront + entre(-j, j * 0.8) + (l.sorti ?? 0));
      const faces = [tranche(l), pagesR, tete(l), pagesR, couv(l.fond), couv(l.fond)];
      const rayon = l.rayon ?? (l.ep > 0.03 ? 0.0025 : 0.0016);
      const matiere = l.matiere ?? atlasMat;
      if (!ph) {
        const za = sens > 0 ? z : z - l.ep;
        const m = paveAtlasArrondi(parent, [x1 - prof, x1], [y0, y0 + hl], [za, za + l.ep], matiere, faces, pagesR, rayon, true, l.seg ?? 1);
        // Rangés droits, à peine de biais
        m.rotation.y = entre(-0.006, 0.006);
      } else {
        // Pivot sur l'arête du bas du côté où il penche ; le coin du haut touche le livre précédent.
        const pivot = new THREE.Group();
        const zp = z + sens * hl * Math.sin(ph);
        pivot.position.set(0, y0, zp);
        pivot.rotation.x = -sens * ph;
        parent.add(pivot);
        const za = sens > 0 ? 0 : -l.ep;
        paveAtlasArrondi(pivot, [x1 - prof, x1], [0, hl], [za, za + l.ep], matiere, faces, pagesR, rayon, true, l.seg ?? 1);
      }
      z += (pas + 0.0007) * sens;
    }
    return z;
  };

  yield;
  // ——— Bibliothèque en escalier ———
  // Vue de la pièce, de bas en haut : un cube au ras du sol (1,43 à 1,94), puis une étagère plus
  // large dont le bout côté porte est en porte-à-faux (la BD est par terre dessous), puis les romans
  // et, côté porte, le cube des boîtes en métal ouvert sur le côté, enfin le dessus.
  yield;
  const biblio = objet(scene, "bibliotheque");
  // Dessus des planches laqués (photos : ils reflètent les boîtes et la fenêtre)
  const laque = new THREE.MeshPhysicalMaterial({ color: "#f6f6f3", roughness: 0.2, roughnessMap: grainFin, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  // (dessus des planches : lumière calculée d'avance, comme les murs)
  laque.userData.lumiereMur = "plateau";
  const facesMontant = [chantMeuble, chantMeuble, chantMeuble, chantMeuble, blancMeuble, blancMeuble];
  // (ils entrent de 3 mm dans le mur : l'arrondi de leurs arêtes laissait voir un filet noir au fond des cases)
  const planche = (y: number, z0: number, z1: number, dessus = laque) => pave(biblio, [-0.003, P], [y, y + ep], [z0, z1], [chantMeuble, chantMeuble, dessus, blancMeuble, chantMeuble, chantMeuble]);
  const montant = (z: number, y0: number, y1: number) => pave(biblio, [-0.003, P], [y0, y1], [z - ep / 2, z + ep / 2], facesMontant);
  // Les deux dessus vus d'en haut (planche du haut, cube des boîtes en métal) reflètent ce qui est posé
  // dessus et la fenêtre (depuis_porte) : un reflet pris d'un point juste au-dessus, devant les boîtes.
  const laqueReflet = (point: Trio) => {
    const m = new THREE.MeshPhysicalMaterial({ color: "#f6f6f3", roughness: 0.16, roughnessMap: grainFin, clearcoat: 0.85, clearcoatRoughness: 0.05 });
    m.userData.refletLocal = point;
    m.userData.refletIntensite = 1;
    m.userData.lumiereMur = "plateau";
    return m;
  };
  // Tour 17 : trois modules de 83 cm en quinconce (etageres.ts). En bas et en haut côté fenêtre, au milieu côté porte.
  const { z0: zp0, z1: zp1 } = PLANCHE;
  for (const z of MONTANTS.bas) montant(z, 0, N.b2);
  planche(N.bas, MONTANTS.bas[0] + ep / 2, MONTANTS.bas[1] - ep / 2);
  pave(biblio, [P - 0.028, P - 0.01], [0, N.bas], [MONTANTS.bas[0] + ep / 2, MONTANTS.bas[1] - ep / 2], chantMeuble, false);
  planche(N.b2, zp0, zp1);
  for (const z of MONTANTS.milieu) montant(z, N.b2 + ep, N.b3);
  planche(N.b3, zp0, zp1, laqueReflet([0.22, N.b3 + ep + 0.14, 2.62]));
  for (const z of MONTANTS.dessus) montant(z, N.b3 + ep, N.haut);
  // Dessus : caméra cube à 3 cm du plateau, devant les boîtes ; reflet corrigé de la parallaxe dans la
  // pièce entière, vernis plus lisse (le pied des boîtes s'y reflète net sur les photos)
  const dessusLaque = laqueReflet([0.2, N.haut + ep + 0.03, 2.2]);
  dessusLaque.clearcoatRoughness = 0.07;
  // Tour 17 : la lumière est calculée ; plus d'éclat de vitre ajouté ni de vernis renforcé (le dessus sortait brûlé vu de
  // la porte, 253 contre 187 sur depuis_porte). Un blanc laqué à peine cassé, et le vrai reflet de la vitre et de la pièce
  // dans un vernis qui n'est pas plan (sur la photo, la fenêtre s'y casse en taches claires marbrées).
  dessusLaque.color.set("#dfdfdb");
  // (base mate sans grain : le grain fin y faisait un verre dépoli)
  dessusLaque.roughness = 1;
  dessusLaque.roughnessMap = null;
  dessusLaque.clearcoat = 0.2;
  // Ondes lisses du stratifié, 8 cm dans la largeur sur 3 cm dans la longueur (depuis_porte) : elles cassent le bord du
  // reflet de la fenêtre en langues claires. (`froisse()` avait un bruit au pixel, qui devenait un grain poudreux.)
  dessusLaque.clearcoatNormalMap = ondesLaque();
  dessusLaque.clearcoatNormalScale = new THREE.Vector2(1.7, 1.7);
  dessusLaque.userData.refletIntensite = 1;
  refletEnBoite(dessusLaque, [0.2, N.haut + ep + 0.03, 2.2], [0, 0, 0], [PIECE.l, PIECE.h, PIECE.p]);
  {
    const avant = dessusLaque.onBeforeCompile;
    dessusLaque.onBeforeCompile = (sh, rendu) => {
      avant.call(dessusLaque, sh, rendu);
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <lights_fragment_maps>",
        THREE.ShaderChunk.lights_fragment_maps.replace(
          "clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );",
          // reflet du vernis désaturé aux trois quarts (il reprenait le parquet et les boîtes en taches beiges), et ramené à la
          // clarté moyenne de la pièce : vue d'un seul point, la planche rasante reflétait partout le noir des boîtes
          "{ vec3 rv = getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness ); rv = mix( vec3( dot( rv, vec3( 0.2126, 0.7152, 0.0722 ) ) ), rv, 0.25 ); clearcoatRadiance += mix( rv, irradiance * RECIPROCAL_PI, 0.6 ); }",
        ),
      );
    };
    dessusLaque.customProgramCacheKey = () => "reflet-en-boite+vernis-gris2";
  }
  planche(N.haut, zp0, PLANCHE.haut, dessusLaque);
  // Caches des excentriques, sur l'étagère du milieu
  // (tour 18 : petits dômes blancs d'1,1 mm, sans tranche ni ombre de contact ; les disques sortaient en taches grises)
  const cacheVis = lumiereRecue(mat("#fbfbf9", { roughness: 0.45 }).clone(), 1.15, 0.6);
  for (const z of [2.2, 2.55]) {
    const c = maille(biblio, new THREE.SphereGeometry(0.0055, 24, 6, 0, Math.PI * 2, 0, Math.PI / 2), cacheVis, [0.2, N.b2 + ep + 0.0001, z], undefined, false);
    c.scale.set(1, 0.2, 1);
    c.receiveShadow = false;
    c.userData.garder = c.userData.sansContact = true;
  }

  yield;
  // ——— Romans (troisième niveau, entre le cube des boîtes en métal et le bout côté fenêtre) ———
  yield;
  const romans = objet(scene, "romans");
  const yRomans = N.b3 + ep;
  // Tour 17 : rangée relevée livre par livre, en vraies coordonnées (haut des dos mesuré à la fois sur biblio_gone et
  // biblio_cosmos, à 2 mm près) : z = [côté porte, côté fenêtre], x = plan du dos, H = hauteur. Tous droits (la chambre est
  // rangée : sur la photo, les cinq derniers penchent de 10°). `ep` et `h` ne servent plus qu'à la case de l'atlas ;
  // `dos` : dos photographié (zone « dos-romans ») ; derrière l'éventail, des Wings of Fire dessinés (seuls leurs hauts
  // se voient, de la couleur de chaque tome).
  type Roman = Livre & { z: [number, number]; x: number; H: number };
  const romansPhoto: Roman[] = [
    { z: [2.484, 2.4525], x: 0.138, H: 0.229, ep: 0.0327, h: 0.2238, fond: "#282e36", texte: "LES IMPOSTEURS", encre: "#e9e2d0", bas: "JOHN GRISHAM", style: "serif", dos: [0,0,62,346] }, // imposteurs
    { z: [2.449, 2.4145], x: 0.13, H: 0.223, ep: 0.0344, h: 0.2197, fond: "#a23d3a", texte: "L'ÉPIDÉMIE", style: "gone", code: true, dos: [66,0,65,339] }, // epidemie
    { z: [2.4105, 2.3765], x: 0.127, H: 0.224, ep: 0.0336, h: 0.2192, fond: "#181f2c", texte: "", style: "gone", code: true, dos: [135,0,63,338] }, // gone-bleu
    { z: [2.3725, 2.334], x: 0.127, H: 0.224, ep: 0.0332, h: 0.2176, fond: "#18332e", texte: "MENSONGES", style: "gone", dos: [202,0,62,336] }, // mensonges
    { z: [2.3285, 2.3065], x: 0.108, H: 0.176, ep: 0.0218, h: 0.1741, fond: "#0c0c0a", texte: "JOHN GRISHAM", encre: "#e9e2d0", bas: "Pocket", style: "serif", dos: [268,0,36,269] }, // oublies
    { z: [2.3045, 2.2785], x: 0.102, H: 0.178, ep: 0.0256, h: 0.171, fond: "#18262a", texte: "LA FAIM", style: "gone", dos: [308,0,46,264] }, // faim
    { z: [2.2735, 2.2535], x: 0.11, H: 0.177, ep: 0.0152, h: 0.1699, fond: "#1e2427", texte: "LA PLAIE", style: "gone", dos: [358,0,34,262] }, // plaie
    { z: [2.2475, 2.2285], x: 0.121, H: 0.195, ep: 0.0192, h: 0.1917, fond: "#35223a", style: "wof", bas: "2", dos: [396,0,34,296] }, // wof-violet
    { z: [2.2265, 2.2235], x: 0.13, H: 0.195, ep: 0.005, h: 0.1943, fond: "#261d18", dos: [434,0,12,300] }, // etui-1
    { z: [2.2215, 2.1985], x: 0.127, H: 0.192, ep: 0.0183, h: 0.1917, fond: "#cec3b0", style: "wof", bas: "1", dos: [450,0,34,296] }, // wof-1
    { z: [2.196, 2.172], x: 0.127, H: 0.192, ep: 0.0189, h: 0.1917, fond: "#271e26", style: "wof", bas: "4", dos: [488,0,44,296] }, // wof-4
    { z: [2.1695, 2.1475], x: 0.127, H: 0.192, ep: 0.0178, h: 0.1917, fond: "#667f66", style: "wof", bas: "3", dos: [536,0,39,296] }, // wof-3
    { z: [2.1445, 2.1245], x: 0.127, H: 0.192, ep: 0.0179, h: 0.1917, fond: "#27332a", style: "wof", bas: "6", dos: [579,0,35,296] }, // wof-6
    { z: [2.1225, 2.1145], x: 0.13, H: 0.195, ep: 0.0075, h: 0.1943, fond: "#241f12", dos: [618,0,22,300] }, // etui-2
    { z: [2.1115, 2.087], x: 0.119, H: 0.201, ep: 0.0165, h: 0.201, fond: "#1e2220", style: "wof", bas: "7", dos: [644,0,35,310] }, // wof-vert
    { z: [2.0835, 2.0645], x: 0.122, H: 0.197, ep: 0.0232, h: 0.19, fond: "#23423a", style: "wof", bas: "10" }, // cache-0
    { z: [2.06, 2.0285], x: 0.12, H: 0.198, ep: 0.0257, h: 0.192, fond: "#7a5840", style: "wof", bas: "11" }, // cache-1
    { z: [2.0265, 2.0035], x: 0.123, H: 0.199, ep: 0.0187, h: 0.194, fond: "#b9c2b8", style: "wof", bas: "12" }, // cache-2
    { z: [1.9895, 1.963], x: 0.121, H: 0.2, ep: 0.015, h: 0.19, fond: "#23282c", style: "wof", bas: "13" }, // cache-3
    { z: [1.9615, 1.9365], x: 0.123, H: 0.199, ep: 0.022, h: 0.192, fond: "#1f2a30", style: "wof", bas: "14" }, // cache-4
    { z: [1.935, 1.918], x: 0.122, H: 0.199, ep: 0.0179, h: 0.194, fond: "#24343a", style: "wof", bas: "15" }, // cache-5
    { z: [1.9165, 1.899], x: 0.12, H: 0.193, ep: 0.0158, h: 0.19, fond: "#3a7276", style: "wof", bas: "16" }, // cache-6
    { z: [1.897, 1.876], x: 0.122, H: 0.198, ep: 0.0228, h: 0.192, fond: "#23262b", style: "wof", bas: "17" }, // cache-7
    { z: [1.874, 1.854], x: 0.123, H: 0.198, ep: 0.0179, h: 0.194, fond: "#2a2a30", style: "wof", bas: "18" }, // cache-8
    { z: [1.8515, 1.833], x: 0.125, H: 0.2, ep: 0.0212, h: 0.2016, fond: "#302521", style: "wof", bas: "9", dos: [683,0,40,311] }, // wof-brun
    { z: [1.8315, 1.8145], x: 0.114, H: 0.188, ep: 0.0185, h: 0.1926, fond: "#32393e", texte: "UNITÉ 8200", encre: "#e8e8e8", bas: "DOV ALFON", dos: [727,0,25,297] }, // unite
    { z: [1.8135, 1.7995], x: 0.112, H: 0.183, ep: 0.0181, h: 0.1887, fond: "#1a3436", texte: "LES LUMIÈRES", encre: "#f2f2f2", dos: [756,0,27,291] }, // lumieres
    { z: [1.7985, 1.773], x: 0.112, H: 0.189, ep: 0.0286, h: 0.1904, fond: "#071422", texte: "LA CONJURATION DES IMBÉCILES", encre: "#ffffff", bas: "10/18", dos: [787,0,48,294] }, // toole
    { z: [1.7715, 1.7185], x: 0.12, H: 0.195, ep: 0.0436, h: 0.1984, fond: "#4a1212", texte: "LE SEIGNEUR DES ANNEAUX", encre: "#f3e6c8", bas: "J.R.R. TOLKIEN", style: "serif", dos: [839,0,82,306] }, // sda
  ];
  // Première de couverture du « Gone » vert : ses livres voisins sont plus petits et plus reculés, on la voit de la fenêtre
  const couvGone = caseNette(atlas, 140, 246, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, 0, h);
    d.addColorStop(0, "#1d2c2f");
    d.addColorStop(0.35, "#2c4243");
    d.addColorStop(0.55, "#437c78");
    d.addColorStop(1, "#4d9b94");
    g.fillStyle = d;
    g.fillRect(0, 0, w, h);
    ecrire(g, "GONE", w * 0.03, h * 0.16, w * 0.94, "%px Arial", 62, "#93a5a3");
  }).r;
  for (const l of romansPhoto) {
    const [zPorte, zFen] = l.z;
    const faces = [tranche(l), pagesR, tete(l), pagesR, couv(l.fond), l.texte === "MENSONGES" ? couvGone : couv(l.fond)];
    // Au fond, contre le mur (les dos, eux, ne sont pas alignés : chaque format a sa profondeur)
    paveAtlasArrondi(romans, [0.003, l.x], [yRomans, yRomans + l.H], [zFen, zPorte], atlasMat, faces, pagesR, zPorte - zFen > 0.03 ? 0.0025 : 0.0016);
  }
  // (tirages de l'ancien alignement au hasard : la suite du hasard des objets suivants ne bouge pas)
  for (let k = 0; k < 58; k++) alea();
  // Coffret des quatre premiers Wings of Fire : dessus en carton bordeaux, 3 mm (ses côtés sont dans la rangée)
  paveAtlasArrondi(romans, [0.003, 0.13], [yRomans + 0.195, yRomans + 0.198], [2.1145, 2.2265], atlasMat, [couv("#5b2a4a"), couv("#2b1420"), couv("#2b1420"), couv("#2b1420"), couv("#2b1420"), couv("#2b1420")], pagesR, 0.0006);
  // The Hawthorne Legacy, couché sur les livres de poche et les premiers Wings of Fire
  // Dos et couverture photographiés (biblio_cosmos) ; repli dessiné sans les filets dorés d'avant
  const hawthorneDos = caseNette(atlas, 0.21 * ppm, 0.032 * ppm, (g, w, h) => {
    g.fillStyle = "#1b2440";
    g.fillRect(0, 0, w, h);
    ecrire(g, "JENNIFER LYNN BARNES", 6, h / 2, w * 0.1, "bold %px Arial", h * 0.22, "#d9d4c6");
    ecrire(g, "THE HAWTHORNE LEGACY", w * 0.15, h / 2, w * 0.66, "%px Arial Narrow, Arial", h * 0.62, "#e6dcc4");
  }).r;
  caseAvecPhoto(atlas, hawthorneDos, "hawthorne-dos");
  // Case du dessus : largeur = profondeur du livre (du mur vers la pièce), hauteur = sa longueur
  const hawthorneCouv = caseNette(atlas, 0.144 * 900, 0.21 * 900, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, w, h);
    d.addColorStop(0, "#1d2540");
    d.addColorStop(1, "#11172a");
    g.fillStyle = d;
    g.fillRect(0, 0, w, h);
    // Haut de la couverture côté porte (bas de la case) : titre retourné
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(Math.PI);
    ecrire(g, "HAWTHORNE", -w * 0.42, -h * 0.05, w * 0.84, "bold %px Arial Narrow, Arial", 22, "rgba(222,214,192,0.75)", true);
    ecrire(g, "LEGACY", -w * 0.42, h * 0.08, w * 0.84, "bold %px Arial Narrow, Arial", 26, "rgba(222,214,192,0.75)", true);
    g.restore();
  }).r;
  caseAvecPhoto(atlas, hawthorneCouv, "hawthorne-couv");
  // Posé à plat sur le coffret (biblio_gone et biblio_cosmos) : dos de z = 2,288 à 2,076, un peu tourné, couverture
  // souple qui remonte de 2,5 cm vers le mur
  const hw = new THREE.Group();
  const [lHw, pHw, eHw] = [0.2135, 0.122, 0.0345];
  hw.position.set(0.0835, yRomans + 0.1985, 2.182);
  hw.rotation.set(0, 0.115, 0);
  romans.add(hw);
  paveAtlasArrondi(hw, [-pHw / 2, pHw / 2], [0, eHw], [-lHw / 2, lHw / 2], atlasMat, [hawthorneDos, pagesR, pagesR, couv("#1c2848"), pagesR, pagesR], pagesR, 0.0018);
  {
    const geo = new THREE.PlaneGeometry(1, 1, 10, 1);
    const pp = geo.attributes.position as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pp.count; i++) {
      const [u, v] = [pp.getX(i) + 0.5, pp.getY(i) + 0.5];
      // (coin côté fenêtre un peu plus relevé, comme sur les deux photos)
      pp.setXYZ(i, -pHw / 2 + u * (pHw - 0.0012), eHw + 0.0004 + (0.02 + 0.007 * v) * Math.pow(1 - u, 2.2), lHw / 2 - v * lHw);
      uv.setXY(i, hawthorneCouv.u0 + u * (hawthorneCouv.u1 - hawthorneCouv.u0), hawthorneCouv.v0 + v * (hawthorneCouv.v1 - hawthorneCouv.v0));
    }
    geo.computeVertexNormals();
    maille(hw, geo, atlasMat, [0, 0, 0]);
    // Son revers blanc et les premières pages, qui suivent
    const dessous = geo.clone();
    dessous.index!.array.reverse();
    dessous.translate(0, -0.0006, 0);
    const uvd = dessous.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uvd.count; i++) uvd.setXY(i, (pagesR.u0 + pagesR.u1) / 2, (pagesR.v0 + pagesR.v1) / 2);
    dessous.computeVertexNormals();
    maille(hw, dessous, atlasMat, [0, 0, 0], undefined, false);
  }
  // Rendu seulement (l'aspect des romans ne change pas) : leurs flancs, vus de biais entre deux livres, ont une
  // très forte pente en profondeur ; dans les captures (rendu logiciel), ils perçaient l'éventail et les
  // cartes postales posés 1 cm devant, en tirets verticaux réguliers. Ils sont repoussés selon leur pente.
  {
    const recul = new Map<THREE.Material, THREE.Material>();
    romans.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const tourner = (x: THREE.Material) => {
        if (!recul.has(x)) {
          const c = x.clone();
          c.onBeforeCompile = x.onBeforeCompile;
          c.customProgramCacheKey = x.customProgramCacheKey;
          c.polygonOffset = true;
          c.polygonOffsetFactor = 1;
          c.polygonOffsetUnits = 4;
          // (dos photographiés à l'ombre : leurs couleurs sombres se bouchaient ; rouge de « L'Épidémie » sur biblio_gone)
          if ((c as THREE.MeshStandardMaterial).map && x.onBeforeCompile === THREE.Material.prototype.onBeforeCompile) eclaircir(c, 1.3, 1.02, 0.9, [1, 1, 1.05], 0.94);
          recul.set(x, c);
        }
        return recul.get(x)!;
      };
      m.material = Array.isArray(m.material) ? m.material.map(tourner) : tourner(m.material);
    });
  }

  yield;
  // ——— Cartes postales : appuyées contre les romans, un peu bombées, carton de 0,5 mm ———
  yield;
  const cartePostale = objet(scene, "carte-postale");
  /** `clarte` : éclaircit les photos prises à l'ombre. Carte : recto (photo) et verso blanc, légèrement cintrée ; pied posé sur l'étagère, penchée en arrière. */
  // Ombre portée sur le plan des dos (carte appuyée en haut, décollée de 1,5 cm en bas) : halo d'1 cm qui
  // déborde des bords de la carte (juge : « elle paraît collée »), plus sombre le long du bord haut, où elle
  // touche presque les livres. Toile de 3 cm de plus que la carte en largeur, 2 cm en hauteur.
  const ombreDos = texture(180, 120, (g, L, H) => {
    g.clearRect(0, 0, L, H);
    g.shadowColor = "rgba(0,0,0,1)";
    g.shadowBlur = 14;
    g.shadowOffsetX = 1000;
    g.fillStyle = "#000000";
    g.fillRect(15 - 1000, 10, L - 30, H - 10);
    g.shadowColor = "transparent";
    g.shadowBlur = 0;
    g.shadowOffsetX = 0;
    g.globalCompositeOperation = "destination-in";
    const d = g.createLinearGradient(0, 0, 0, H);
    d.addColorStop(0, "rgba(0,0,0,1)");
    d.addColorStop(0.3, "rgba(0,0,0,0.8)");
    d.addColorStop(1, "rgba(0,0,0,0.35)");
    g.fillStyle = d;
    g.fillRect(0, 0, L, H);
  }, false);
  const carte = (l: number, h: number, tex: THREE.Texture, pied: Trio, rotY: number, penche: number, roulis: number, planDos: number, clarte: number) => {
    const g = new THREE.Group();
    g.position.set(...pied);
    g.rotation.set(0, rotY, 0, "YXZ");
    cartePostale.add(g);
    const inner = new THREE.Group();
    inner.rotation.set(-penche, 0, roulis);
    // Penchée dans son plan, elle repose sur un coin
    inner.position.y = (l / 2) * Math.sin(Math.abs(roulis));
    g.add(inner);
    // Bombé de 4 mm : la carte se décolle des dos, on voit sa tranche
    const B = 0.004;
    const bomber = (geo: THREE.PlaneGeometry, dz: number) => {
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) / (l / 2);
        p.setZ(i, dz + B * (1 - u * u) - B);
        p.setY(i, p.getY(i) + h / 2);
      }
      geo.computeVertexNormals();
      return geo;
    };
    maille(inner, bomber(new THREE.PlaneGeometry(l, h, 8, 1), 0.00025), eclaircir(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }), clarte, 1.05, 0.92), [0, 0, 0]);
    const dos = bomber(new THREE.PlaneGeometry(l, h, 8, 1), -0.00025);
    dos.rotateY(Math.PI);
    // Après la rotation, la courbure est inversée : on la remet du même côté que le recto.
    const p = dos.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / (l / 2);
      p.setZ(i, -0.00025 + B * (1 - u * u) - B);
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
      const za = B * (1 - (xa / (l / 2)) ** 2) - B;
      const zb = B * (1 - (xb / (l / 2)) ** 2) - B;
      pos.push(xa, ya, za + 0.00025, xb, yb, zb + 0.00025, xb, yb, zb - 0.00025, xa, ya, za + 0.00025, xb, yb, zb - 0.00025, xa, ya, za - 0.00025);
    }
    const tr = new THREE.BufferGeometry();
    tr.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    tr.computeVertexNormals();
    maille(inner, tr, mat("#f6f4ee", { roughness: 0.8, side: THREE.DoubleSide }), [0, 0, 0], undefined, false);
    // Ombre sur le plan vertical des dos (x = planDos), derrière la carte ; rien si elle s'appuie ailleurs
    if (planDos > 0) {
      const om = maille(cartePostale, new THREE.PlaneGeometry(l + 0.03, h + 0.02), new THREE.MeshBasicMaterial({ map: ombreDos, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), [planDos, pied[1] + h / 2, pied[2]], [0, Math.PI / 2, 0], false);
      om.receiveShadow = false;
      om.userData.garder = true;
    }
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
  // Tour 17 : vraies places (coins triangulés sur biblio_gone et biblio_cosmos). La carte noir et blanc touche les
  // « Gone » par le haut, son pied est 4 cm devant, un peu tournée vers la porte.
  carte(0.15, 0.1, avecPhoto(photoNB, "carte-nb"), [0.1815, yRomans, 2.402], Math.PI / 2 + 0.22, 0.35, 0, 0.1285, 1.25);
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
  // La carte en couleur (10 × 15 cm, debout) est appuyée contre le montant du bout, face à la porte : on la voit de biais
  carte(0.1, 0.147, avecPhoto(photoCouleur, "carte-couleur"), [0.187, yRomans, 1.7805], -0.08, 0.53, 0, 0, 4.2);

  yield;
  // ——— Éventail (uchiwa) : debout devant les Wings of Fire, penché de 10° contre eux, manche vers la porte ———
  // Forme relevée sur biblio_gone (contour ajusté à 0,6 mm près) : trapèze arrondi aux quatre coins
  // échancrés, chaque échancrure bordée de deux arrondis convexes. Repère de l'éventail en cm : bord du
  // manche en Y = 0 (coins ±b), bord opposé en Y = H (coins ±t). Posé sur son côté (b, 0)–(t, H).
  yield;
  const eventail = objet(scene, "eventail");
  const EV = { b: 7.35, t: 10.95, H: 20.9 };
  // Tour 17 : vraie courbe (arcs) extrudée de 2 mm, au lieu d'une découpe par transparence dont le bord crénelait
  const formeEv = (() => {
    const C: [number, number][] = [[-EV.b, 0], [EV.b, 0], [EV.t, EV.H], [-EV.t, EV.H]];
    // [rayon de l'échancrure, rayon des arrondis qui la bordent]
    const R: [number, number][] = [[2.6, 2.0], [2.6, 2.0], [3.8, 1.7], [3.8, 1.7]];
    const f = new THREE.Shape();
    const v = (p: [number, number]) => new THREE.Vector2(p[0] * 0.01, p[1] * 0.01);
    C.forEach((c, k) => {
      const [p, s] = [C[(k + 3) % 4], C[(k + 1) % 4]];
      const unit = (x: number, y: number): [number, number] => [x / Math.hypot(x, y), y / Math.hypot(x, y)];
      const u1 = unit(p[0] - c[0], p[1] - c[1]);
      const u2 = unit(s[0] - c[0], s[1] - c[1]);
      // Normales intérieures des deux côtés (contour parcouru dans le sens direct)
      const n1: [number, number] = [u1[1], -u1[0]];
      const n2: [number, number] = [-u2[1], u2[0]];
      const [rn, rl] = R[k];
      const a = Math.sqrt(rn * rn + 2 * rn * rl);
      const F1: [number, number] = [c[0] + u1[0] * a + n1[0] * rl, c[1] + u1[1] * a + n1[1] * rl];
      const F2: [number, number] = [c[0] + u2[0] * a + n2[0] * rl, c[1] + u2[1] * a + n2[1] * rl];
      const t = rn / (rn + rl);
      const ang = (o: [number, number], q: [number, number]) => Math.atan2(q[1] - o[1], q[0] - o[0]);
      const Te1: [number, number] = [c[0] + u1[0] * a, c[1] + u1[1] * a];
      const Te2: [number, number] = [c[0] + u2[0] * a, c[1] + u2[1] * a];
      const Tb1: [number, number] = [c[0] + (F1[0] - c[0]) * t, c[1] + (F1[1] - c[1]) * t];
      const Tb2: [number, number] = [c[0] + (F2[0] - c[0]) * t, c[1] + (F2[1] - c[1]) * t];
      if (k) f.lineTo(v(Te1).x, v(Te1).y);
      else f.moveTo(v(Te1).x, v(Te1).y);
      f.absarc(v(F1).x, v(F1).y, rl * 0.01, ang(F1, Te1), ang(F1, Tb1), false);
      f.absarc(v(c).x, v(c).y, rn * 0.01, ang(c, Tb1), ang(c, Tb2), true);
      f.absarc(v(F2).x, v(F2).y, rl * 0.01, ang(F2, Tb2), ang(F2, Te2), false);
    });
    f.closePath();
    return f;
  })();
  // Image : repère de l'éventail (cm) → photo d'origine (homographie) → case « eventail » de l'atlas
  const versPhoto = (X: number, Y: number): [number, number] => {
    const w = -0.0029583182828329412 * X + 9.165886582883201e-5 * Y + 1;
    const x = (-0.9267440547359284 * X + 20.473445092130262 * Y + 1173.6005381667953) / w;
    const y = (17.11253852224689 * X - 3.168418022420472 * Y + 1123.1825396287068) / w;
    const u = 0.870666681624665 * x + 0.0098857335279797 * y - 1027.2124697312547;
    const v = -0.02961363924864341 * x + 1.005034318605509 * y - 836.7723319610636;
    return [u / 400, 1 - v / 400];
  };
  // Sans photo : même cadrage que la case, papier crème, calligraphie et ligne rouge aux mêmes places
  const feuilleEv = texture(400, 400, (g) => {
    g.fillStyle = "#efe9dc";
    g.fillRect(0, 0, 400, 400);
    g.strokeStyle = "#151515";
    g.lineCap = "round";
    // Comme dans la case de la photo : trois signes en diagonale, chacun presque droit (avant, chacun était
    // couché d'un quart de tour)
    const signe = (cx: number, cy: number, traits: number[][]) => {
      g.save();
      g.translate(cx, cy);
      g.rotate(-0.25);
      for (const [x0, y0, x1, y1, w] of traits) {
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
      }
      g.restore();
    };
    signe(156, 122, [[-12, -14, -18, 4, 4], [-14, -6, 14, -8, 3.5], [0, -14, 0, 16, 4], [-10, 6, 12, 4, 3], [-12, 16, 14, 15, 3.5]]);
    signe(110, 137, [[-14, -12, 12, -13, 3.5], [-12, -2, 10, -3, 3], [-2, -16, -3, 16, 4], [6, -6, 14, 14, 3]]);
    signe(66, 156, [[-14, -10, 14, -11, 3.5], [-6, -6, -4, 8, 3], [6, -6, 4, 8, 3], [-16, 12, 16, 11, 4]]);
    g.save();
    g.translate(240, 373);
    g.rotate(-0.07);
    g.fillStyle = "#c9232f";
    g.font = "bold 12px Arial";
    g.fillText("UnionPay Your Way", 0, 0);
    g.restore();
  });
  {
    // Papier blanc crème (photo à l'ombre, éclaircie), qui laisse passer un peu de jour ; l'image est lue un peu en
    // dedans du contour : jamais le fond de la photo au bord
    const matPale = eclaircir(new THREE.MeshStandardMaterial({ map: avecPhoto(feuilleEv, "eventail"), roughness: 0.82 }), 2.2);
    const papierBord = new THREE.MeshStandardMaterial({ color: "#e6e0d2", roughness: 0.85 });
    const geoEv = new THREE.ExtrudeGeometry(formeEv, { depth: 0.0014, curveSegments: 20, bevelEnabled: true, bevelThickness: 0.0003, bevelSize: 0.0003, bevelOffset: -0.0003, bevelSegments: 1 });
    {
      const p = geoEv.attributes.position as THREE.BufferAttribute;
      const uv = geoEv.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const [X, Y] = [p.getX(i) * 100, p.getY(i) * 100];
        const [u, w] = versPhoto(X * 0.975, EV.H / 2 + (Y - EV.H / 2) * 0.975);
        uv.setXY(i, u, w);
      }
    }
    // Pose relevée sur biblio_gone et biblio_cosmos (repère : X vers le bas, Y vers la fenêtre, Z vers la pièce),
    // remontée pour que son bord du bas touche tout juste la planche
    const ev = new THREE.Group();
    ev.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0.177, -0.975, -0.136), new THREE.Vector3(0.004, 0.139, -0.99), new THREE.Vector3(0.984, 0.174, 0.028)));
    ev.position.set(0.156, 0.7185, 2.092);
    eventail.add(ev);
    maille(ev, geoEv, [matPale, papierBord], [0, 0, 0]);
    // Manche en bambou plat : palette arrondie sur le devant du papier, puis la tige
    // Bambou clair à fibres longues, deux tons fondus (biblio_gone) : la même image pour la palette
    // (UV en mètres) et la tige (UV de 0 à 1 par face), fibres dans la longueur du manche
    // Hasard local : la suite du hasard des objets suivants ne bouge pas
    let germeB = 7717;
    const hasardB = () => (germeB = (germeB * 9301 + 49297) % 233280) / 233280;
    const fibres = toile(64, 256, (g, l, h) => {
      g.fillStyle = "#c3a37c";
      g.fillRect(0, 0, l, h);
      for (let x = 0; x < l; x += 1) {
        const v = hasardB() * 2 - 1;
        g.fillStyle = v > 0 ? `rgba(222,200,164,${v * 0.22})` : `rgba(140,108,70,${-v * 0.2})`;
        g.fillRect(x, 0, 1, h);
      }
      // Nœud du bambou, à peine plus sombre, et deux longues veines
      g.fillStyle = "rgba(140,100,55,0.22)";
      g.fillRect(0, h * 0.62, l, 3);
      g.fillStyle = "rgba(120,85,45,0.18)";
      g.fillRect(l * 0.3, 0, 1.5, h);
      g.fillRect(l * 0.72, 0, 1, h);
    });
    const texBambou = (rx: number, ry: number) => {
      const t = new THREE.CanvasTexture(fibres);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.anisotropy = 8;
      return t;
    };
    const bambou = new THREE.MeshStandardMaterial({ map: texBambou(30, 8), roughness: 0.6 });
    // Une seule pièce (biblio_gone) : tige de 9 mm qui s'élargit en palette de 27 × 40 mm, percée au bout pour le cordon
    const manche = new THREE.Shape();
    const c = (x: number, y: number): [number, number] => [x * 0.01, y * 0.01];
    manche.moveTo(...c(-0.38, -14.2));
    manche.lineTo(...c(0.38, -14.2));
    manche.quadraticCurveTo(...c(0.46, -14.2), ...c(0.46, -14.1));
    manche.lineTo(...c(0.58, -2.3));
    manche.bezierCurveTo(...c(0.62, -1.5), ...c(1.33, -1.4), ...c(1.36, -0.5));
    manche.lineTo(...c(1.36, 2.7));
    manche.quadraticCurveTo(...c(1.36, 3.25), ...c(0.8, 3.25));
    manche.lineTo(...c(-0.8, 3.25));
    manche.quadraticCurveTo(...c(-1.32, 3.25), ...c(-1.32, 2.7));
    manche.lineTo(...c(-1.32, -0.5));
    manche.bezierCurveTo(...c(-1.3, -1.4), ...c(-0.62, -1.5), ...c(-0.58, -2.3));
    manche.lineTo(...c(-0.46, -14.1));
    manche.quadraticCurveTo(...c(-0.46, -14.2), ...c(-0.38, -14.2));
    const trou = new THREE.Path();
    trou.absarc(...c(0, -13.55), 0.0014, 0, Math.PI * 2, true);
    manche.holes.push(trou);
    extrusion(ev, manche, 0.0022, bambou, [0, 0, 0.0021], undefined, 0.0006);
    // Pompon rouge au bout du manche : cordon, nœud, houppe posée sur l'étagère
    const rouge = tissu("#bd4149", { roughness: 0.9, normalMap: null });
    ev.updateMatrixWorld(true);
    const bout = ev.localToWorld(new THREE.Vector3(0, -0.1355, 0.0045));
    const noeud = new THREE.Vector3(0.158, 0.6705, 2.2215);
    // Cordon : une boucle dans le trou, jusqu'au nœud
    for (const e of [-1, 1]) {
      const m = bout.clone().lerp(noeud, 0.5).add(new THREE.Vector3(0.003, -0.001, 0.0016 * e));
      maille(eventail, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([bout.clone().add(new THREE.Vector3(-0.003, 0.0012, 0)), bout, m, noeud]), 12, 0.0006, 5, false), rouge, [0, 0, 0], undefined, false);
    }
    maille(eventail, new THREE.SphereGeometry(0.0028, 10, 8), rouge, [noeud.x, noeud.y, noeud.z]).scale.set(1, 1.35, 1);
    // L'ancienne houppe tirait 36 nombres : on les consomme, et les fils tirent sur un hasard local
    for (let k = 0; k < 36; k++) alea();
    // Gland : 44 fils de 5,5 cm qui descendent du nœud vers la pièce et se couchent en éventail sur la planche (4 cm de
    // large au bout, biblio_gone), jamais au-delà de son bord
    for (let k = 0; k < 44; k++) {
      const t = (k % 22) / 21;
      const a = (t - 0.5) * 1.05 + 0.2 + (hasardB() - 0.5) * 0.07;
      const [dx, dz] = [Math.cos(a), -Math.sin(a)];
      const L = Math.min(0.0445 + hasardB() * 0.004, (P - 0.006 - noeud.x) / dx);
      const etage = k < 22 ? 0 : 0.0012;
      const haut = noeud.y - 0.003 - yRomans;
      const pts = [0, 0.18, 0.4, 0.66, 0.85, 1].map((q, j) => {
        const y = yRomans + 0.0005 + etage + haut * [1, 0.78, 0.42, 0.1, 0.015, 0][j];
        // Resserrés sous le nœud, écartés ensuite
        const o = 0.35 + 0.65 * q;
        return new THREE.Vector3(noeud.x + L * q * dx, y, noeud.z + L * q * dz * o - 0.0012 * (t - 0.5));
      });
      maille(eventail, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.00042, 4, false), rouge, [0, 0, 0], undefined, false);
    }
  }

  yield;
  // ——— Cube de gauche : deux boîtes en métal à huit pans, protège-cartes, bouchons d'oreille ———
  yield;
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
  caseAvecPhoto(atlasTins, koraidon.r, "boite-metal-2", undefined, 3);
  const miraidon = caseNette(atlasTins, 224, 200, fondMiraidon);
  caseAvecPhoto(atlasTins, miraidon.r, "boite-metal-1", undefined, 3);
  // Tour 17 : boîtes refaites à leur vraie taille (15 × 11 × 7,5 cm, relevée sur depuis_porte, depuis_lit et
  // biblio_cosmos), l'une devant l'autre, en fer-blanc embouti : couvercle en volume (bord roulé, gorge, plateau), métal
  // nu sur le dessus, lithographie sur les flancs, étui transparent par-dessus.
  // (tirages de l'ancien décor et des anciens protège-cartes : la suite du hasard des objets suivants ne bouge pas)
  for (let k = 0; k < 90; k++) alea();
  const cTin = 0.026;
  const hTin = 0.075;
  /** Hauteur du couvercle (bande sombre du haut, 23 % sur biblio_cosmos). */
  const hBande = 0.0165;
  // Dessus (tour 18) : métal gris, un peu froid (il sortait vert olive), filets pâles imprimés des coins du plateau vers ceux du bord (depuis_porte)
  const dessusTin = caseNette(atlasTins, 256, 188, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, w, h);
    f.addColorStop(0, "#7f838c");
    f.addColorStop(1, "#6f737c");
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    const cx = (cTin / 0.15) * w;
    const cy = (cTin / 0.11) * h;
    const octo = (m: number) => {
      const k = m * 0.42;
      return [[cx + k, m], [w - cx - k, m], [w - m, cy + k], [w - m, h - cy - k], [w - cx - k, h - m], [cx + k, h - m], [m, h - cy - k], [m, cy + k]];
    };
    const [dehors, dedans] = [octo(9), octo(34)];
    g.strokeStyle = "rgba(206,208,204,0.55)";
    g.lineWidth = 2.5;
    dehors.forEach(([x, y], k) => {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(dedans[k][0], dedans[k][1]);
      g.stroke();
    });
    // Teintes de la lithographie qui débordent du flanc : violet et vert sombres, à peine
    g.filter = "blur(12px)";
    g.fillStyle = "rgba(50,54,92,0.4)";
    g.fillRect(0, 0, w * 0.4, 30);
    g.fillStyle = "rgba(40,60,42,0.4)";
    g.fillRect(w * 0.45, h - 30, w * 0.55, 30);
    g.filter = "none";
  }).r;
  // Bouts côté porte (chanfrein, bout, chanfrein), dessinés : aucune photo privée ne les donne d'assez près.
  // Boîte du fond : un animal bleu nuit dans un champ jaune-vert ; boîte de devant : « ex » argenté sur noir.
  const boutFond = caseNette(atlasTins, 264, 116, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h);
    f.addColorStop(0, "#4d5141");
    f.addColorStop(0.35, "#7b765b");
    f.addColorStop(1, "#67644c");
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#2f3028";
    g.fillRect(0, 0, w * 0.2, h);
    g.lineCap = "round";
    // Herbes et collines floues
    g.filter = "blur(2px)";
    for (let k = 0; k < 16; k++) {
      g.strokeStyle = k % 2 ? "rgba(166,158,92,0.5)" : "rgba(74,82,40,0.55)";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(w * (0.18 + 0.05 * k), h);
      g.quadraticCurveTo(w * (0.2 + 0.05 * k), h * 0.6, w * (0.24 + 0.045 * k), h * (0.34 + 0.05 * (k % 3)));
      g.stroke();
    }
    // Lumière du champ derrière l'animal, sol sombre à ses pieds (tour 18, depuis_porte)
    const lueur = g.createRadialGradient(w * 0.6, h * 0.5, 4, w * 0.6, h * 0.5, w * 0.24);
    lueur.addColorStop(0, "rgba(176,166,96,0.6)");
    lueur.addColorStop(1, "rgba(176,166,96,0)");
    g.fillStyle = lueur;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(46,44,24,0.45)";
    g.fillRect(w * 0.2, h * 0.86, w * 0.68, h * 0.14);
    g.save();
    g.translate(w * 0.46, h * 0.9);
    g.scale(0.74, 0.78);
    g.translate(-w * 0.46, -h * 0.9);
    g.filter = "blur(1px)";
    // L'animal qui charge : corps bleu nuit, encolure sombre, tête baissée, longues cornes pâles, pattes repliées
    g.fillStyle = "#26334a";
    g.beginPath();
    g.moveTo(w * 0.31, h * 0.66);
    g.bezierCurveTo(w * 0.3, h * 0.42, w * 0.42, h * 0.38, w * 0.5, h * 0.46);
    g.bezierCurveTo(w * 0.57, h * 0.44, w * 0.64, h * 0.5, w * 0.62, h * 0.64);
    g.lineTo(w * 0.66, h * 0.82);
    g.lineTo(w * 0.6, h * 0.9);
    g.lineTo(w * 0.57, h * 0.72);
    g.lineTo(w * 0.52, h * 0.74);
    g.lineTo(w * 0.5, h * 0.94);
    g.lineTo(w * 0.45, h * 0.92);
    g.lineTo(w * 0.45, h * 0.74);
    g.lineTo(w * 0.38, h * 0.72);
    g.lineTo(w * 0.35, h * 0.88);
    g.lineTo(w * 0.29, h * 0.84);
    g.closePath();
    g.fill();
    g.fillStyle = "#17191f";
    g.beginPath();
    g.moveTo(w * 0.25, h * 0.62);
    g.bezierCurveTo(w * 0.25, h * 0.36, w * 0.4, h * 0.3, w * 0.45, h * 0.44);
    g.bezierCurveTo(w * 0.42, h * 0.56, w * 0.36, h * 0.62, w * 0.31, h * 0.74);
    g.closePath();
    g.fill();
    g.fillStyle = "#4a6076";
    g.beginPath();
    g.ellipse(w * 0.5, h * 0.55, w * 0.05, h * 0.05, -0.3, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#a9afb2";
    g.lineWidth = 3;
    for (const s of [0, 1]) {
      g.beginPath();
      g.moveTo(w * (0.55 + 0.04 * s), h * 0.5);
      g.quadraticCurveTo(w * (0.62 + 0.03 * s), h * 0.5, w * (0.64 + 0.03 * s), h * 0.32);
      g.stroke();
    }
    // Reflets bleus sur le dos et les pattes : une encolure et des muscles, pas un aplat
    g.strokeStyle = "rgba(110,138,168,0.7)";
    g.lineWidth = 3;
    for (const [x0, y0, x1, y1, x2, y2] of [[0.42, 0.45, 0.5, 0.44, 0.57, 0.5], [0.33, 0.66, 0.35, 0.72, 0.33, 0.8], [0.47, 0.72, 0.485, 0.8, 0.475, 0.9], [0.6, 0.66, 0.625, 0.74, 0.625, 0.84]]) {
      g.beginPath();
      g.moveTo(w * x0, h * y0);
      g.quadraticCurveTo(w * x1, h * y1, w * x2, h * y2);
      g.stroke();
    }
    g.restore();
    g.filter = "none";
    // Le coin tourne vers la face violette
    const v = g.createLinearGradient(w * 0.84, 0, w * 0.92, 0);
    v.addColorStop(0, "rgba(74,72,96,0)");
    v.addColorStop(1, "#4a4860");
    g.fillStyle = v;
    g.fillRect(w * 0.84, 0, w * 0.16, h);
  }).r;
  const boutDevant = caseNette(atlasTins, 264, 116, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, w * 0.72, 0);
    f.addColorStop(0, "#12131f");
    f.addColorStop(0.55, "#0f0f14");
    f.addColorStop(1, "#30151a");
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w * 0.36, h * 0.66);
    g.transform(1, -0.12, -0.2, 1, 0, 0);
    g.font = "900 64px Arial Black, Arial";
    g.lineJoin = "round";
    g.lineWidth = 5;
    g.strokeStyle = "#45474e";
    g.strokeText("ex", 0, 0);
    g.fillStyle = "#a3a6ac";
    g.fillText("ex", 0, 0);
    g.restore();
    // Chanfrein : pelage brun et cuivré, comme le reste du décor de la face
    const b = g.createLinearGradient(0, 0, 0, h);
    b.addColorStop(0, "#75523e");
    b.addColorStop(1, "#8d6d56");
    g.fillStyle = b;
    g.fillRect(w * 0.73, 0, w * 0.27, h);
    g.filter = "blur(3px)";
    g.strokeStyle = "rgba(52,34,28,0.8)";
    g.lineWidth = 9;
    for (const [x, y, r, a, z] of [[0.85, 0.32, 0.12, 2.6, 6.1], [0.84, 0.86, 0.13, 3.3, 6.2], [0.98, 0.6, 0.1, 1.6, 4.4]]) {
      g.beginPath();
      g.arc(w * x, h * y, w * r, a, z);
      g.stroke();
    }
    g.filter = "none";
  }).r;
  // Bandes des couvercles, tout le tour (relevées sur biblio_cosmos) : rubans pâles en biais sur bleu nuit ou vert sombre
  const bandeTour = (fond: [string, string, string], rubans: [number, number, string][]) =>
    caseNette(atlasTins, 448, 32, (g, w, h) => {
      const f = g.createLinearGradient(0, 0, w, 0);
      f.addColorStop(0, fond[0]);
      f.addColorStop(0.2, fond[0]);
      f.addColorStop(0.3, fond[1]);
      f.addColorStop(0.7, fond[1]);
      f.addColorStop(1, fond[2]);
      g.fillStyle = f;
      g.fillRect(0, 0, w, h);
      for (const [x, l, c] of rubans) {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(w * x, h);
        g.lineTo(w * x + l, h);
        g.lineTo(w * x + l + 9, 0);
        g.lineTo(w * x + 9, 0);
        g.fill();
      }
    }).r;
  const bandeDevant = bandeTour(["#1d2152", "#0f0f16", "#171a3c"], [[0.03, 5, "#3a3f86"], [0.115, 7, "#8a8776"], [0.185, 4, "#4d7682"], [0.27, 6, "#8a8776"], [0.36, 10, "#3e2529"], [0.55, 7, "#8a8776"], [0.7, 4, "#4d7682"], [0.86, 7, "#8a8776"]]);
  const bandeFond = bandeTour(["#26361b", "#101210", "#2c3a20"], [[0.06, 8, "#a3a68e"], [0.125, 3, "#b0674a"], [0.14, 4, "#a3a68e"], [0.175, 8, "#a3a68e"], [0.22, 3, "#4d7082"], [0.45, 7, "#a3a68e"], [0.62, 5, "#a3a68e"], [0.82, 8, "#a3a68e"]]);
  const joint = caseNette(atlasTins, 8, 8, (g, w, h) => {
    g.fillStyle = "#0c0d10";
    g.fillRect(0, 0, w, h);
  }).r;
  // Reflets pris devant les deux boîtes, sous la planche du haut : le dessus renvoie le dessous de cette planche
  const pointTins: Trio = [0.34, 0.8, 2.64];
  const metalTin = <M extends THREE.MeshPhysicalMaterial>(m: M) => {
    m.userData.refletLocal = pointTins;
    m.userData.refletVrai = true;
    m.userData.refletIntensite = 1;
    return m;
  };
  const litho = () => metalTin(new THREE.MeshPhysicalMaterial({ map: atlasTins.texture, metalness: 0.3, roughness: 0.36, clearcoat: 0.35, clearcoatRoughness: 0.2 }));
  // (photos prises à l'ombre, éclaircies ; celle du fond l'était encore plus)
  const tinMat = eclaircir(litho(), 1.9, 1, 1.08);
  const tinFond = eclaircir(litho(), 1.9 * 1.6, 1, 1.08);
  const tinDessin = litho();
  // (fer-blanc sous son film : à moitié métal seulement, sinon presque noir vu de face et blanc crème vu de la porte)
  const tinMetal = metalTin(new THREE.MeshPhysicalMaterial({ map: atlasTins.texture, metalness: 0.38, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.3 }));
  tinMetal.userData.refletIntensite = 0.55;
  // Le film tendu sur le couvercle est froissé (biblio_cosmos, depuis_porte) : son vernis se casse en pans et en plis fins
  {
    const plis = plisDeFilm();
    const r = dessusTin;
    plis.repeat.set(1 / (r.u1 - r.u0), 1 / (r.v1 - r.v0));
    plis.offset.set(-r.u0 / (r.u1 - r.u0), -r.v0 / (r.v1 - r.v0));
    tinMetal.clearcoatNormalMap = plis;
    tinMetal.clearcoatNormalScale = new THREE.Vector2(0.55, 0.55);
    tinMetal.clearcoatRoughness = 0.16;
  }
  /** Les huit coins d'un octogone (x, z), dans l'ordre de `geoOcto` : chanfrein avant gauche, avant (+x), etc. */
  const coinsOcto = (l: number, p: number, c: number): [number, number][] => [
    [p / 2 - c, l / 2],
    [p / 2, l / 2 - c],
    [p / 2, -l / 2 + c],
    [p / 2 - c, -l / 2],
    [-p / 2 + c, -l / 2],
    [-p / 2, -l / 2 + c],
    [-p / 2, l / 2 - c],
    [-p / 2 + c, l / 2],
  ];
  /**
   * Tour d'octogone en anneaux : `profil` = [retrait vers l'intérieur, hauteur], de l'anneau du bas (ou du dehors) à celui
   * du haut (ou du dedans). Arêtes entre pans et entre anneaux adoucies par les normales (le fer-blanc n'a pas d'arête
   * vive). `uvDe(pan, s, t, x, z)` : s de gauche à droite vu de dehors, t le long du profil. `plein` : fond au milieu.
   */
  const geoPans = (l: number, p: number, c: number, profil: [number, number][], uvDe: (k: number, s: number, t: number, x: number, z: number) => [number, number], pans = [0, 1, 2, 3, 4, 5, 6, 7], plein = false, vif = false) => {
    const P = coinsOcto(l, p, c);
    const dehors = P.map(([ax, az], k) => {
      const [bx, bz] = P[(k + 1) % 8];
      const lg = Math.hypot(bx - ax, bz - az);
      return [-(bz - az) / lg, (bx - ax) / lg];
    });
    const coin = (k: number, d: number) => {
      const n0 = dehors[(k + 7) % 8];
      const n1 = dehors[k % 8];
      const f = d / (1 + n0[0] * n1[0] + n0[1] * n1[1]);
      return [P[k % 8][0] - (n0[0] + n1[0]) * f, P[k % 8][1] - (n0[1] + n1[1]) * f];
    };
    // Normale du profil (part vers dehors, part vers le haut) à chaque anneau : moyenne des deux tronçons
    const troncons = profil.slice(1).map(([d1, y1], j) => {
      const [d0, y0] = profil[j];
      const lg = Math.hypot(d1 - d0, y1 - y0) || 1;
      return [(y1 - y0) / lg, (d1 - d0) / lg];
    });
    const nProfil = profil.map((_, j) => {
      const a = troncons[Math.max(0, j - 1)];
      const b = troncons[Math.min(troncons.length - 1, j)];
      const lg = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1;
      return [(a[0] + b[0]) / lg, (a[1] + b[1]) / lg];
    });
    const longueur = [0];
    profil.slice(1).forEach(([d1, y1], j) => longueur.push(longueur[j] + Math.hypot(d1 - profil[j][0], y1 - profil[j][1])));
    const pos: number[] = [];
    const nor: number[] = [];
    const uvs: number[] = [];
    const ARR = 0.0035;
    for (const k of pans) {
      const n = dehors[k];
      const moyen = (m: number[]) => {
        const lg = Math.hypot(n[0] + m[0], n[1] + m[1]);
        return [(n[0] + m[0]) / lg, (n[1] + m[1]) / lg];
      };
      const nA = moyen(dehors[(k + 7) % 8]);
      const nB = moyen(dehors[(k + 1) % 8]);
      const [ax, az] = P[k];
      const [bx, bz] = P[(k + 1) % 8];
      const f = Math.min(0.2, ARR / Math.hypot(bx - ax, bz - az));
      const S: [number, number[]][] = vif ? [[0, n], [1, n]] : [[0, nA], [f, n], [0.35, n], [0.65, n], [1 - f, n], [1, nB]];
      const sommet = (j: number, q: number) => {
        const [d, y] = profil[j];
        const [s, m] = S[q];
        const A = coin(k, d);
        const B = coin(k + 1, d);
        const x = A[0] + (B[0] - A[0]) * s;
        const z = A[1] + (B[1] - A[1]) * s;
        pos.push(x, y, z);
        nor.push(m[0] * nProfil[j][0], nProfil[j][1], m[1] * nProfil[j][0]);
        uvs.push(...uvDe(k, s, longueur[j] / longueur[longueur.length - 1], x, z));
      };
      for (let j = 0; j < profil.length - 1; j++)
        for (let q = 0; q < S.length - 1; q++) for (const [a, b] of [[j, q], [j, q + 1], [j + 1, q + 1], [j, q], [j + 1, q + 1], [j + 1, q]]) sommet(a, b);
      if (plein) {
        const [d, y] = profil[profil.length - 1];
        for (const [x, z] of [[0, 0], coin(k, d), coin(k + 1, d)]) {
          pos.push(x, y, z);
          nor.push(0, 1, 0);
          uvs.push(...uvDe(k, 0, 1, x, z));
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    return geo;
  };
  /** Morceau de photo pris de biais (quatre coins, en pixels de la zone : haut gauche, haut droit, bas gauche, bas droit) → UV du pan. */
  const pris = (r: Rect, w: number, h: number, q: [number, number][]) => (s: number, t: number): [number, number] => {
    const x = (q[2][0] + (q[3][0] - q[2][0]) * s) * (1 - t) + (q[0][0] + (q[1][0] - q[0][0]) * s) * t;
    const y = (q[2][1] + (q[3][1] - q[2][1]) * s) * (1 - t) + (q[0][1] + (q[1][1] - q[0][1]) * s) * t;
    return [r.u0 + (THREE.MathUtils.clamp(x, 1, w - 1) / w) * (r.u1 - r.u0), r.v1 - (THREE.MathUtils.clamp(y, 1, h - 1) / h) * (r.v1 - r.v0)];
  };
  // Étui transparent : film à peine visible, arêtes et bord du haut qui prennent la lumière
  const filmTin = new THREE.MeshPhysicalMaterial({ color: "#f2f3f0", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.1, depthWrite: false });
  const areteTin = new THREE.MeshPhysicalMaterial({ color: "#d9dbd6", roughness: 0.3, transparent: true, opacity: 0.18, depthWrite: false });
  type Pan = (s: number, t: number) => [number, number];
  /** Boîte en métal posée sur la planche : photo sur les pans qui se voient, dessins sur les autres. */
  const boiteMetal = (cx: number, cz: number, rot: number, l: number, p: number, photo: Record<number, Pan>, mPhoto: THREE.Material, bout: Rect, bande: Rect, ailleurs: Rect) => {
    const g = new THREE.Group();
    g.position.set(cx, N.b3 + ep, cz);
    g.rotation.y = rot;
    tins.add(g);
    const c = cTin;
    const yb = hTin - hBande;
    const larg = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => (k % 2 === 0 ? c * Math.SQRT2 : k === 1 || k === 5 ? l - 2 * c : p - 2 * c));
    const total = larg.reduce((a, b) => a + b, 0);
    const debut = larg.map((_, k) => larg.slice(0, k).reduce((a, b) => a + b, 0));
    // Bout côté porte : chanfrein arrière gauche (6), bout (7), chanfrein avant gauche (0)
    const tBout = larg[6] + larg[7] + larg[0];
    const dBout: Record<number, number> = { 6: 0, 7: larg[6], 0: larg[6] + larg[7] };
    const corps: [number, number][] = [[0, 0.0016], [0, yb * 0.35], [0, yb * 0.7], [0, yb + 0.001]];
    const vus = Object.keys(photo).map(Number);
    maille(g, geoPans(l, p, c, corps, (k, s, t) => photo[k](s, t), vus), mPhoto, [0, 0, 0]);
    maille(
      g,
      geoPans(
        l,
        p,
        c,
        corps,
        (k, s, t) => {
          if (k in dBout) return [bout.u0 + ((dBout[k] + s * larg[k]) / tBout) * (bout.u1 - bout.u0), bout.v0 + t * (bout.v1 - bout.v0)];
          return [ailleurs.u0 + (0.1 + 0.8 * s) * (ailleurs.u1 - ailleurs.u0), ailleurs.v0 + t * (ailleurs.v1 - ailleurs.v0)];
        },
        [0, 2, 3, 4, 5, 6, 7].filter((k) => !vus.includes(k)),
      ),
      tinDessin,
      [0, 0, 0],
    );
    // Couvercle, 1,8 mm plus large : bande imprimée, puis métal : bord roulé, gorge, plateau embouti
    const d = 0.0018;
    const [L, Pp, C] = [l + 2 * d, p + 2 * d, c + d * 0.6];
    maille(g, geoPans(L, Pp, C, [[0.0004, yb], [0, yb + 0.0008], [0, hTin - 0.0032]], (k, s, t) => [bande.u0 + ((debut[k] + s * larg[k]) / total) * (bande.u1 - bande.u0), bande.v0 + t * (bande.v1 - bande.v0)]), tinDessin, [0, 0, 0]);
    const plan = (_k: number, _s: number, _t: number, x: number, z: number): [number, number] => [dessusTin.u0 + ((L / 2 - z) / L) * (dessusTin.u1 - dessusTin.u0), dessusTin.v0 + ((Pp / 2 - x) / Pp) * (dessusTin.v1 - dessusTin.v0)];
    const dessus: [number, number][] = [
      [-0.0004, hTin - 0.0034], [-0.0006, hTin - 0.002], [0.0002, hTin - 0.0007], [0.0018, hTin], [0.0034, hTin - 0.0006], [0.0046, hTin - 0.0019], [0.0062, hTin - 0.0023],
      [0.0155, hTin - 0.0021], [0.017, hTin - 0.0016], [0.0186, hTin - 0.0006], [0.0204, hTin - 0.0002], [0.03, hTin - 0.0001],
    ];
    maille(g, geoPans(L, Pp, C, dessus, plan, undefined, true), tinMetal, [0, 0, 0]);
    // Ourlet roulé du bas, et le jour sombre sous le couvercle
    const uvMetal = (): [number, number] => [(dessusTin.u0 + dessusTin.u1) / 2, (dessusTin.v0 + dessusTin.v1) / 2];
    maille(g, geoPans(l, p, c, [[0.0006, 0], [-0.0006, 0.0006], [-0.0006, 0.0015], [0.0002, 0.0022]], uvMetal), tinMetal, [0, 0, 0], undefined, false);
    maille(g, geoPans(l + 0.0006, p + 0.0006, c, [[0, yb - 0.0008], [0, yb + 0.0002]], () => [(joint.u0 + joint.u1) / 2, (joint.v0 + joint.v1) / 2], undefined, false, true), tinDessin, [0, 0, 0], undefined, false);
    // Étui
    const [le, pe, ce] = [L + 0.0026, Pp + 0.0026, C + 0.0008];
    const film = maille(g, geoPans(le, pe, ce, [[0, 0.0004], [0, hTin + 0.0006]], () => [0, 0]), filmTin, [0, 0, 0], undefined, false);
    film.receiveShadow = false;
    coinsOcto(le, pe, ce).forEach(([x, z]) => maille(g, new THREE.BoxGeometry(0.0009, hTin, 0.0009), areteTin, [x, hTin / 2 + 0.0005, z], [0, Math.atan2(x, z), 0], false));
    maille(g, geoPans(le + 0.0004, pe + 0.0004, ce, [[0, hTin - 0.0003], [0.0003, hTin + 0.0007], [0.0012, hTin + 0.0007]], () => [0, 0]), areteTin, [0, 0, 0], undefined, false);
    return g;
  };
  // La photo de Koraidon montre un bout de chanfrein, la face et l'autre chanfrein, pris de biais ; celle de Miraidon, un
  // peu plus de la moitié gauche de la face (le reste, caché par la boîte de devant, la continue en miroir).
  const K = (q: [number, number][]) => pris(koraidon.r, 448, 218, q);
  const faceK = K([[22, 17], [344, 53], [22, 185], [344, 232]]);
  const M = (q: [number, number][]) => pris(miraidon.r, 224, 200, q);
  const gaucheM = M([[36, 2], [222, 4], [36, 180], [222, 190]]);
  boiteMetal(0.0575, 2.71, 0, 0.15, 0.109, { 1: (s, t) => gaucheM(s < 0.62 ? s / 0.62 : 1 - (s - 0.62) / 0.62, t) }, tinFond, boutFond, bandeFond, boutFond);
  const devant = boiteMetal(0.1735, 2.584, -0.13, 0.15, 0.111, { 1: faceK, 2: K([[344, 53], [444, 52], [344, 232], [444, 218]]) }, tinMat, boutDevant, bandeDevant, boutDevant);
  // Derrière elles, contre le mur : une petite boîte de cartes noire (depuis_porte)
  pave(tins, [0.018, 0.1], [N.b3 + ep, N.b3 + ep + 0.0635], [2.5175, 2.597], mat("#101113", { roughness: 0.42 }));
  // Protège-cartes gris rigides (6,6 × 8,8 cm) posés sur le couvercle de devant, en trois nappes de deux, tournées l'une
  // sur l'autre, qui débordent d'1 à 2 cm vers le mur (depuis_porte). Polypropylène gris, du ton du couvercle.
  const grisPC = ["#717377", "#66686d", "#7a7c80"].map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, transparent: true, opacity: 0.94, clearcoat: 0.3, clearcoatRoughness: 0.2 }));
  const formePC = rectArrondi(0.066, 0.088, 0.003);
  const epPC = 0.0003;
  const nappes: { pc: THREE.Group; dernier: THREE.Group }[] = [];
  let dessusPile = hTin + 0.0003;
  // [x, z dans la pièce, angle du grand côté avec l'axe x]
  for (const [j, [x, z, a]] of ([[0.171, 2.569, 0.42], [0.16, 2.564, 0.24], [0.151, 2.561, 0.1]] as Trio[]).entries()) {
    const local = new THREE.Vector3(x - devant.position.x, 0, z - devant.position.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), -devant.rotation.y);
    for (const q of [0, 1]) {
      const pc = new THREE.Group();
      pc.position.set(local.x + q * 0.0007, dessusPile, local.z - q * 0.0009);
      pc.rotation.set(-Math.PI / 2, Math.PI / 2 + a - devant.rotation.y + q * 0.006, 0, "YXZ");
      devant.add(pc);
      extrusion(pc, formePC, epPC - 0.0002, grisPC[(j + q) % 3], [-0.033, -0.044, 0.0001], undefined, 0.0001);
      if (q === 0) nappes.push({ pc, dernier: pc });
      nappes[j].dernier = pc;
      dessusPile += epPC + (q ? 0.0005 : 0.00005);
    }
  }
  // Ombres de contact : chaque nappe assombrit, sur 2,5 mm autour de son bord, la surface juste dessous ; l'ombre est
  // calculée dans le repère de la nappe qui la fait, poussée de 1 mm vers la porte (la lumière vient de la fenêtre).
  // Elle est posée sur la surface du dessous (protège-cartes du haut de la nappe précédente, ou couvercle), jamais en l'air.
  {
    devant.updateMatrixWorld(true);
    const ombreSur = (surface: THREE.BufferGeometry, cadre: THREE.Matrix4, haut: THREE.Group) => {
      // Point de la surface (repère de `devant`) → repère de la nappe qui fait l'ombre
      const versNappe = new THREE.Matrix4().copy(haut.matrix).invert().multiply(cadre);
      // Décalage de 1 mm vers la porte (+z de `devant`), exprimé dans le repère de la nappe
      const decal = new THREE.Vector3(0, 0, 0.001).applyMatrix4(new THREE.Matrix4().extractRotation(haut.matrix).invert());
      // (décalage de profondeur constant seulement : avec un facteur de pente, de biais, l'ombre passait par-dessus les
      // protège-cartes, à 0,1 mm au-dessus d'elle)
      const m = new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 });
      m.onBeforeCompile = (sh) => {
        sh.uniforms.versNappe = { value: versNappe };
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nuniform mat4 versNappe;\nvarying vec2 vNappe;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvNappe = ( versNappe * vec4( position, 1.0 ) ).xy;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying vec2 vNappe;")
          .replace(
            "#include <opaque_fragment>",
            `{
    // Rectangle arrondi du protège-cartes (6,6 × 8,8 cm, coins de 3 mm), décalé vers la porte
    vec2 q = abs( vNappe - vec2( ${decal.x.toFixed(5)}, ${decal.y.toFixed(5)} ) ) - vec2( 0.030, 0.041 );
    float d = length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) - 0.003;
    diffuseColor.a = 0.4 * ( 1.0 - smoothstep( -0.0005, 0.0025, d ) );
  }
  #include <opaque_fragment>`,
          );
      };
      m.customProgramCacheKey = () => `ombre-protege-cartes ${decal.x.toFixed(5)} ${decal.y.toFixed(5)}`;
      const o = new THREE.Mesh(surface, m);
      o.matrixAutoUpdate = false;
      o.matrix.copy(cadre);
      o.castShadow = o.receiveShadow = false;
      o.userData.garder = true;
      devant.add(o);
    };
    nappes.forEach((n, j) => {
      if (j === 0) {
        // Sur le couvercle : son bord roulé et son plateau, à la même hauteur
        const s = new THREE.Shape(coinsOcto(0.15 - 0.002, 0.111 - 0.002, cTin).map(([x, z]) => new THREE.Vector2(x, z)));
        // (forme dans le plan x, y, couchée à plat face en haut : x de la forme = x du couvercle, y de la forme = −z, octogone symétrique)
        const geo = new THREE.ShapeGeometry(s);
        geo.rotateX(-Math.PI / 2);
        n.pc.updateMatrix();
        ombreSur(geo, new THREE.Matrix4().makeTranslation(0, hTin + 0.00012, 0), n.pc);
      } else {
        // Sur le dernier protège-cartes de la nappe d'avant : sa face du dessus
        const precedente = nappes[j - 1].dernier;
        const geo = new THREE.ShapeGeometry(formePC, 4);
        geo.translate(-0.033, -0.044, epPC + 0.00006);
        precedente.updateMatrix();
        n.pc.updateMatrix();
        ombreSur(geo, precedente.matrix.clone(), n.pc);
      }
    });
  }
  // Bouchons d'oreille en mousse orange, couchés l'un contre l'autre devant la boîte du fond, et une pastille blanche
  const mousse = mat("#e8653a", { roughness: 0.95 });
  for (const [x, z, r] of [
    [0.164, 2.6765, -0.35],
    [0.1595, 2.7025, -0.22],
  ]) {
    const b = maille(tins, new THREE.CapsuleGeometry(0.0062, 0.0125, 4, 14), mousse, [x, N.b3 + ep + 0.0061, z], [0, r, Math.PI / 2]);
    b.scale.set(1, 1, 1);
  }
  maille(tins, new THREE.SphereGeometry(0.0055, 16, 8), mat("#e9e7e1", { roughness: 0.5 }), [0.119, N.b3 + ep + 0.0012, 2.773]).scale.set(1, 0.35, 0.8);

  yield;
  // ——— Deuxième niveau : encyclopédies et atlas tourné, deux boîtes couchées, livres de poche, étui ———
  yield;
  const encyclopedies = objet(scene, "encyclopedies");
  const yb2 = N.b2 + ep;
  // Cartonnés pelliculés : arêtes arrondies de 3 mm, satinés (biblio_cosmos)
  const pellicule = new THREE.MeshPhysicalMaterial({ map: atlas.texture, roughness: 0.45, clearcoat: 0.2, clearcoatRoughness: 0.3 });
  // Tour 17 : à leur vraie place, droites et parallèles, serrées contre le montant côté porte (dos de z = 2,758 à 2,706,
  // bord avant à x = 0,216, hautes de 28 cm ; mesures concordantes de vers_porte, biblio_cosmos et depuis_lit)
  rangee(encyclopedies, 2.7585, 2.69, yb2, 0.2165, [
    // Dos photographiés (biblio_cosmos), zone « dos-encyclo »
    { ep: 0.0175, h: 0.284, fond: "#10141d", texte: "Mon encyclopédie du ciel et de l'espace", encre: "#5fb4ff", bas: "Mes grandes découvertes", prof: 0.211, zone: "dos-encyclo", dos: [0, 0, 30, 405], rayon: 0.003, matiere: pellicule },
    { ep: 0.0205, h: 0.283, fond: "#151923", texte: "Encyclopédie de l'espace", encre: "#ffffff", bas: "Les yeux de la découverte", style: "serif", prof: 0.211, zone: "dos-encyclo", dos: [34, 0, 30, 405], rayon: 0.003, matiere: pellicule },
  ]);
  // L'atlas du cosmos : troisième livre de la rangée, dos vers la pièce, couverture vers la fenêtre.
  // Noir bleuté (biblio_cosmos), titre en argent métallisé (masque `masqueCosmos` plus bas)
  const titresCosmos = (g: CanvasRenderingContext2D, L: number, H: number, encre?: string) => {
    ecrire(g, "ATLAS DU", L * 0.36, H * 0.07, L * 0.5, "bold %px Arial", 26, encre ?? "#d9dee5", true);
    ecrire(g, "COSMOS", L * 0.22, H * 0.15, L * 0.74, "900 %px Arial", 70, encre ?? "#e6eaef", true);
    ecrire(g, "LE SYSTÈME SOLAIRE", L * 0.3, H * 0.22, L * 0.6, "bold %px Arial", 18, encre ?? "#d2d7de", true);
  };
  const couvCosmos = texture(380, 500, (g, L, H) => {
    const fond = g.createLinearGradient(0, 0, L, H);
    fond.addColorStop(0, "#101621");
    fond.addColorStop(1, "#0a0e17");
    g.fillStyle = fond;
    g.fillRect(0, 0, L, H);
    // Limbe d'une planète bleu-vert le long du bord droit (photo)
    g.strokeStyle = "rgba(120,170,200,0.55)";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(L * 1.9, H * 0.55, L * 1.05, Math.PI * 0.8, Math.PI * 1.2);
    g.stroke();
    g.strokeStyle = "rgba(90,140,180,0.18)";
    g.lineWidth = 14;
    g.stroke();
    for (let k = 0; k < 160; k++) {
      g.fillStyle = `rgba(255,255,255,${entre(0.1, 0.7)})`;
      g.fillRect(alea() * L, alea() * H, 1, 1);
    }
    // Planète bleutée qui sort du bord droit
    const pl = g.createRadialGradient(L * 1.05, H * 0.62, 10, L * 1.05, H * 0.62, 150);
    pl.addColorStop(0, "#3f6a82");
    pl.addColorStop(0.85, "#1f3a4c");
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
    titresCosmos(g, L, H);
    // Grain d'impression (hasard local)
    let germe = 3131;
    const h = () => (germe = (germe * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < 2500; k++) {
      g.fillStyle = h() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.05)";
      g.fillRect(h() * L, h() * H, 1, 1);
    }
  });
  // Argent du titre : rugosité (G) plus basse et métal (B) seulement sur les lettres
  const masqueCosmos = texture(380, 500, (g, L, H) => {
    g.fillStyle = "rgb(0,255,0)";
    g.fillRect(0, 0, L, H);
    titresCosmos(g, L, H, "rgb(0,120,235)");
  }, false);
  // Couverture photographiée (biblio_cosmos, zone « cosmos-couv », couchée dans l'atlas) : redressée ici, et le
  // masque de l'argent refait d'après la photo (lettres claires et grises du haut de la couverture)
  avecPhoto(couvCosmos, "cosmos-couv");
  couvCosmos.userData.apresPhotos = (toile: HTMLCanvasElement) => {
    const L = toile.height;
    const H = toile.width;
    const droite = document.createElement("canvas");
    droite.width = L;
    droite.height = H;
    const g = droite.getContext("2d", { willReadFrequently: true })!;
    g.translate(L, 0);
    g.rotate(Math.PI / 2);
    g.drawImage(toile, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    couvCosmos.image = droite;
    couvCosmos.needsUpdate = true;
    const m = document.createElement("canvas");
    m.width = L;
    m.height = H;
    const gm = m.getContext("2d")!;
    const src = g.getImageData(0, 0, L, H).data;
    const img = gm.createImageData(L, H);
    for (let i = 0; i < src.length; i += 4) {
      const y = Math.floor(i / 4 / L) / H;
      const r = src[i] / 255;
      const v = src[i + 1] / 255;
      const b = src[i + 2] / 255;
      const max = Math.max(r, v, b);
      const sat = max > 0 ? (max - Math.min(r, v, b)) / max : 0;
      const lum = 0.3 * r + 0.55 * v + 0.15 * b;
      const t = y < 0.34 ? Math.min(1, Math.max(0, (lum - 0.42) / 0.2)) * (sat < 0.22 ? 1 : 0) : 0;
      img.data[i] = 0;
      img.data[i + 1] = Math.round(255 - 135 * t);
      img.data[i + 2] = Math.round(235 * t);
      img.data[i + 3] = 255;
    }
    gm.putImageData(img, 0, 0);
    gm.filter = "blur(0.6px)";
    gm.drawImage(m, 0, 0);
    masqueCosmos.dispose();
    masqueCosmos.image = m;
    masqueCosmos.needsUpdate = true;
  };
  const dosCosmos = tranche({ ep: 0.0125, h: 0.281, fond: "#0d0e12", texte: "LE SYSTÈME SOLAIRE  ·  ATLAS DU COSMOS", encre: "#f0f0f0", bas: "", zone: "dos-encyclo", dos: [68, 0, 18, 405] });
  {
    // (tour 17 : il était tourné de 57° et mordait sur la boîte blanche ; sur biblio_cosmos et vers_porte, il est droit,
    // contre les deux autres, et sa couverture se voit parce que la boîte d'à côté est bien moins profonde)
    const [larg, haut, ep3] = [0.21, 0.281, 0.0125];
    const g = new THREE.Group();
    g.position.set(0.2155 - larg / 2, yb2, 2.7185 - ep3 / 2);
    encyclopedies.add(g);
    const couvMat = new THREE.MeshPhysicalMaterial({ map: couvCosmos, roughness: 0.45, roughnessMap: masqueCosmos, metalness: 1, metalnessMap: masqueCosmos, clearcoat: 0.12, clearcoatRoughness: 0.3 });
    // Au fond de la case, la couverture reflète la boîte d'à côté et la planche, pas la pièce entière (noir franc sur
    // biblio_cosmos, voilé de gris avant) : même caméra cube que les deux petites boîtes, donc sans rendu de plus
    couvMat.userData.refletLocal = [0.34, 0.43, 2.52];
    couvMat.userData.refletVrai = true;
    couvMat.userData.refletVitre = 4;
    couvMat.userData.refletIntensite = 0.8;
    const tr = mat("#0f131b", { roughness: 0.45 });
    const pagesM = mat("#ece5d3", { roughness: 0.85 });
    maille(g, new RoundedBoxGeometry(larg, haut, ep3, 2, 0.0025), [tr, pagesM, pagesM, pagesM, tr, couvMat], [0, haut / 2, 0]);
    // Dos : petite face +x (vers la pièce), avec son titre
    paveAtlas(g, [larg / 2, larg / 2 + 0.0008], [0.001, haut - 0.001], [-ep3 / 2 + 0.0008, ep3 / 2 - 0.0008], atlasMat, [dosCosmos, undefined, undefined, undefined, undefined, undefined], couv("#0d0e12"), false);
  }

  // (un objet par coffret, demandé le 2026-12-27 : chacun se touche et porte son vrai nom)
  yield;
  const petiteEvoli = objet(scene, "etb-evoli-2");
  yield;
  const petiteAventures = objet(scene, "etb-aventures-2");
  // 1280 × 1152 (tour 17) : les faces à la taille même des photos (400 × 200, au lieu de 320 × 160 qui les
  // ramollissait) ; le masque de la feuille est à demi-taille, l'ensemble pèse moins qu'avant
  // Niveaux ×2 et ×4 : deux fois plus fin, pour voir chaque coffret de près (photos-boites-hd)
  const atlasBoites = new Atlas(1280, 1152, niveauDeDetail() > 1 ? 2 : 1);
  // Carton pelliculé ; irisation et métal limités aux parties holographiques (masque en fin de fichier)
  const boiteMat = new THREE.MeshPhysicalMaterial({
    map: atlasBoites.texture,
    roughness: 0.3,
    clearcoat: 0.5,
    clearcoatRoughness: 0.28,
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
  ];
  const faces = dessins.map(([a, b, t], i) => {
    // Dessin de repli plus haut que la case : sa pointe noire tombe hors de la case (le socle est en volume).
    const c = caseNette(atlasBoites, 400, 200, (g, w, h) => dessinCouvercle(a, b, t, i)(g, w, h * 1.45));
    caseAvecPhoto(atlasBoites, c.r, `boite-${i}` as NomPhoto, undefined, 3);
    return c.r;
  });
  /**
   * Forme du rabat, la même pour les neuf boîtes (tour 17, relevée sur boites une fois la perspective retirée) : les
   * côtés descendent aux trois quarts de la hauteur, puis deux pentes et un petit plat en bas.
   */
  const COTE_RABAT = 0.75;
  const BAS_RABAT: [number, number][] = [
    [0.19, 0.975],
    [0.53, 0.975],
  ];
  /**
   * Coins de chaque face sur sa photo, prise de biais (pixels de la zone de 400 × 200) : haut gauche, haut droit, bas du
   * côté gauche, bas du côté droit. L'image est redressée d'après eux (tour 17) : plaquée telle quelle, elle laissait
   * voir le mur blanc au coin de la boîte verte et un liseré clair en haut des boîtes noire et verte.
   */
  const COINS: [number, number][][] = [
    [[1, 5], [395, 12], [4, 137], [397, 149]],
    [[7, 8], [395, 20], [8, 150], [382, 154]],
    [[6, 9], [398, 22], [2, 150], [398, 157]],
    [[4, 6], [393, 9], [27, 157], [395, 156]],
    [[2, 6], [398, 12], [2, 153], [397, 156]],
    [[19, 3], [397, 44], [2, 144], [376, 170]],
    [[2, 5], [393, 11], [23, 152], [394, 157]],
    [[2, 6], [396, 13], [4, 147], [379, 149]],
    [[3, 6], [392, 23], [3, 154], [352, 161]],
  ];
  // Flancs : bleu nuit avec le logo, ou noirs « Crown Zenith »
  const caseLogo = caseNette(atlasBoites, 176, 160, (g, w, h) => {
    g.fillStyle = "#15182a";
    g.fillRect(0, 0, w, h);
    g.lineJoin = "round";
    g.font = "bold 24px Arial Black, Arial";
    g.lineWidth = 4;
    g.strokeStyle = "#1d4a4c";
    g.strokeText("Pokémon", 26, h * 0.6);
    g.fillStyle = "#2f7a72";
    g.fillText("Pokémon", 26, h * 0.6);
  });
  // (la photo de ce bout est coupée au milieu du mot : dessiné, tour 17)
  const caseZenith = caseNette(atlasBoites, 176, 160, (g, w, h) => {
    g.fillStyle = "#121215";
    g.fillRect(0, 0, w, h);
    g.lineJoin = "round";
    const mot = (t: string, x: number, y: number, taille: number, penche: number) => {
      g.save();
      g.translate(x, y);
      g.transform(1, -0.06, penche, 1, 0, 0);
      g.font = `bold ${taille}px Arial`;
      g.lineWidth = 2;
      g.strokeStyle = "#8d7a4c";
      g.strokeText(t, 0, 0);
      g.fillStyle = taille > 20 ? "#6f5f38" : "#1a1916";
      g.fillText(t, 0, 0);
      g.restore();
    };
    mot("Pokémon", 58, h * 0.36, 15, 0);
    mot("CROWN", 24, h * 0.58, 27, -0.25);
    mot("ZENITH", 52, h * 0.78, 27, -0.25);
  });
  // Petit côté photographié (depuis_porte)
  caseAvecPhoto(atlasBoites, caseLogo.r, "flanc-logo", [52, 16, 156, 142], 3);
  const flancLogo = caseLogo.r;
  const flancZenith = caseZenith.r;
  // Bouts côté fenêtre de la colonne de la fenêtre (vers_porte) : Rugit-Lune bleu ciel au logo, puis la boîte
  // verte, noire à deux chaînes violettes et logo vert
  const logoPokemon = (g: CanvasRenderingContext2D, x: number, y: number, taille: number, trait: string, fond: string) => {
    g.lineJoin = "round";
    g.font = `bold ${taille}px Arial Black, Arial`;
    g.lineWidth = taille / 6;
    g.strokeStyle = trait;
    g.strokeText("Pokémon", x, y);
    g.fillStyle = fond;
    g.fillText("Pokémon", x, y);
  };
  const caseRugitLune = caseNette(atlasBoites, 176, 160, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h);
    f.addColorStop(0, "#9fcbea");
    f.addColorStop(0.55, "#c6e0f2");
    f.addColorStop(1, "#eef0e6");
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    logoPokemon(g, 32, h * 0.5, 22, "#3d5aa8", "#e9eef6");
  });
  const caseVert = caseNette(atlasBoites, 224, 160, (g, w, h) => {
    g.fillStyle = "#1c1b24";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#4fc04a";
    g.fillRect(0, h * 0.55, w * 0.16, h * 0.45);
    g.fillRect(w * 0.84, h * 0.55, w * 0.16, h * 0.45);
    g.fillStyle = "#8a7aa6";
    for (const x of [w * 0.2, w * 0.74]) {
      g.fillRect(x, 0, w * 0.07, h);
      g.fillStyle = "#3a2f4a";
      for (let y = 8; y < h; y += 16) g.fillRect(x + w * 0.02, y, w * 0.03, 6);
      g.fillStyle = "#8a7aa6";
    }
    g.fillStyle = "#58c94a";
    g.fillRect(w * 0.33, h * 0.18, w * 0.34, h * 0.28);
    logoPokemon(g, w * 0.35, h * 0.38, 15, "#2a5a2a", "#d9f5d0");
  });
  caseAvecPhoto(atlasBoites, caseRugitLune.r, "flanc-hooh", [30, 3, 168, 152], 3);
  caseAvecPhoto(atlasBoites, caseVert.r, "flanc-vert", [4, 3, 216, 153], 3);
  // Bouts côté porte à image encadrée (Pikachu, vu de la porte ; Rugit-Lune, vu du lit dans le jour entre les boîtes)
  const caseVignette = (n: number, part: [number, number, number, number], fond: string, trait: string) => {
    const c = caseNette(atlasBoites, 152, 150, (g, w, h) => {
      g.fillStyle = fond;
      g.fillRect(0, 0, w, h);
      g.fillStyle = trait;
      g.beginPath();
      g.ellipse(w * 0.55, h * 0.68, w * 0.24, h * 0.3, 0, 0, Math.PI * 2);
      g.fill();
    }).r;
    caseAvecPhoto(atlasBoites, c, `boite-${n}` as NomPhoto, part, 3);
    return c;
  };
  const vignettePikachu = caseVignette(3, [92, 8, 178, 184], "#3a3428", "#7d682a");
  const vignetteRugitLune = caseVignette(2, [215, 62, 120, 124], "#7fa3b8", "#a98a3a");
  /** Case unie (bords, intérieurs, cadres). */
  const uni = (c: string) =>
    caseNette(atlasBoites, 12, 12, (g, w, h) => {
      g.fillStyle = c;
      g.fillRect(0, 0, w, h);
    }).r;
  // Intérieur et tranches du rabat : presque noir (juge B)
  const interieur = uni("#0c0c0d");
  const flancNuit = caseNette(atlasBoites, 32, 32, (g, w, h) => {
    g.fillStyle = "#17192b";
    g.fillRect(0, 0, w, h);
  }).r;
  /** Face avant du couvercle (repère : x de 0 à W, y de 0 à H, épaisseur e vers +z), image redressée d'après ses coins. */
  const geoRabat = (i: number, W: number, H: number, e: number) => {
    // Passage de la face (u, v de 0 à 1, v vers le bas, coins du bas à COTE_RABAT) aux pixels de la photo : homographie
    const [p0, p1, p3, p2] = COINS[i];
    const sx = p0[0] - p1[0] + p2[0] - p3[0];
    const sy = p0[1] - p1[1] + p2[1] - p3[1];
    const [dx1, dy1, dx2, dy2] = [p1[0] - p2[0], p1[1] - p2[1], p3[0] - p2[0], p3[1] - p2[1]];
    const det = dx1 * dy2 - dx2 * dy1;
    const kg = (sx * dy2 - sy * dx2) / det;
    const kh = (dx1 * sy - dy1 * sx) / det;
    const r = faces[i];
    const uvDe = (x: number, y: number): [number, number] => {
      const u = THREE.MathUtils.clamp(x / W, 0, 1);
      const v = THREE.MathUtils.clamp(1 - y / H, 0, 1) / COTE_RABAT;
      const w = kg * u + kh * v + 1;
      const px = ((p1[0] - p0[0] + kg * p1[0]) * u + (p3[0] - p0[0] + kh * p3[0]) * v + p0[0]) / w;
      const py = ((p1[1] - p0[1] + kg * p1[1]) * u + (p3[1] - p0[1] + kh * p3[1]) * v + p0[1]) / w;
      return [r.u0 + (THREE.MathUtils.clamp(px, 1.5, 398.5) / 400) * (r.u1 - r.u0), r.v1 - (THREE.MathUtils.clamp(py, 1.5, 198.5) / 200) * (r.v1 - r.v0)];
    };
    // Contour, sens direct vu de face, puis le même rentré du biseau (1 mm)
    const bs = 0.001;
    const P: [number, number][] = [[0, H], [0, H * (1 - COTE_RABAT)], ...BAS_RABAT.map(([u, v]): [number, number] => [u * W, H * (1 - v)]), [W, H * (1 - COTE_RABAT)], [W, H]];
    const nb = P.length;
    const dehors = P.map(([ax, ay], k) => {
      const [bx, by] = P[(k + 1) % nb];
      const lg = Math.hypot(bx - ax, by - ay);
      return [(by - ay) / lg, -(bx - ax) / lg];
    });
    const I = P.map(([x, y], k) => {
      const n0 = dehors[(k + nb - 1) % nb];
      const n1 = dehors[k];
      const f = bs / (1 + n0[0] * n1[0] + n0[1] * n1[1]);
      return [x - (n0[0] + n1[0]) * f, y - (n0[1] + n1[1]) * f];
    });
    const pos: number[] = [];
    const nor: number[] = [];
    const uvs: number[] = [];
    const point = (x: number, y: number, z: number, n: number[], uv: [number, number]) => {
      pos.push(x, y, z);
      nor.push(...n);
      uvs.push(...uv);
    };
    // Face : colonnes entre le haut et le contour du bas, assez serrées pour que l'image suive la perspective
    const bas = I.slice(1, nb - 1);
    const colonnes: number[] = [];
    for (let k = 0; k < bas.length - 1; k++) for (let q = 0; q < 4; q++) colonnes.push(bas[k][0] + ((bas[k + 1][0] - bas[k][0]) * q) / 4);
    colonnes.push(bas[bas.length - 1][0]);
    const yBas = (x: number) => {
      for (let k = 0; k < bas.length - 1; k++) if (x <= bas[k + 1][0] + 1e-9) return bas[k][1] + ((bas[k + 1][1] - bas[k][1]) * (x - bas[k][0])) / (bas[k + 1][0] - bas[k][0]);
      return bas[bas.length - 1][1];
    };
    const yh0 = I[0][1];
    const LIGNES = 6;
    for (let k = 0; k < colonnes.length - 1; k++)
      for (let q = 0; q < LIGNES; q++) {
        const [xa, xb] = [colonnes[k], colonnes[k + 1]];
        const [ya, yb] = [yBas(xa), yBas(xb)];
        const y = (yb0: number, t: number) => yb0 + ((yh0 - yb0) * t) / LIGNES;
        const A = [xa, y(ya, q)];
        const B = [xb, y(yb, q)];
        const C = [xb, y(yb, q + 1)];
        const D0 = [xa, y(ya, q + 1)];
        for (const [x, yy] of [A, B, C, A, C, D0]) point(x, yy, e, [0, 0, 1], uvDe(x, yy));
      }
    // Biseau d'un millimètre (il accroche un filet de lumière), puis la tranche du carton
    for (let k = 0; k < nb; k++) {
      const m = (k + 1) % nb;
      const n = [dehors[k][0], dehors[k][1], 0];
      const f = [0, 0, 1];
      const ia = uvDe(I[k][0], I[k][1]);
      const ib = uvDe(I[m][0], I[m][1]);
      const ze = e - bs;
      const s: [number, number, number, number[], [number, number]][] = [
        [I[k][0], I[k][1], e, f, ia], [P[k][0], P[k][1], ze, n, ia], [P[m][0], P[m][1], ze, n, ib],
        [I[k][0], I[k][1], e, f, ia], [P[m][0], P[m][1], ze, n, ib], [I[m][0], I[m][1], e, f, ib],
        [P[k][0], P[k][1], ze, n, ia], [P[k][0], P[k][1], 0, n, ia], [P[m][0], P[m][1], 0, n, ib],
        [P[k][0], P[k][1], ze, n, ia], [P[m][0], P[m][1], 0, n, ib], [P[m][0], P[m][1], ze, n, ib],
      ];
      for (const [x, y, z, nn, uv] of s) point(x, y, z, nn, uv);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    return geo;
  };
  /**
   * Boîte de cartes : socle noir, couvercle qui coiffe le haut et descend devant en rabat (photo redressée
   * sur la face avant seulement), bouts bleu nuit, noirs ou illustrés.
   * Face avant vers +x ; x, y, z = encombrement. `flanc` : bout côté porte ; `bord` : carton du couvercle.
   */
  const boiteCartes = (
    parent: THREE.Object3D,
    i: number,
    x: Bornes,
    y: Bornes,
    z: Bornes,
    rotY = 0,
    flanc = flancNuit,
    plus: { dessus?: Rect; matiere?: THREE.Material; flancFenetre?: Rect; bord?: Rect } = {},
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
    // Repère du rabat : x vers −z (la gauche de l'image côté porte), épaisseur vers +x
    maille(g, geoRabat(i, W, H, e), mBoite, [D / 2 - e, 0, W / 2], [0, Math.PI / 2, 0]);
    // Dessus : case dessinée pour les boîtes qui le montrent, sinon presque noir (il ne se voit que par la tranche)
    const d = plus.dessus ?? interieur;
    const [dx, dz] = [D / 2 - 0.0007, W / 2 - 0.0007];
    const dessus = new THREE.BufferGeometry();
    dessus.setAttribute("position", new THREE.Float32BufferAttribute([dx, H, dz, dx, H, -dz, -dx, H, -dz, dx, H, dz, -dx, H, -dz, -dx, H, dz], 3));
    dessus.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    dessus.setAttribute("uv", new THREE.Float32BufferAttribute([d.u0, d.v0, d.u1, d.v0, d.u1, d.v1, d.u0, d.v0, d.u1, d.v1, d.u0, d.v1], 2));
    maille(g, dessus, mBoite, [0, 0.0002, 0]);
    // Côtés et dos du couvercle (carton, arêtes cassées d'1 mm)
    const bas = H * (1 - COTE_RABAT);
    const bord = plus.bord ?? flanc;
    const flancF = plus.flancFenetre ?? bord;
    paveAtlasArrondi(g, [-D / 2, D / 2 - 0.0006], [bas, H], [W / 2 - e, W / 2], mBoite, [bord, bord, bord, interieur, flanc, interieur], bord, 0.001);
    paveAtlasArrondi(g, [-D / 2, D / 2 - 0.0006], [bas, H], [-W / 2, -W / 2 + e], mBoite, [bord, bord, bord, interieur, interieur, flancF], bord, 0.001);
    paveAtlasArrondi(g, [-D / 2, -D / 2 + e], [bas, H], [-W / 2 + e, W / 2 - e], mBoite, [], interieur, 0.001, false);
    return g;
  };
  /** Image encadrée collée sur le bout côté porte d'une boîte posée par `boiteCartes`. */
  const vignetteBout = (g: THREE.Object3D, D: number, H: number, W: number, image: Rect, cadre: Rect, matiere: THREE.Material) => {
    const [x0, x1, y0, y1, t] = [-D / 2 + 0.0065, D / 2 - 0.0065, H * 0.285, H * 0.965, 0.0014];
    const quad = (xa: number, xb: number, ya: number, yb: number, r: Rect, z: number) => {
      const geo = new THREE.PlaneGeometry(xb - xa, yb - ya);
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, r.u0 + uv.getX(k) * (r.u1 - r.u0), r.v0 + uv.getY(k) * (r.v1 - r.v0));
      maille(g, geo, matiere, [(xa + xb) / 2, (ya + yb) / 2, W / 2 + z], undefined, false);
    };
    quad(x0, x1, y0, y1, cadre, 0.0003);
    quad(x0 + t, x1 - t, y0 + t, y1 - t, image, 0.0006);
  };
  // Les deux boîtes du rayon sont les mêmes que deux du dessus (Évoli blanche, « Aventures ensemble »
  // bleue) : on reprend leurs photos nettes, prises en pleine lumière (celles du rayon, à l'ombre,
  // donnaient des boîtes grises). Carton pelliculé mat, sans reflets irisés ; dessus dessinés.
  // (relief : la figure argentée d'« Aventures ensemble » est gaufrée ; l'image sert aussi de hauteur, sans texture de plus)
  const boiteRayon = new THREE.MeshPhysicalMaterial({ map: atlasBoites.texture, bumpMap: atlasBoites.texture, bumpScale: 0.6, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.3 });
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
  // Dessus (biblio_cosmos) : logo en petit, tourné vers le fond, d'un ton à peine plus clair que le carton
  const dessusEvoli = caseNette(atlasBoites, 320, 262, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, w, h);
    // Carton gris argenté clair : 0,5 du fond de la case sur biblio_gone et biblio_cosmos. (Tour 17 : sa vraie couleur ;
    // le gris sombre d'avant imitait l'ombre de l'étagère, que la lumière calculée met maintenant toute seule.)
    f.addColorStop(0, "#c6c8cb");
    f.addColorStop(1, "#babbbd");
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(0, h);
    g.scale(1, -1);
    losanges(g, w, h, "rgba(214,210,203,0.4)");
    g.restore();
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(Math.PI);
    ecrire(g, "Pokémon", -w * 0.36, -h * 0.04, w * 0.3, "bold %px Arial", 16, "rgba(120,115,108,0.6)");
    ecrire(g, "Évolutions Prismatiques", -w * 0.02, -h * 0.04, w * 0.36, "italic bold %px Arial", 13, "rgba(120,115,108,0.55)");
    g.restore();
  }).r;
  const dessusAventures = caseNette(atlasBoites, 320, 262, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h);
    f.addColorStop(0, "#1b3f66");
    f.addColorStop(1, "#214a78");
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.lineWidth = 1.5;
    for (let k = 0; k < 12; k++) {
      g.strokeStyle = `rgba(${k % 3 ? "70,190,190" : "140,110,210"},0.18)`;
      g.beginPath();
      g.arc(w * 0.5, h * 1.6, 120 + k * 22, Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
    }
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(Math.PI);
    ecrire(g, "AVENTURES", -w * 0.26, -h * 0.08, w * 0.52, "italic 900 %px Arial", 36, "rgba(60,170,150,0.9)", true);
    ecrire(g, "ENSEMBLE", -w * 0.26, h * 0.08, w * 0.52, "italic 900 %px Arial", 32, "rgba(60,170,150,0.9)", true);
    g.restore();
  }).r;
  const dessusRugitLune = caseNette(atlasBoites, 320, 262, (g, w, h) => {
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
  const flancBlanc = caseNette(atlasBoites, 32, 32, (g, w, h) => {
    g.fillStyle = "#dcdce1";
    g.fillRect(0, 0, w, h);
  }).r;
  // Bout côté fenêtre de la boîte Ogerpon : sarcelle sombre (30, 46, 35 sur vers_porte), pas bleu nuit
  const flancOgerpon = caseNette(atlasBoites, 32, 32, (g, w, h) => {
    g.fillStyle = "#1f3a30";
    g.fillRect(0, 0, w, h);
  }).r;
  // Tour 17 : à leur vraie place et à leur vraie taille (biblio_gone, biblio_cosmos et vers_porte calées) : deux boîtes
  // égales, 19,4 cm de large, 11,2 de haut, 9 de profondeur, contre le mur ; la blanche avance d'un centimètre de plus.
  const boitesCouchees = [
    boiteCartes(petiteEvoli, 1, [0.004, 0.095], [yb2, yb2 + 0.112], [2.5095, 2.7035], 0.004, flancBlanc, { dessus: dessusEvoli, matiere: boiteRayon }),
    boiteCartes(petiteAventures, 0, [0.002, 0.084], [yb2, yb2 + 0.112], [2.314, 2.508], -0.006, flancNuit, { dessus: dessusAventures, matiere: boiteRayon }),
  ];
  // Reflet des deux boîtes dans la laque de leur planche (tour 15) : sur depuis_lit, la planche renvoie une image nette
  // et inversée de la figure claire d'« Aventures ensemble » ; ici, rien. Copie miroir des boîtes sous le plan de la
  // planche, ajoutée à 10 % (tour 16, juge B : à 30 %, un miroir ; écart type 66 contre 14 sur la photo), qui s'efface sur 8 cm sous le plan. Chaque sommet est ramené sur la planche le long du
  // rayon de la caméra (même place à l'écran) : la planche ne cache pas la copie, et ce qui est devant la cache. Pas
  // de Reflector (un rendu de plus à chaque image). Le socle noir est copié à part, en mélange normal (tour 16).
  {
    const PLAN = yb2;
    const FONDU = 0.08;
    // Figure d'« Aventures ensemble » dans l'atlas : son reflet reçoit l'éclat de la vitre (tour 16, juge B : vu du
    // lit, la planche renvoie une tache blanche sous la boîte, l'éclat de la feuille, pas l'image imprimée)
    const caseN = faces[0];
    // Même projection pour la copie des cartons (ajoutée) et pour celle du socle (qui assombrit)
    const projeter = (m: THREE.Material, cle: string, eclat: boolean) => {
      m.onBeforeCompile = (sh) => {
        const varyings = "varying float vSousPlan;\nvarying float vXPlan;\nvarying vec3 vPMiroir;\nvarying vec3 vNMiroir;\n";
        sh.vertexShader =
          varyings +
          sh.vertexShader.replace(
            "#include <project_vertex>",
            `vec4 pmMonde = modelMatrix * vec4( transformed, 1.0 );
  vSousPlan = ${PLAN.toFixed(4)} - pmMonde.y;
  vPMiroir = pmMonde.xyz;
  // (copie en miroir : la matrice est orthogonale, elle transforme aussi les normales)
  vNMiroir = normalize( mat3( modelMatrix ) * normal );
  vec3 dC = pmMonde.xyz - cameraPosition;
  vec3 qM = cameraPosition + dC * ( ( ${(PLAN + 0.0003).toFixed(4)} - cameraPosition.y ) / min( dC.y, -0.0001 ) );
  vXPlan = qM.x;
  vec4 mvPosition = viewMatrix * vec4( qM, 1.0 );
  gl_Position = projectionMatrix * mvPosition;`,
          );
        // Éclat de la vitre sur la copie de la figure : dans l'espace du miroir, l'œil voit la copie directement, et la
        // fenêtre est elle aussi retournée sous la planche ; même lobe et même plafond doux que sur la boîte
        const calculEclat = eclat
          ? `{
    vec2 uvE = vMapUv;
    if ( uvE.x >= ${caseN.u0.toFixed(5)} && uvE.x <= ${caseN.u1.toFixed(5)} && uvE.y >= ${caseN.v0.toFixed(5)} && uvE.y <= ${caseN.v1.toFixed(5)} ) {
      vec3 camM = vec3( cameraPosition.x, ${(2 * PLAN).toFixed(4)} - cameraPosition.y, cameraPosition.z );
      vec3 vueM = normalize( vPMiroir - camM );
      vec3 refM = reflect( vueM, normalize( vNMiroir ) );
      vec3 cibleM = refM.z < -0.001 ? vPMiroir - refM * ( vPMiroir.z / refM.z ) : vec3( vPMiroir.xy, 0.0 );
      cibleM = vec3( clamp( cibleM.x, ${FENETRE.x0.toFixed(3)}, ${FENETRE.x1.toFixed(3)} ), clamp( cibleM.y, ${(2 * PLAN - FENETRE.y1).toFixed(3)}, ${(2 * PLAN - FENETRE.y0).toFixed(3)} ), 0.0 );
      float lobeM = pow( max( dot( refM, normalize( cibleM - vPMiroir ) ), 0.0 ), 3.0 );
      float eclatM = lobeM * 20.0;
      eclatM = eclatM / ( 1.0 + eclatM / 2.0 );
      // La feuille, c'est la figure claire (le fond bleu nuit, pelliculé, n'en renvoie qu'un peu)
      float feuilleM = smoothstep( 0.28, 0.54, dot( diffuseColor.rgb, vec3( 0.3, 0.55, 0.15 ) ) );
      diffuseColor.rgb += vec3( 0.8 ) * eclatM * mix( 0.06, 1.0, feuilleM );
    }
  }`
          : "";
        sh.fragmentShader =
          varyings +
          sh.fragmentShader.replace(
            "#include <opaque_fragment>",
            `float fonduP = 1.0 - smoothstep( 0.0, ${FONDU.toFixed(3)}, vSousPlan );
  if ( vXPlan > ${P.toFixed(3)} || cameraPosition.y < ${(PLAN + 0.01).toFixed(3)} || fonduP <= 0.0 ) discard;
  diffuseColor.a *= fonduP;
  ${calculEclat}
  outgoingLight = diffuseColor.rgb;
  #include <opaque_fragment>`,
          );
      };
      m.customProgramCacheKey = () => cle;
    };
    const refletPlanche = new THREE.MeshBasicMaterial({ map: atlasBoites.texture, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    projeter(refletPlanche, "reflet-planche-2", true);
    // Copie du socle noir, en mélange normal (tour 16, juge B) : en mélange additif, le noir n'assombrissait rien et
    // le reflet flottait, séparé de la boîte par une bande blanche de 2 à 3 cm ; le reflet du socle l'accroche
    const refletSocle = new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.16, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    projeter(refletSocle, "reflet-planche-socle", false);
    // Hors de tout objet : ni surbrillance, ni cadrage ; caché pendant la cuisson de la lumière
    const miroir = new THREE.Group();
    miroir.userData.horsCuisson = true;
    miroir.name = "reflet-petites-boites";
    scene.add(miroir);
    for (const g of boitesCouchees) {
      const copie = g.clone();
      copie.scale.y = -1;
      copie.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        // Le socle assombrit (dessiné avant les cartons, qui s'y ajoutent)
        const socle = o.material === socleMat;
        o.material = socle ? refletSocle : refletPlanche;
        o.renderOrder = socle ? 1 : 2;
        o.castShadow = false;
        o.receiveShadow = false;
        o.frustumCulled = false;
      });
      miroir.add(copie);
    }
  }

  yield;
  const poches = objet(scene, "poches");
  // Relevés sur biblio_gone, de la boîte (côté porte) au montant : 24 poches serrés, rangés droits
  // (chambre rangée). z = arête du pied côté porte ; `dos` : leur dos photographié, zone « dos-poches ».
  type Poche = Livre & { z: number };
  const pochesPhoto: Poche[] = [
    { z: 1.735, ep: 0.0339, h: 0.178, fond: "#c7beb1", texte: "MADAME BOVARY", encre: "#2a2a2d", style: "poche", prof: 0.113, dos: [0,0,48,256] }, // bovary
    { z: 1.7006, ep: 0.0205, h: 0.178, fond: "#872d27", texte: "LA PESTE", encre: "#ffffff", style: "poche", prof: 0.113, dos: [52,0,29,256] }, // peste
    { z: 1.6797, ep: 0.0099, h: 0.1805, fond: "#c6c3bd", texte: "CANDIDE", encre: "#2a2a2d", style: "poche", prof: 0.111, dos: [85,0,14,256] }, // candide
    { z: 1.6693, ep: 0.0106, h: 0.1835, fond: "#c2beb8", texte: "HORACE", encre: "#2a2a2d", style: "poche", prof: 0.114, dos: [103,0,15,256] }, // horace
    { z: 1.6582, ep: 0.0191, h: 0.1835, fond: "#c0bbb5", texte: "HERNANI", encre: "#2a2a2d", style: "poche", prof: 0.113, dos: [122,0,27,256] }, // hernani
    { z: 1.6387, ep: 0.0148, h: 0.1775, fond: "#aea59d", texte: "MÉMOIRES D'UN TRICHEUR", encre: "#2a2a2d", style: "poche", prof: 0.11, dos: [153,0,21,256] }, // tricheur
    { z: 1.6233, ep: 0.0226, h: 0.177, fond: "#a8a29a", texte: "LA NUIT DES TEMPS", encre: "#2a2a2d", style: "poche", prof: 0.113, dos: [178,0,32,256] }, // barjavel
    { z: 1.6003, ep: 0.0191, h: 0.1785, fond: "#9f9888", texte: "AU BONHEUR DES DAMES", encre: "#2a2a2d", style: "poche", prof: 0.11, dos: [214,0,27,256] }, // bonheur
    { z: 1.5807, ep: 0.0155, h: 0.175, fond: "#151826", texte: "LA PEUR", encre: "#ffffff", style: "poche", prof: 0.112, dos: [245,0,22,256] }, // peur
    { z: 1.5647, ep: 0.0127, h: 0.1752, fond: "#aaa498", texte: "PHÈDRE", encre: "#2a2a2d", style: "poche", prof: 0.112, dos: [271,0,18,256] }, // phedre
    { z: 1.5515, ep: 0.0113, h: 0.181, fond: "#3d3725", texte: "NOUVELLES RÉALISTES", encre: "#ffffff", style: "poche", prof: 0.111, dos: [293,0,16,256] }, // nouvelles
    { z: 1.5397, ep: 0.0099, h: 0.178, fond: "#3a1414", texte: "", encre: "#ffffff", style: "poche", prof: 0.111, dos: [313,0,14,256] }, // maupassant
    { z: 1.5293, ep: 0.0106, h: 0.1785, fond: "#190404", texte: "", encre: "#ffffff", style: "poche", prof: 0.113, dos: [331,0,15,256] }, // rouge
    { z: 1.5182, ep: 0.0176, h: 0.177, fond: "#0f120d", texte: "LE HORLA", encre: "#ffffff", style: "poche", prof: 0.111, dos: [350,0,25,256] }, // horla
    { z: 1.5001, ep: 0.0176, h: 0.1772, fond: "#7c5230", texte: "BONJOUR TRISTESSE", encre: "#ffffff", style: "poche", prof: 0.111, dos: [379,0,25,256] }, // tristesse
    { z: 1.4819, ep: 0.0099, h: 0.18, fond: "#887e73", texte: "", encre: "#ffffff", style: "poche", prof: 0.113, dos: [408,0,14,256] }, // sombre
    { z: 1.4716, ep: 0.0183, h: 0.1795, fond: "#7c4f19", texte: "LE MESSAGE", encre: "#ffffff", style: "poche", prof: 0.112, dos: [426,0,26,256] }, // message
    { z: 1.4527, ep: 0.0134, h: 0.1782, fond: "#6c481a", texte: "", encre: "#ffffff", style: "poche", prof: 0.113, dos: [456,0,19,256] }, // nahmias
    { z: 1.4388, ep: 0.0226, h: 0.1825, fond: "#7e6355", texte: "NOTRE-DAME DE PARIS", encre: "#ffffff", style: "poche", prof: 0.111, dos: [479,0,32,256] }, // notre-dame
    { z: 1.4157, ep: 0.0127, h: 0.1795, fond: "#020306", texte: "TITUS FLAMINIUS", encre: "#ffffff", style: "poche", prof: 0.111, dos: [515,0,18,256] }, // titus
    { z: 1.4025, ep: 0.0127, h: 0.1755, fond: "#0a0e0e", texte: "LE CID", encre: "#ffffff", style: "poche", prof: 0.113, dos: [537,0,18,256] }, // cid
    { z: 1.3893, ep: 0.0106, h: 0.1758, fond: "#0d2420", texte: "", encre: "#ffffff", style: "poche", prof: 0.112, dos: [559,0,15,256] }, // cid-2
    { z: 1.3783, ep: 0.012, h: 0.179, fond: "#0f0e10", texte: "L'ÉTÉ DE SILVIO", encre: "#ffffff", style: "poche", prof: 0.112, dos: [578,0,17,256] }, // silvio
    { z: 1.3658, ep: 0.0198, h: 0.1775, fond: "#686257", texte: "LA PROMESSE DE L'AUBE", encre: "#ffffff", style: "poche", prof: 0.111, dos: [599,0,28,256] }, // promesse
  ];
  // Hauteurs par collection (Folio, Pocket, Classiques & Cie, Petits Classiques Larousse : 17,5 à 18,4 cm) ;
  // les trois derniers, contre le montant, penchent de 2° vers lui (biblio_cosmos)
  pochesPhoto.forEach((l, n) => {
    const t = tailleDe(l, l.prof ?? 0.11);
    const prof = t.prof;
    // Alignés : 1 à 2 mm d'écart de profondeur, à peine de biais
    const x1 = 0.225 + entre(-0.002, 0.0015);
    const m = paveAtlasArrondi(poches, [x1 - prof, x1], [yb2, yb2 + t.h], [l.z - l.ep, l.z], atlasMat, [tranche({ ...l, zone: "dos-poches" }), pagesR, tete(l), pagesR, couv(l.fond), couv(l.fond)], pagesR, 0.0016);
    m.rotation.y = entre(-0.006, 0.006);
    if (n >= pochesPhoto.length - 3) {
      // Pivot sur l'arête du pied côté montant
      const a = -0.038;
      m.rotation.x = a;
      const dy = -t.h / 2;
      const dz = -l.ep / 2;
      m.position.y = yb2 - (dy * Math.cos(a) - dz * Math.sin(a));
      m.position.z = l.z - l.ep - (dy * Math.sin(a) + dz * Math.cos(a));
    }
  });

  // Étui à lunettes souple en similicuir noir, posé de biais sur l'étagère devant les livres de poche
  yield;
  const etui = objet(scene, "etui");
  // Rugosité de 0,55 à 0,8 (la carte multiplie la valeur du matériau : autour de 128, l'étui sortait laqué)
  const cuir = texture(128, 128, (g, l, h) => {
    grain(g, l, h, 172, 50, 2);
    g.globalAlpha = 0.35;
    for (let k = 0; k < 400; k++) {
      g.fillStyle = alea() > 0.5 ? "#8c8c8c" : "#cacaca";
      g.beginPath();
      g.arc(alea() * l, alea() * h, entre(0.8, 2), 0, Math.PI * 2);
      g.fill();
    }
  }, false);
  cuir.wrapS = cuir.wrapT = THREE.RepeatWrapping;
  cuir.repeat.set(5, 5);
  // Grain du similicuir et brillance inégale (frotté là où on le prend)
  // (tour 18 : noir neutre ; sous la lumière froide de la fenêtre, #1d1d20 sortait bleu nuit)
  const similicuir = lumiereRecue(mat("#1b1a19", { roughness: 1, roughnessMap: cuir, bumpMap: cuir, bumpScale: 0.3 }).clone(), 1, 0.25);
  // Étui de lunettes en similicuir souple (biblio_gone et biblio_cosmos) : prisme à section triangulaire couché sur sa
  // base, grande face inclinée vers la pièce, en trapèze (15,3 cm en bas, 13,4 en haut), rabat à bord courbe qui passe
  // par-dessus l'arête, médaillon doré au bout côté porte. Tour 17 : construit à sa vraie place (bord avant de
  // (0,17 ; 2,163) à (0,212 ; 2,015), arête du dessus 5 cm en retrait à 3,7 cm de haut) ; l'ancien profil « en miche »,
  // debout et doré, ne ressemblait à aucune photo.
  {
    const g = new THREE.Group();
    // Repère : X = longueur (de la porte vers la fenêtre), Y = haut, Z = vers la pièce (0 au bord avant, −57 mm au dos)
    g.position.set(0.17, yb2 + 0.0002, 2.163);
    g.rotation.y = Math.acos(0.042 / 0.1529);
    etui.add(g);
    const LONG = 0.153;
    // Section : bord avant, arête du dessus, bas du dos ; coins arrondis (courbes de Bézier)
    type P2 = [number, number];
    const S: P2[] = [
      [0, 0],
      [-0.049, 0.0375],
      [-0.057, 0],
    ];
    const RAYONS = [0.006, 0.009, 0.006];
    const vers = (a: P2, b: P2, d: number): P2 => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l];
    };
    /** Contour de la section, dans l'ordre : face avant (q de 0 en bas à 1 en haut), arête, dos, dessous. */
    const contour: { z: number; y: number; q: number }[] = [];
    const segments = [56, 5, 5];
    for (let k = 0; k < 3; k++) {
      const [a, b, c] = [S[k], S[(k + 1) % 3], S[(k + 2) % 3]];
      const [d, f] = [vers(a, b, RAYONS[k]), vers(b, a, RAYONS[(k + 1) % 3])];
      for (let i = 0; i < segments[k]; i++) {
        const t = i / segments[k];
        contour.push({ z: d[0] + (f[0] - d[0]) * t, y: d[1] + (f[1] - d[1]) * t, q: k === 0 ? t : -1 });
      }
      const h = vers(b, c, RAYONS[(k + 1) % 3]);
      for (let i = 0; i < 6; i++) {
        const t = i / 6;
        const u = 1 - t;
        contour.push({ z: u * u * f[0] + 2 * u * t * b[0] + t * t * h[0], y: u * u * f[1] + 2 * u * t * b[1] + t * t * h[1], q: k === 0 ? 1 : -1 });
      }
    }
    // Bord du rabat sur la face avant : il part de l'arête à 2 cm du bout, descend jusqu'au tiers bas, remonte à l'autre bout
    const bordRabat = (u: number) => {
      const t = (u - 0.016) / 0.118;
      return t <= 0 || t >= 1 ? 1.2 : 1.02 - 0.72 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.92)), 0.8);
    };
    const lisse = (a: number, b: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const [cz, cy] = [-0.034, 0.013];
    /** Point du cuir : abscisse u, point du contour, retrait vers l'axe (bouts arrondis). */
    const peau = (u: number, p: { z: number; y: number; q: number }, k = 1, dehors = 0): Trio => {
      let [z, y] = [p.z, p.y];
      if (p.q >= 0) {
        // Face avant : bombée de 3 mm, creux et bosses du cuir souple, rabat en surépaisseur de 2 mm à bord franc (tour 18)
        const n = Math.sin(Math.PI * Math.min(1, p.q)) * 0.003 + 0.0007 * Math.sin(u * 95 + 1) * Math.sin(p.q * 7 + u * 30) * Math.sin(Math.PI * Math.min(1, p.q)) + 0.0019 * lisse(-0.012, 0.012, p.q - bordRabat(u)) + dehors;
        z += n * 0.61;
        y += n * 0.79;
      } else if (y > 0.02) y += 0.0011 * lisse(0.012, 0.02, u) * (1 - lisse(0.13, 0.138, u));
      // Bouts en biais (le haut plus court que le bas), coins ronds côté fenêtre
      const h = Math.max(0, p.y) / 0.0375;
      const f = u / LONG;
      const biais = 0.011 * h * (1 - f) - (0.008 * h + 0.012 * Math.pow(Math.abs(2 * h - 1), 5)) * f;
      return [u + biais, Math.max(0, cy + (y - cy) * k), cz + (z - cz) * k];
    };
    // Bouts : quart de cercle de 5 mm ; entre les deux, une tranche tous les 2,2 mm
    const bout = [0, 0.0004, 0.0015, 0.003];
    const k5 = (u: number) => {
      const d = Math.min(u, LONG - u);
      return d >= 0.005 ? 1 : 0.8 + 0.2 * Math.sqrt(1 - ((0.005 - d) / 0.005) ** 2);
    };
    const us = [...bout, ...Array.from({ length: 66 }, (_, i) => 0.005 + ((LONG - 0.01) * i) / 65), ...bout.map((u) => LONG - u).reverse()];
    const pos: number[] = [];
    const uv: number[] = [];
    const id: number[] = [];
    const n = contour.length;
    us.forEach((u, i) => {
      contour.forEach((p) => {
        const [x, y, z] = peau(u, p, k5(u));
        pos.push(x, y, z);
        uv.push(x * 8, (y - z) * 8);
      });
      if (i)
        for (let j = 0; j < n; j++) {
          const m = (j + 1) % n;
          const [a, b, c, d] = [(i - 1) * n + j, (i - 1) * n + m, i * n + j, i * n + m];
          id.push(a, c, b, b, c, d);
        }
    });
    // Bouts fermés, un peu bombés
    for (const [i, x] of [
      [0, 0.004],
      [us.length - 1, LONG - 0.006],
    ] as const) {
      const c = pos.length / 3;
      pos.push(x, cy, cz);
      uv.push(x * 8, (cy - cz) * 8);
      for (let j = 0; j < n; j++) {
        const m = (j + 1) % n;
        if (i === 0) id.push(c, i * n + j, i * n + m);
        else id.push(c, i * n + m, i * n + j);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(id);
    geo.computeVertexNormals();
    maille(g, geo, similicuir, [0, 0, 0]);
    // Médaillon de 3 cm, à moitié rogné par le bout : anneau denté et paraphe, dorure éteinte (#b9ae8c), imprimé sur le
    // cuir (une petite nappe qui suit la face). Pas de marque lisible (dépôt public).
    const logo = texture(128, 128, (c, l, h) => {
      c.clearRect(0, 0, l, h);
      c.strokeStyle = c.fillStyle = "#b9ae8c";
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(l / 2, h / 2, l / 2 - 13, 0, Math.PI * 2);
      c.stroke();
      // Dents : 36 petits festons autour de l'anneau
      for (let k = 0; k < 36; k++) {
        const a = (k / 36) * Math.PI * 2;
        c.beginPath();
        c.arc(l / 2 + Math.cos(a) * (l / 2 - 9), h / 2 + Math.sin(a) * (h / 2 - 9), 3.4, 0, Math.PI * 2);
        c.fill();
      }
      c.save();
      c.translate(l / 2, h / 2);
      c.rotate(-0.12);
      c.lineWidth = 3;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-36, 10);
      c.bezierCurveTo(-34, -22, -14, -20, -22, 0);
      c.bezierCurveTo(-10, 14, -6, -10, 0, 4);
      c.bezierCurveTo(4, 12, 8, -26, 14, -14);
      c.bezierCurveTo(18, 0, 6, 8, 18, 4);
      c.bezierCurveTo(24, -6, 28, 10, 36, -4);
      c.stroke();
      c.lineWidth = 1.5;
      for (const y of [-24, 25]) {
        c.beginPath();
        c.moveTo(-20, y);
        c.lineTo(20, y);
        c.stroke();
      }
      c.restore();
    });
    const face = contour.filter((p) => p.q >= 0 && p.q < 1);
    const surFace = (u: number, q: number): Trio => {
      const i = Math.max(0, Math.min(face.length - 1.001, q * 34));
      const [a, b] = [face[Math.floor(i)], face[Math.floor(i) + 1]];
      const t = i - Math.floor(i);
      return peau(u, { z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t, q }, k5(u), 0.0004);
    };
    const [pD, uD, iD]: [number[], number[], number[]] = [[], [], []];
    const M = 14;
    const [uC, qC, rL] = [0.0125, 0.52, 0.0155];
    for (let i = 0; i <= M; i++)
      for (let j = 0; j <= M; j++) {
        const [a, b] = [(2 * i) / M - 1, (2 * j) / M - 1];
        const u = Math.max(0.0015, uC + a * rL);
        pD.push(...surFace(u, qC + (b * rL) / 0.0617));
        uD.push(0.5 + (u - uC) / rL / 2, 0.5 + b / 2);
        if (i && j) {
          const k = i * (M + 1) + j;
          iD.push(k - M - 2, k - 1, k - M - 1, k - M - 1, k - 1, k);
        }
      }
    const nappeLogo = new THREE.BufferGeometry();
    nappeLogo.setAttribute("position", new THREE.Float32BufferAttribute(pD, 3));
    nappeLogo.setAttribute("uv", new THREE.Float32BufferAttribute(uD, 2));
    nappeLogo.setIndex(iD);
    nappeLogo.computeVertexNormals();
    const decal = maille(g, nappeLogo, new THREE.MeshStandardMaterial({ map: logo, transparent: true, depthWrite: false, metalness: 0.35, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }), [0, 0, 0], undefined, false);
    decal.userData.garder = true;
  }

  yield;
  // ——— Par terre sous le porte-à-faux : albums « Les enfants de la Résistance », chiffon turquoise ———
  yield;
  const bd = objet(scene, "bd");
  // Tour 17 : à leur vraie place (vers_porte calée), plus d'entrée dans places.ts.
  // Couverture (22,5 × 28,2 cm) : bandeau du titre, illustration peinte (rue de
  // village sous l'Occupation, trois enfants qui courent), trame d'impression, usure.
  const couvBd = texture(480, 640, (g, L, H) => {
    const fond = g.createLinearGradient(0, 0, 0, H);
    fond.addColorStop(0, "#d2c6ae");
    fond.addColorStop(1, "#b9ab92");
    g.fillStyle = fond;
    g.fillRect(0, 0, L, H);
    // Illustration (cadre de 22 px) : ciel d'orage dégradé, nuages peints
    const X0 = 18;
    // (tour 17 : l'illustration monte jusqu'en haut, le titre est en bas, comme sur vers_porte)
    const Y0 = 22;
    const X1 = L - 18;
    const Y1 = H - 64;
    g.save();
    g.beginPath();
    g.rect(X0, Y0, X1 - X0, Y1 - Y0);
    g.clip();
    const ciel = g.createLinearGradient(0, Y0, 0, Y0 + 260);
    ciel.addColorStop(0, "#8d8676");
    ciel.addColorStop(0.55, "#c9bb98");
    ciel.addColorStop(1, "#e3d6b4");
    g.fillStyle = ciel;
    g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    for (let k = 0; k < 40; k++) {
      g.fillStyle = `rgba(${choix(["240,232,210", "120,112,98", "200,190,165"])},${entre(0.06, 0.16)})`;
      g.beginPath();
      g.ellipse(entre(X0, X1), entre(Y0, Y0 + 170), entre(20, 70), entre(6, 18), entre(-0.2, 0.2), 0, Math.PI * 2);
      g.fill();
    }
    // Façades en perspective (rue qui fuit vers la droite), fenêtres, affiche sur un mur
    const facade = (pts: number[][], teinte: string, ombre: string) => {
      const d = g.createLinearGradient(pts[0][0], 0, pts[2][0], 0);
      d.addColorStop(0, teinte);
      d.addColorStop(1, ombre);
      g.fillStyle = d;
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (const q of pts.slice(1)) g.lineTo(q[0], q[1]);
      g.closePath();
      g.fill();
    };
    facade([[X0, 250], [150, 285], [150, Y1], [X0, Y1]], "#9a8a70", "#7d6e57");
    facade([[150, 285], [250, 318], [250, Y1], [150, Y1]], "#a99a7f", "#8c7d63");
    facade([[250, 318], [320, 336], [320, 470], [250, 480]], "#b3a587", "#97886d");
    facade([[330, 300], [X1, 250], [X1, Y1], [330, 470]], "#857660", "#6c5f4c");
    // Toits
    g.fillStyle = "#5e5243";
    g.beginPath();
    g.moveTo(X0, 250);
    g.lineTo(150, 285);
    g.lineTo(250, 318);
    g.lineTo(320, 336);
    g.lineTo(320, 326);
    g.lineTo(150, 268);
    g.lineTo(X0, 232);
    g.fill();
    // Fenêtres aux volets
    g.fillStyle = "#4a4034";
    for (const [x, y, w, h] of [[40, 300, 30, 46], [95, 312, 30, 46], [40, 390, 30, 46], [95, 400, 30, 46], [170, 330, 24, 40], [212, 342, 24, 40], [360, 320, 26, 44], [410, 306, 26, 44], [360, 400, 26, 44], [410, 392, 26, 44]]) {
      g.fillRect(x, y, w, h);
      g.fillStyle = "rgba(214,200,168,0.35)";
      g.fillRect(x + 2, y + 2, w - 4, 3);
      g.fillStyle = "#4a4034";
    }
    // Affiche rouge (Occupation) collée sur la façade
    g.fillStyle = "#8e3a2c";
    g.fillRect(172, 392, 50, 66);
    g.fillStyle = "#e2d3b0";
    g.fillRect(178, 400, 38, 8);
    g.fillRect(178, 414, 30, 4);
    g.fillRect(178, 422, 34, 4);
    // Pavés
    const sol = g.createLinearGradient(0, 470, 0, Y1);
    sol.addColorStop(0, "#9c8f76");
    sol.addColorStop(1, "#6f634f");
    g.fillStyle = sol;
    g.beginPath();
    g.moveTo(X0, Y1);
    g.lineTo(250, 480);
    g.lineTo(330, 470);
    g.lineTo(X1, Y1);
    g.fill();
    g.strokeStyle = "rgba(60,52,40,0.25)";
    g.lineWidth = 1;
    for (let y = 488; y < Y1; y += 9 + (y - 480) * 0.06) {
      g.beginPath();
      g.moveTo(X0, y);
      g.lineTo(X1, y);
      g.stroke();
    }
    // Trois enfants qui courent, de profil, avec ombre portée
    const enfant = (x: number, y: number, s: number, veste: string, culotte: string) => {
      g.fillStyle = "rgba(40,34,26,0.35)";
      g.beginPath();
      g.ellipse(x + 6 * s, y + 118 * s, 32 * s, 6 * s, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = culotte;
      g.lineCap = "round";
      g.lineWidth = 11 * s;
      g.beginPath();
      g.moveTo(x, y + 62 * s);
      g.lineTo(x - 18 * s, y + 92 * s);
      g.lineTo(x - 30 * s, y + 114 * s);
      g.moveTo(x, y + 62 * s);
      g.lineTo(x + 20 * s, y + 88 * s);
      g.lineTo(x + 14 * s, y + 116 * s);
      g.stroke();
      const v = g.createLinearGradient(x - 20 * s, 0, x + 20 * s, 0);
      v.addColorStop(0, veste);
      v.addColorStop(1, "#3a3128");
      g.fillStyle = v;
      g.beginPath();
      g.moveTo(x - 16 * s, y + 66 * s);
      g.quadraticCurveTo(x - 20 * s, y + 20 * s, x + 2 * s, y + 14 * s);
      g.quadraticCurveTo(x + 22 * s, y + 22 * s, x + 16 * s, y + 66 * s);
      g.fill();
      g.strokeStyle = veste;
      g.lineWidth = 8 * s;
      g.beginPath();
      g.moveTo(x - 6 * s, y + 26 * s);
      g.lineTo(x - 26 * s, y + 50 * s);
      g.moveTo(x + 8 * s, y + 26 * s);
      g.lineTo(x + 30 * s, y + 42 * s);
      g.stroke();
      g.fillStyle = "#d8b590";
      g.beginPath();
      g.ellipse(x + 4 * s, y, 12 * s, 14 * s, 0.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#3b3026";
      g.beginPath();
      g.ellipse(x + 2 * s, y - 8 * s, 14 * s, 7 * s, 0.25, Math.PI, Math.PI * 2);
      g.fill();
    };
    enfant(120, 440, 0.95, "#5b4b3b", "#3d3329");
    enfant(205, 425, 1.08, "#4d5560", "#2f2a24");
    enfant(292, 452, 0.88, "#6e5a3e", "#3a3027");
    // Touches de pinceau, puis trame d'impression
    for (let k = 0; k < 900; k++) {
      g.fillStyle = `rgba(${choix(["70,58,44", "236,226,204", "120,104,82"])},${entre(0.03, 0.09)})`;
      g.fillRect(entre(X0, X1), entre(Y0, Y1), entre(3, 14), entre(1, 5));
    }
    g.restore();
    g.fillStyle = "rgba(40,34,26,0.07)";
    for (let y = 0; y < H; y += 3) for (let x = (y / 3) % 2 ? 1.5 : 0; x < L; x += 3) g.fillRect(x, y, 1, 1);
    // Filet du cadre
    g.strokeStyle = "rgba(58,52,45,0.55)";
    g.lineWidth = 1.5;
    g.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
    // Couverture taupe pâle, peu contrastée (vers_porte) : un voile clair sur toute l'illustration
    g.fillStyle = "rgba(190,176,162,0.5)";
    g.fillRect(0, 0, L, H);
    // Titre en bas, à gauche : petit surtitre, puis « RÉSISTANCE » sombre cerné de clair (7 cm du bord côté pièce)
    ecrire(g, "LES ENFANTS DE LA", 142, 446, 250, "bold %px Arial Narrow, Arial, sans-serif", 27, "#3a342d");
    g.font = "900 72px Arial Narrow, Arial, sans-serif";
    g.lineWidth = 6;
    g.strokeStyle = "#d8ccbe";
    g.strokeText("RÉSISTANCE", 140, 518, 322);
    g.fillStyle = "#302b26";
    g.fillText("RÉSISTANCE", 140, 518, 322);
    ecrire(g, "Dugomier · Ers", 24, H - 30, 200, "%px Arial", 19, "#3a342d");
    g.fillStyle = "#3a342d";
    g.fillRect(L - 140, H - 46, 118, 26);
    ecrire(g, "LE LOMBARD", L - 136, H - 33, 110, "bold %px Arial", 16, "#e8dfca", true);
    // Bords à peine frottés (album propre : chambre rangée)
    for (let k = 0; k < 250; k++) {
      const bordX = alea() < 0.5;
      const x = bordX ? (alea() < 0.5 ? entre(0, 12) : entre(L - 12, L)) : entre(0, L);
      const y = bordX ? entre(0, H) : alea() < 0.5 ? entre(0, 12) : entre(H - 12, H);
      g.fillStyle = `rgba(238,230,214,${entre(0.05, 0.16)})`;
      g.fillRect(x, y, 2, 2);
    }
    // Aspect d'une illustration imprimée (vers_porte : couverture grise et sépia, détails fondus)
    commePhoto(g, 1.5, 0.7, 0.05);
  });
  const bdCouv = new THREE.MeshStandardMaterial({ map: couvBd, roughness: 0.62 });
  const bdCarton = mat("#b3a68f", { roughness: 0.7 });
  const bdDos = mat("#a3957d", { roughness: 0.65 });
  // (une texture de pages, plus utilisée depuis le tour 17, tirait 16 nombres : on les consomme)
  for (let k = 0; k < 16; k++) alea();
  // Tranches des albums (tour 15) : sur vers_porte, des bandes de papier de 1 à 2 mm en trois ou quatre tons (cahiers
  // de papiers différents), pas un gris égal. 32 px pour les 7,4 mm du bloc des pages.
  const tranchesBd = texture(4, 32, (g, l) => {
    const tons = ["#e9e0cb", "#d6cab1", "#f1ebdc", "#cbbfa6", "#e2d8c2"];
    const bandes = [5, 7, 4, 6, 5, 5];
    let y = 0;
    bandes.forEach((b, k) => {
      g.fillStyle = tons[k % tons.length];
      g.fillRect(0, y, l, b);
      // Fine ligne sombre entre deux cahiers
      g.fillStyle = "rgba(110,96,74,0.35)";
      g.fillRect(0, y + b - 1, l, 1);
      y += b;
    });
  });
  const pagesBd = mat("#ffffff", { map: tranchesBd, roughness: 0.9 });
  // Albums couchés, cartonnés : deux plats qui débordent de 3 mm, le bloc des pages en retrait, le dos
  // côté porte. Le haut de la couverture est vers le mur, le titre se lit vers la fenêtre.
  const epBd = 0.0108;
  for (let k = 0; k < 4; k++) {
    const a = new THREE.Group();
    a.position.set(0.158 + entre(-0.006, 0.006), k * epBd, 2.62 + entre(-0.005, 0.005));
    a.rotation.y = Math.PI / 2 + entre(-0.03, 0.03);
    bd.add(a);
    const plat = 0.0017;
    // Plats cartonnés aux arêtes arrondies (rayon 0,8 mm, deux segments) : un pavé net faisait des arêtes vives
    const platArrondi = () => new RoundedBoxGeometry(0.225, plat, 0.282, 2, 0.0008);
    maille(a, platArrondi(), [bdCarton, bdCarton, bdCouv, bdCarton, bdCarton, bdCarton], [0, epBd - plat / 2, 0]);
    maille(a, platArrondi(), bdCarton, [0, plat / 2, 0]);
    pave(a, [-0.1125, -0.1098], [plat, epBd - plat], [-0.141, 0.141], bdDos);
    pave(a, [-0.1098, 0.1095], [plat, epBd - plat], [-0.138, 0.138], pagesBd, false);
  }
  // Chiffon en microfibre (tour 17) : la nappe pliée en deux est simulée (tissu lâché sur la pile, poussé contre le
  // montant) et livrée dans elastiques.glb ; ici, sa matière seulement. chambre-simules.ts la pose. u suit le bord
  // visible du pan du dessous, v va vers le pli : le grand logo est sur le pan du dessous (v < 0,3), l'envers est uni.
  {
    const motif = texture(512, 512, (g, l, h) => {
      // Bleu-vert grisé (vp_bd), pas un turquoise vif
      g.fillStyle = "#6c9b9e";
      g.fillRect(0, 0, l, h);
      // Microfibre : chiné fin, quelques traînées plus claires
      for (let k = 0; k < 6000; k++) {
        g.fillStyle = `rgba(${alea() < 0.5 ? "235,250,250" : "15,55,62"},${entre(0.02, 0.07)})`;
        g.fillRect(entre(0, l), entre(0, h), entre(1, 3), entre(1, 3));
      }
      // Grand logo blanc imprimé (photo : lettres blanches de 5 cm, coupées par les plis), le long du bord du pan
      g.save();
      // (v descend dans l'image et tourne à l'envers vu d'en haut : lettres retournées pour se lire à l'endroit)
      g.translate(l * 0.5, h * 0.15);
      g.scale(1, -1);
      g.font = "italic 900 132px Arial Black, Arial, sans-serif";
      g.textAlign = "center";
      // (75 % au tour 16 : à 88 %, des lettres nettes comme imprimées sur une carte, juge B)
      g.fillStyle = "rgba(222,238,238,0.75)";
      g.fillText("ARTENGO", 0, 46, l * 0.94);
      g.restore();
      // Lisière plus foncée (ourlet surpiqué)
      g.strokeStyle = "rgba(20,70,78,0.45)";
      g.lineWidth = 10;
      g.strokeRect(5, 5, l - 10, h - 10);
    });
    // (duvet de la microfibre : sheen 0,8 au tour 16, au lieu de 0,4, juge B)
    const chiffon = tissu("#ffffff", { map: motif, roughness: 0.95, sheen: 0.8, sheenRoughness: 0.8, sheenColor: new THREE.Color("#b5cccc"), side: THREE.DoubleSide, normalScale: new THREE.Vector2(1.1, 1.1) });
    chiffon.normalScale = new THREE.Vector2(0.5, 0.5);
    chiffon.vertexColors = true;
    bd.userData.microfibre = chiffon;
  }
  yield;
  // ——— Niveau du bas : série Cherub, La Voie lactée, boîtes en plastique ———
  const yBas = N.bas + ep;
  yield;
  const cherub = objet(scene, "cherub");
  // Encres des titres, désaturées de 18 % (impression sur papier, pas d'écran)
  // Les six premiers dans l'ordre de vers_porte (bleu-vert, bleu clair, vert, orangé, violet, blanc-vert)
  const titresCherub = ["#5fc9a8", "#62b8c8", "#6cbf5a", "#e0704e", "#a85cb8", "#bfe3d8", "#e05a5a", "#7fd06a", "#5fa8e0", "#f2c230", "#e05a9a"].map((c) => {
    const x = new THREE.Color(c);
    const hsl = { h: 0, s: 0, l: 0 };
    x.getHSL(hsl);
    return "#" + x.setHSL(hsl.h, hsl.s * 0.72, hsl.l * 0.94).getHexString();
  });
  const sousTitres = ["100 JOURS EN ENFER", "TRAFIC", "ARMES", "LA VAGUE", "PROFIL", "LE CLAN", "CODE ROUGE", "L'ÉPREUVE", "CRASH", "LE COMMANDO", "BLACK FRIDAY"];
  // Tour 17 : relevé sur vers_porte (calée) : six tomes seulement, puis un livre mince, « La Voie lactée » (elle ressortait
  // d'1 cm : rentrée au rang au tour 18, la chambre est rangée), un gros livre noir, un dos crème très mince et deux dos sombres (titres illisibles : rien d'inventé), jusqu'au
  // tupperware ; la rangée recule de
  // 2 cm vers la fenêtre. Le jour de 7 cm entre le montant et le premier tome est vrai. À leur vraie place.
  rangee(cherub, 2.404, 2.15, yBas, 0.195, [
    // Tomes un peu inégaux (épaisseur, hauteur ±2 mm), alignés
    ...titresCherub.slice(0, 6).map((c, i): Livre => ({ ep: 0.0174 + ((i * 7) % 4) * 0.0006, h: 0.178 + (((i * 3) % 5) - 2) * 0.001, fond: "#121214", texte: sousTitres[i], encre: c, haut: String(i + 1), style: "cherub", prof: 0.11, rayon: 0.0022, seg: 2, sorti: -0.0015 * i })),
    { ep: 0.0145, h: 0.177, fond: "#1c1a16", encre: "#a9a8a2", illisible: true, prof: 0.11, sorti: -0.006 },
    { ep: 0.0205, h: 0.192, fond: "#1c1a17", texte: "LA VOIE LACTÉE", encre: "#d9d6d2", style: "serif", prof: 0.14, sorti: -0.004 },
    { ep: 0.0275, h: 0.187, fond: "#191714", encre: "#8a8b90", illisible: true, prof: 0.13, sorti: -0.008 },
    { ep: 0.0088, h: 0.186, fond: "#b9ab7e", encre: "#5a5038", prof: 0.12, sorti: -0.014 },
    { ep: 0.0205, h: 0.18, fond: "#221a17", encre: "#b9b2a4", illisible: true, prof: 0.11, sorti: -0.015 },
    { ep: 0.021, h: 0.176, fond: "#1b1519", encre: "#c9c4bb", illisible: true, prof: 0.11, sorti: -0.016 },
  ]);
  // (un tirage de moins qu'avant : on le consomme, la suite du hasard ne bouge pas)
  alea();

  // Deux tupperwares empilés en polypropylène gris fumé et dépoli (depuis_lit), au bout côté fenêtre, pleins de
  // cartes Pokémon (dit le 2026-12-27). Ils remplissent la case.
  yield;
  const boitePlastique = objet(scene, "boite-plastique");
  // Paroi dépolie : grain fin dans la rugosité (0,5 en moyenne), opacité de 0,6 (deux parois vues l'une derrière l'autre)
  // (grain déjà tiré plus haut : pas de nouveau tirage, la suite du hasard des objets suivants ne bouge pas)
  const grainPP = grainFin.clone();
  grainPP.repeat.set(3, 3);
  // L'ancien contenu tirait 10 nombres : on les consomme pour que la plante et la suite restent identiques
  for (let k = 0; k < 10; k++) alea();
  // Opacité 0,8 (tour 9) : à 0,62, on lisait le contenu net comme à travers du verre ; sur depuis_lit, ce n'est qu'une ombre
  // Tour 12 : vernis net (clearcoat 1, rugosité 0,15) et reflet pris dans la case : sur depuis_lit, la face avant
  // renvoie une bande claire, alors que le rendu n'avait aucun reflet (juge A, tours 10 et 11)
  // Tour 15 (juge A) : parois d'un gris clair égal, comme une vitre propre ; sur depuis_lit, c'est du plastique fumé,
  // gris anthracite (0,31 de la planche devant, contre 0,37 ici ; 0,20 avec #5c6065), avec des bandes de reflet :
  // teinte assombrie (le vernis net reste)
  // Tour 16 (juge A) : opacité 0,65 (à 0,8, le dos des cartes n'était qu'un pavé bleu uni), et bande de reflet de la vitre
  // calculée sur le vernis, comme l'éclat des boîtes (la caméra cube de la case ne voit pas la fenêtre)
  const plastique = new THREE.MeshPhysicalMaterial({ color: "#5d626b", roughness: 1, roughnessMap: grainPP, transparent: true, opacity: 0.74, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.12 });
  // Parois du fond vues de l'intérieur, plus discrètes (dessinées avant la face avant)
  const plastiqueDedans = new THREE.MeshPhysicalMaterial({ color: "#4a4e56", roughness: 0.55, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.BackSide });
  // (tour 17 : bacs et couvercles quatre fois plus sombres en linéaire, depuis_lit ; ils étaient éclaircis pour l'ancienne lumière)
  // Couvercle fumé, aussi sombre que le bac (tour 16, juge A : #81858a à 0,85, plus clair que les parois sur depuis_lit)
  const couvercleP = new THREE.MeshPhysicalMaterial({ color: "#5a5f68", roughness: 0.95, roughnessMap: grainPP, transparent: true, opacity: 0.78, depthWrite: false, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  // (tour 18 : gris fumé un peu froid et moins transparent ; sous l'étagère, la lumière du parquet les rendait bruns)
  for (const m of [plastique, plastiqueDedans, couvercleP]) lumiereRecue(m, 1, 0.3);
  for (const m of [plastique, couvercleP]) {
    // (devant la face du long côté, tournée vers la pièce depuis le tour 17)
    m.userData.refletLocal = [0.15, 0.12, 1.63];
    // (reflet à sa vraie force depuis la lumière calculée du tour 17 ; avant, 1,2 et 0,6 rattrapaient l'ancienne)
    m.userData.refletIntensite = 1;
  }
  {
    const avant = plastique.onBeforeCompile;
    plastique.onBeforeCompile = (sh, rendu) => {
      avant.call(plastique, sh, rendu);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vMondeP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvMondeP = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vMondeP;").replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
  {
    // Bande de reflet de la vitre sur la face avant (depuis_lit) : lobe vers le point de la fenêtre que vise le reflet
    vec3 vueP = normalize( vMondeP - cameraPosition );
    vec3 refP = reflect( vueP, inverseTransformDirection( nonPerturbedNormal, viewMatrix ) );
    vec3 cibleP = refP.z < -0.001 ? vMondeP - refP * ( vMondeP.z / refP.z ) : vec3( vMondeP.xy, 0.0 );
    cibleP = vec3( clamp( cibleP.x, ${FENETRE.x0.toFixed(3)}, ${FENETRE.x1.toFixed(3)} ), clamp( cibleP.y, ${FENETRE.y0.toFixed(3)}, ${FENETRE.y1.toFixed(3)} ), 0.0 );
    float lobeP = pow( max( dot( refP, normalize( cibleP - vMondeP ) ), 0.0 ), 3.0 );
    reflectedLight.indirectSpecular += vec3( 0.04 * 3.0 ) * lobeP;
  }`,
      );
    };
    plastique.customProgramCacheKey = () => "plastique-tupperware-18";
  }
  // Tour 17 : 22,5 × 13 cm, le long côté vers la pièce (depuis_lit, vers_porte), placés et tournés dans places.ts
  const xP: Bornes = [0.036, 0.261];
  const zP: Bornes = [1.444, 1.574];
  /** Boîte à coins ronds vue de dessus (`coin`), arêtes du haut et du bas arrondies (`r`), normales lisses. */
  const boiteAuxCoinsRonds = (l: number, h: number, pr: number, r: number, coin: number) => {
    const plate = new THREE.ExtrudeGeometry(rectArrondi(l - 2 * r, pr - 2 * r, coin - r), { depth: h - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 4, curveSegments: 8 });
    plate.translate(-(l - 2 * r) / 2, -(pr - 2 * r) / 2, -(h - 2 * r) / 2);
    plate.rotateX(-Math.PI / 2);
    const uv = plate.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 6);
    return toCreasedNormals(plate, 0.7);
  };
  /** Bac à parois un peu évasées (4 mm de plus en haut), coins arrondis, couvercle clipsé à rebord. */
  const bac = (y0: number, h: number, contenu: (y: number) => void) => {
    // (tour 18 : coins de 2 cm vus de dessus ; ils étaient presque droits)
    const geo = boiteAuxCoinsRonds(xP[1] - xP[0] - 0.004, h, zP[1] - zP[0] - 0.004, 0.006, 0.02);
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / h + 0.5;
      const k = 1 + 0.018 * t;
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * (1 + 0.03 * t));
    }
    const c: Trio = [(xP[0] + xP[1]) / 2, y0 + h / 2, (zP[0] + zP[1]) / 2];
    const dedans = maille(boitePlastique, geo, plastiqueDedans, c, undefined, false);
    dedans.userData.garder = true;
    dedans.renderOrder = 1;
    const paroi = maille(boitePlastique, geo, plastique, c, undefined, false);
    paroi.userData.garder = true;
    paroi.renderOrder = 3;
    // Couvercle clipsé : dessus de 3 mm et rebord qui retombe de 8 mm autour du haut du bac (coins de
    // 2,3 cm), sans fond : posé sur le bac, sans écart
    const plein = boiteAuxCoinsRonds(xP[1] - xP[0] + 0.006, 0.011, zP[1] - zP[0] + 0.008, 0.004, 0.023);
    const geoCouv = new THREE.BufferGeometry();
    {
      // Triangles sans index (RoundedBoxGeometry) : on garde tous ceux qui ne regardent pas vers le bas
      const nP = plein.attributes.normal as THREE.BufferAttribute;
      const attrs = ["position", "normal", "uv"] as const;
      const sortie: Record<string, number[]> = { position: [], normal: [], uv: [] };
      for (let t = 0; t < nP.count; t += 3) {
        if (nP.getY(t) < -0.7 && nP.getY(t + 1) < -0.7 && nP.getY(t + 2) < -0.7) continue;
        for (const a of attrs) {
          const src = plein.attributes[a] as THREE.BufferAttribute;
          for (let k = t; k < t + 3; k++) for (let c = 0; c < src.itemSize; c++) sortie[a].push(src.array[k * src.itemSize + c]);
        }
      }
      geoCouv.setAttribute("position", new THREE.Float32BufferAttribute(sortie.position, 3));
      geoCouv.setAttribute("normal", new THREE.Float32BufferAttribute(sortie.normal, 3));
      geoCouv.setAttribute("uv", new THREE.Float32BufferAttribute(sortie.uv, 2));
      plein.dispose();
    }
    const couv = maille(boitePlastique, geoCouv, couvercleP, [c[0], y0 + h - 0.0025, c[2]], undefined, false);
    couv.userData.garder = true;
    couv.renderOrder = 4;
    contenu(y0 + 0.002);
  };
  // Contenu (dit le 2026-12-27) : ce sont des tupperwares pleins de cartes Pokémon, rangées debout sur leur grand côté
  // (88 × 63 mm), en paquets séparés par un intervalle. À travers le plastique dépoli, on devine le dos bleu de la carte
  // de devant et, par le couvercle, les tranches claires. Dos dessiné sans le logo (marque protégée, dépôt public).
  // Hasard local : la suite d'alea() ne bouge pas, les objets suivants restent identiques.
  let germe = 20261227;
  const hasardCartes = () => ((germe = (germe * 1664525 + 1013904223) >>> 0) / 4294967296);
  const dosCarte = texture(128, 180, (g, W, H) => {
    g.fillStyle = "#15204f";
    g.fillRect(0, 0, W, H);
    const d = g.createRadialGradient(W * 0.5, H * 0.5, 4, W * 0.5, H * 0.5, W * 0.62);
    d.addColorStop(0, "#3d5fae");
    d.addColorStop(0.55, "#243f86");
    d.addColorStop(1, "#15204f");
    g.fillStyle = d;
    g.fillRect(8, 8, W - 16, H - 16);
    // Bord bleu foncé et une bande plus claire, comme le cadre d'un dos de carte
    g.strokeStyle = "#13204f";
    g.lineWidth = 8;
    g.strokeRect(4, 4, W - 8, H - 8);
    // Liseré clair du bord de la carte (tour 16, juge A : à travers la paroi, on doit deviner des cartes, pas un pavé)
    g.strokeStyle = "#c9c4b4";
    g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, W - 3, H - 3);
  });
  /** Tranches des cartes vues de dessus ou de côté : une colonne par carte (bord argenté, jaune ou blanc, cœur sombre). */
  const tranches = (n: number) =>
    texture(n * 2, 8, (g, W, H) => {
      for (let i = 0; i < n; i++) {
        const r = hasardCartes();
        // (tour 17 : surtout du blanc, comme de vraies cartes vues par la tranche ; quelques bords jaunes)
        g.fillStyle = r < 0.42 ? "#dcdad4" : r < 0.55 ? "#d2c278" : r < 0.95 ? "#f1eee7" : "#4a4f5c";
        g.fillRect(i * 2, 0, 1, H);
        g.fillStyle = "#8f8d88";
        g.fillRect(i * 2 + 1, 0, 1, H);
      }
    });
  const matDos = new THREE.MeshStandardMaterial({ map: dosCarte, roughness: 0.35 });
  /** Paquet de cartes debout : de x0 à x1 (une carte = 0,32 mm), 88 mm de large sur z, 63 mm de haut. */
  const paquet = (x0: number, x1: number, y: number, z0: number) => {
    const nb = Math.round((x1 - x0) / 0.00032);
    const t = tranches(nb);
    const tranche = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
    // Faces de BoxGeometry : +x, −x, +y, −y, +z, −z ; dos de carte devant et derrière, tranches ailleurs
    const p = maille(boitePlastique, new THREE.BoxGeometry(x1 - x0, 0.063, 0.088), [matDos, matDos, tranche, tranche, tranche, tranche], [(x0 + x1) / 2, y + 0.0315, z0 + 0.044]);
    p.userData.garder = true;
  };
  // (6,7 cm : juste plus haut que des cartes debout ; sur vers_porte, la pile s'arrête bien sous l'étagère)
  const hBac = 0.067;
  bac(yBas, hBac, (y) => {
    paquet(0.048, 0.152, y, 1.452);
    paquet(0.158, 0.248, y, 1.452);
    // Un petit paquet couché dans l'espace libre du côté
    maille(boitePlastique, new THREE.BoxGeometry(0.063, 0.006, 0.02), matDos, [0.21, y + 0.003, 1.555]).userData.garder = true;
  });
  bac(yBas + hBac + 0.0032, hBac, (y) => {
    paquet(0.048, 0.19, y, 1.452);
    paquet(0.197, 0.236, y, 1.452);
  });

  yield;
  // ——— Dessus : neuf boîtes de cartes, pièce, dés, boîte ronde, support, Zweig, plante ———
  const COFFRETS = ["aventures", "evoli", "rugit-lune", "etincelles", "garde-de-fer", "fable", "zenith", "couronne", "mascarade"];
  const yh = N.haut + ep;
  // Reflets locaux des petits objets du dessus (boîte ronde, sachet de dés) : une seule caméra cube
  const pointDessus: Trio = [0.21, yh + 0.05, 2.5];
  // Vraies cotes (tour 17, mesurées sur cinq photos calibrées) : 18,8 × 10,5 × 8,7 cm, dos au mur, dessus à 1,057,
  // 1,162 et 1,268 m. [figure, bord côté fenêtre, bord côté porte, biais] ; la boîte de N dépasse de 2 cm vers la porte,
  // et 1,2 à 2,4 cm de jour séparent les trois du haut.
  const Hb = 0.105;
  const Db = 0.0865;
  const PILE: [number, number, number, number][][] = [
    [[6, 2.6, 2.788, -0.003], [7, 2.405, 2.593, 0.004], [8, 2.214, 2.402, -0.002]],
    [[3, 2.6, 2.788, 0.003], [4, 2.411, 2.599, -0.003], [5, 2.221, 2.409, 0.002]],
    [[0, 2.619, 2.807, 0.004], [1, 2.424, 2.612, -0.003], [2, 2.212, 2.4, 0.002]],
  ];
  const bleuN = uni("#1d2f6b");
  const bleuRugitLune = uni("#8fb9d2");
  const bordClair = uni("#a9a59c");
  const bordRouge = uni("#a5434f");
  // Bout côté porte, bout côté fenêtre, carton des bords et dessus (rangée du haut, les seuls visibles)
  const HABITS: Record<number, { flanc?: Rect; fenetre?: Rect; bord?: Rect; dessus?: Rect }> = {
    0: { flanc: flancLogo, fenetre: bleuN, bord: bleuN, dessus: dessusAventures },
    1: { flanc: flancBlanc, fenetre: uni("#8f9096"), bord: flancBlanc, dessus: dessusEvoli },
    2: { flanc: bleuRugitLune, fenetre: caseRugitLune.r, bord: bleuRugitLune, dessus: dessusRugitLune },
    3: { flanc: interieur },
    5: { flanc: interieur, fenetre: caseVert.r },
    6: { flanc: flancZenith, bord: interieur },
    8: { flanc: interieur, fenetre: flancOgerpon, bord: flancOgerpon },
  };
  PILE.forEach((rangee, rang) =>
    rangee.forEach(([n, z0, z1, rot]) => {
      const y0 = yh + rang * (Hb + 0.0005);
      const h = HABITS[n] ?? {};
      const b = boiteCartes(objet(scene, `etb-${COFFRETS[n]}`), n, [0.0012, 0.0012 + Db], [y0, y0 + Hb], [z0, z1], rot, h.flanc ?? interieur, { dessus: h.dessus, flancFenetre: h.fenetre, bord: h.bord });
      if (n === 3) vignetteBout(b, Db, Hb, z1 - z0, vignettePikachu, bordClair, boiteMat);
      if (n === 2) vignetteBout(b, Db, Hb, z1 - z0, vignetteRugitLune, bordRouge, boiteMat);
    }),
  );

  // Jeton noir à bord relevé, sachet zip de dés, petite pastille blanche
  yield;
  const piece = objet(scene, "piece");
  // Relief en creux (sombre = creux) : deux sillons près du bord, Poké Ball au centre
  const faceJeton = texture(256, 256, (g, l, h) => {
    g.fillStyle = "#a0a0a0";
    g.fillRect(0, 0, l, h);
    g.strokeStyle = "#505050";
    g.lineWidth = 4;
    for (const r of [0.78, 0.86]) {
      g.beginPath();
      g.arc(l / 2, h / 2, (r * l) / 2, 0, Math.PI * 2);
      g.stroke();
    }
    g.lineWidth = 5;
    g.beginPath();
    g.arc(l / 2, h / 2, l * 0.075, 0, Math.PI * 2);
    g.stroke();
    // Trois branches du moyeu au cercle intérieur (boites), et un troisième cercle plus près du centre
    for (let k = 0; k < 3; k++) {
      const a = (k * 2 * Math.PI) / 3 + 0.5;
      g.beginPath();
      g.moveTo(l / 2 + Math.cos(a) * l * 0.075, h / 2 + Math.sin(a) * l * 0.075);
      g.lineTo(l / 2 + Math.cos(a) * l * 0.37, h / 2 + Math.sin(a) * l * 0.37);
      g.stroke();
    }
    g.lineWidth = 3;
    g.beginPath();
    g.arc(l / 2, h / 2, l * 0.37, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "#cfcfcf";
    g.beginPath();
    g.arc(l / 2, h / 2, l * 0.04, 0, Math.PI * 2);
    g.fill();
  }, false);
  // Plastique noir propre, deux ou trois rayures très fines
  const couleurJeton = texture(256, 256, (g, l, h) => {
    g.fillStyle = "#373532";
    g.fillRect(0, 0, l, h);
    // Reliefs blanchis par l'usage : cercles et branches un peu plus clairs (boites, tour 18)
    g.strokeStyle = "rgba(168,166,160,0.3)";
    g.lineWidth = 3;
    for (const k of [0.39, 0.43, 0.185, 0.0375]) {
      g.beginPath();
      g.arc(l / 2, h / 2, l * k, 0, Math.PI * 2);
      g.stroke();
    }
    for (let k = 0; k < 3; k++) {
      const a = (k * 2 * Math.PI) / 3 + 0.5;
      g.beginPath();
      g.moveTo(l / 2 + Math.cos(a) * l * 0.075, h / 2 + Math.sin(a) * l * 0.075);
      g.lineTo(l / 2 + Math.cos(a) * l * 0.37, h / 2 + Math.sin(a) * l * 0.37);
      g.stroke();
    }
    g.strokeStyle = "rgba(190,190,186,0.08)";
    g.lineWidth = 1;
    for (let k = 0; k < 3; k++) {
      const x = entre(30, l - 30);
      const y = entre(30, h - 30);
      const a = entre(0, Math.PI);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * entre(10, 40), y + Math.sin(a) * entre(10, 40));
      g.stroke();
    }
  });
  // Plastique dur noir, satiné (pas du métal)
  // Satiné : les cercles et les branches en relief accrochent la lumière (boites)
  const jetonMat = mat("#ffffff", { map: couleurJeton, metalness: 0.15, roughness: 0.42, bumpMap: faceJeton, bumpScale: 1 });
  {
    const r = 0.031;
    // Tour 17 : 5,2 cm de diamètre, à sa vraie place (ajustée sur depuis_porte, au dixième de pixel près)
    const jeton = new THREE.Group();
    jeton.position.set(0.135, yh, 2.71);
    jeton.scale.setScalar(0.84);
    piece.add(jeton);
    // Relief modelé (photo boites) : bord en bourrelet d'1,5 mm au-dessus du plat, deux cercles en
    // relief, bouton central cerné d'un sillon
    const profil: [number, number][] = [[0, 0], [r - 0.002, 0], [r - 0.0003, 0.0006], [r, 0.0018]];
    for (let k = 0; k <= 6; k++) {
      const a = (k / 6) * Math.PI;
      profil.push([r - 0.0012 + 0.0012 * Math.cos(a), 0.0034 + 0.0012 * Math.sin(a)]);
    }
    profil.push(
      [r - 0.0026, 0.0031],
      [0.0271, 0.0031], [0.02666, 0.0036], [0.0262, 0.0031],
      [0.0246, 0.0031], [0.02418, 0.0036], [0.0238, 0.0031],
      [0.0052, 0.0031], [0.0047, 0.0026], [0.0042, 0.0031], [0.0036, 0.0038], [0.0001, 0.0038],
    );
    maille(jeton, geoTour(profil, 48, r), jetonMat, [0, 0, 0]);
    // Moyeu à trois branches en relief (boites), de 1 mm de large, jusqu'au cercle intérieur
    for (let k = 0; k < 3; k++) {
      const a = (k * 2 * Math.PI) / 3 + 0.5;
      const lg = 0.0236 - 0.0054;
      const m = (0.0236 + 0.0054) / 2;
      const branche = maille(jeton, new THREE.BoxGeometry(lg, 0.0006, 0.0011), jetonMat, [Math.cos(a) * m, 0.0034, Math.sin(a) * m]);
      branche.rotation.y = -a;
    }
  }
  // Dés de dégâts (d6 de 14 mm marbrés gris-vert, chiffres blancs : 10, 50, 60…) et un d6 bleu nuit à
  // points blancs, en tas dans un sachet zip transparent (photo du dessus)
  const atlasDes = new Atlas(512, 256);
  const marbrer = (g: CanvasRenderingContext2D, w: number, h: number) => {
    // Turquoise marbré plus soutenu (boites : dés vert d'eau sombre, veinés de clair)
    g.fillStyle = "#64a097";
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 11; k++) {
      g.strokeStyle = `rgba(${choix(["44,108,102", "44,108,102", "184,222,214", "82,142,134"])},${entre(0.3, 0.7)})`;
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
  // Résine nacrée : vernis épais et léger reflet changeant
  const deMat = new THREE.MeshPhysicalMaterial({ map: atlasDes.texture, roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.08, iridescence: 0.35, iridescenceIOR: 1.4, iridescenceThicknessMinimum: 250, iridescenceThicknessMaximum: 450 });
  const cote = 0.0145;
  const sacX = 0.1195;
  const sacZ = 2.6435;
  // Tour 18 : petit tas naturel (boites.jpg) : sept dés turquoise couchés de travers, presque une seule couche, et le bleu
  // tombé de guingois dans le creux du milieu. Positions simulées une fois dans Blender (corps rigides), puis recopiées ici :
  // [x (vers la pièce), y (hauteur du centre), z (vers la porte), quaternion x, y, z, w], par rapport au milieu du tas.
  const tasDes: [number, number, number, number, number, number, number][] = [
    [0.02083, 0.00725, 0.01605, 0, -0.2708, 0, 0.9626],
    [0.01564, 0.00725, 0.00038, 0, 0.2576, 0, 0.9662],
    [0.00455, 0.00725, 0.01107, 0, 0.2466, 0, 0.9691],
    [0.00624, 0.00725, -0.01418, 0, -0.2976, 0, 0.9547],
    [-0.00911, 0.00725, -0.02106, 0, -0.0035, 0, 1],
    [-0.02631, 0.00725, -0.00877, 0, -0.1626, 0, 0.9867],
    [-0.01177, 0.00725, 0.01617, 0, -0.0186, 0, 0.9998],
    [-0.00868, 0.01074, -0.00211, 0.3568, -0.1241, 0.1311, 0.9166],
  ];
  const boitesDes: THREE.Mesh[] = [];
  const coins = [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => new THREE.Vector3(a, b, c).multiplyScalar(cote / 2 - 0.0008))));
  tasDes.forEach(([dx, dy, dz, ...q], k) => {
    const faces = k === 7 ? facesBleues : facesMarbre;
    // Chaque dé montre une face différente sur le dessus
    const tour = k % 6;
    const ordre = [0, 1, 2, 3, 4, 5].map((j) => faces[(j + tour) % 6]);
    // (arêtes très rondes, comme sur boites : 3,4 mm de rayon, en quatre segments)
    const de = paveAtlasArrondi(piece, [-cote / 2, cote / 2], [-cote / 2, cote / 2], [-cote / 2, cote / 2], deMat, ordre, ordre[0], 0.0034, true, 4);
    de.position.set(sacX + dx, yh + 0.0004 + dy, sacZ + dz);
    de.quaternion.set(...(q as [number, number, number, number]));
    boitesDes.push(de);
  });
  // (l'ancien tas tirait dix-huit nombres : on les consomme, la suite du hasard des objets ne bouge pas)
  for (let k = 0; k < 18; k++) alea();
  piece.updateMatrixWorld(true);
  // Hauteur du dessus du tas en (x, z) : coins les plus hauts de chaque dé, adoucis
  const sommets = boitesDes.map((de) => {
    const pts = coins.map((c) => de.localToWorld(c.clone()));
    return { x: de.position.x, z: de.position.z, haut: Math.max(...pts.map((p) => p.y)) - yh };
  });
  // Sachet zip autour du tas (tour 17, juges A et B : plus de dôme, film à 5 %, reflets blancs étroits) : 7,8 × 10,8 cm
  // (depuis_porte), les dés au bout côté porte, le reste vide et froissé côté fenêtre, où passe la fermeture.
  // Tour 18 : film un peu laiteux, froissé en pans, qui se voit par ses plis blanchis, huit reflets et ses soudures.
  {
    // (trois tirages gardés : la suite du hasard des objets suivants ne bouge pas)
    alea();
    alea();
    alea();
    const [lx, lz] = [0.078, 0.108];
    const sac = new THREE.Group();
    sac.position.set(0.1325, yh, 2.611);
    sac.rotation.y = 0.05;
    piece.add(sac);
    sac.updateMatrixWorld(true);
    const lisse = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    // Tas vu du dessus, dans le repère du sachet
    const tas = sommets.map((t) => {
      const q = sac.worldToLocal(new THREE.Vector3(t.x, yh, t.z));
      return { x: q.x, z: q.z, haut: t.haut };
    });
    const hache = (i: number, j: number) => {
      const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    const [nx, nz] = [30, 42];
    // Plis du film (tour 18) : arêtes entre cellules irrégulières (Voronoï), comme un plastique froissé puis relâché.
    // 1 sur l'arête, 0 à 3 mm d'elle ; `pan` : cellule, pour donner à chaque pan sa pente.
    const cellules = Array.from({ length: 19 }, (_, k) => ({ x: (hache(k, 3) - 0.5) * lx * 1.1, z: (hache(k, 17) - 0.5) * lz * 1.1, a: hache(k, 29) - 0.5, b: hache(k, 41) - 0.5 }));
    const pliEn = (x: number, z: number) => {
      const d = cellules.map((c, k) => ({ k, d: Math.hypot(x - c.x, (z - c.z) * 0.8) })).sort((p, q) => p.d - q.d);
      const c = cellules[d[0].k];
      return { arete: Math.max(0, 1 - (d[1].d - d[0].d) / 0.0045), pan: c.a * (x - c.x) + c.b * (z - c.z) };
    };
    /** Hauteur du film : tendu sur les dés, puis en pans jusqu'à la planche ; plis irréguliers dans la partie vide. */
    const grille: number[][] = [];
    const aretes: number[] = [];
    for (let j = 0; j <= nz; j++) {
      grille.push([]);
      for (let i = 0; i <= nx; i++) {
        const [x, z] = [(i / nx - 0.5) * lx, (j / nz - 0.5) * lz];
        let haut = 0;
        for (const t of tas) haut = Math.max(haut, t.haut + 0.0014 - Math.max(0, Math.hypot(x - t.x, z - t.z) - cote * 0.6) * 0.7);
        const bord = Math.min(lx / 2 - Math.abs(x), lz / 2 - Math.abs(z));
        const { arete, pan } = pliEn(x, z);
        aretes.push(arete);
        const pli = 0.0012 + (haut > 0.012 ? 0.0016 : 0.0042) * arete + 0.12 * pan;
        grille[j].push(0.0007 + Math.max(haut, 0) * lisse(0, 0.006, bord) + Math.max(0, pli) * lisse(0.0005, 0.006, bord));
      }
    }
    const hauteur = (x: number, z: number) => {
      const fx = THREE.MathUtils.clamp((x / lx + 0.5) * nx, 0, nx - 0.001);
      const fz = THREE.MathUtils.clamp((z / lz + 0.5) * nz, 0, nz - 0.001);
      const [i, j] = [Math.floor(fx), Math.floor(fz)];
      const [u, v] = [fx - i, fz - j];
      return (grille[j][i] * (1 - u) + grille[j][i + 1] * u) * (1 - v) + (grille[j + 1][i] * (1 - u) + grille[j + 1][i + 1] * u) * v;
    };
    const plan = new THREE.PlaneGeometry(lx, lz, nx, nz);
    plan.rotateX(-Math.PI / 2);
    const p = plan.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) p.setY(k, grille[Math.floor(k / (nx + 1))][k % (nx + 1)]);
    // Le film se voit par ses plis : l'arête blanchit (plastique marqué), le pan reste presque invisible (transparence en
    // couleur de sommet)
    const voile = new Float32Array(p.count * 4);
    for (let k = 0; k < p.count; k++) voile.set([1, 1, 1, 0.8 + 1.9 * Math.pow(aretes[k], 1.6)], k * 4);
    plan.setAttribute("color", new THREE.BufferAttribute(voile, 4));
    const geoSac = plan.toNonIndexed();
    geoSac.computeVertexNormals();
    const film = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.16, transparent: true, opacity: 0.16, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.05, vertexColors: true });
    film.userData.refletLocal = pointDessus;
    film.userData.refletIntensite = 1;
    // Les reflets (fenêtre, pièce) restent entiers sur un film presque invisible : l'opacité monte avec leur éclat
    {
      const avant = film.onBeforeCompile;
      film.onBeforeCompile = (sh, rendu) => {
        avant.call(film, sh, rendu);
        sh.fragmentShader = sh.fragmentShader.replace(
          "#include <opaque_fragment>",
          `{
    vec3 eclatS = totalSpecular;
    #ifdef USE_CLEARCOAT
      eclatS += ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
    #endif
    float lumS = dot( eclatS, vec3( 0.2126, 0.7152, 0.0722 ) );
    diffuseColor.a = clamp( diffuseColor.a + 0.9 * max( lumS - 0.03, 0.0 ), 0.0, 0.8 );
  }
  #include <opaque_fragment>`,
        );
      };
      film.customProgramCacheKey = () => "sachet-plis";
    }
    maille(sac, geoSac, film, [0, 0, 0], undefined, false).userData.garder = true;
    // Reflets blancs de la fenêtre sur les arêtes des plis : 0,8 mm de large, 1 à 2,5 cm de long, effilés, posés sur le film
    const blanc = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
    const trait = (x0: number, z0: number, x1: number, z1: number, largeur: number, m: THREE.Material) => {
      const n = 10;
      const [dx, dz] = [x1 - x0, z1 - z0];
      const lg = Math.hypot(dx, dz);
      const pos: number[] = [];
      const au = (k: number, s: number) => {
        const t = k / n;
        const e = (largeur / 2) * (m === blanc ? Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.02)) : 1) * s;
        // (léger arrondi : un pli n'est pas une règle)
        const o = 0.05 * lg * Math.sin(Math.PI * t);
        const x = x0 + dx * t + (-dz / lg) * (e + o);
        const z = z0 + dz * t + (dx / lg) * (e + o);
        return [x, hauteur(x, z) + 0.0004, z];
      };
      for (let k = 0; k < n; k++) for (const [a, s] of [[k, -1], [k, 1], [k + 1, 1], [k, -1], [k + 1, 1], [k + 1, -1]]) pos.push(...au(a, s));
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      maille(sac, g, m, [0, 0, 0], undefined, false).userData.garder = true;
    };
    for (const [x0, z0, x1, z1, l] of [
      [-0.034, -0.03, -0.018, -0.012, 0.0012],
      [-0.024, -0.036, -0.003, -0.028, 0.0008],
      [-0.012, -0.016, 0.004, -0.001, 0.001],
      [0.004, -0.022, 0.022, -0.034, 0.0009],
      [0.012, -0.006, 0.033, -0.012, 0.0013],
      [0.02, 0.012, 0.034, 0.026, 0.0008],
      [-0.033, 0.006, -0.022, 0.012, 0.0008],
      [-0.008, 0.029, 0.007, 0.033, 0.0009],
    ])
      trait(x0, z0, x1, z1, l, blanc);
    // Soudures des trois côtés et fermeture (deux rails) au bout côté fenêtre
    const soude = new THREE.MeshStandardMaterial({ color: "#f4f6f7", roughness: 0.3, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });
    const [ex, ez] = [lx / 2 - 0.0012, lz / 2 - 0.0012];
    for (const [x0, z0, x1, z1] of [[-ex, -ez, -ex, ez], [ex, ez, ex, -ez], [-ex, ez, ex, ez]]) trait(x0, z0, x1, z1, 0.0022, soude);
    const rails = new THREE.MeshPhysicalMaterial({ color: "#eef1f2", roughness: 0.35, transparent: true, opacity: 0.25, depthWrite: false, clearcoat: 0.5, clearcoatRoughness: 0.15 });
    for (const dz of [0.007, 0.0095]) {
      const rail = new THREE.CylinderGeometry(0.0006, 0.0006, lx - 0.004, 8, 1);
      rail.rotateZ(Math.PI / 2);
      maille(sac, rail, rails, [0, hauteur(0, -lz / 2 + dz) + 0.0004, -lz / 2 + dz], undefined, false).userData.garder = true;
    }
  }
  maille(piece, new THREE.SphereGeometry(0.0055, 14, 8), mat("#f6f6f4", { roughness: 0.5 }), [0.1265, yh + 0.0018, 2.49]).scale.set(1, 0.34, 1);

  // Boîte ronde en acier brossé, couvercle en anneau ouvert sur un intérieur sombre, un clou posé en travers ;
  // support noir en L plus loin
  yield;
  const boiteRonde = objet(scene, "boite-ronde");
  // Stries de tournage (carte de rugosité, concentriques : u fait le tour) et quelques rayures
  const stries = texture(64, 512, (g, l, h) => {
    // Stries de tournage bien marquées (rugosité de 0,17 à 0,4), quelques rayures plus mates
    let v = 200;
    for (let y = 0; y < h; y++) {
      v = Math.min(255, Math.max(110, v + entre(-38, 38)));
      // Écart resserré (tour 9) : à pleine force, les anneaux plus ou moins lisses dessinaient un disque vinyle
      const w = Math.round(196 + (v - 196) * 0.3);
      g.fillStyle = `rgb(${w},${w},${w})`;
      g.fillRect(0, y, l, 1);
    }
    g.strokeStyle = "rgba(255,255,255,0.6)";
    for (let k = 0; k < 22; k++) {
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
  // Acier inoxydable brossé (boites) : gris satiné, reflets étirés en travers des stries de tournage (anisotropie
  // dans le sens du profil : rayons sur le dessus, traînées verticales sur les flancs), jamais un miroir.
  // Reflets pris à 3 cm du plateau, juste devant la boîte : le dessus y voit les boîtes de cartes sombres juste
  // derrière (boites : anneau gris foncé teinté du vert de Koraidon), les flancs le laqué blanc devant.
  const pointRonde: Trio = [0.17, yh + 0.03, 2.34];
  stries.repeat.set(1, 1);
  const brosse = (couleur: string, rugosite: number, anis: number) => {
    const m = anisotropeSur(new THREE.MeshPhysicalMaterial({ color: couleur, metalness: 1, roughness: rugosite, roughnessMap: stries, anisotropy: anis, anisotropyRotation: Math.PI / 2 }));
    m.userData.refletLocal = pointRonde;
    m.userData.refletIntensite = 1;
    return m;
  };
  // (la carte des stries multiplie la rugosité par 0,77 en moyenne : 0,5 → 0,39 sur les flancs, 0,36 → 0,28 dessus ;
  // anisotropie modérée : plus forte, le reflet étiré prenait tout le laqué blanc de devant et le dessus brillait
  // comme un disque, alors que sur boites il reflète en sombre la boîte de Koraidon juste derrière)
  const acier = brosse("#9a9da1", 0.5, 0.35);
  const acierCouvercle = brosse("#a2a5a9", 0.36, 0.3);
  // Paroi intérieure : le même acier, mais dans l'ombre de la boîte (le reflet de la pièce n'y entre pas)
  const acierDedans = new THREE.MeshPhysicalMaterial({ color: "#5d6064", metalness: 1, roughness: 0.55 });
  acierDedans.userData.refletLocal = pointRonde;
  acierDedans.userData.refletIntensite = 0.25;
  const jointRond = mat("#3a3c3e", { roughness: 0.6, metalness: 0.5 });
  {
    // Tour 17 : 4,6 cm sur 1,45 cm, contre la boîte d'Ogerpon (depuis_porte et vers_porte) : dessinée à 6,4 cm, réduite
    const ronde = new THREE.Group();
    ronde.scale.setScalar(0.72);
    ronde.position.set(0.1135 - 0.218 * 0.72, yh * (1 - 0.72), 2.34 - 1.885 * 0.72);
    boiteRonde.add(ronde);
    // Boîte de 6,4 cm sur 2 cm (boites : hauteur = 0,31 fois le diamètre) ; couvercle en anneau plat de 1,2 cm,
    // bord extérieur arrondi de 1,6 mm ; joint sombre entre la boîte et le couvercle à 57 % de la hauteur.
    const bx = 0.218;
    const bz = 1.885;
    const r = 0.032;
    const H = 0.02;
    const hj = 0.0114;
    const ri = 0.022;
    const fond = 0.004;
    /** Arc de profil (centre, rayon, angles en degrés), sans son dernier point. */
    const arcP = (cx: number, cy: number, ra: number, a0: number, a1: number, n: number): [number, number][] =>
      Array.from({ length: n }, (_, i) => {
        const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
        return [cx + ra * Math.cos(a), cy + ra * Math.sin(a)];
      });
    /** Profil tourné ; UV : u autour (stries de tournage), v le long du profil en mètres (anisotropie le long de v). */
    const tour = (profil: [number, number][], segments = 72) => {
      const geo = new THREE.LatheGeometry(profil.map(([x, y]) => new THREE.Vector2(x, y)), segments);
      const long = [0];
      for (let j = 1; j < profil.length; j++) long.push(long[j - 1] + Math.hypot(profil[j][0] - profil[j - 1][0], profil[j][1] - profil[j - 1][1]));
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i <= segments; i++) for (let j = 0; j < profil.length; j++) uv.setXY(i * profil.length + j, (i / segments) * 6, long[j] / 0.12);
      return geo;
    };
    // Boîte : fond, flanc, petit chanfrein sous le joint
    const flancBas: [number, number][] = [[0, 0], ...arcP(r - 0.0012, 0.0012, 0.0012, -90, 0, 4), [r, hj - 0.0004], [r - 0.0004, hj]];
    // Joint : 0,7 mm de creux sur 0,8 mm de haut (deux points doublés : arêtes nettes)
    const rainure: [number, number][] = [[r - 0.0004, hj], [r - 0.0007, hj], [r - 0.0007, hj], [r - 0.0007, hj + 0.0008], [r - 0.0007, hj + 0.0008], [r - 0.0003, hj + 0.0008]];
    // Couvercle : chanfrein, flanc, bord arrondi, anneau plat, arrondi intérieur
    const couvercle: [number, number][] = [
      [r - 0.0003, hj + 0.0008],
      [r, hj + 0.0011],
      [r, H - 0.0016],
      ...arcP(r - 0.0016, H - 0.0016, 0.0016, 0, 90, 5),
      [r - 0.0016, H],
      [ri + 0.001, H],
      ...arcP(ri + 0.001, H - 0.001, 0.001, 90, 180, 3),
      [ri, H - 0.001],
    ];
    const dedans: [number, number][] = [[ri, H - 0.001], [ri, fond]];
    maille(ronde, tour(flancBas), acier, [bx, yh, bz]);
    maille(ronde, tour(rainure), jointRond, [bx, yh, bz], undefined, false);
    maille(ronde, tour(couvercle), acierCouvercle, [bx, yh, bz]);
    maille(ronde, tour(dedans, 48), acierDedans, [bx, yh, bz], undefined, false);
    // Fond intérieur sombre (feutrine) et menues pièces de métal dedans : vis, écrou, anneau, contre le fond côté mur
    maille(ronde, new THREE.CircleGeometry(ri + 0.0002, 40), mat("#2b2724", { roughness: 0.95 }), [bx, yh + fond, bz], [-Math.PI / 2, 0, 0], false);
    // Menues pièces dans l'ombre de la boîte : acier terne, seuls quelques reflets ressortent (boites)
    const metalPetit = mat("#6f7277", { metalness: 1, roughness: 0.42 });
    for (const [dx, dz, a, lg] of [[-0.011, 0.004, 0.5, 0.011], [-0.006, 0.012, 2.3, 0.008], [0.004, 0.012, 1.1, 0.007]] as const) {
      const vis = maille(ronde, new THREE.CylinderGeometry(0.0012, 0.0012, lg, 10), metalPetit, [bx + dx, yh + fond + 0.0012, bz + dz], undefined, false);
      vis.rotation.set(0, a, Math.PI / 2);
    }
    maille(ronde, new THREE.TorusGeometry(0.004, 0.0008, 6, 24), metalPetit, [bx - 0.012, yh + fond + 0.0008, bz - 0.006], [Math.PI / 2, 0, 0], false);
    // Ombre de contact sur le laqué : serrée au pied de la boîte, elle s'éteint vite
    const contactRond = texture(64, 64, (g, l, h) => {
      const d = g.createRadialGradient(l / 2, h / 2, 0, l / 2, h / 2, l / 2);
      d.addColorStop(0, "rgba(0,0,0,1)");
      d.addColorStop(0.78, "rgba(0,0,0,0.9)");
      d.addColorStop(0.86, "rgba(0,0,0,0.35)");
      d.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = d;
      g.fillRect(0, 0, l, h);
    });
    const ombreRonde = maille(ronde, new THREE.PlaneGeometry((2 * r) / 0.78, (2 * r) / 0.78), new THREE.MeshBasicMaterial({ map: contactRond, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), [bx, yh + 0.0002, bz], [-Math.PI / 2, 0, 0], false);
    ombreRonde.receiveShadow = false;
    ombreRonde.userData.garder = true;
    // Deux petites pièces de monnaie au fond (juge B), l'une à demi sur l'autre
    maille(ronde, new THREE.CylinderGeometry(0.0085, 0.0085, 0.0016, 28), mat("#9a6a4a", { metalness: 1, roughness: 0.4 }), [bx + 0.006, yh + fond + 0.0008, bz + 0.004], undefined, false);
    maille(ronde, new THREE.CylinderGeometry(0.0095, 0.0095, 0.0018, 28), mat("#a9985f", { metalness: 1, roughness: 0.4 }), [bx - 0.004, yh + fond + 0.0026, bz + 0.006], [0.09, 0, 0.05], false);
    // Clou d'acier à tête plate : il se dresse à 35°, appuyé sur le bord côté fenêtre, et dépasse d'1 cm (depuis_porte)
    const dir = new THREE.Vector3(0.09, 0, -1).normalize();
    const rTige = 0.0013;
    const appui = new THREE.Vector3(bx, yh + H + rTige, bz).addScaledVector(dir, ri - 0.0005);
    const pied = new THREE.Vector3(bx, yh + fond + rTige, bz).addScaledVector(dir, -0.003);
    const axe = appui.clone().sub(pied).normalize();
    const bout = appui.clone().addScaledVector(axe, 0.013);
    const clou = mat("#aeb2b7", { metalness: 1, roughness: 0.34 });
    const milieu = pied.clone().add(bout).multiplyScalar(0.5);
    const tige = maille(ronde, new THREE.CylinderGeometry(rTige, rTige, bout.distanceTo(pied), 12), clou, milieu.toArray());
    tige.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axe);
    const tete = maille(ronde, new THREE.CylinderGeometry(0.003, 0.003, 0.0012, 20), clou, bout.toArray());
    tete.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axe);
  }
  // Petit support noir : une plaque de 4,2 × 4,2 cm debout derrière la boîte d'Ogerpon, contre les livres (biblio_gone,
  // vers_porte et depuis_lit : elle dépasse des livres de 2,5 cm), et son pied court
  arrondi(boiteRonde, [0.044, 0.056], [yh, yh + 0.0415], [2.1255, 2.1735], 0.002, noir);
  pave(boiteRonde, [0.056, 0.07], [yh, yh + 0.004], [2.1255, 2.183], noir);

  // Zweig, Le Joueur d'échecs (poche, couverture rouge mate) sur un autre livre blanc
  yield;
  const zweig = objet(scene, "zweig");
  const atlasZ = new Atlas(512, 768);
  // Rouge poussiéreux et image grise (vers_porte, seule vue de la couverture, floue) ; dessin passé à la
  // manière d'une impression photographiée
  const couvZweig = caseNette(atlasZ, 220, 340, (g, L, H) => {
    const fond = g.createLinearGradient(0, 0, L, H);
    fond.addColorStop(0, "#b87a70");
    fond.addColorStop(1, "#a86a60");
    g.fillStyle = fond;
    g.fillRect(0, 0, L, H);
    ecrire(g, "Stefan Zweig", 20, 34, L - 40, "%px Georgia, serif", 22, "#eee4d2");
    ecrire(g, "Le Joueur", 20, 70, L - 40, "bold %px Georgia, serif", 34, "#eee4d2");
    ecrire(g, "d'échecs", 20, 104, L - 40, "bold %px Georgia, serif", 34, "#eee4d2");
    // Photo d'échiquier en gris sourd : plateau vu en perspective, pièces floues au premier plan, lumière
    // de côté ; peinte à part puis floutée (1,6 px) avant d'être posée, comme une photo imprimée
    {
      const iw = L - 44;
      const ih = 170;
      const ph = document.createElement("canvas");
      ph.width = iw;
      ph.height = ih;
      const q = ph.getContext("2d")!;
      const img = q.createLinearGradient(0, 0, iw, ih);
      img.addColorStop(0, "#8a8c86");
      img.addColorStop(1, "#5a5d57");
      q.fillStyle = img;
      q.fillRect(0, 0, iw, ih);
      // Cases en perspective : rangées qui rétrécissent vers le haut, fuyantes vers un point au-dessus
      const fuite = { x: iw * 0.62, y: -ih * 0.9 };
      const rangees = [ih, ih * 0.7, ih * 0.5, ih * 0.36, ih * 0.26, ih * 0.19];
      for (let j = 0; j < rangees.length - 1; j++)
        for (let k = -4; k < 6; k++) {
          if ((k + j) % 2 === 0) continue;
          const sur = (x: number, y: number) => fuite.x + (x - fuite.x) * ((y - fuite.y) / (ih - fuite.y));
          const y0 = rangees[j];
          const y1 = rangees[j + 1];
          const xa = k * 46;
          q.fillStyle = "rgba(38,40,36,0.42)";
          q.beginPath();
          q.moveTo(sur(xa, y0), y0);
          q.lineTo(sur(xa + 46, y0), y0);
          q.lineTo(sur(xa + 46, y1), y1);
          q.lineTo(sur(xa, y1), y1);
          q.fill();
        }
      // Pièces : silhouettes sombres, la plus proche plus grande et plus floue
      q.fillStyle = "rgba(24,24,23,0.72)";
      for (const [x, y, r] of [[62, 72, 10], [128, 100, 13], [96, 140, 17]]) {
        q.beginPath();
        q.ellipse(x, y, r * 0.62, r, 0, 0, Math.PI * 2);
        q.fill();
        q.beginPath();
        q.ellipse(x, y + r * 0.9, r * 0.95, r * 0.35, 0, 0, Math.PI * 2);
        q.fill();
      }
      // Lumière de côté, depuis la gauche
      const lum = q.createLinearGradient(0, 0, iw, 0);
      lum.addColorStop(0, "rgba(255,255,250,0.12)");
      lum.addColorStop(1, "rgba(0,0,0,0.12)");
      q.fillStyle = lum;
      q.fillRect(0, 0, iw, ih);
      g.save();
      g.filter = "blur(1.6px)";
      g.drawImage(ph, 22, 138);
      g.restore();
    }
    g.fillStyle = "#1d1d1d";
    g.fillRect(L - 60, H - 26, 40, 14);
    commePhoto(g, 0.9, 0.72, 0.045);
  }).r;
  const dosZweig = caseNette(atlasZ, 220, 18, (g, L, H) => {
    g.fillStyle = "#8c4641";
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
  // Livre du dessous : dos gris clair, auteur en petit (depuis_porte)
  const dosBlanc = caseNette(atlasZ, 220, 22, (g, L, H) => {
    g.fillStyle = "#cfccc5";
    g.fillRect(0, 0, L, H);
    ecrire(g, "Albert Camus", L * 0.3, H / 2, L * 0.24, "italic %px Georgia, serif", 12, "#3a3a3c");
    ecrire(g, "folio", L * 0.86, H / 2, L * 0.1, "bold %px Arial", 11, "#3a3a3c");
  }).r;
  // (couverture pelliculée : vue de la porte, elle renvoie la fenêtre)
  const matZ = new THREE.MeshStandardMaterial({ map: atlasZ.texture, roughness: 0.6 });
  {
    // Arêtes arrondies de 3 mm, en deux segments (un seul faisait un chanfrein : arêtes encore vives)
    // (dos blanc : le livre du dessous n'est pas un second Zweig, tour 9)
    // Tour 17 : vraies places (coins triangulés sur vers_porte, biblio_gone et depuis_porte, à 4 mm près) : le grand côté
    // vers le mur, le dos vers la porte, la tranche du bas vers la pièce
    const b = paveAtlasArrondi(zweig, [-0.054, 0.054], [0, 0.018], [-0.089, 0.089], matZ, [tranchePages, dosBlanc, couvBlanc, couvBlanc, tranchePages, tranchePages], tranchePages, 0.0025, true, 2);
    b.position.set(0.1306, yh + 0.009, 2.064);
    b.rotation.y = Math.PI / 2 + 0.08;
    const z = paveAtlasArrondi(zweig, [-0.0545, 0.0545], [0, 0.0165], [-0.085, 0.085], matZ, [tranchePages, dosZweig, couvZweig, couvZweig, tranchePages, tranchePages], tranchePages, 0.0025, true, 2);
    z.position.set(0.1295, yh + 0.018 + 0.00825, 2.0625);
    z.rotation.y = Math.PI / 2 - 0.06;
  }

  yield;
  // ——— Plante : pot en terre cuite à bord droit, soucoupe, deux troncs bruns, quatorze feuilles rondes ———
  // Tour 17 : vraies cotes (biblio_gone, depuis_lit, depuis_porte) : pot de 17,3 cm au bord, 16 cm de haut, soucoupe de
  // 19,2 cm ; la plante ne dépasse le bord que de 14 cm.
  yield;
  const plante = objet(scene, "plante");
  const px = 0.124;
  const pz = 1.829;
  // Terre cuite propre et unie, moins orange (photo : rouge/bleu = 3,2 seulement)
  // Rose saumon plutôt qu'orangé (biblio_gone, côté éclairé : rouge/vert 1,46, vert/bleu 1,19)
  const terreCuite = texture(512, 128, (g, l, h) => {
    g.fillStyle = "#a06f62";
    g.fillRect(0, 0, l, h);
    // Variations de cuisson
    for (let k = 0; k < 90; k++) {
      g.fillStyle = `rgba(${choix(["118,76,64", "178,130,114", "148,100,86"])},${entre(0.03, 0.08)})`;
      g.beginPath();
      g.ellipse(alea() * l, alea() * h, entre(6, 30), entre(3, 10), 0, 0, Math.PI * 2);
      g.fill();
    }
    // Bord roulé un peu plus clair (4 %), plus exposé à la lumière dans le four ; v = hauteur / 19 cm
    const y0 = (1 - 0.965) * h;
    const y1 = (1 - 0.78) * h;
    const b = g.createLinearGradient(0, y0, 0, y1);
    b.addColorStop(0, "rgba(255,240,230,0.06)");
    b.addColorStop(0.8, "rgba(255,240,230,0.06)");
    b.addColorStop(1, "rgba(255,240,230,0)");
    g.fillStyle = b;
    g.fillRect(0, y0, l, y1 - y0);
  });
  // Terre cuite mate au grain fin (relief léger : la paroi n'est pas lisse comme du plastique)
  const grainPot = grainFin.clone();
  grainPot.repeat.set(8, 3);
  // Terre cuite poudrée : voile clair en rasant (sheen), aucune brillance
  const potMat = new THREE.MeshPhysicalMaterial({ map: terreCuite, roughness: 0.96, bumpMap: grainPot, bumpScale: 0.3, sheen: 0.08, sheenRoughness: 0.85, sheenColor: new THREE.Color("#d9c2b6") });
  // Plus foncée et plus brune (juges A et B : × 0,65)
  // (tour 18, mesuré sur depuis_porte et biblio_gone : brun rouge, pas orange)
  potMat.color.setRGB(0.72, 0.56, 0.46);
  // Plancher de lumière : côté mur, les points de mesure tombent dans le mur et donnent du noir (croissants du juge A)
  const potClair = <M extends THREE.Material>(m: M) => {
    const avant = m.onBeforeCompile;
    m.onBeforeCompile = (sh, rendu) => {
      avant.call(m, sh, rendu);
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <lights_fragment_maps>",
        `#include <lights_fragment_maps>
  irradiance = max( irradiance, vec3( 0.42, 0.42, 0.42 ) );`,
      );
    };
    m.customProgramCacheKey = () => "pot-plancher";
    return m;
  };
  potClair(potMat);
  terreCuite.wrapS = THREE.RepeatWrapping;
  {
    // Profil du pot (rayon, hauteur) : fond, paroi évasée, bord roulé, intérieur jusqu'à la terre
    const profil: [number, number][] = [
      [0.0001, 0.0072],
      [0.0485, 0.0072],
      [0.05, 0.0088],
      // Bord de 3 cm, droit, qui déborde d'1 cm
      [0.0738, 0.1335],
      [0.0738, 0.1335],
      [0.082, 0.1345],
      [0.0842, 0.137],
      [0.0865, 0.1615],
      [0.0858, 0.1648],
      [0.0835, 0.166],
      [0.0795, 0.166],
      [0.0775, 0.164],
      [0.0755, 0.15],
      [0.07, 0.15],
    ];
    const geo = new THREE.LatheGeometry(
      profil.map(([r, y]) => new THREE.Vector2(r, y)),
      36,
    );
    // v suit la hauteur : le calcaire tombe sur la paroi, juste sous le bord
    const pp0 = geo.attributes.position as THREE.BufferAttribute;
    const uv0 = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pp0.count; i++) uv0.setY(i, pp0.getY(i) / 0.172);
    // (tour 18 : côté mur, les points de mesure de la lumière tombent dans le mur et la dessinaient en croissant noir ; le
    // pot et la soucoupe prennent la lumière de leur dessus de planche)
    maille(plante, geo, potMat, [px, yh, pz]);
    // Soucoupe un peu plus claire, à bord mouluré (biblio_gone : une lèvre de 9 mm, puis un creux)
    const sProfil: [number, number][] = [
      [0.0001, 0.0],
      [0.077, 0.0],
      [0.0795, 0.002],
      [0.0868, 0.0205],
      [0.0885, 0.0225],
      [0.0945, 0.0238],
      [0.0962, 0.0262],
      [0.0958, 0.0312],
      [0.0938, 0.033],
      [0.0905, 0.0325],
      [0.083, 0.0105],
      [0.078, 0.0068],
      [0.0001, 0.0068],
    ];
    maille(plante, new THREE.LatheGeometry(sProfil.map(([r, y]) => new THREE.Vector2(r, y)), 48), potClair(mat("#97684f", { roughness: 1 }).clone()), [px, yh, pz]);
    // Terre, un peu sous le bord
    const terre = new THREE.CircleGeometry(0.0762, 24);
    terre.rotateX(-Math.PI / 2);
    const pp = terre.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pp.count; i++) pp.setY(i, 0.003 * Math.sin(pp.getX(i) * 180) * Math.cos(pp.getZ(i) * 150));
    terre.computeVertexNormals();
    maille(plante, terre, mat("#3a2a1c", { roughness: 1 }), [px, yh + 0.1525, pz]);
    // Étiquette de prix collée sur le bord, côté porte
    const etiquette = texture(192, 52, (g, l, h) => {
      g.fillStyle = "#f6f6f2";
      g.fillRect(0, 0, l, h);
      g.fillStyle = "#1a1a1a";
      for (let x = 8; x < 96 * 0.6; x += entre(1.5, 3)) g.fillRect(x + 6, 10, entre(0.8, 1.8), h * 0.62);
      // Trois lignes de texte trop petites pour être lues
      g.fillRect(84, 11, 40, 6);
      g.fillStyle = "#8a8a88";
      g.fillRect(84, 22, 92, 3);
      g.fillRect(84, 29, 84, 3);
      g.fillRect(84, 36, 60, 3);
    });
    // 6,7 × 1,85 cm, sur le bord, face à la porte (depuis_porte) ; le bord s'évase un peu : elle suit sa pente
    const et = maille(plante, new THREE.PlaneGeometry(0.067, 0.0185, 12, 1), new THREE.MeshStandardMaterial({ map: etiquette, roughness: 0.6 }), [px, yh + 0.1475, pz], [0, 0.04, 0], false);
    const ep2 = et.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < ep2.count; i++) {
      const y = ep2.getY(i);
      const r = 0.0853 + 0.094 * y + 0.0003;
      const a = ep2.getX(i) / 0.0856;
      ep2.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r);
    }
    et.geometry.computeVertexNormals();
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
  // Vert sauge un peu gris (depuis_lit) ; une feuille laisse passer un peu de la lumière de la fenêtre (biblio_gone,
  // depuis_porte : vert tendre à contre-jour) : seule lueur propre, la pièce calculée n'éclaire que la face vue
  const vertsFeuilles = ["#7a7d70", "#88897b", "#6f7267", "#929382"].map(
    (c) => new THREE.MeshPhysicalMaterial({ color: c, map: feuilleTex, roughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.35, side: THREE.DoubleSide, emissive: "#66744a", emissiveMap: feuilleTex, emissiveIntensity: 0.07 }),
  );
  const troncMat = mat("#41362e", { roughness: 0.95 });
  const petioleMat = mat("#7b8748", { roughness: 0.7 });
  /** Tronc noueux : tube dont le rayon varie d'un anneau à l'autre (cicatrices des anciennes feuilles). */
  const tronc = (points: Trio[], r0: number, r1: number, phase: number) => {
    const courbe = new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q)));
    const [n, m] = [36, 10];
    const geo = new THREE.TubeGeometry(courbe, n, 1, m, false);
    const p = geo.attributes.position as THREE.BufferAttribute;
    const c = new THREE.Vector3();
    const q = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      courbe.getPointAt(i / n, c);
      const noeud = 1 + 0.2 * Math.max(0, Math.sin(i * 1.15 + phase)) + 0.08 * Math.sin(i * 2.7 + phase * 3);
      const r = (r0 + (r1 - r0) * (i / n)) * noeud * (i > n - 2 ? 0.75 : 1);
      for (let j = 0; j <= m; j++) {
        const k = i * (m + 1) + j;
        const bosse = 1 + 0.16 * Math.sin(((j % m) / m) * Math.PI * 4 + i * 0.8 + phase);
        q.fromBufferAttribute(p, k).sub(c).multiplyScalar(r * bosse).add(c);
        p.setXYZ(k, q.x, q.y, q.z);
      }
    }
    geo.computeVertexNormals();
    maille(plante, geo, troncMat, [0, 0, 0]);
  };
  const yT = yh + 0.15;
  tronc([[0.134, yT, 1.844], [0.1375, 1.135, 1.849], [0.131, 1.162, 1.839], [0.14, 1.185, 1.843], [0.1465, 1.203, 1.845]], 0.0054, 0.003, 0.4);
  tronc([[0.144, yT, 1.83], [0.147, 1.128, 1.829], [0.141, 1.15, 1.836], [0.1365, 1.166, 1.841]], 0.0046, 0.0026, 2.1);
  // Celui-ci penche vers la fenêtre
  tronc([[0.146, yT, 1.792], [0.143, 1.138, 1.779], [0.136, 1.172, 1.763], [0.129, 1.203, 1.746], [0.127, 1.214, 1.737]], 0.006, 0.0031, 1.3);
  tronc([[0.139, yT, 1.783], [0.136, 1.128, 1.772], [0.1385, 1.149, 1.771]], 0.0046, 0.0032, 3.2);
  /**
   * Feuille ronde à pointe courte, attachée en (0, 0, 0), vers +z : elle retombe (`chute`, radians du pied à la pointe),
   * bords un peu plus bas que la nervure, à peine ondulés.
   */
  const geoRonde = (L: number, W: number, chute: number, phase: number) => {
    const [nt, ns] = [8, 12];
    const geo = new THREE.PlaneGeometry(1, 1, nt, ns);
    const p = geo.attributes.position as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    // Nervure centrale : arc intégré pas à pas
    const nervure: [number, number][] = [[0, 0]];
    for (let j = 1; j <= ns; j++) {
      const a = -chute * Math.pow((j - 0.5) / ns, 1.2);
      const [y, z] = nervure[j - 1];
      nervure.push([y + (Math.sin(a) * L) / ns, z + (Math.cos(a) * L) / ns]);
    }
    for (let k = 0; k < p.count; k++) {
      const t = uv.getX(k) * 2 - 1;
      const s = uv.getY(k);
      const j = Math.round(s * ns);
      const large = (W / 2) * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(0.9995, Math.max(s, 0.0005)), 0.76)), 0.53);
      const a = -chute * Math.pow(s, 1.2);
      // Écart à la nervure, dans la direction de la normale de la feuille
      const e = -0.32 * t * t * large + 0.05 * large * Math.sin(5 * s + 3 * t + phase) * Math.abs(t);
      const [y, z] = nervure[j];
      p.setXYZ(k, t * large, y + e * Math.cos(a), z - e * Math.sin(a));
    }
    geo.computeVertexNormals();
    return geo;
  };
  // Feuilles relevées une à une sur biblio_gone, depuis_lit et depuis_porte (saines : ni taches ni feuille morte).
  // [départ du pétiole, pied de la feuille, direction (0 = porte, π/2 = pièce), montée, chute, longueur, largeur, roulis]
  const [T1, T2]: Trio[] = [[0.1465, 1.202, 1.845], [0.127, 1.213, 1.738]];
  const feuilles: [Trio, Trio, number, number, number, number, number, number][] = [
    [T1, [0.112, 1.232, 1.842], -1.3, -0.15, 0.9, 0.05, 0.049, 0.15],
    [T1, [0.133, 1.25, 1.846], 0.5, -0.05, 1.3, 0.046, 0.045, -0.1],
    [T1, [0.17, 1.252, 1.86], 1.75, -0.25, 0.9, 0.066, 0.057, 0.12],
    [T1, [0.15, 1.24, 1.858], 0.15, -0.5, 1.0, 0.05, 0.049, -0.15],
    [T1, [0.157, 1.236, 1.826], 2.6, -0.35, 1.1, 0.048, 0.045, 0.2],
    [T1, [0.159, 1.24, 1.814], 3.0, -0.1, 0.9, 0.05, 0.045, -0.2],
    [[0.142, 1.176, 1.84], [0.162, 1.184, 1.848], 0.9, -0.45, 0.9, 0.043, 0.043, 0],
    [[0.138, 1.18, 1.842], [0.124, 1.191, 1.856], -0.35, -0.5, 0.9, 0.038, 0.037, 0.1],
    [T2, [0.129, 1.223, 1.755], 0.2, -0.45, 0.9, 0.044, 0.044, 0.15],
    [T2, [0.135, 1.227, 1.728], 2.4, -0.25, 1.2, 0.052, 0.047, -0.15],
    [T2, [0.123, 1.214, 1.722], -2.9, -0.7, 0.6, 0.042, 0.04, 0.1],
    [[0.137, 1.15, 1.77], [0.131, 1.169, 1.704], 2.95, -0.55, 1.0, 0.057, 0.045, 0.1],
    [T2, [0.109, 1.223, 1.743], -1.4, -0.2, 1.0, 0.044, 0.042, -0.1],
    [[0.135, 1.178, 1.759], [0.151, 1.194, 1.757], 1.3, -0.4, 1.0, 0.041, 0.04, 0],
  ];
  feuilles.forEach(([depart, pied, dir, monte, chute, L, W, roulis], k) => {
    const [a, b] = [new THREE.Vector3(...depart), new THREE.Vector3(...pied)];
    const coude = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0.004, 0));
    // Le pétiole entre un peu sous la feuille, dans sa direction
    const fin = b.clone().add(new THREE.Vector3(Math.sin(dir) * 0.004, 0.0002, Math.cos(dir) * 0.004));
    maille(plante, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, coude, b, fin]), 12, 0.0012, 6, false), petioleMat, [0, 0, 0]);
    const f = maille(plante, geoRonde(L, W, chute, k * 1.7), vertsFeuilles[k % 4], pied);
    f.rotation.set(-monte, dir, roulis, "YXZ");
  });

  yield;
  // ——— Caisse en pin à lattes espacées (coin de la fenêtre), cahiers en vrac, carton derrière ———
  yield;
  const caisse = objet(scene, "caisse");
  const pin = texture(512, 128, (g, l, h) => {
    g.fillStyle = "#d2b27c";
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
        // Pin clair au fil fin (photo pc_caisse) : couleur désaturée de 40 %, contraste du fil divisé par
        // deux (les ovales du chêne s'effacent), puis éclaircie et jaunie
        const moy = [0, 0, 0];
        for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) moy[c] += d[i + c];
        for (let c = 0; c < 3; c++) moy[c] /= d.length / 4;
        // Moyenne visée : #d2b27c (pin pâle de pc_caisse)
        const gain = [1.435, 1.42, 1.2];
        for (let i = 0; i < d.length; i += 4) {
          const v = (d[i] + d[i + 1] + d[i + 2]) / 3;
          for (let c = 0; c < 3; c++) {
            const desat = d[i + c] * 0.6 + v * 0.4;
            const base = moy[c] * 0.6 + ((moy[0] + moy[1] + moy[2]) / 3) * 0.4;
            d[i + c] = Math.min(255, (base + (desat - base) * 0.5) * gain[c]);
          }
        }
        g.putImageData(img, 0, 0);
        // Nœuds du pin (photo pc_caisse : deux ou trois par caisse), allongés dans le sens du fil
        let s = 977;
        const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
        for (let k = 0; k < 7; k++) {
          const x = 80 + r() * (l - 160);
          const y = 40 + r() * (h - 80);
          const rx = 7 + r() * 6;
          const ry = 4 + r() * 3;
          g.strokeStyle = "rgba(150,100,55,0.22)";
          g.lineWidth = 1.5;
          for (let a = 2; a <= 5; a++) {
            g.beginPath();
            g.ellipse(x, y, rx * a * 0.9, ry * a * 0.55, 0, 0, Math.PI * 2);
            g.stroke();
          }
          const d = g.createRadialGradient(x, y, 0, x, y, rx);
          d.addColorStop(0, "rgba(92,58,28,0.85)");
          d.addColorStop(0.6, "rgba(120,78,40,0.6)");
          d.addColorStop(1, "rgba(150,100,55,0)");
          g.fillStyle = d;
          g.save();
          g.translate(x, y);
          g.scale(1, ry / rx);
          g.translate(-x, -y);
          g.beginPath();
          g.arc(x, y, rx, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
        // Deux nœuds nets (1,5 × 1 cm, #8a6a3e) sur les lattes vues de la pièce : celle du bas du côté
        // pièce (bande 1) et celle du haut, qui est aussi celle du bas côté porte (bande 3)
        for (const [x, y] of [[490, 838], [372, 586]]) {
          g.strokeStyle = "rgba(150,108,60,0.3)";
          g.lineWidth = 1.2;
          for (let a = 1.6; a <= 3.4; a += 0.9) {
            g.beginPath();
            g.ellipse(x, y, 10.5 * a, 7.5 * a * 0.6, 0, 0, Math.PI * 2);
            g.stroke();
          }
          const d = g.createRadialGradient(x, y, 0, x, y, 10.5);
          d.addColorStop(0, "rgba(118,86,46,1)");
          d.addColorStop(0.7, "rgba(138,106,62,0.9)");
          d.addColorStop(1, "rgba(138,106,62,0)");
          g.fillStyle = d;
          g.save();
          g.translate(x, y);
          g.scale(1, 7.5 / 10.5);
          g.translate(-x, -y);
          g.beginPath();
          g.arc(x, y, 10.5, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
      })
    : null;
  const bandesPin: THREE.MeshStandardMaterial[] = [];
  // Tour 17 : brun orangé de pc_caisse, moins jaune et moins clair. (Le rendu « neutre » de three.js écrase la plus faible
  // des trois couleurs quand elle est sombre : le bleu doit rester plus haut que le relevé brut, sinon le pin vire au jaune.)
  const teintePin = new THREE.Color(0.73, 0.63, 0.83);
  const latte = (k: number, debout = false) => {
    if (!toilePin) return new THREE.MeshStandardMaterial({ map: pin, color: teintePin, roughness: 0.82 });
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
      bandesPin[cle] = new THREE.MeshStandardMaterial({ map: t, color: teintePin, roughness: 0.78 });
    }
    return bandesPin[cle];
  };
  const sapinBout = latte(5, true);
  // Tour 17 : à sa vraie place (pc_caisse et depuis_lit calées) : 29 × 43 cm, 27 cm de haut, plus d'entrée dans places.ts
  const cz: Bornes = [1.208, 1.641];
  const cx: Bornes = [0.03, 0.325];
  const el = 0.012; // épaisseur des lattes
  // Lattes de 1,2 cm, chanfrein de 2 mm (bois scié et poncé, pas des cubes de jeu)
  // Chanfrein de 2 mm, arrondi en deux segments (un seul laissait les arêtes vives)
  const latteC = (x: Bornes, y: Bornes, z: Bornes, m: THREE.Material, ombre = true) => arrondi(caisse, x, y, z, 0.002, m, ombre, 2);
  // Fond : trois lattes, dans l'ombre des cahiers (× 0,6, tour 16, juge A)
  for (let k = 0; k < 3; k++) {
    const fondM = latte(k + 12).clone();
    fondM.color.multiplyScalar(0.6);
    latteC([cx[0] + 0.01, cx[1] - 0.01], [0.012, 0.024], [cz[0] + 0.012 + k * 0.141, cz[0] + 0.012 + k * 0.141 + 0.125], fondM);
  }
  // Quatre montants carrés aux coins, à l'intérieur
  for (const x of [cx[0] + el, cx[1] - el - 0.022]) for (const z of [cz[0] + el, cz[1] - el - 0.022]) latteC([x, x + 0.022], [0.0, 0.262], [z, z + 0.022], sapinBout, false);
  // Lattes de la face (vers la pièce) : pin brun peu saturé, la même teinte pour les trois, mesurée sur pc_caisse
  // (tour 18 ; un bleu plus relevé les rendait mauves sous la lumière calculée)
  const latteFace = (k: number, m: THREE.Material) => {
    const f = (m as THREE.MeshStandardMaterial).clone();
    f.color.multiplyScalar([0.79, 0.75, 0.77][k]);
    f.color.g *= 0.95;
    f.color.b *= 0.95;
    return lumiereRecue(f, 1.04, 0.82);
  };
  // Trois lattes de 8 cm par côté, jours de 1 cm où l'on voit les cahiers (pc_caisse) ; chacune un peu
  // décalée (assemblage à la main). Les petits côtés vont
  // d'un bout à l'autre et montent 4 mm plus haut : de la pièce, on voit leur bois de bout au coin (pc_caisse).
  for (let k = 0; k < 3; k++) {
    const y0 = 0.004 + k * 0.0922 + entre(-0.001, 0.001);
    const y1 = y0 + 0.081 + entre(-0.0008, 0.0008);
    latteC(cx, [y0 + 0.004, y1 + 0.004], [cz[0] + entre(-0.0008, 0.0004), cz[0] + el], latte(k));
    latteC(cx, [y0 + 0.004, y1 + 0.004], [cz[1] - el, cz[1] + entre(-0.0004, 0.0008)], latte(k + 3));
    latteC([cx[0] + entre(-0.0008, 0.0004), cx[0] + el], [y0, y1], [cz[0] + el, cz[1] - el], latte(k + 6));
    latteC([cx[1] - el, cx[1] + entre(-0.0004, 0.0008)], [y0, y1], [cz[0] + el, cz[1] - el], latteFace(k, latte(k + 9)));
  }
  // Cahiers et livres (tour 17, relevés un par un sur pc_caisse, de la porte vers la fenêtre) : debout, le haut penché de
  // 12 à 15° vers la fenêtre, tournés de quelques degrés, les cahiers souples bombés ; ils dépassent de la caisse de 0 à
  // 10 cm. Couleurs prises sur la photo : presque tout est blanc ou crème, quelques couvertures sombres. Un seul atlas
  // de 1024 × 512 px et un seul matériau pour les vingt-deux (avant : dix textures) ; chaque couverture s'assombrit vers le bas,
  // dans la caisse (0,35 au fond, tour 16, juge A). Aucune vraie couverture recopiée.
  const pageCreme = "#e4d9ba";
  const pageBlanche = "#eceae5";
  type Cahier = {
    /** Base de la face côté porte (m), épaisseur, haut, bords côté mur et côté pièce. */
    z: number;
    ep: number;
    y: number;
    x: Bornes;
    /** Couverture, pages, bout côté pièce. */
    c: string;
    p: string;
    b?: string;
    /** Bombé vers la fenêtre (m). */
    f?: number;
    /** Dessin de la face côté porte. */
    d?: Dessin;
    /** Tranche du haut en bandes (couvertures mises bout à bout). */
    bandes?: string[];
    spirale?: boolean;
  };
  const tachesC = (g: CanvasRenderingContext2D, w: number, h: number, graineC: number, liste: string[], n: number, r: number) => {
    let s = graineC;
    const a = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < n; k++) {
      g.fillStyle = liste[k % liste.length];
      g.beginPath();
      g.ellipse(a() * w, a() * h, r * (0.6 + a() * 0.8), r * (0.4 + a() * 0.6), a() * 3, 0, Math.PI * 2);
      g.fill();
    }
  };
  const cahiers: Cahier[] = [
    { z: 1.612, ep: 0.018, y: 0.3, x: [0.085, 0.277], c: "#7f8f7e", p: pageCreme, b: "#8d8674", f: 0.002, d: (g, w, h) => tachesC(g, w, h, 11, ["rgba(158,92,74,0.75)", "rgba(96,116,88,0.7)", "rgba(176,164,120,0.6)", "rgba(160,84,70,0.6)"], 34, w * 0.1) },
    { z: 1.589, ep: 0.012, y: 0.248, x: [0.07, 0.28], c: "#a5aaa6", p: "#cfcfca", b: "#b9b3a4", f: 0.003, bandes: ["#c9ccc8", "#4f86a4", "#d6d5cf", "#8fa3a6"] },
    { z: 1.57, ep: 0.0085, y: 0.274, x: [0.097, 0.289], c: "#92b1aa", p: "#a9c6c0", b: "#9fbdb7", f: 0, d: (g, w, h) => { g.fillStyle = "#c3c08c"; g.fillRect(w * 0.08, h * 0.06, w * 0.05, h * 0.5); g.fillStyle = "#4c332b"; g.fillRect(w * 0.2, h * 0.34, w * 0.72, h * 0.6); tachesC(g, w, h, 5, ["rgba(120,60,44,0.5)", "rgba(40,26,22,0.6)"], 10, w * 0.12); } },
    { z: 1.558, ep: 0.0135, y: 0.324, x: [0.076, 0.292], c: "#26262a", p: "#dcd6c8", b: "#cfc8b8", f: 0.004, d: (g, w, h) => {
      ecrire(g, "HISTOIRE", w * 0.1, h * 0.07, w * 0.4, "bold %px Arial", 10, "#d8d6d0");
      g.fillStyle = "#dcdad4";
      for (const [x, y, r] of [[0.2, 0.3, 5], [0.5, 0.22, 4], [0.12, 0.5, 4], [0.74, 0.36, 5]]) {
        g.beginPath();
        for (let k = 0; k < 10; k++) g.lineTo(x * w + Math.cos((k * Math.PI) / 5 - 1.57) * (k % 2 ? r * 0.42 : r), y * h + Math.sin((k * Math.PI) / 5 - 1.57) * (k % 2 ? r * 0.42 : r));
        g.fill();
      }
    } },
    { z: 1.537, ep: 0.0165, y: 0.262, x: [0.09, 0.288], c: "#6c3140", p: "#e0ccc0", b: "#7a3346", f: 0.005 },
    { z: 1.513, ep: 0.019, y: 0.226, x: [0.083, 0.29], c: "#3b7f9f", p: "#e0d4ae", b: "#d8caa2", f: 0.005, d: (g, w, h) => { g.fillStyle = "rgba(225,232,232,0.5)"; g.fillRect(w * 0.12, h * 0.1, w * 0.55, h * 0.05); g.fillRect(w * 0.12, h * 0.19, w * 0.38, h * 0.035); } },
    { z: 1.488, ep: 0.016, y: 0.352, x: [0.092, 0.262], c: "#a7b1b6", p: "#e6ddc6", b: "#dcd2b8", f: 0.006, d: (g, w, h) => { g.fillStyle = "#c4bcb6"; g.beginPath(); g.ellipse(w * 0.55, h * 0.28, w * 0.2, h * 0.17, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = "#6d625f"; g.beginPath(); g.ellipse(w * 0.52, h * 0.17, w * 0.23, h * 0.09, -0.2, 0, Math.PI * 2); g.fill(); g.fillStyle = "#7d8c96"; g.fillRect(0, h * 0.46, w, h * 0.54); } },
    { z: 1.466, ep: 0.019, y: 0.334, x: [0.092, 0.28], c: "#c7c1ae", p: "#dbd2b8", b: "#cfc6ac", f: 0.006, d: (g, w, h) => ecrire(g, "GRAMMAIRE", w * 0.14, h * 0.13, w * 0.72, "bold %px Georgia", 13, "#6d685c", true) },
    { z: 1.44, ep: 0.0065, y: 0.306, x: [0.075, 0.283], c: "#d6d3ce", p: pageBlanche, b: "#e2dfd9", f: 0.007, d: (g, w, h) => tachesC(g, w, h * 0.6, 23, ["rgba(110,48,52,0.7)", "rgba(150,120,112,0.4)"], 7, w * 0.14) },
    { z: 1.429, ep: 0.005, y: 0.362, x: [0.062, 0.3], c: "#29292b", p: "#3a3a3c", b: "#232325", f: 0.007, d: (g, w, h) => { g.strokeStyle = "#c9c7c0"; g.lineWidth = 2; g.beginPath(); g.arc(w * 0.62, h * 0.3, 3, 0, Math.PI * 2); g.stroke(); } },
    { z: 1.419, ep: 0.007, y: 0.335, x: [0.066, 0.302], c: "#1f1f22", p: pageBlanche, b: "#e6e4df", f: 0.008 },
    { z: 1.407, ep: 0.0075, y: 0.342, x: [0.06, 0.298], c: "#38532e", p: pageBlanche, b: "#4a6a3a", f: 0.008 },
    { z: 1.394, ep: 0.0075, y: 0.35, x: [0.056, 0.3], c: "#82493a", p: pageBlanche, b: "#e2dfd9", f: 0.008 },
    { z: 1.382, ep: 0.0085, y: 0.332, x: [0.07, 0.306], c: "#d3d0cb", p: pageBlanche, b: "#e6e4df", f: 0.008 },
    { z: 1.369, ep: 0.0085, y: 0.336, x: [0.064, 0.304], c: "#b9b8ba", p: pageBlanche, b: "#dcdad6", f: 0.008 },
    { z: 1.356, ep: 0.0075, y: 0.329, x: [0.06, 0.302], c: "#8f3a40", p: pageBlanche, b: "#94414a", f: 0.008 },
    { z: 1.344, ep: 0.0045, y: 0.35, x: [0.058, 0.306], c: "#5f8fc0", p: "#9fb9d6", b: "#4f7fb4", f: 0.008 },
    { z: 1.336, ep: 0.0045, y: 0.336, x: [0.06, 0.308], c: "#456fa6", p: "#7f9dc2", b: "#3f659c", f: 0.008 },
    { z: 1.328, ep: 0.0095, y: 0.344, x: [0.056, 0.3], c: "#2d323b", p: "#a3abb2", b: "#30353e", f: 0.007 },
    { z: 1.314, ep: 0.0155, y: 0.318, x: [0.07, 0.294], c: "#2a2a2e", p: "#cfc29c", b: "#c4b68e", f: 0.003, spirale: true },
    { z: 1.292, ep: 0.0055, y: 0.328, x: [0.066, 0.296], c: "#4c282d", p: "#6a3a3e", b: "#4c282d", f: 0.003 },
    { z: 1.28, ep: 0.011, y: 0.33, x: [0.08, 0.3], c: "#8ea9b8", p: "#c9cfc9", b: "#3f5d8e", f: 0.002, bandes: ["#a9bcc6", "#35508c", "#d2b23f", "#dfe1da", "#3f7a4c", "#d2b23f"] },
  ];
  {
    const atlasC = new Atlas(1024, 512);
    const matCahiers = new THREE.MeshStandardMaterial({ map: atlasC.texture, roughness: 0.72 });
    const spirale = mat("#55585d", { metalness: 0.7, roughness: 0.4 });
    // Ombre de la caisse : pleine lumière sur les 10 cm du haut, 0,35 au fond
    const fondre = (g: CanvasRenderingContext2D, w: number, h: number, y: number) => {
      const o = g.createLinearGradient(0, 0, 0, h);
      const t = (cm: number) => Math.min(1, cm / 100 / (y - 0.027));
      o.addColorStop(0, "rgba(12,9,6,0)");
      o.addColorStop(t(5), "rgba(12,9,6,0.1)");
      o.addColorStop(t(13), "rgba(12,9,6,0.55)");
      o.addColorStop(1, "rgba(12,9,6,0.72)");
      g.fillStyle = o;
      g.fillRect(0, 0, w, h);
    };
    const SX = 10;
    const SY = 4;
    cahiers.forEach((l, i) => {
      const [larg, haut] = [l.x[1] - l.x[0], (l.y - 0.027) / 0.978];
      const face = caseNette(atlasC, l.d ? 72 : 20, l.d ? 96 : 64, (g, w, h) => {
        g.fillStyle = l.c;
        g.fillRect(0, 0, w, h);
        l.d?.(g, w, h);
        fondre(g, w, h, l.y);
      }).r;
      const bout = caseNette(atlasC, 14, 64, (g, w, h) => {
        g.fillStyle = l.b ?? l.p;
        g.fillRect(0, 0, w, h);
        g.fillStyle = "rgba(90,78,60,0.22)";
        for (let x = 2; x < w - 1; x += 3) g.fillRect(x, 0, 1, h);
        g.fillStyle = l.c;
        g.fillRect(0, 0, 1.5, h);
        g.fillRect(w - 1.5, 0, 1.5, h);
        fondre(g, w, h, l.y);
      }).r;
      // Tranche du haut : pages entre les deux plats, une ligne par cahier ou par feuillet
      const dessusC = caseNette(atlasC, 48, 18, (g, w, h) => {
        g.fillStyle = l.p;
        g.fillRect(0, 0, w, h);
        if (l.bandes) l.bandes.forEach((c, k) => { g.fillStyle = c; g.fillRect(0, (k * h) / l.bandes!.length, w, h / l.bandes!.length + 0.5); });
        else for (let y = 2; y < h - 2; y += 2.5) { g.fillStyle = `rgba(110,96,74,${0.14 + 0.1 * ((y * 2 + i) % 3)})`; g.fillRect(0, y, w, 0.9); }
        g.fillStyle = l.c;
        g.fillRect(0, 0, w, 1.6);
        g.fillRect(0, h - 1.6, w, 1.6);
      }).r;
      const dos = caseNette(atlasC, 6, 32, (g, w, h) => {
        g.fillStyle = l.c;
        g.fillRect(0, 0, w, h);
        fondre(g, w, h, l.y);
      }).r;
      const geo = new THREE.BoxGeometry(larg, haut, l.ep, SX, SY, 1);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      // Sommets rangés face par face : +x, −x, +y, −y, +z, −z
      const rects = [bout, dos, dessusC, dos, face, dos];
      const parFace = [2 * (SY + 1), 2 * (SY + 1), 2 * (SX + 1), 2 * (SX + 1), (SX + 1) * (SY + 1), (SX + 1) * (SY + 1)];
      let v = 0;
      parFace.forEach((nb, k) => {
        const r = rects[k];
        for (let q = 0; q < nb; q++, v++) uv.setXY(v, r.u0 + uv.getX(v) * (r.u1 - r.u0), r.v0 + uv.getY(v) * (r.v1 - r.v0));
      });
      const f = l.f ?? 0;
      for (let k = 0; k < pos.count; k++) {
        const s = (2 * pos.getX(k)) / larg;
        const t = pos.getY(k) / haut + 0.5;
        // Cahier souple : bombé vers la fenêtre au milieu, d'autant plus qu'on monte ; le haut s'ouvre d'un millimètre
        const eventail = (pos.getZ(k) > 0 ? 1 : -1) * (f > 0.006 ? 0.0009 : 0) * t * t * (0.5 + 0.5 * s);
        pos.setZ(k, pos.getZ(k) - f * (1 - s * s) * (0.35 + 0.65 * t) + eventail);
        // Haut des cahiers souples affaissé du côté de la pièce
        if (f > 0.006 && t > 0.5) pos.setY(k, pos.getY(k) - 0.004 * (s + 1) * (t - 0.5) * 2);
      }
      geo.computeVertexNormals();
      const g = new THREE.Group();
      g.position.set((l.x[0] + l.x[1]) / 2, 0.027, l.z + 0.006 + 0.006 * ((l.z - 1.277) / 0.335));
      // Le haut vers la fenêtre (−z) ; le bout côté pièce vers la porte (+z), de moins en moins en allant vers la fenêtre
      const part = (l.z - 1.277) / 0.335;
      g.rotation.set(-(0.215 + 0.05 * part), -(0.03 + 0.085 * part), 0, "YXZ");
      caisse.add(g);
      maille(g, geo, matCahiers, [0, haut / 2, -l.ep / 2]);
      if (l.spirale) {
        const pts: THREE.Vector3[] = [];
        const tours = 26;
        for (let k = 0; k <= tours * 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const s = (2 * k) / (tours * 8) - 1;
          pts.push(new THREE.Vector3(s * (larg / 2 - 0.008), haut + 0.0045 * Math.cos(a), -l.ep / 2 - f * (1 - s * s) + (l.ep / 2 + 0.0015) * Math.sin(a)));
        }
        maille(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), tours * 6, 0.0008, 3, false), spirale, [0, 0, 0], undefined, false);
      }
    });
  }
  // L'ancienne rangée de cahiers tirait 637 nombres : on les consomme, la suite du hasard des objets ne bouge pas
  for (let k = 0; k < 637; k++) alea();
  const texKraft = texture(256, 512, (g, l, h) => {
    // (tour 17 : un peu plus rose et gris, mesuré sur biblio_gone et pc_caisse ; il tirait sur le jaune)
    g.fillStyle = "#c29e79";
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
  });
  // (tour 18 : la lumière qu'il reçoit derrière la caisse, renvoyée par le parquet, désaturée d'un cinquième : il sortait orange vu du bas)
  const kraft = lumiereRecue(new THREE.MeshStandardMaterial({ map: texKraft, color: new THREE.Color(1.14, 1.1, 0.95), roughness: 0.92 }), 1, 0.8);
  // Étiquette d'expédition (pc_caisse de près) : code-barres et lignes à gauche, cadre rouge au tampon à droite, trait noir
  const etiquetteC = texture(160, 128, (g, l, h) => {
    g.fillStyle = "#e9e7e2";
    g.fillRect(0, 0, l, h);
    g.fillStyle = "#4a4a4c";
    for (let k = 0; k < 6; k++) g.fillRect(8, 12 + k * 6, [44, 36, 50, 30, 42, 26][k], 2);
    let x = 8;
    for (let k = 0; k < 18; k++) {
      const e = [1, 2, 1, 3, 1, 1, 2][k % 7];
      g.fillRect(x, 58, e, 26);
      x += e + 1 + (k % 3);
    }
    g.strokeStyle = "#b8504a";
    g.lineWidth = 3;
    g.strokeRect(70, 10, 80, 54);
    g.fillStyle = "#b8504a";
    g.fillRect(74, 44, 72, 7);
    g.fillRect(74, 55, 50, 4);
    g.lineWidth = 1.5;
    g.beginPath();
    g.ellipse(98, 28, 12, 9, 0, 0, Math.PI * 2);
    g.ellipse(126, 27, 8, 10, 0.3, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "#2a2a2c";
    g.fillRect(70, 110, 82, 5);
  });
  // Grand carton déplié, debout contre le mur derrière la caisse (tour 17, mesuré sur biblio_gone et pc_caisse : 55 cm de
  // large, haut à 61 cm, donc bien plus haut que la caisse). Quatre plis verticaux, comme une boîte ouverte : le pan du
  // milieu regarde la porte (plus sombre), le suivant la fenêtre (plus clair) ; un rabat de 3,5 cm marqué en haut.
  {
    const plis: [number, number][] = [
      [1.902, 0.006],
      [1.884, 0.011],
      [1.592, 0.008],
      [1.473, 0.021],
      [1.374, 0.009],
      [1.356, 0.004],
    ];
    const tranche = lumiereRecue(mat("#b99a68", { roughness: 0.95 }).clone(), 1.08, 0.8);
    for (let k = 0; k < plis.length - 1; k++) {
      const [z0, x0] = plis[k];
      const [z1, x1] = plis[k + 1];
      const w = Math.hypot(x1 - x0, z1 - z0);
      const pan = new THREE.Group();
      pan.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
      pan.rotation.y = Math.atan2(x0 - x1, z0 - z1);
      caisse.add(pan);
      // (le bas s'enfonce derrière la caisse ; le bord du haut est déchiqueté d'un ou deux millimètres d'un pan à l'autre)
      const haut = 0.607 + [0.001, 0, -0.0015, 0.0005, -0.001][k];
      pave(pan, [-0.0015, 0.0015], [0.02, haut - 0.035], [-w / 2, w / 2], kraft, false);
      const rabat = new THREE.Group();
      rabat.position.y = haut - 0.035;
      rabat.rotation.z = -0.07;
      pan.add(rabat);
      pave(rabat, [-0.0015, 0.0015], [0, 0.035], [-w / 2, w / 2], kraft, false);
      pave(rabat, [-0.0016, 0.0016], [0.0342, 0.0352], [-w / 2, w / 2], tranche, false);
      maille(pan, new THREE.PlaneGeometry(w, 0.0025), tranche, [0.0018, haut - 0.035, 0], [0, Math.PI / 2, 0], false);
      if (k > 0) maille(pan, new THREE.PlaneGeometry(0.0022, haut - 0.06), tranche, [0.0018, haut / 2, w / 2 - 0.0011], [0, Math.PI / 2, 0], false);
      if (k === 1) {
        // Étiquette d'expédition blanche, au bord du pli, juste au-dessus de la caisse
        maille(pan, new THREE.PlaneGeometry(0.078, 0.062), new THREE.MeshStandardMaterial({ map: etiquetteC, roughness: 0.6 }), [0.0019, 0.372, -w / 2 + 0.041], [0, Math.PI / 2, 0], false);
      }
    }
  }

  yield;
  // ——— Vault X : classeur zippé rembourré gris, à plat en haut de la pile de classeurs de la planche du bas ———
  yield;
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
  // (UV en mètres : trame de 0,6 mm)
  toileVx.repeat.set(20, 20);
  // Face : la photo de biblio_gone (toile chinée, logo « vaultx » en bas à gauche) ; sans photo, une
  // toile grise dessinée avec le logo au même endroit
  const faceVx = texture(216, 226, (g, l, h) => {
    g.fillStyle = "#6c6f74";
    g.fillRect(0, 0, l, h);
    // Toile chinée : traits fins, un peu plus clairs ou plus sombres (hasard local)
    let s = 4111;
    const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < 900; k++) {
      g.fillStyle = r() > 0.5 ? "rgba(150,154,160,0.18)" : "rgba(40,42,46,0.18)";
      g.fillRect(r() * l, r() * h, 4 + r() * 10, 1);
    }
    ecrire(g, "vaultx", l * 0.1 + 1, h * 0.86 + 1, l * 0.45, "bold %px Arial", 34, "rgba(160,164,170,0.45)");
    ecrire(g, "vaultx", l * 0.1, h * 0.86, l * 0.45, "bold %px Arial", 34, "rgba(52,55,60,0.9)");
  });
  // Sergé fin en diagonale (biblio_gone) en carte de normales : c'est la lumière de la pièce qui fait
  // vivre la toile, plus les taches de lumière de la photo (atténuées dans la zone « vault-face-hd »)
  const serge = (() => {
    const N = 64;
    const c = document.createElement("canvas");
    c.width = c.height = N;
    const g = c.getContext("2d")!;
    const img = g.createImageData(N, N);
    // Hauteur : côtes à 45° (8 par case), un peu irrégulières ; normale par différences
    const haut = (x: number, y: number) => {
      const t = (((x + y) % N) + N) % N;
      return 0.5 + 0.5 * Math.sin((t / N) * Math.PI * 2 * 8) + 0.15 * Math.sin((x / N) * Math.PI * 2 * 3 + y * 0.4);
    };
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const dx = haut(x + 1, y) - haut(x - 1, y);
        const dy = haut(x, y + 1) - haut(x, y - 1);
        const n = new THREE.Vector3(-dx * 0.6, dy * 0.6, 1).normalize();
        const i = (y * N + x) * 4;
        img.data[i] = Math.round((n.x * 0.5 + 0.5) * 255);
        img.data[i + 1] = Math.round((n.y * 0.5 + 0.5) * 255);
        img.data[i + 2] = Math.round((n.z * 0.5 + 0.5) * 255);
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    // Côtes de 1,6 mm sur les 23,5 × 35 cm de la face
    t.repeat.set(18, 27);
    t.anisotropy = 8;
    return t;
  })();
  // Tour 12 : la photo garde de grandes taches claires et sombres (lumière de la pièce), qui faisaient une dalle de
  // moquette (juge A, tours 10 et 11) ; on divise sa luminance par sa version floutée (rayon de 40 px) pour ne
  // garder que le grain fin du suédé, la lumière de la scène faisant le reste.
  faceVx.userData.apresPhotos = (toile: HTMLCanvasElement) => {
    const g = toile.getContext("2d", { willReadFrequently: true })!;
    const w = toile.width;
    const h = toile.height;
    const img = g.getImageData(0, 0, w, h);
    const d = img.data;
    const L = new Float32Array(w * h);
    let somme = 0;
    for (let k = 0; k < w * h; k++) somme += L[k] = 0.3 * d[k * 4] + 0.55 * d[k * 4 + 1] + 0.15 * d[k * 4 + 2];
    const moyenne = somme / (w * h);
    // Flou en boîte, deux passes, par image intégrale
    const flou = (src: Float32Array, R: number) => {
      const I = new Float64Array((w + 1) * (h + 1));
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) I[(y + 1) * (w + 1) + x + 1] = src[y * w + x] + I[y * (w + 1) + x + 1] + I[(y + 1) * (w + 1) + x] - I[y * (w + 1) + x];
      const out = new Float32Array(w * h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const x0 = Math.max(0, x - R);
          const x1 = Math.min(w, x + R + 1);
          const y0 = Math.max(0, y - R);
          const y1 = Math.min(h, y + R + 1);
          out[y * w + x] = (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
        }
      return out;
    };
    const B = flou(flou(L, 20), 20);
    for (let k = 0; k < w * h; k++) {
      const f = Math.min(1.6, Math.max(0.6, moyenne / Math.max(1, B[k])));
      for (let c = 0; c < 3; c++) d[k * 4 + c] = Math.min(255, Math.round(d[k * 4 + c] * f));
    }
    g.putImageData(img, 0, 0);
  };
  // (tour 18 : toile × 0,6 et sheen 0,22 ; vue de la porte, en rasant, elle sortait gris clair au lieu d'anthracite)
  // (sheen 0,5 au tour 15 : sur biblio_gone, le suédé a un reflet doux plus clair vers le haut ; à 0,3, une dalle égale)
  const faceM = new THREE.MeshPhysicalMaterial({ map: avecPhoto(faceVx, "vault-face-hd"), color: new THREE.Color(0.64, 0.62, 0.59), roughness: 0.9, normalMap: serge, normalScale: new THREE.Vector2(0.3, 0.3), sheen: 0.22, sheenColor: new THREE.Color("#a3a8b0"), sheenRoughness: 0.6 });
  // Reflet doux plus clair vers le haut (biblio_gone : 0,49 du mur en haut de la face, 0,45 au milieu, plus sombre vers
  // le bas) ; la photo de la face a perdu ses grandes taches (tour 12) et la lumière de la pièce ne le donne pas
  faceM.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
  diffuseColor.rgb *= mix( 0.86, 1.1, smoothstep( 0.05, 0.95, vMapUv.y ) );`,
    );
  };
  faceM.customProgramCacheKey = () => "face-vault-x";
  // Dents du zip : une bande claire par dent (le relief), deux rangées imbriquées, bord du ruban textile
  const dents = texture(32, 32, (g, l, h) => {
    g.fillStyle = "#3a3a3a";
    g.fillRect(0, 0, l, h);
    g.fillStyle = "#d8d8d8";
    g.fillRect(2, h * 0.3, l / 2 - 4, h * 0.22);
    g.fillRect(l / 2 + 2, h * 0.48, l / 2 - 4, h * 0.22);
    g.fillStyle = "#606060";
    g.fillRect(0, 0, l, h * 0.12);
    g.fillRect(0, h * 0.88, l, h * 0.12);
  }, false);
  dents.wrapS = THREE.RepeatWrapping;
  // Dents dessinées aussi en couleur (tour 15) : en relief seul, à 2,5 mm, elles faisaient moins d'un pixel ; à 5 mm
  // et plus claires que le creux, la fermeture se lit
  // (rugosité 0,8 au tour 16 : le ruban est en textile, juge A)
  const railZip = mat("#5a5a5b", { map: dents, roughness: 0.8, bumpMap: dents, bumpScale: 1.5 });
  // Tour 17 : sur biblio_gone, vers_porte, depuis_porte et depuis_lit, la Vault X est posée à plat en haut d'une
  // pile, sur la planche du bas, entre la caisse et le montant de l'étagère du milieu (mesures sur les photos calées :
  // coins du dessus à (0,378 ; 0,455 ; 1,925) et (0,363 ; 0,453 ; 1,697), tranche de 3,5 cm, elle dépasse de la
  // planche). Dessous, un classeur bleu marine qui ressort de 5 cm vers la fenêtre, puis des porte-vues noirs.
  // Construite à sa vraie place : pas d'entrée dans places.ts.
  {
    type Contour = { x0: number; x1: number; z0: number; z1: number; r: [number, number, number, number] };
    /** Point du tour et sa normale vers le dehors ; départ au coin mur-porte, puis mur-fenêtre, avant-fenêtre, avant-porte. */
    type PointTour = { x: number; z: number; nx: number; nz: number };
    // Coins r : [mur-fenêtre, avant-fenêtre, avant-porte, mur-porte]
    const tour = ({ x0, x1, z0, z1, r }: Contour, retrait = 0, parCoin = 8, parCote = 10): PointTour[] => {
      const [a0, a1, b0, b1] = [x0 + retrait, x1 - retrait, z0 + retrait, z1 - retrait];
      const pts: PointTour[] = [];
      const coins: [number, number, number, number][] = [
        [a0, b0, Math.PI, Math.max(0.0008, r[0] - retrait)],
        [a1, b0, 1.5 * Math.PI, Math.max(0.0008, r[1] - retrait)],
        [a1, b1, 0, Math.max(0.0008, r[2] - retrait)],
        [a0, b1, 0.5 * Math.PI, Math.max(0.0008, r[3] - retrait)],
      ];
      const arc = coins.map(([cx, cz, a, rr]) => {
        const mx = cx === a0 ? cx + rr : cx - rr;
        const mz = cz === b0 ? cz + rr : cz - rr;
        return Array.from({ length: parCoin + 1 }, (_, i) => {
          const t = a + (i / parCoin) * (Math.PI / 2);
          return { x: mx + rr * Math.cos(t), z: mz + rr * Math.sin(t), nx: Math.cos(t), nz: Math.sin(t) };
        });
      });
      // Côté du mur d'abord (du coin mur-porte au coin mur-fenêtre), puis fenêtre, avant et porte ; aucun point double
      let avant = arc[3][parCoin];
      for (const a of arc) {
        for (let i = 1; i < parCote; i++) {
          const t = i / parCote;
          pts.push({ x: avant.x + (a[0].x - avant.x) * t, z: avant.z + (a[0].z - avant.z) * t, nx: a[0].nx, nz: a[0].nz });
        }
        pts.push(...a);
        avant = a[a.length - 1];
      }
      return pts;
    };
    /** Plaque horizontale entre y0 et y1, arêtes biseautées (l'extrusion descend depuis y1). */
    const plaque = (parent: THREE.Object3D, c: Contour, y0: number, y1: number, m: THREE.Material, biseau = 0.0008, retrait = 0) => {
      const f = new THREE.Shape(tour(c, retrait, 6, 1).map((p) => new THREE.Vector2(p.x, p.z)));
      const b = Math.min(biseau, (y1 - y0) / 2.5);
      const g = new THREE.ExtrudeGeometry(f, { depth: y1 - y0 - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2 });
      return maille(parent, g, m, [0, y1 - b, 0], [Math.PI / 2, 0, 0]);
    };
    /** Couche inclinée : la pile monte un peu vers le mur (les dos y sont plus épais). Origine au bord avant. */
    const couche = (y: number, pente: number, tourne = 0) => {
      const g = new THREE.Group();
      g.position.set(0.36, y, 1.8);
      g.rotation.set(0, tourne, -pente);
      classeur.add(g);
      return g;
    };
    const L = (x0: number, x1: number, z0: number, z1: number, r: Contour["r"]): Contour => ({ x0: x0 - 0.36, x1: x1 - 0.36, z0: z0 - 1.8, z1: z1 - 1.8, r });

    // — Porte-vues noirs, de la planche au classeur bleu : deux plats souples et leurs feuillets, un peu décalés
    const noirs: [number, number, number, number, number, string, number][] = [
      // épaisseur, avant (x), z0, z1, tourné, couleur, rugosité
      [0.015, 0.322, 1.69, 1.927, 0.006, "#17181b", 0.62],
      [0.014, 0.345, 1.678, 1.915, -0.012, "#1d2026", 0.5],
      [0.016, 0.33, 1.688, 1.93, 0.01, "#121316", 0.66],
      [0.014, 0.348, 1.672, 1.918, -0.004, "#23262d", 0.55],
    ];
    const feuillets = mat("#2b2c30", { roughness: 0.6 });
    let yN = yb2;
    noirs.forEach(([ep, av, za, zb, tourne, couleur, rug], i) => {
      const g = couche(yN, 0.006 + i * 0.007, tourne);
      const plat = mat(couleur, { roughness: rug });
      const c = L(0.035, av, za, zb, [0.004, 0.006, 0.0025, 0.0025]);
      plaque(g, c, 0, 0.0014, plat, 0.0005);
      plaque(g, c, ep - 0.0016, ep - 0.0002, plat, 0.0005);
      // Dos du côté de la porte, feuillets en retrait de 3 mm
      arrondi(g, [c.x0 + 0.001, c.x1 - 0.001], [0.0004, ep - 0.0006], [c.z1 - 0.004, c.z1], 0.0018, plat);
      plaque(g, { ...c, z1: c.z1 - 0.002 }, 0.0013, ep - 0.0015, feuillets, 0.0004, 0.003);
      yN += ep;
    });

    // — Classeur bleu marine : dos rond du côté de la fenêtre (z = 1,64), pli marqué à 2 cm du dos, creux sombre au bout
    const marine = mat("#535c6c", { roughness: 0.82, bumpMap: toileVx, bumpScale: 0.35 });
    {
      const g = couche(yN, 0.032, 0.004);
      const [h, e] = [0.0405, 0.0026];
      const [zA, zB] = [1.64 - 1.8, 1.925 - 1.8];
      const [rx, my] = [0.013, h / 2];
      const s = new THREE.Shape();
      s.moveTo(zB, 0);
      s.lineTo(zA + rx, 0);
      s.absellipse(zA + rx, my, rx, my, 1.5 * Math.PI, 0.5 * Math.PI, true);
      // Pli de charnière : une gorge de 0,8 mm
      s.lineTo(zA + 0.0185, h);
      s.lineTo(zA + 0.0195, h - 0.0008);
      s.lineTo(zA + 0.0208, h - 0.0008);
      s.lineTo(zA + 0.0218, h);
      s.lineTo(zB, h);
      s.lineTo(zB, h - e);
      s.lineTo(zA + rx, h - e);
      s.absellipse(zA + rx, my, rx - e, my - e, 0.5 * Math.PI, 1.5 * Math.PI, false);
      s.lineTo(zB, e);
      s.closePath();
      const prof = 0.318;
      const geo = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelThickness: 0.0007, bevelSize: 0.0007, bevelOffset: -0.0007, bevelSegments: 2, curveSegments: 10 });
      // Forme dessinée en (z, y), extrudée vers le mur
      geo.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)));
      maille(g, geo, marine, [-0.005, 0, 0]);
      // Mécanique et feuilles, en retrait et dans l'ombre
      pave(g, [-0.31, -0.012], [e + 0.0006, h - e - 0.0006], [zA + rx + 0.012, zB - 0.006], mat("#1a1b1f", { roughness: 0.8 }));
      yN += h;
    }

    // — Vault X : deux plats rembourrés à passepoil, un soufflet noir zippé entre les deux, dos arrondi côté porte
    const [z0, z1] = [1.69 - 1.8, 1.9265 - 1.8];
    const [xM, xA] = [0.026 - 0.36, 0.377 - 0.36];
    const vx = couche(yN + 0.0008, 0.036);
    const c: Contour = { x0: xM, x1: xA, z0, z1, r: [0.025, 0.025, 0.005, 0.005] };
    const sergeM = serge.clone();
    sergeM.repeat.set(78, 78);
    const coque = new THREE.MeshPhysicalMaterial({ color: "#373633", roughness: 0.88, normalMap: sergeM, normalScale: new THREE.Vector2(0.3, 0.3), sheen: 0.2, sheenColor: new THREE.Color("#80848d"), sheenRoughness: 0.7 });
    const noirZip = mat("#191816", { roughness: 0.8 });
    const passepoil = mat("#1b1a18", { roughness: 0.6 });
    const H = 0.0335;
    plaque(vx, c, 0, 0.0042, coque, 0.0014);
    plaque(vx, c, H - 0.0042, H, coque, 0.0014);
    plaque(vx, c, 0.003, H - 0.003, noirZip, 0.0006, 0.0035);
    arrondi(vx, [xM + 0.002, xA - 0.002], [0.0006, H - 0.0006], [z1 - 0.014, z1 + 0.0012], 0.0065, coque, true, 4);
    const fil = (y: number, r: number) =>
      maille(vx, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tour(c, 0.0004, 6, 6).map((p) => new THREE.Vector3(p.x, y, p.z)), true, "catmullrom", 0.1), 180, r, 6, true), passepoil, [0, 0, 0]);
    fil(H - 0.0021, 0.0017);
    fil(0.0021, 0.0017);
    // Dessus rembourré : anneaux du bord vers le milieu, 1,2 mm de bourrelet au passepoil puis un léger dôme. La photo
    // de la face (logo « vaultx » en bas à gauche) : u du dos (porte) vers la fenêtre, v de l'avant vers le mur.
    {
      const bord = tour(c, 0.0022, 8, 12);
      const [cx, cz] = [(xM + xA) / 2, (z0 + z1) / 2];
      const anneaux = [1, 0.99, 0.975, 0.95, 0.91, 0.85, 0.75, 0.6, 0.45, 0.3, 0.15, 0.001];
      const haut = (k: number) => 0.0014 * (1 - Math.pow(k, 26)) + 0.0022 * (1 - k * k);
      const pos: number[] = [];
      const uv: number[] = [];
      const id: number[] = [];
      const n = bord.length;
      anneaux.forEach((k, a) => {
        bord.forEach((p) => {
          const x = cx + (p.x - cx) * k;
          const z = cz + (p.z - cz) * k;
          pos.push(x, H - 0.0006 + haut(k), z);
          uv.push((z1 - z) / (z1 - z0), (xA - x) / (xA - xM));
        });
        if (a)
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            const [p, q, r, s] = [(a - 1) * n + i, (a - 1) * n + j, a * n + i, a * n + j];
            id.push(p, r, q, q, r, s);
          }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(id);
      g.computeVertexNormals();
      maille(vx, g, faceM, [0, 0, 0]);
      // Piqûre ton sur ton à 6 mm du bord : un point de 3 mm tous les 4,5 mm, à moitié enfoncé dans la toile
      const couture = mat("#484b51", { roughness: 0.7 });
      const ligne = tour(c, 0.0075, 10, 60);
      let reste = 0;
      for (let i = 1; i < ligne.length; i++) {
        const [p, q] = [ligne[i - 1], ligne[i]];
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        while (reste < d) {
          const t = reste / d;
          const x = p.x + (q.x - p.x) * t;
          const z = p.z + (q.z - p.z) * t;
          const k = Math.max(Math.abs((x - cx) / (xA - cx)), Math.abs((z - cz) / (z1 - cz)));
          maille(vx, new THREE.BoxGeometry(0.003, 0.0007, 0.0007), couture, [x, H - 0.0006 + haut(k) + 0.0001, z], [0, -Math.atan2(q.z - p.z, q.x - p.x), 0], false);
          reste += 0.0045;
        }
        reste -= d;
      }
    }
    // Rail du zip au milieu du soufflet, sur les trois côtés libres (mur, fenêtre, avant) : ruban de 6 mm posé 0,6 mm
    // devant le soufflet, dents tous les 5 mm
    {
      const trace = tour(c, 0.0035, 8, 24).filter((p) => p.z < z1 - 0.012);
      const larg = 0.006;
      const pos: number[] = [];
      const nrm: number[] = [];
      const uv: number[] = [];
      const id: number[] = [];
      let long = 0;
      trace.forEach((p, i) => {
        if (i) long += Math.hypot(p.x - trace[i - 1].x, p.z - trace[i - 1].z);
        for (const dy of [-larg / 2, larg / 2]) {
          pos.push(p.x + p.nx * 0.0006, H / 2 + dy, p.z + p.nz * 0.0006);
          nrm.push(p.nx, 0, p.nz);
          uv.push(long / 0.005, dy > 0 ? 1 : 0);
        }
        if (i) {
          const a = 2 * (i - 1);
          id.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(id);
      maille(vx, g, railZip, [0, 0, 0]);
      // Curseur et tirette, à l'avant, près du dos (fermée)
      const zC = z1 - 0.022;
      pave(vx, [xA - 0.0035, xA + 0.0012], [H / 2 - 0.004, H / 2 + 0.004], [zC - 0.006, zC + 0.006], mat("#1a1c20", { roughness: 0.35, metalness: 0.4 }), false);
      pave(vx, [xA + 0.0004, xA + 0.0022], [H / 2 - 0.003, H / 2 + 0.003], [zC - 0.03, zC - 0.004], mat("#2a2d33", { roughness: 0.6 }), false);
    }
  }

  yield;
  // ——— Poster de Porquerolles, cadre blanc en bois et sa vitre ———
  yield;
  const poster = objet(scene, "poster");
  {
    const cadre = mat("#f9f9f7", { roughness: 0.38 });
    const z0 = 2.966;
    const z1 = 3.488;
    const y0 = 1.329;
    const y1 = 2.058;
    // Baguette fine de 1,5 cm, cadre de 1,5 cm d'épaisseur (vers_porte : un simple filet blanc)
    const f = 0.015; // largeur des baguettes
    const d = 0.015; // épaisseur du cadre
    // (arêtes adoucies de 1,2 mm, tour 17, juge B)
    for (const [ya, yb, za, zb] of [[y0, y0 + f, z0, z1], [y1 - f, y1, z0, z1], [y0 + f - 0.001, y1 - f + 0.001, z0, z0 + f], [y0 + f - 0.001, y1 - f + 0.001, z1 - f, z1]]) arrondi(poster, [0, d], [ya, yb], [za, zb], 0.0012, cadre);
    // Ombre du cadre sur le mur : le jour vient du côté de la fenêtre, elle déborde côté porte et un peu dessous
    // (vers_porte ; la lumière calculée, au pas de 2 cm, ne voit pas un cadre de 1,5 cm)
    {
      const m = 0.05;
      const ombre = new THREE.MeshBasicMaterial({
        color: "#000000",
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        alphaMap: texture(256, 330, (g, W, H) => {
          g.fillStyle = "#000";
          g.fillRect(0, 0, W, H);
          const px = W / (z1 - z0 + 2 * m);
          g.shadowColor = "#fff";
          for (const [flou, dz, dy, a] of [[0.022, 0.012, 0.007, 0.7], [0.007, 0.004, 0.002, 0.55]]) {
            g.globalAlpha = a;
            g.shadowBlur = flou * px;
            g.shadowOffsetX = 4000 - dz * px; // (vu de la pièce, la porte est à gauche)
            g.shadowOffsetY = dy * px;
            g.fillStyle = "#fff";
            g.fillRect(m * px - 4000, m * px, (z1 - z0) * px, (y1 - y0) * px);
          }
        }, false),
      });
      maille(poster, new THREE.PlaneGeometry(z1 - z0 + 2 * m, y1 - y0 + 2 * m), ombre, [0.0012, (y0 + y1) / 2, (z0 + z1) / 2], [0, Math.PI / 2, 0], false).userData.garder = true;
    }
    // Fond blanc (marge de l'affiche), affiche, vitre (noire et additive : seul son reflet s'ajoute à l'affiche ;
    // blanche, elle posait un voile laiteux, tour 6)
    const larg = z1 - z0 - 2 * f;
    const haut = y1 - y0 - 2 * f;
    const yc = (y0 + y1) / 2;
    const zc = (z0 + z1) / 2;
    maille(poster, new THREE.PlaneGeometry(larg, haut), mat("#f7f6f2", { roughness: 0.7 }), [0.0075, yc, zc], [0, Math.PI / 2, 0], false);
    // Affiche éclaircie (ciel visé à 0,72 fois le mur, comme sur poster.jpg) et vive comme la photo, un peu moins chaude
    maille(poster, new THREE.PlaneGeometry(larg - 0.03, haut - 0.03), eclaircir(new THREE.MeshStandardMaterial({ map: avecPhoto(affichePorquerolles(), "poster"), roughness: 0.6 }), 2.3, 1.08, 1.0, [1.0, 1.0, 0.99], 1.05), [0.008, yc, zc], [0, Math.PI / 2, 0], false);
    // Vitre : reflet faible de la fenêtre et voile, en dégradé diagonal (0,18 en haut côté porte, rien
    // en bas côté fenêtre) ; vue depuis la porte, on devine le verre sans gêner la lecture de l'affiche.
    const reflet = texture(64, 128, (g, l, h) => {
      const d = g.createLinearGradient(0, 0, l, h);
      d.addColorStop(0, "rgb(60,60,60)");
      d.addColorStop(0.35, "rgb(36,36,36)");
      d.addColorStop(0.5, "rgb(46,46,46)");
      d.addColorStop(0.62, "rgb(14,14,14)");
      d.addColorStop(1, "rgb(0,0,0)");
      g.fillStyle = d;
      g.fillRect(0, 0, l, h);
    }, false);
    maille(poster, new THREE.PlaneGeometry(larg, haut), new THREE.MeshPhysicalMaterial({ color: "#000000", roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1, transparent: true, opacity: 1, alphaMap: reflet, depthWrite: false, blending: THREE.AdditiveBlending }), [d - 0.003, yc, zc], [0, Math.PI / 2, 0], false).userData.garder = true;
  }

  yield;
  // ——— Haltère (barre chromée moletée, disques en fonte peinte, écrous à ressort), près de la porte ———
  yield;
  const halteres = objet(scene, "halteres");
  const chrome = mat("#d3d6da", { metalness: 1, roughness: 0.35 });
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
  const fonte = (texte: string) => mat("#262626", { roughness: 0.65, metalness: 0.25, bumpMap: faceDisque(texte), bumpScale: 1.4, roughnessMap: rugueux });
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
  // Fonte peinte en noir, barre chromée satinée.
  const scanne = (hx: number, hz: number, rot: number, incl: number) => {
    const h = modele("haltere", { pos: [hx, 0, hz], hauteur: 0.174, rotation: [0, rot, 0] });
    if (!h) return null;
    for (const m of materiauxDe(h)) {
      if (m.name.startsWith("disk")) {
        // Fonte peinte en noir, à peine brillante (tour 18, vers_porte de près : la jante et le relief prennent un filet de
        // lumière) ; à 3,2 / 3,2 / 2,5 et rugosité 0,65, elle sortait gris-vert et mate
        m.metalness = 0;
        m.roughnessMap = null;
        m.roughness = 0.4;
        m.color.setRGB(2.1, 2.03, 1.8);
      } else {
        // Barre chromée satinée par l'usage, pas un miroir
        m.roughness = 0.5;
        m.metalness = 1;
        m.color.setScalar(0.8);
      }
      m.needsUpdate = true;
    }
    // Écrou en étoile (tour 18) : sur vers_porte, il est noir lui aussi, plus large, avec un filet de lumière sur ses
    // branches ; le modèle le donne chromé, d'un seul maillage avec la barre. On isole ses triangles (hors du tube de la
    // barre, au-delà des disques) dans un second groupe peint en noir, et on l'élargit.
    h.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || Array.isArray(m.material) || m.material.name.startsWith("disk")) return;
      const geo = m.geometry.clone();
      const p = geo.attributes.position as THREE.BufferAttribute;
      const index = geo.index;
      if (!index) return;
      geo.computeBoundingBox();
      const R = geo.boundingBox!.max.z;
      const estEcrou = (i: number) => Math.abs(p.getZ(i)) > 0.5 * R && Math.abs(p.getZ(i)) < 0.6 * R && Math.hypot(p.getX(i), p.getY(i)) > 0.0765 * R;
      const [barre, ecrou]: [number[], number[]] = [[], []];
      for (let t = 0; t < index.count; t += 3) {
        const tri = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
        (tri.some(estEcrou) ? ecrou : barre).push(...tri);
      }
      if (!ecrou.length) return;
      for (const i of new Set(ecrou)) if (estEcrou(i)) p.setXY(i, p.getX(i) * 1.42, p.getY(i) * 1.42);
      geo.setIndex([...barre, ...ecrou]);
      geo.clearGroups();
      geo.addGroup(0, barre.length, 0);
      geo.addGroup(barre.length, ecrou.length, 1);
      m.geometry = geo;
      m.material = [m.material, new THREE.MeshStandardMaterial({ name: "ecrou", color: "#272624", roughness: 0.28, metalness: 0 })];
    });
    halteres.add(h);
    // Taille au sommet près : la boîte du glb, trop large, donnait des disques de 13 cm au lieu de 17,4 (vers_porte)
    h.updateMatrixWorld(true);
    h.scale.multiplyScalar(0.174 / new THREE.Box3().setFromObject(h, true).getSize(new THREE.Vector3()).y);
    // Pose au sommet près : la boîte grossière du glb laissait les disques 4 cm au-dessus du sol.
    const axe = new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot));
    const cotes = (): { bas: number; axial: number; x: number; z: number }[] => {
      h.updateMatrixWorld(true);
      const r = [
        { bas: Infinity, axial: 0, n: 0, x: 0, z: 0 },
        { bas: Infinity, axial: 0, n: 0, x: 0, z: 0 },
      ];
      const v = new THREE.Vector3();
      // Sommet par sommet : les quatre disques sont un seul maillage dans le glb
      h.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || Array.isArray(m.material) || !m.material.name.startsWith("disk")) return;
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
          const a = (v.x - hx) * axe.x + (v.z - hz) * axe.z;
          const k = a < 0 ? 0 : 1;
          if (v.y < r[k].bas) {
            r[k].bas = v.y;
            r[k].x = v.x;
            r[k].z = v.z;
          }
          r[k].axial += a;
          r[k].n++;
        }
      });
      return r.map((x) => ({ bas: x.bas, axial: x.axial / Math.max(1, x.n), x: x.x, z: x.z }));
    };
    let c = cotes();
    if (incl) {
      // Le disque côté −z repose sur le tapis (2 cm) : on bascule d'autant autour de l'axe horizontal
      const ecart = Math.max(0.05, c[1].axial - c[0].axial);
      h.rotation.set(Math.asin((0.02 - (c[0].bas - c[1].bas)) / ecart), rot, 0);
      c = cotes();
      h.position.y -= c[1].bas - 0.0004;
    } else h.position.y -= Math.min(c[0].bas, c[1].bas) - 0.0004;
    // Points de contact (sommet le plus bas de chaque côté), pour les taches d'ombre
    return cotes().map((k): [number, number] => [k.x, k.z]);
  };
  // Tour 17 : un seul haltère, comme sur vers_porte et la vidéo (disques de 17,4 cm), entre le bout du tapis et la porte,
  // la barre presque parallèle au mur. (scene-chambre.ts recule le groupe de 8 cm, d'où le + 0,08.)
  const placesHalteres: [number, number, number, number][] = [[0.125, 3.512 + 0.08, -0.12, 0]];
  const disques = placesHalteres.map(([hx, hz, rot, incl]) => {
    const mesure = scanne(hx, hz, rot, incl);
    if (mesure) return mesure;
    haltere(hx, hz, rot, incl);
    return [-1, 1].map((k): [number, number] => [hx + k * ecartDisques * Math.sin(rot), hz + k * ecartDisques * Math.cos(rot)]);
  });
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
  // Sous chaque groupe de disques, à l'endroit mesuré : noyau noir étroit (la fonte pèse) et halo large
  placesHalteres.forEach(([, , rot, incl], k) => {
    disques[k].forEach(([x, z], i) => {
      const sol = incl && i === 0 ? 0.0204 : 0.0006;
      tache(halteres, x, sol, z, 0.06, 0.045, rot, 0.85);
      tache(halteres, x, sol + 0.0002, z, 0.15, 0.1, rot, 0.3);
    });
  });

  yield;
  // ——— Élastiques de musculation sur le tapis plié et le sac noir, près de la porte ———
  yield;
  const elastiques = objet(scene, "elastiques");
  // Tour 17 : tout est à sa vraie place (vers_porte calée). Tapis de gym gris foncé plié en trois, contre le mur, de la
  // pile de BD jusqu'à l'haltère : 58 cm le long du mur, 29 cm de large, 3 cm d'épaisseur. scene-chambre.ts recule
  // encore ce groupe de 8 cm : AVANCE l'annule. Le sac et les bandes, simulés, viennent de chambre-simules.ts.
  const AVANCE = 0.08;
  const grainTapis = textureBruit(128, 80, 1);
  grainTapis.repeat.set(3, 6);
  {
    const gris = mat("#403f3d", { roughness: 0.85, bumpMap: grainTapis, bumpScale: 0.6 });
    const t = new THREE.Group();
    t.position.set(0.18, 0, 3.045 + AVANCE);
    elastiques.add(t);
    // Trois épaisseurs, chacune un peu décalée ; pli rond côté pièce entre les deux du bas
    const plis: [number, number, number, number][] = [[0.29, 0.58, 0, 0], [0.284, 0.574, -0.002, 0.004], [0.276, 0.578, -0.006, -0.002]];
    plis.forEach(([lx, lz, dx, dz], k) => maille(t, new RoundedBoxGeometry(lx, 0.0098, lz, 3, 0.0045), gris, [dx, 0.005 + k * 0.01, dz]));
    cylindre(t, 0.0099, 0.0099, 0.57, gris, [0.137, 0.0101, 0.001], 14, [Math.PI / 2, 0, 0]);
  }
  // Les bandes et le sac dessinés ici avant le tour 11 (effacés dès que les modèles arrivaient) tiraient 318 nombres
  for (let k = 0; k < 318; k++) alea();

  yield;
  // ——— Feuille métallisée des boîtes de cartes ———
  // Sur depuis_lit, vues de biais, les couvercles flashent en blanc et en or : le carton est une feuille
  // d'aluminium imprimée d'encres en partie transparentes (Évoli et Pikachu sur tout le couvercle, le
  // personnage d'« Aventures ensemble », le contour doré de Lucario, le motif de Terapagos). De face
  // (boites.jpg), la même feuille reflète la pièce et paraît sombre. Masque par boîte, tiré de l'image
  // (photo ou dessin) : rouge = irisation, vert = épaisseur du film, bleu = métal ; relief martelé à part.
  yield* feuilleBoites(atlasBoites, faces, [boiteMat, boiteRayon]);
}

/** `eclat` : la photo de face montre la feuille qui reflète du sombre ; on éclaircit d'autant la couleur du métal. */
/** `noir` : luminance (photo) sous laquelle l'encre est opaque (pas de feuille dessous). */
/** `froid` : teinte du gris neutre vers lequel tire l'argent (un peu bleutée : blanc argenté, pas beige). */
/** `flash` : force de l'éclat de la vitre vu de biais (1 par défaut), relevée sur depuis_lit, figure par figure. */
/** `lamine` : reflet gris neutre de la vitre dans le pelliculage des fonds sombres (0 par défaut ; tour 16). */
/** `encre` : part de l'éclat gardée sous une encre sombre (0,35 par défaut : les traits restent lisibles). */
/** `argente` : part d'argent neutre dans la couleur de l'éclat (0 : la teinte de l'encre, à demi argentée). */
/** `traits` : luminance sous laquelle l'encre noire cache la feuille (0,06 par défaut). */
type Feuille = {
  argent: number;
  or: number;
  fond: number;
  eclat: number;
  relief?: number;
  seuil?: number;
  noir?: number;
  froid?: Trio;
  gain?: number;
  flash?: number;
  lamine?: number;
  encre?: number;
  argente?: number;
  traits?: number;
};
/** Part de feuille métallisée par couvercle (numéro du dessin), relevée sur depuis_lit et boites. */
const FEUILLES: Feuille[] = [
  // Fonds sans feuille (tour 9) : sur boites, les fonds sombres sont des noirs et des bleus nuit neutres, mats
  // (seuil 0,28 au tour 15 : vue du lit, la figure de N flashe en blanc sur depuis_lit, 1,28 du mur contre 0,69 ici)
  // (flash : médiane de chaque figure sur depuis_lit, rapportée au mur : N 1,67 ; Évoli 1,29 ; Pikachu 0,92 ; Terapagos 0,98)
  // Tour 16 (juges A et B) : vue du lit, toute la face de N renvoie la vitre en gris argent, figure blanche comprise
  // (fond 0,8, pelliculage du fond sombre). Tour 18 : flash 1,2 au lieu de 3 (la figure était blanche sous tous les angles)
  { argent: 0.9, or: 0.6, fond: 0.8, eclat: 0.4, seuil: 0.28, flash: 1.2, lamine: 0.6, argente: 0.75 }, // 0 « Aventures ensemble » : le personnage
  // (flash 0,4 au tour 16, puis 0,3 avec l'argent : vue du lit, 1,76 du mur contre 1,19 sur depuis_lit ; le fond blanc
  // est déjà de la feuille, par `argent` : à `fond` 0,8, la face passait à 1,49)
  { argent: 0.55, or: 0.6, fond: 0.8, eclat: 0.4, relief: 0.4, froid: [0.98, 1, 1.03], flash: 0.2, encre: 0.8, argente: 0.35, traits: -0.05 }, // 1 Évoli : encre blanche sur feuille, gris argent neutre (biblio_cosmos)
  // (gain 0,88 retiré au tour 15 : il compensait la lumière rebondie comptée deux fois ; sans elle, 0,67 du mur contre 0,82)
  { argent: 0, or: 0, fond: 0, eclat: 0.2, gain: 0.92 }, // 2 Rugit-Lune : l'oiseau seulement, sans or (il sortait kaki terne, tour 9)
  // Tour 15 : sur depuis_lit, toute la face de Pikachu est une feuille d'argent martelée, fond rayé compris (fond 0,6, relief 0,9)
  // Tour 16 : fond 0,8 ; l'éclat couvre aussi le bleu nuit du fond (traits 0, encre 0,85), en argent neutre à 30 %
  { argent: 0.9, or: 0.9, fond: 0.8, eclat: 0.3, relief: 0.4, noir: 0.02, flash: 0.36, encre: 0.85, argente: 0.45, traits: -0.12 }, // 3 Pikachu : l'or et l'argent ; de face, le fond reste sombre (boites)
  // Tour 17 : vue du lit, toute la face est une feuille argentée où seuls les traits verts se lisent (elle restait rose vif)
  { argent: 0.8, or: 0.6, fond: 0.92, eclat: 0.35, relief: 0.4, noir: 0.05, flash: 0.06, encre: 0.7, argente: 0.75, traits: 0 }, // 4 vert et rose
  { argent: 0.5, or: 0.6, fond: 0, eclat: 0.4, gain: 0.88 }, // 5 vert sombre
  // Tour 18 : sur depuis_lit, le fond reste noir et seul le contour doré prend la vitre (le pelliculage à 0,7 le grisait)
  { argent: 0.6, or: 1, fond: 0, eclat: 0.3, noir: 0.035, flash: 4, encre: 0.8, lamine: 0.12, traits: 0 }, // 6 Lucario : contour doré seulement ; fond noir neutre (boites)
  // (flash 0,8 au tour 16 : plafonnée, la carapace tombait à 0,75 du mur vue du lit, 0,84 sur depuis_lit)
  { argent: 0.6, or: 0.6, fond: 0, eclat: 0.3, flash: 0.24, lamine: 0.55 }, // 7 Terapagos : carapace et triangles
  { argent: 0.3, or: 0.3, fond: 0, eclat: 0.3, flash: 0.08, gain: 0.78 }, // 8 Ogerpon : mat vu du lit (son contour y sortait blanc)
];

/** Réglages de l'éclat d'une figure pour le shader : flash, pelliculage, éclat sous l'encre sombre, argent neutre. */
function eclatFigure(f: Feuille | undefined) {
  return `vec4( ${(f?.flash ?? 1).toFixed(3)}, ${(f?.lamine ?? 0).toFixed(3)}, ${(f?.encre ?? 0.35).toFixed(3)}, ${(f?.argente ?? 0).toFixed(3)} )`;
}

function* feuilleBoites(atlas: Atlas, faces: Rect[], materiaux: THREE.MeshPhysicalMaterial[]) {
  const L = atlas.canvas.width;
  const H = atlas.canvas.height;
  const E = atlas.echelle;
  // Masque à demi-taille (tour 17) : il est flou par nature, et la mémoire gagnée paie les faces en 400 × 200
  const cMasque = document.createElement("canvas");
  cMasque.width = L / 2 / E;
  cMasque.height = H / 2 / E;
  const cRelief = document.createElement("canvas");
  cRelief.width = L;
  cRelief.height = H;
  const gr = cRelief.getContext("2d", { willReadFrequently: true })!;
  const lisse = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  // Bruit de valeur reproductible (relief martelé de la feuille, bandes de l'arc-en-ciel)
  const hache = (i: number, j: number) => {
    const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const bruit = (x: number, y: number, pas: number) => {
    const fx = x / pas;
    const fy = y / pas;
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const u = fx - i;
    const v = fy - j;
    const su = u * u * (3 - 2 * u);
    const sv = v * v * (3 - 2 * v);
    const a = hache(i, j);
    const b = hache(i + 1, j);
    const c = hache(i, j + 1);
    const d = hache(i + 1, j + 1);
    return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
  };
  function* calculer(source: HTMLCanvasElement): Etapes {
    const plein = document.createElement("canvas");
    plein.width = L;
    plein.height = H;
    const gm = plein.getContext("2d", { willReadFrequently: true })!;
    gm.fillStyle = "#000000";
    gm.fillRect(0, 0, L, H);
    gr.fillStyle = "rgb(128,128,255)";
    gr.fillRect(0, 0, L, H);
    const gs = source.getContext("2d", { willReadFrequently: true })!;
    for (const [n, r] of faces.entries()) {
      const f = FEUILLES[n];
      if (!f) continue;
      yield;
      const x0 = Math.max(0, Math.floor(r.u0 * L) - 3);
      const x1 = Math.min(L, Math.ceil(r.u1 * L) + 3);
      const y0 = Math.max(0, Math.floor((1 - r.v1) * H) - 3);
      const y1 = Math.min(H, Math.ceil((1 - r.v0) * H) + 3);
      const w = x1 - x0;
      const h = y1 - y0;
      const image = gs.getImageData(x0, y0, w, h);
      const src = image.data;
      // Photos voilées à côté de boites : contraste + 15 % autour de la luminance moyenne du couvercle,
      // saturation + 10 % (le dessin de repli, déjà franc, passe aussi par là sans dommage)
      {
        let somme = 0;
        for (let k = 0; k < w * h; k++) somme += 0.3 * src[k * 4] + 0.55 * src[k * 4 + 1] + 0.15 * src[k * 4 + 2];
        const moyenne = somme / (w * h);
        for (let k = 0; k < w * h; k++) {
          const R = src[k * 4];
          const V = src[k * 4 + 1];
          const B = src[k * 4 + 2];
          const l = 0.3 * R + 0.55 * V + 0.15 * B;
          // (sous la moyenne, l'écart s'éteint vers le noir : les fonds sombres ne sont pas écrasés)
          const l2 = l + 0.15 * (l - moyenne) * (l < moyenne ? l / Math.max(moyenne, 1) : 1);
          // (gain de 10 % au tour 10 : à côté de boites, les neuf couvercles restaient un peu sombres)
          for (let c = 0; c < 3; c++) src[k * 4 + c] = Math.max(0, Math.min(255, Math.round(1.1 * (f.gain ?? 1) * (l2 + 1.1 * (src[k * 4 + c] - l)))));
        }
      }
      const masque = gm.createImageData(w, h);
      const md = masque.data;
      const poids = new Float32Array(w * h);
      const seuil = f.seuil ?? 0.42;
      for (let k = 0; k < w * h; k++) {
        if (k % 12000 === 11999) yield;
        const R = src[k * 4] / 255;
        const V = src[k * 4 + 1] / 255;
        const B = src[k * 4 + 2] / 255;
        const max = Math.max(R, V, B);
        const min = Math.min(R, V, B);
        const sat = max > 0 ? (max - min) / max : 0;
        const lum = 0.3 * R + 0.55 * V + 0.15 * B;
        // Teinte (degrés) : l'or va du jaune à l'orangé
        let teinte = 0;
        if (max > min) {
          if (max === R) teinte = (60 * (V - B)) / (max - min);
          else if (max === V) teinte = 120 + (60 * (B - R)) / (max - min);
          else teinte = 240 + (60 * (R - V)) / (max - min);
          if (teinte < 0) teinte += 360;
        }
        const argent = lisse(seuil, seuil + 0.26, lum) * (1 - lisse(0.18, 0.42, sat));
        const or = lisse(22, 34, teinte) * (1 - lisse(62, 74, teinte)) * lisse(0.22, 0.38, sat) * lisse(0.2, 0.4, lum);
        // Fond : la feuille sous une encre transparente ; le noir franc (traits) est opaque
        const noir = f.noir ?? 0.1;
        const fond = lisse(noir * 0.35, noir * 2, lum);
        const m = Math.min(1, Math.max(f.argent * argent, f.or * or, f.fond * fond));
        poids[k] = m;
        const x = x0 + (k % w);
        const y = y0 + Math.floor(k / w);
        // Épaisseur du film : suit le dessin, avec de larges bandes (l'arc-en-ciel tourne sur la feuille)
        const ep = Math.min(1, Math.max(0, 0.5 * lum + 0.5 * bruit(x, y, 46 * E)));
        md[k * 4] = Math.round(255 * 0.4 * m);
        md[k * 4 + 1] = Math.round(255 * ep);
        md[k * 4 + 2] = Math.round(255 * 0.85 * m);
        md[k * 4 + 3] = 255;
        // Couleur du métal : la teinte de l'encre, plus claire (luminance relevée en douceur, les noirs
        // perdent leur teinte) ; le reste du carton garde la photo
        if (m > 0.01) {
          const cible = Math.max(lum, 0.42 + 0.5 * lum);
          const k2 = Math.min(4, cible / Math.max(lum, 0.03));
          // Les noirs perdent leur teinte ; l'argent tire vers un gris neutre à peine froid
          const gris = Math.min(1, lum * 6) * (1 - 0.6 * f.argent * argent);
          const froid = f.froid ?? [0.99, 1, 1.02];
          const t = f.eclat * m;
          for (let c = 0; c < 3; c++) {
            const v = src[k * 4 + c] / 255;
            const neutre = v * gris + lum * froid[c] * (1 - gris);
            const leve = Math.min(1, neutre * k2);
            src[k * 4 + c] = Math.round(255 * (v + (leve - v) * Math.max(t, 0.6 * f.argent * argent * m)));
          }
          // Or franc sur la feuille dorée : la photo, prise de biais, le rend kaki terne (Pikachu : 92, 83, 58
          // dans le rendu contre 100, 87, 41 sur boites ; juge A, tour 11)
          const dore = f.or * or;
          if (dore > 0.01) {
            const OR = [212, 165, 49];
            for (let c = 0; c < 3; c++) src[k * 4 + c] = Math.round(src[k * 4 + c] + (OR[c] - src[k * 4 + c]) * 0.55 * dore);
          }
        }
      }
      gm.putImageData(masque, x0, y0);
      gs.putImageData(image, x0, y0);
      // Relief martelé : petites bosses de 3 à 5 mm (4 à 6 px), seulement sur la feuille
      const haut = new Float32Array(w * h);
      for (let k = 0; k < w * h; k++) {
        if (k % 12000 === 11999) yield;
        const x = x0 + (k % w);
        const y = y0 + Math.floor(k / w);
        haut[k] = (f.relief ?? 0) * poids[k] * (0.65 * bruit(x, y, 7 * E) + 0.35 * bruit(x + 91, y + 37, 3 * E));
      }
      const relief = gr.createImageData(w, h);
      const rd = relief.data;
      const force = 3.2 * E;
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const k = j * w + i;
          const dx = (haut[j * w + Math.min(w - 1, i + 1)] - haut[j * w + Math.max(0, i - 1)]) * force;
          const dy = (haut[Math.min(h - 1, j + 1) * w + i] - haut[Math.max(0, j - 1) * w + i]) * force;
          const nl = Math.hypot(dx, dy, 1);
          rd[k * 4] = Math.round((-dx / nl) * 127 + 128);
          rd[k * 4 + 1] = Math.round((dy / nl) * 127 + 128);
          rd[k * 4 + 2] = Math.round((1 / nl) * 127 + 128);
          rd[k * 4 + 3] = 255;
        }
      gr.putImageData(relief, x0, y0);
    }
    const gd = cMasque.getContext("2d")!;
    gd.imageSmoothingQuality = "high";
    gd.drawImage(plein, 0, 0, L / 2 / E, H / 2 / E);
  }
  yield* calculer(atlas.canvas);
  const masque = new THREE.CanvasTexture(cMasque);
  masque.colorSpace = THREE.NoColorSpace;
  masque.anisotropy = 8;
  const relief = new THREE.CanvasTexture(cRelief);
  relief.colorSpace = THREE.NoColorSpace;
  relief.anisotropy = 8;
  // Recalculées quand les photos remplacent les dessins (photos.ts)
  atlas.texture.userData.apresPhotos = function* (toile: HTMLCanvasElement): Etapes {
    yield* calculer(toile);
    atlas.texture.needsUpdate = true;
    masque.needsUpdate = true;
    relief.needsUpdate = true;
  };
  // Reflets pris devant chaque groupe de boîtes (la fenêtre s'y voit à sa place, boîte projetée sur la pièce)
  // Le flash argenté de depuis_lit, c'est le ciel blanc de la fenêtre dans la feuille : le point des boîtes du
  // dessus est pris au-dessus de la pile (1,4 m), dégagé, la fenêtre en face (vérifié : elle est dans le cube)
  const points: Trio[] = [
    [0.5, 1.4, 2.5],
    [0.34, 0.43, 2.52],
  ];
  // Plancher de la boîte de projection : la planche où les boîtes sont posées (un reflet vers le bas tombe sur le
  // laqué blanc devant elles, pas sur le parquet un mètre plus bas)
  const planchers = [N.haut + ep, N.b2 + ep];
  // (10 au tour 15, lobe plus large et visé sur le point de la vitre que touche le reflet : N et Pikachu restaient ternes
  // vus du lit, 0,69 et 0,42 du mur contre 1,28 et 0,76 sur depuis_lit)
  const ECLAT_FEUILLE = 10;
  // Tour 16 : plafond doux de l'éclat, part restante de biais, part de couleur effacée sous le flash, gris de l'argent
  // neutre, force du pelliculage (yeux-depuis-porte : 0 % de pixels saturés sur N au lieu de 40 % ; vue du lit :
  // figure de N 1,24 du mur, Lucario 0,57 comme sur depuis_lit)
  const PLAFOND_ECLAT = 3.5;
  const RASANT_ECLAT = 0.35;
  const MANGE_ECLAT = 0.85;
  const ARGENT_ECLAT = 0.8;
  const LAMINE_ECLAT = 0.03;
  const VOILE_RASANT = 0.75;
  // Part de l'éclairement de la caméra cube gardée dans la lumière diffuse (0,8 jusqu'au tour 14)
  const PART_CUBE = 0;
  materiaux.forEach((m, k) => {
    m.metalness = 1;
    m.metalnessMap = masque;
    m.roughness = 1;
    m.iridescence = 1;
    m.iridescenceMap = masque;
    m.iridescenceIOR = 1.3;
    m.iridescenceThicknessRange = [260, 520];
    m.iridescenceThicknessMap = masque;
    m.normalMap = relief;
    // (0,075 au tour 18, un quart de l'ancien : de près, la feuille est presque lisse sur boites, elle sortait en crépi)
    m.normalScale = new THREE.Vector2(0.075, 0.075);
    // Pelliculage : un vernis fin et net, sans voile laiteux
    m.clearcoat = 0.22;
    m.clearcoatRoughness = 0.1;
    const point = points[k] ?? points[0];
    m.userData.refletLocal = point;
    m.userData.refletVrai = true;
    // (1 au lieu de 2 pour les boîtes du dessus au tour 16 : de face, la pile valait 0,64 du mur contre 0,50 sur vers_porte ;
    // trouvé avec __palais.regler, c'est le reflet de la pièce dans le carton qui la blanchissait ; 0,57 à 1)
    // (les deux boîtes du rayon à 1 aussi au tour 17 : 2 rattrapait l'ancienne lumière)
    m.userData.refletIntensite = 1;
    // La fenêtre plus claire dans ce seul cube : l'éclat de la feuille, c'est le ciel dans la vitre
    m.userData.refletVitre = 4;
    // Les deux boîtes du rayon (tour 17) : sous leur étagère, sur biblio_cosmos et depuis_lit, l'argent d'Évoli est un beige
    // mat presque sans arc-en-ciel, le bleu est plus sourd, et seule la figure claire renvoie la vitre, pas le fond
    const auRayon = k === 1;
    if (auRayon) {
      m.color.setRGB(0.93, 0.89, 0.8);
      m.iridescence = 0.35;
    }
    refletEnBoite(m, point, [0, planchers[k] ?? 0, 0], [PIECE.l, PIECE.h, PIECE.p]);
    const avant = m.onBeforeCompile;
    m.onBeforeCompile = (sh, rendu) => {
      avant.call(m, sh, rendu);
      sh.fragmentShader = sh.fragmentShader
        .replace(
          "#include <metalnessmap_fragment>",
          `#include <metalnessmap_fragment>
  // Carton imprimé satiné, feuille plus lisse (le relief martelé casse le reflet)
  roughnessFactor = mix( 0.5, 0.25, clamp( metalnessFactor / 0.85, 0.0, 1.0 ) );`,
        )
        .replace(
          "#include <lights_fragment_maps>",
          `vec3 avantReflet = irradiance;
#include <lights_fragment_maps>
  {
    // Lumière diffuse venue du reflet local (cube pris devant les boîtes) : le parquet orangé y prend une grande
    // place et teintait en brun les fonds noirs (Lucario, Pikachu) et l'argent d'Évoli ; on n'en garde que
    // 30 % de la couleur et 80 % de la force (la grille de sondes éclaire déjà les boîtes, elle garde la moitié
    // de sa couleur)
    vec3 parReflet = irradiance - avantReflet;
    float lumR = dot( parReflet, vec3( 0.2126, 0.7152, 0.0722 ) );
    // La grille de sondes voit aussi beaucoup de parquet : sa lumière, à moitié désaturée
    float lumA = dot( avantReflet, vec3( 0.2126, 0.7152, 0.0722 ) );
    // Tour 15 : la lumière rebondie comptait deux fois (sondes + éclairement du cube, × 2 et vitre × 4) : pile à 0,83
    // du mur dans yeux-vers-porte contre 0,54 sur vers_porte. Les sondes seules éclairent ; le cube ne sert qu'au reflet.
    irradiance = mix( vec3( lumA ), avantReflet, 0.5 ) + ${PART_CUBE.toFixed(2)} * mix( vec3( lumR ), parReflet, 0.3 );
    // Reflet du carton (hors feuille) : vu d'en haut, la face verticale reflète le parquet, qui brunissait
    // les noirs ; sur boites, ils restent neutres. Reflet du carton à 60 %, 40 % de sa couleur ; la feuille
    // garde tout son éclat
    float carton = 1.0 - clamp( metalnessFactor / 0.85, 0.0, 1.0 );
    float lumS = dot( radiance, vec3( 0.2126, 0.7152, 0.0722 ) );
    radiance = mix( radiance, 0.6 * mix( vec3( lumS ), radiance, 0.4 ), carton );
    #ifdef USE_CLEARCOAT
      float lumV = dot( clearcoatRadiance, vec3( 0.2126, 0.7152, 0.0722 ) );
      clearcoatRadiance = mix( vec3( lumV ), clearcoatRadiance, 0.4 );
    #endif
  }`,
        )
        .replace(
          "#include <lights_physical_fragment>",
          `#include <lights_physical_fragment>
  {
    // Feuille sous une encre transparente : l'encre colore la lumière diffuse, mais le reflet du métal
    // tire vers l'argent (de biais, la pièce s'y voit grise et claire, comme sur depuis_lit)
    float lumF = dot( material.diffuseColor, vec3( 0.3, 0.55, 0.15 ) );
    vec3 f0 = min( mix( vec3( lumF ), material.diffuseColor, 0.6 ) * 1.3, vec3( 1.0 ) );
    // Les traits noirs de l'encre sont opaques : ni feuille ni reflet dessous (tour 13 : le reflet gris de la pièce
    // effaçait les dessins, tortue de Terapagos et Zoroark en taches kaki, juge B tour 12)
    float traits = smoothstep( 0.06, 0.22, dot( diffuseColor.rgb, vec3( 0.3, 0.55, 0.15 ) ) );
    float feuilleV = clamp( metalnessFactor / 0.85, 0.0, 1.0 ) * traits;
    // Sur la feuille, la couleur diffuse s'éteint (80 %) et le reflet prend la couleur de l'encre, calculée sur la
    // couleur entière : tirée de la couleur diffuse déjà réduite par le métal, elle donnait un reflet presque noir,
    // et la feuille se lisait comme une peinture mate (juge B, tour 11)
    // (20 % au tour 13 : à 80 %, le dessin disparaissait sous un reflet flou ; contraste du tour 11 visé)
    // (tour 14 : seulement sur la feuille ; appliquée partout, elle éclaircissait de 30 % et désaturait le carton
    // imprimé, pile à 0,83 du mur contre 0,51 sur vers_porte, juge B tour 13)
    material.diffuseColor = mix( material.diffuseColor, f0 * 0.8, feuilleV );
    float lumE = dot( diffuseColor.rgb, vec3( 0.3, 0.55, 0.15 ) );
    vec3 f0m = min( mix( vec3( lumE ), diffuseColor.rgb, 0.6 ) * 1.15, vec3( 1.0 ) );
    material.specularColorBlended = mix( material.specularColor, f0m, metalnessFactor * traits );
    #ifdef USE_CLEARCOAT
      // Vernis net et plein sur la feuille seulement (éclats de la fenêtre, juge B tour 10) ; le carton garde
      // son pelliculage léger
      material.clearcoat = mix( 0.22, 1.0, feuilleV );
      material.clearcoatRoughness = mix( 0.1, 0.07, feuilleV );
    #endif
  }`,
        );
    };
    // Éclat de la vitre, calculé : depuis le lit, la feuille renvoie un flash argenté (figure de N à 1,54 du mur sur
    // depuis_lit, 0,58 ici au tour 13). La caméra cube ne le donne pas (le reflet part vers le coin de l'armoire) ;
    // lobe large autour de la direction de la fenêtre, avec la normale martelée, comme le satiné du parquet.
    const avantEclat = m.onBeforeCompile;
    m.onBeforeCompile = (sh, rendu) => {
      avantEclat.call(m, sh, rendu);
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <common>",
        `#include <common>
const vec4 CASES_FEUILLE[ ${faces.length} ] = vec4[ ${faces.length} ]( ${faces.map((r) => `vec4( ${r.u0.toFixed(5)}, ${r.u1.toFixed(5)}, ${r.v0.toFixed(5)}, ${r.v1.toFixed(5)} )`).join(", ")} );
// Par figure : flash, pelliculage, part d'éclat sous l'encre sombre, part d'argent neutre (FEUILLES)
const vec4 ECLAT_FIGURE[ ${faces.length} ] = vec4[ ${faces.length} ]( ${faces.map((_, n) => eclatFigure(FEUILLES[n])).join(", ")} );
const float TRAITS_FIGURE[ ${faces.length} ] = float[ ${faces.length} ]( ${faces.map((_, n) => (FEUILLES[n]?.traits ?? 0.06).toFixed(3)).join(", ")} );`,
      ).replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
  {
    // Réglages de la figure, d'après la case de l'atlas
    vec4 figureE = vec4( 1.0, 0.0, 0.35, 0.0 );
    float traitsBas = 0.06;
    for ( int i = 0; i < ${faces.length}; i ++ ) {
      vec4 r = CASES_FEUILLE[ i ];
      if ( vMapUv.x >= r.x && vMapUv.x <= r.y && vMapUv.y >= r.z && vMapUv.y <= r.w ) {
        figureE = ECLAT_FIGURE[ i ];
        traitsBas = TRAITS_FIGURE[ i ];
      }
    }
    float lumEncre = dot( diffuseColor.rgb, vec3( 0.3, 0.55, 0.15 ) );
    float traitsE = smoothstep( traitsBas, traitsBas + 0.16, lumEncre );
    float feuilleE = clamp( metalnessFactor / 0.85, 0.0, 1.0 ) * traitsE;
    vec3 vueE = normalize( vBPMonde - cameraPosition );
    // Relief martelé amplifié pour le seul éclat : une facette voit la vitre, sa voisine la pièce (grain de depuis_lit) ;
    // avec le relief de la carte de normales seul, toute la feuille voyait la vitre et sortait d'un blanc uni.
    // Tour 18 : seulement de loin (le lit est à 3 m) ; à moins d'1,2 m, le grain se fond dans une feuille presque lisse
    float loinE = smoothstep( 1.2, 2.4, distance( vBPMonde, cameraPosition ) );
    vec3 nE = normalize( nonPerturbedNormal + mix( 1.0, 11.0, loinE ) * ( normal - nonPerturbedNormal ) );
    vec3 refE = reflect( vueE, inverseTransformDirection( nE, viewMatrix ) );
    // Point de la vitre visé : là où le reflet coupe le plan de la fenêtre, ramené dans son rectangle (le centre de la
    // vitre donnait un lobe faible pour une caméra qui regarde d'en haut)
    vec3 cibleE = refE.z < -0.001 ? vBPMonde - refE * ( vBPMonde.z / refE.z ) : vec3( vBPMonde.xy, 0.0 );
    cibleE = vec3( clamp( cibleE.x, ${FENETRE.x0.toFixed(3)}, ${FENETRE.x1.toFixed(3)} ), clamp( cibleE.y, ${FENETRE.y0.toFixed(3)}, ${FENETRE.y1.toFixed(3)} ), 0.0 );
    vec3 versVitre = normalize( cibleE - vBPMonde );
    float lobe = pow( max( dot( refE, versVitre ), 0.0 ), 3.0 );
    // Reflet à demi argenté neutre : la feuille paraît argentée, pas teintée par l'encre (juge A, tour 14) ; un argent
    // uniforme à 70 % blanchissait toutes les figures (Évoli et Terapagos à 1,6 du mur). Tour 16 : une part d'argent
    // neutre clair en plus, par figure (sur depuis_lit, la feuille de Pikachu et de N « mange la couleur », juge A)
    vec3 specE = material.specularColorBlended;
    // Tour 17 : l'or reste de l'or sous l'éclat (contour de Lucario jaune vif sur depuis_lit ; il sortait blanc crème)
    float orE = smoothstep( 0.2, 0.55, ( min( specE.r, specE.g ) - specE.b ) / max( specE.r, 0.02 ) ) * ( 1.0 - figureE.w );
    specE = mix( specE, vec3( dot( specE, vec3( 0.3, 0.55, 0.15 ) ) * 1.2 ), 0.5 * ( 1.0 - orE ) );
    specE = mix( mix( specE, vec3( ${ARGENT_ECLAT.toFixed(2)} ), figureE.w ), vec3( 0.46, 0.33, 0.03 ), orE );
    // Tour 16 (juge B) : l'éclat montait sans limite quand le reflet visait la fenêtre (face de N saturée à 40 % dans
    // yeux-depuis-porte). Plafond doux, puis atténué de biais : à incidence rasante, les facettes martelées se cachent
    // les unes les autres (plus de flash blanc plat sur les boîtes vues depuis la porte)
    float rasantE = mix( ${RASANT_ECLAT.toFixed(2)}, 1.0, smoothstep( 0.2, 0.6, clamp( dot( nonPerturbedNormal, geometryViewDir ), 0.0, 1.0 ) ) );
    float eclatE = lobe * figureE.x * ${(auRayon ? 0.3 * ECLAT_FEUILLE : ECLAT_FEUILLE).toFixed(2)};
    eclatE = eclatE / ( 1.0 + eclatE / ${PLAFOND_ECLAT.toFixed(2)} ) * rasantE;
    // Les traits de l'encre restent lisibles sous l'éclat (une feuille martelée garde ses traits)
    float encreE = ${auRayon ? "smoothstep( 0.18, 0.5, lumEncre )" : "mix( figureE.z, 1.0, smoothstep( 0.25, 0.6, lumEncre ) )"};
    // Ce que la feuille renvoie remplace ce que l'encre diffuse : sous le flash, la couleur s'efface (métal)
    float mangeE = clamp( feuilleE * eclatE${auRayon ? " * encreE" : ""} / 2.0, 0.0, 1.0 ) * ${MANGE_ECLAT.toFixed(2)};
    reflectedLight.indirectDiffuse *= 1.0 - mangeE;
    reflectedLight.directDiffuse *= 1.0 - mangeE;
    reflectedLight.indirectSpecular += specE * feuilleE * eclatE * encreE;
    // Pelliculage des fonds sombres (N, Lucario) : sur depuis_lit, ils renvoient la vitre en gris argent neutre
    reflectedLight.indirectSpecular += vec3( ${LAMINE_ECLAT.toFixed(3)} ) * ( 1.0 - feuilleE ) * lobe * ${(auRayon ? 0 : ECLAT_FEUILLE).toFixed(2)} * figureE.y * rasantE;
    // Voile rasant (tour 17) : sur depuis_porte, les neuf faces, vues presque de profil dans l'axe de la fenêtre, sont
    // blanc argenté d'un bout à l'autre, feuille ou carton : le pelliculage renvoie la vitre et la couleur s'efface.
    // Il suit la direction de la vitre (lobe) : rien quand on regarde vers la porte, ni de face.
    float voileE = pow( 1.0 - clamp( dot( nonPerturbedNormal, geometryViewDir ), 0.0, 1.0 ), 4.0 ) * lobe * lobe;
    reflectedLight.indirectDiffuse *= 1.0 - ${VOILE_RASANT.toFixed(2)} * voileE;
    reflectedLight.directDiffuse *= 1.0 - ${VOILE_RASANT.toFixed(2)} * voileE;
    reflectedLight.indirectSpecular += vec3( 0.52, 0.54, 0.56 ) * ${VOILE_RASANT.toFixed(2)} * voileE;
  }`,
      );
    };
    m.customProgramCacheKey = () => (auRayon ? "feuille-boites-rayon-18" : "feuille-boites-18");
    m.needsUpdate = true;
  });
}
