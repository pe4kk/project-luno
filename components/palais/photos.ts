// Images tirées des photos de l'élève (poster, couvercles des boîtes, éventail, cartes
// postales, fond d'écran). Elles ne sont jamais dans le dépôt, qui est public : une seule
// image JPEG rangée dans son stockage privé (`demandes/<compte>/palais/…`), lisible par
// lui seul (règles du stockage). Connecté, la visite la télécharge une fois, la garde dans
// le navigateur et remplace les dessins du code ; sinon, les dessins restent.

import * as THREE from "three";
import type { Etapes } from "./tranches";
import { supabase } from "@/lib/synchro";
import type { Atlas, Rect } from "./outils";

export type Zone = [x: number, y: number, largeur: number, hauteur: number];

/** Image publiée et ses zones en pixels. Changer le nom du fichier à chaque nouvelle image. */
export const PHOTOS_CHAMBRE = {
  fichier: "palais/chambre-photos-v9.jpg",
  zones: {
    poster: [0, 0, 750, 1050],
    "boite-0": [760, 0, 400, 200],
    "boite-1": [1170, 0, 400, 200],
    "boite-2": [1580, 0, 400, 200],
    "boite-3": [760, 210, 400, 200],
    "boite-4": [1170, 210, 400, 200],
    "boite-5": [1580, 210, 400, 200],
    "boite-6": [760, 420, 400, 200],
    "boite-7": [1170, 420, 400, 200],
    "boite-8": [1580, 420, 400, 200],
    "boite-9": [760, 630, 400, 200],
    "boite-10": [1170, 630, 400, 200],
    eventail: [0, 1060, 400, 400],
    "eventail-masque": [410, 1060, 400, 400],
    "carte-nb": [820, 1060, 300, 200],
    "carte-couleur": [1130, 1060, 150, 210],
    ecran: [1290, 1060, 640, 360],
    "boite-metal-2": [1590, 632, 448, 218],
    "boite-metal-1": [1590, 856, 224, 200],
    // Tour 17 : la vraie vue par la fenêtre (18 m de façade d'en face, trois photos calibrées reprojetées à 20 m)
    dehors: [0, 2048, 1536, 1536],
    // Coin bibliothèque : dos des livres redressés un par un (rangées entières), flancs et couvercles
    "dos-romans": [256, 1470, 925, 346],
    "dos-poches": [1190, 1470, 631, 256],
    "flanc-logo": [256, 1830, 224, 160],
    "flanc-zenith": [490, 1830, 224, 160],
    "couvercle-tin": [724, 1830, 256, 96],
    // Tour 6 : face de la Vault X, bouts des boîtes côté fenêtre (vers_porte), dos des encyclopédies
    "vault-face": [1826, 1476, 216, 226],
    "flanc-hooh": [986, 1832, 224, 160],
    "flanc-vert": [1216, 1832, 224, 160],
    "dos-encyclo": [1934, 1062, 90, 405],
    // Tour 7 : The Hawthorne Legacy (biblio_cosmos), dos et couverture (case du dessus, tournée)
    "hawthorne-dos": [760, 840, 512, 78],
    "hawthorne-couv": [1464, 1736, 200, 292],
    // Face de la Vault X plus grande, taches de lumière de la photo atténuées
    "vault-face-hd": [1680, 1732, 300, 314],
    // Couverture de l'Atlas du Cosmos (biblio_cosmos), couchée d'un quart de tour : la scène la redresse
    "cosmos-couv": [1280, 832, 300, 225],
  } satisfies Record<string, Zone>,
};
/** Les neuf couvercles deux fois plus fins (800 × 400, deux par rangée), chargés aux niveaux de détail ×2 et ×4. */
const COFFRETS_HD = "palais/coffrets-hd-v1.jpg";
const zoneHd = (nom: string): Zone | null => {
  const n = /^boite-([0-8])$/.exec(nom)?.[1];
  return n ? [(+n % 2) * 800, Math.floor(+n / 2) * 400, 800, 400] : null;
};
export type NomPhoto = keyof typeof PHOTOS_CHAMBRE.zones;

type Entiere = { nom: NomPhoto; masque?: NomPhoto };
/** `part` : morceau de la zone (pixels, depuis son coin haut gauche) ; `pad` : bords prolongés autour de la case. */
type EnCase = { nom: NomPhoto; x: number; y: number; w: number; h: number; part?: Zone; pad?: number };

/** La texture entière sera remplacée par cette zone (le masque, en gris, donne la transparence). */
export function avecPhoto<T extends THREE.Texture>(tex: T, nom: NomPhoto, masque?: NomPhoto): T {
  tex.userData.photo = { nom, masque } satisfies Entiere;
  return tex;
}

