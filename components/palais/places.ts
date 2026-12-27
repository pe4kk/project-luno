// Vraies places des objets (tour 17). Les photos ont été calibrées (place exacte de l'appareil pour chacune, d'après les
// dimensions de l'écran, du clavier et des lignes de la pièce) : la première chambre était trop courte d'un mètre et trop
// large de 20 cm, et les objets modelés dedans gardent leurs coordonnées d'origine. Chacun est ramené ici à sa vraie place,
// et à sa vraie taille quand elle était fausse, avant le calcul des ombres et la fusion.
import * as THREE from "three";
import { PIECE, type Trio } from "./outils";
import { CHEVET_VRAI } from "./chambre-lit";
import { TOUR } from "./chambre-bureau";

type Place = {
  /** Un point de l'objet dans la première chambre… */
  de: Trio;
  /** …et où il est vraiment. */
  a: Trio;
  /** Mise à l'échelle autour de ce point. */
  ech?: number | Trio;
  /** Rotation autour de la verticale (radians), autour de ce point. */
  lacet?: number;
};


export const PLACES: Record<string, Place> = {
  // ——— Bureau (vers_lit, depuis_porte, c1) ———
  ecran: { de: [1.2, 0, 0.2425], a: [1.01, 0, 0.216], lacet: 0.084 },
  clavier: { de: [1.054, 0, 0.477], a: [0.778, 0, 0.399], lacet: -0.158 },
  souris: { de: [1.415, 0, 0.655], a: [1.205, 0, 0.665] },
  papiers: { de: [1.855, 0, 0.565], a: [1.86, -0.0037, 0.55] },
  poubelle: { de: [1.855, 0, 0.785], a: [1.95, 0, 0.84], ech: 0.82 },
  pc: { de: [0, 0, 0], a: [TOUR.dx, 0, TOUR.dz] },
  // ——— Bibliothèque (vers_porte, depuis_lit, biblio_gone) ———
  poches: { de: [0.227, 0, 1.735], a: [0.107, 0, 2.306], ech: [0.88, 1, 0.845] },
  // (tour 17 : la longueur du tupperware suit la planche, tourné de 18°, le bout côté fenêtre vers la pièce)
  "boite-plastique": { de: [0.036, 0, 1.574], a: [0.178, 0, 2.163], lacet: 1.257 },
  // ——— Table de chevet : le meuble entier à 86 % ———
  chevet: { de: [0.95, 0, PIECE.p - 0.028], a: [CHEVET_VRAI.x0, 0, CHEVET_VRAI.dos], ech: CHEVET_VRAI.ech },
};
/** Le reflet des boîtes couchées sur leur planche suit les boîtes. */
const SUIVEURS: Record<string, string> = { "reflet-petites-boites": "petites-boites" };

/** Place chaque objet ; ses reflets locaux et ses points de contact suivent. */
export function placer(scene: THREE.Scene) {
  const faits = new Set<THREE.Material>();
  for (const g of scene.children) {
    const p = PLACES[SUIVEURS[g.name] ?? g.name];
    if (!p) continue;
    const e = typeof p.ech === "number" ? [p.ech, p.ech, p.ech] : (p.ech ?? [1, 1, 1]);
    const place = new THREE.Matrix4()
      .makeTranslation(...p.a)
      .multiply(new THREE.Matrix4().makeRotationY(p.lacet ?? 0))
      .multiply(new THREE.Matrix4().makeScale(e[0], e[1], e[2]))
      .multiply(new THREE.Matrix4().makeTranslation(-p.de[0], -p.de[1], -p.de[2]));
    g.updateMatrix();
    g.matrix.premultiply(place);
    g.matrix.decompose(g.position, g.quaternion, g.scale);
    const point = (t: Trio): Trio => new THREE.Vector3(...t).applyMatrix4(place).toArray() as Trio;
    if (g.userData.contacts)
      g.userData.contacts = (g.userData.contacts as [number, number][]).map(([x, z]) => {
        const q = point([x, 0, z]);
        return [q[0], q[2]];
      });
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      for (const x of Array.isArray(m.material) ? m.material : [m.material]) {
        // (`refletVrai` : point déjà donné dans la vraie pièce)
        if (faits.has(x) || !x.userData.refletLocal || x.userData.refletVrai) continue;
        faits.add(x);
        x.userData.refletLocal = point(x.userData.refletLocal as Trio);
      }
    });
  }
  // Place de repos, à laquelle la surbrillance ramène l'objet touché
  for (const g of scene.children) if (g.userData.id) g.userData.repos = { position: g.position.clone(), scale: g.scale.clone() };
}
