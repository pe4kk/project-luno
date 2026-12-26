// Images tirées des photos de l'élève (poster, couvercles des boîtes, éventail, cartes
// postales, fond d'écran). Elles ne sont jamais dans le dépôt, qui est public : une seule
// image JPEG rangée dans son stockage privé (`demandes/<compte>/palais/…`), lisible par
// lui seul (règles du stockage). Connecté, la visite la télécharge une fois, la garde dans
// le navigateur et remplace les dessins du code ; sinon, les dessins restent.

import * as THREE from "three";
import { supabase } from "@/lib/synchro";
import type { Atlas, Rect } from "./outils";

type Zone = [x: number, y: number, largeur: number, hauteur: number];

/** Image publiée et ses zones en pixels. Changer le nom du fichier à chaque nouvelle image. */
export const PHOTOS_CHAMBRE = {
  fichier: "palais/chambre-photos-v2.jpg",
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
    fenetre: [0, 1536, 256, 512],
  } satisfies Record<string, Zone>,
};
export type NomPhoto = keyof typeof PHOTOS_CHAMBRE.zones;

type Entiere = { nom: NomPhoto; masque?: NomPhoto };
type EnCase = { nom: NomPhoto; x: number; y: number; w: number; h: number };

/** La texture entière sera remplacée par cette zone (le masque, en gris, donne la transparence). */
export function avecPhoto<T extends THREE.Texture>(tex: T, nom: NomPhoto, masque?: NomPhoto): T {
  tex.userData.photo = { nom, masque } satisfies Entiere;
  return tex;
}

/** Une case d'un atlas sera repeinte avec cette zone. */
export function caseAvecPhoto(atlas: Atlas, r: Rect, nom: NomPhoto) {
  const x = Math.round(r.u0 * atlas.l - 0.5);
  const y = Math.round((1 - r.v1) * atlas.h - 0.5);
  const w = Math.round((r.u1 - r.u0) * atlas.l + 1);
  const h = Math.round((r.v1 - r.v0) * atlas.h + 1);
  const liste: EnCase[] = (atlas.texture.userData.cases ??= []);
  liste.push({ nom, x, y, w, h });
}

const CACHE = "luno-palais";
const cle = (compte: string) => new Request(`/__palais/${compte}/${PHOTOS_CHAMBRE.fichier}`);

/** L'image du compte : la copie gardée, sinon le stockage privé. `null` si elle n'existe pas. */
export async function chargerPhotos(compte: string): Promise<CanvasImageSource | null> {
  let blob: Blob | null = null;
  const cache = typeof caches !== "undefined" ? await caches.open(CACHE).catch(() => null) : null;
  if (cache) {
    const garde = await cache.match(cle(compte));
    if (garde) blob = await garde.blob();
  }
  if (!blob) {
    const { data, error } = await supabase().storage.from("demandes").download(`${compte}/${PHOTOS_CHAMBRE.fichier}`);
    if (error || !data) return null;
    blob = data;
    if (cache) {
      // Les anciennes versions de l'image ne servent plus.
      for (const r of await cache.keys()) await cache.delete(r);
      await cache.put(cle(compte), new Response(blob, { headers: { "Content-Type": "image/jpeg" } })).catch(() => {});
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
export function appliquerPhotos(scene: THREE.Object3D, image: CanvasImageSource) {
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
    }
    const cases = tex.userData.cases as EnCase[] | undefined;
    if (cases) {
      const g = (tex.image as HTMLCanvasElement).getContext("2d")!;
      for (const c of cases) {
        const [x, y, w, h] = z[c.nom];
        g.drawImage(image, x, y, w, h, c.x, c.y, c.w, c.h);
      }
      tex.needsUpdate = true;
    }
  }
  return textures.size;
}