/**
 * Une case d'un atlas sera repeinte avec cette zone, ou avec un morceau de la zone (`part`, en pixels :
 * une rangée de dos de livres photographiés tient dans une seule zone). `pad` prolonge les bords de
 * l'image autour de la case, pour que les cases voisines ne bavent pas de loin.
 */
export function caseAvecPhoto(atlas: Atlas, r: Rect, nom: NomPhoto, part?: Zone, pad = 0) {
  const e = atlas.echelle;
  const x = Math.round(r.u0 * atlas.l - 0.5);
  const y = Math.round((1 - r.v1) * atlas.h - 0.5);
  const w = Math.round((r.u1 - r.u0) * atlas.l + 1);
  const h = Math.round((r.v1 - r.v0) * atlas.h + 1);
  const liste: EnCase[] = (atlas.texture.userData.cases ??= []);
  liste.push({ nom, x: x * e, y: y * e, w: w * e, h: h * e, part, pad: pad * e });
}

/**
 * Masque des parties argentées ou dorées d'une image (pixels clairs et peu saturés, ou dorés), dans
 * `cible` (même rapport de taille), lu par canal comme le fait three.js : rouge = irisation
 * (`iridescenceMap`), vert = épaisseur du film (`iridescenceThicknessMap`, la luminance de l'image :
 * l'arc-en-ciel suit le dessin, comme sur un vrai film holographique), bleu = métal (`metalnessMap`, 0,6
 * sur le film, rien sur le blanc des textes). Le matériau garde metalness = 1.
 */
export function masqueIrisation(source: HTMLCanvasElement, cible: HTMLCanvasElement) {
  const w = cible.width;
  const h = cible.height;
  const g = cible.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(source, 0, 0, w, h);
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  const lisse = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255;
    const v = d[i + 1] / 255;
    const b = d[i + 2] / 255;
    const max = Math.max(r, v, b);
    const min = Math.min(r, v, b);
    const sat = max > 0 ? (max - min) / max : 0;
    const lum = 0.3 * r + 0.55 * v + 0.15 * b;
    // Argent : clair et presque gris ; or : jaune clair (rouge ≥ vert > bleu)
    // (le blanc franc du carton n'est pas de l'argent : il reste mat)
    const argent = lisse(0.5, 0.78, lum) * (1 - lisse(0.9, 0.98, lum)) * (1 - lisse(0.16, 0.36, sat));
    const or = lisse(0.42, 0.62, lum) * lisse(0.25, 0.4, sat) * (1 - lisse(0.75, 0.9, sat)) * (r >= v * 0.95 && v > b * 1.25 && r - v < 0.3 ? 1 : 0);
    const m = Math.max(argent, or * 0.85);
    d[i] = Math.round(255 * m);
    d[i + 1] = Math.round(255 * lum);
    d[i + 2] = Math.round(255 * 0.6 * m * (1 - lisse(0.8, 0.94, lum)));
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // Adoucit les bords du masque (pas d'aplats découpés au pixel)
  g.filter = "blur(1px)";
  g.drawImage(cible, 0, 0);
  g.filter = "none";
}

const CACHE = "luno-palais";
const cle = (compte: string, fichier: string) => new Request(`/__palais/${compte}/${fichier}`);

/** Les photos du compte : la chambre et, si `fin`, les couvercles des coffrets en plus fin. */
export async function chargerPhotos(compte: string, fin = false) {
  const [chambre, coffrets] = await Promise.all([charger(compte, PHOTOS_CHAMBRE.fichier), fin ? charger(compte, COFFRETS_HD).catch(() => null) : null]);
  return chambre && { chambre, coffrets };
}

/** Une image du compte : la copie gardée, sinon le stockage privé. `null` si elle n'existe pas. */
async function charger(compte: string, fichier: string): Promise<CanvasImageSource | null> {
  let blob: Blob | null = null;
  const cache = typeof caches !== "undefined" ? await caches.open(CACHE).catch(() => null) : null;
  if (cache) {
    const garde = await cache.match(cle(compte, fichier));
    if (garde) blob = await garde.blob();
  }
  if (!blob) {
    const { data, error } = await supabase().storage.from("demandes").download(`${compte}/${fichier}`);
    if (error || !data) return null;
    blob = data;
    if (cache) {
      // Les anciennes versions de l'image ne servent plus.
      const utiles = [PHOTOS_CHAMBRE.fichier, COFFRETS_HD].map((f) => cle(compte, f).url);
      for (const r of await cache.keys()) if (!utiles.includes(r.url)) await cache.delete(r);
      await cache.put(cle(compte, fichier), new Response(blob, { headers: { "Content-Type": "image/jpeg" } })).catch(() => {});
    }
  }
  if ("createImageBitmap" in window) return createImageBitmap(blob);
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.src = url;
  await img.decode();
  URL.revokeObjectURL(url);
  return img;
}

