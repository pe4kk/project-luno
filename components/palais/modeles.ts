// Modèles 3D téléchargés (Sketchfab, licence CC BY 4.0) pour les objets courants qui ressemblent
// vraiment à ceux de la chambre. Fichiers allégés (géométrie simplifiée, textures WebP 512 px)
// dans public/documents/palais/modeles/. Sans eux, chaque objet garde sa version dessinée par le code.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { lienFichier } from "@/lib/liens";

/** Crédits exigés par la licence CC BY : affichés sous la visite. */
export const CREDITS = [
  { modele: "pilea", titre: "Plant", auteur: "miachelle", lien: "https://sketchfab.com/3d-models/plant-33e3302a18224892ac25ee95c34f158c", modifie: "feuillage seul, recoloré" },
  { modele: "haltere", titre: "Dumbbell", auteur: "Timothy Ahene", lien: "https://sketchfab.com/3d-models/dumbbell-f1ddbbba3339405b9658ba582d98524e", modifie: "simplifié" },
  // Même famille que sa Viper V4 Pro (127 × 64 × 40 mm) : sans textures, couleurs unies, simplifiée.
  { modele: "souris", titre: "Razer Viper Mini", auteur: "kimberly.h", lien: "https://sketchfab.com/3d-models/razer-viper-mini-85e1735704c645e5aaead0278a1038fe", modifie: "simplifié, recoloré, mis à l’échelle" },
  { modele: "manette", titre: "Xbox Wireless Controller 3D Scan Data", auteur: "Laser Design", lien: "https://sketchfab.com/3d-models/xbox-wireless-controller-3d-scan-data-a3279a520f2d4143863c118f50b23a2d", modifie: "simplifié, recoloré" },
] as const;

export type NomModele = (typeof CREDITS)[number]["modele"];

/**
 * Nos propres modèles, simulés dans Blender pour ce projet (tissus qui tombent sous leur poids) :
 * déjà à leur place, en coordonnées de la pièce, sans crédit à afficher.
 */
const NOS_MODELES = ["couette", "oreiller", "elastiques", "sac-elastiques", "casque", "chaise", "suspension", "pull", "trousse", "sac"] as const;
export type NotreModele = (typeof NOS_MODELES)[number];
const nosCharges = new Map<NotreModele, THREE.Object3D>();
const charges = new Map<NomModele, THREE.Object3D>();

/** Charge les modèles une fois pour toutes (jamais en erreur : un modèle absent garde son repli). */
export async function prechargerModeles() {
  if (charges.size) return;
  const chargeur = new GLTFLoader();
  await Promise.all([
    ...NOS_MODELES.map((nom) =>
      chargeur
        .loadAsync(lienFichier(`documents/palais/modeles/${nom}.glb`))
        .then((g) => {
          g.scene.traverse((o) => {
            const m = o as THREE.Mesh;
            if (!m.isMesh) return;
            m.castShadow = m.receiveShadow = true;
            m.userData.garder = true;
          });
          nosCharges.set(nom, g.scene);
        })
        .catch(() => undefined),
    ),
    ...CREDITS.map(({ modele }) =>
      chargeur
        .loadAsync(lienFichier(`documents/palais/modeles/${modele}.glb`))
        .then((g) => {
          g.scene.traverse((o) => {
            const m = o as THREE.Mesh;
            if (!m.isMesh) return;
            m.castShadow = m.receiveShadow = true;
            // Géométrie quantifiée : la fusion des objets ne sait pas la transformer.
            m.userData.garder = true;
          });
          charges.set(modele, g.scene);
        })
        .catch(() => undefined),
    ),
  ]);
}

/** Copie d'un de nos modèles, à sa place dans la pièce. `null` s'il manque. */
export function enPlace(nom: NotreModele) {
  const source = nosCharges.get(nom);
  return source ? source.clone(true) : null;
}

/**
 * Copie du modèle, mise à l'échelle et posée : `hauteur` (ou `longueur`, la plus grande dimension
 * horizontale) en mètres, base au point `pos`, centrée en x et z. `null` si le modèle manque.
 * Les copies partagent géométries et matériaux.
 */
export function modele(nom: NomModele, place: { pos: [number, number, number]; hauteur?: number; longueur?: number; rotation?: [number, number, number] }) {
  const source = charges.get(nom);
  if (!source) return null;
  const copie = source.clone(true);
  const boite = new THREE.Box3().setFromObject(copie);
  const taille = boite.getSize(new THREE.Vector3());
  const echelle = place.hauteur ? place.hauteur / taille.y : place.longueur ? place.longueur / Math.max(taille.x, taille.z) : 1;
  const centre = boite.getCenter(new THREE.Vector3());
  const interieur = new THREE.Group();
  interieur.add(copie);
  copie.position.set(-centre.x, -boite.min.y, -centre.z);
  interieur.scale.setScalar(echelle);
  const g = new THREE.Group();
  g.add(interieur);
  g.position.set(...place.pos);
  if (place.rotation) g.rotation.set(...place.rotation);
  return g;
}

/** Les matériaux d'un modèle (pour les teinter). */
export function materiauxDe(o: THREE.Object3D) {
  const ms = new Set<THREE.MeshStandardMaterial>();
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach((y) => ms.add(y as THREE.MeshStandardMaterial));
  });
  return [...ms];
}