/** Efface la copie gardée (à la déconnexion : les photos sont personnelles). */
export async function oublierPhotos() {
  if (typeof caches !== "undefined") await caches.delete(CACHE).catch(() => false);
}

/** Remplace les dessins marqués par les zones de l'image. Renvoie le nombre de textures changées. */
export function* appliquerPhotos(scene: THREE.Object3D, image: CanvasImageSource, coffrets: CanvasImageSource | null = null): Etapes<number> {
  const textures = new Set<THREE.Texture>();
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    if (!m) return;
    for (const x of Array.isArray(m) ? m : [m]) {
      const map = (x as THREE.MeshStandardMaterial).map;
      if (map && (map.userData.photo || map.userData.cases)) textures.add(map);
    }
  });
  const z = PHOTOS_CHAMBRE.zones;
  for (const tex of textures) {
    yield;
    const entiere = tex.userData.photo as Entiere | undefined;
    if (entiere) {
      const [x, y, w, h] = z[entiere.nom];
      const toile = document.createElement("canvas");
      toile.width = w;
      toile.height = h;
      const g = toile.getContext("2d")!;
      g.drawImage(image, x, y, w, h, 0, 0, w, h);
      if (entiere.masque) {
        const [mx, my] = z[entiere.masque];
        const masque = document.createElement("canvas");
        masque.width = w;
        masque.height = h;
        const gm = masque.getContext("2d")!;
        gm.drawImage(image, mx, my, w, h, 0, 0, w, h);
        const a = gm.getImageData(0, 0, w, h).data;
        const pixels = g.getImageData(0, 0, w, h);
        for (let i = 0; i < a.length; i += 4) pixels.data[i + 3] = a[i];
        g.putImageData(pixels, 0, 0);
      }
      // La taille change : on libère l'ancienne texture avant de donner la nouvelle image.
      tex.dispose();
      tex.image = toile;
      tex.needsUpdate = true;
      // Image redressée ou cartes tirées de la photo (métal d'un titre argenté) : faites par l'objet
      const apres = tex.userData.apresPhotos as ((toile: HTMLCanvasElement) => Etapes | void) | undefined;
      yield* apres?.(toile) ?? [];
    }
    const cases = tex.userData.cases as EnCase[] | undefined;
    if (cases) {
      const toile = tex.image as HTMLCanvasElement;
      const g = toile.getContext("2d")!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      for (const c of cases) {
        const [x, y, w, h] = z[c.nom];
        const [px, py, pw, ph] = c.part ?? [0, 0, w, h];
        const hd = coffrets && zoneHd(c.nom);
        const k = hd ? hd[2] / w : 1;
        if (hd) g.drawImage(coffrets, hd[0] + px * k, hd[1] + py * k, pw * k, ph * k, c.x, c.y, c.w, c.h);
        else g.drawImage(image, x + px, y + py, pw, ph, c.x, c.y, c.w, c.h);
        const p = c.pad ?? 0;
        if (p > 0) {
          g.drawImage(toile, c.x, c.y, c.w, 1, c.x, c.y - p, c.w, p);
          g.drawImage(toile, c.x, c.y + c.h - 1, c.w, 1, c.x, c.y + c.h, c.w, p);
          g.drawImage(toile, c.x, c.y - p, 1, c.h + 2 * p, c.x - p, c.y - p, p, c.h + 2 * p);
          g.drawImage(toile, c.x + c.w - 1, c.y - p, 1, c.h + 2 * p, c.x + c.w, c.y - p, p, c.h + 2 * p);
        }
      }
      // Masque d'irisation tiré de l'image (boîtes holographiques)
      const iris = tex.userData.irisation as THREE.CanvasTexture | undefined;
      if (iris) {
        masqueIrisation(toile, iris.image as HTMLCanvasElement);
        iris.needsUpdate = true;
      }
      // Cartes tirées de l'image repeinte (métal, rugosité, relief des boîtes) : recalculées par l'objet
      const apres = tex.userData.apresPhotos as ((toile: HTMLCanvasElement) => Etapes | void) | undefined;
      yield* apres?.(toile) ?? [];
      // (à la fin : la carte graphique ne reçoit l'image qu'une fois, retouches comprises)
      tex.needsUpdate = true;
    }
  }
  return textures.size;
}
