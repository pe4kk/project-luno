// Chambre de l'élève reconstruite à partir de sa vidéo et de ses photos (2026-12-26).
// Aucune photo n'est dans le dépôt (il est public) : tout est dessiné par le code. Quand
// l'élève est connecté, des images tirées de ses photos (poster, boîtes…) sont lues dans
// son stockage privé et remplacent les dessins (photos.ts).
// Repère : x le long du mur de la fenêtre (0 = mur de la bibliothèque), z vers la porte
// (0 = mur de la fenêtre), y vers le haut. Mesures en mètres, estimées d'après les meubles
// standard (lit 90 × 200, armoire de 150 cm) : la pièce fait environ 2,65 × 3,6 m.
// Chaque coin a son fichier : chambre-structure, chambre-bureau, chambre-bibliotheque,
// chambre-lit ; outils.ts et textures.ts sont communs.
import * as THREE from "three";
import { PIECE, fusionner, semer, viderCache, type Murs } from "./outils";
import { construireStructure } from "./chambre-structure";
import { construireBureau } from "./chambre-bureau";
import { construireBibliotheque } from "./chambre-bibliotheque";
import { construireLit } from "./chambre-lit";
import { cuireOmbres } from "./chambre-ao";
import { poserElastiques } from "./chambre-simules";

export { PIECE };
export type { Murs };

/** `depuis` : point (x, z) du côté duquel on regarde l'objet quand on le touche (par défaut le milieu
 * de la pièce, qui place parfois un meuble devant : le lit vu à travers la chaise). */
export type ObjetPalais = {
  id: string;
  nom: string;
  detail: string;
  depuis?: [number, number];
  /** Cadrage imposé au toucher (vue d'ensemble), quand le calcul tombe derrière un meuble. */
  vue?: { camera: [number, number, number]; cible: [number, number, number] };
};

/** Les lieux du parcours, dans l'ordre : on part de la porte et on fait le tour de la chambre. */
export const OBJETS: ObjetPalais[] = [
  { id: "porte", nom: "La porte", detail: "Blanche, dans le coin : charnières côté bibliothèque, poignée et serrure de l'autre côté." },
  { id: "halteres", nom: "Les haltères", detail: "Deux haltères à disques noirs, par terre contre le mur, près de la porte." },
  { id: "elastiques", nom: "Les élastiques", detail: "Vert, rose, violet, emmêlés sur le tapis noir." },
  { id: "poster", nom: "Le poster de Porquerolles", detail: "Une affiche de voyage bleue, cadre blanc." },
  { id: "bibliotheque", nom: "La bibliothèque en escalier", detail: "Blanche, trois rangées en décalé, plus large en haut." },
  { id: "boites", nom: "Les neuf boîtes", detail: "Empilées trois par trois sur la bibliothèque." },
  { id: "piece", nom: "La pièce et les dés", detail: "Devant les boîtes : une grosse pièce noire, des dés dans un sachet." },
  { id: "boite-ronde", nom: "La boîte ronde en métal", detail: "À droite des boîtes, à côté du support noir.", vue: { camera: [0.3, 0.975, 1.97], cible: [0.218, 0.91, 1.885] } },
  { id: "zweig", nom: "Le livre de Zweig", detail: "Posé à plat sur la bibliothèque, couverture rouge." },
  { id: "plante", nom: "La plante en pot", detail: "Un pot de terre cuite et sa soucoupe, au bout du meuble." },
  { id: "tins", nom: "Les boîtes en métal", detail: "Deux boîtes à huit côtés, les bouchons d'oreille orange devant." },
  { id: "romans", nom: "Les romans", detail: "Gone, John Grisham, Wings of Fire ; The Hawthorne Legacy couché dessus." },
  { id: "carte-postale", nom: "La carte postale", detail: "En noir et blanc, appuyée contre les romans." },
  { id: "eventail", nom: "L'éventail", detail: "Blanc, écrit en noir, avec un pompon rouge." },
  { id: "encyclopedies", nom: "Les encyclopédies de l'espace", detail: "Le ciel et l'espace, l'atlas du cosmos." },
  { id: "petites-boites", nom: "Les deux boîtes couchées", detail: "Sur l'étagère du milieu, à côté des encyclopédies." },
  { id: "poches", nom: "Les livres de poche", detail: "Les classiques du lycée, Hernani…" },
  { id: "etui", nom: "L'étui à lunettes", detail: "Noir, posé devant les livres de poche." },
  { id: "bd", nom: "La BD Résistance", detail: "En bas, avec un tissu turquoise." },
  { id: "cherub", nom: "La série Cherub", detail: "En bas à droite, avec La Voie lactée." },
  { id: "boite-plastique", nom: "Les tupperwares de cartes", detail: "Deux boîtes empilées tout en bas de la bibliothèque, pleines de cartes Pokémon." },
  { id: "classeur", nom: "La pochette bleu marine", detail: "Appuyée contre le bas de la bibliothèque, côté fenêtre." },
  { id: "caisse", nom: "La caisse de cahiers", detail: "Une caisse en bois dans le coin, pleine de cahiers." },
  // (vue plongeante à côté du dossier de la chaise, comme pc_caisse : de face, la chaise en cachait un tiers ; juge A, tour 15)
  { id: "sac", nom: "Le sac à dos", detail: "Noir, debout par terre entre la caisse et la chaise.", vue: { camera: [0.76, 1.0, 1.2], cible: [0.45, 0.2, 0.68] } },
  // (la caisse est juste devant sa façade : vue d'en haut, côté sac, comme pc_caisse)
  { id: "pc", nom: "L'ordinateur", detail: "La tour aux trois ventilateurs violets, la vitre côté bureau.", vue: { camera: [0.9, 1.2, 1.5], cible: [0.15, 0.24, 0.6] } },
  { id: "fenetre", nom: "La fenêtre", detail: "Un seul battant, poignée à droite, un panneau fixe en bas ; dehors, les toits en zinc et les cheminées orange.", depuis: [0.75, 3.2], vue: { camera: [0.75, 1.45, 2.3], cible: [0.685, 1.5, 0.0] } },
  { id: "rideaux", nom: "Les rideaux bleu nuit", detail: "À œillets : un pan à gauche de la fenêtre, le grand rideau fermé jusqu'à l'armoire.", depuis: [1.0, 3.2], vue: { camera: [1.35, 1.5, 1.75], cible: [1.15, 1.85, 0.05] } },
  { id: "bureau", nom: "Le bureau", detail: "Un plateau en bois sur deux tréteaux blancs." },
  { id: "classeurs", nom: "Les classeurs jaune et bleus", detail: "Empilés au bout gauche du bureau.", vue: { camera: [0.42, 1.25, 0.82], cible: [0.5, 0.76, 0.27] } },
  { id: "trousse", nom: "La trousse rouge", detail: "À côté des classeurs." },
  { id: "casque", nom: "Le casque et les écouteurs", detail: "Un casque noir à micro, posé à plat ; le boîtier blanc des écouteurs devant." },
  { id: "manette", nom: "La manette", detail: "Une manette Xbox vert olive, au bord du bureau." },
  { id: "ecran", nom: "L'écran", detail: "Un fond d'écran manga en noir et blanc, la barre lumineuse au-dessus." },
  { id: "clavier", nom: "Le clavier", detail: "Touches claires, rétroéclairé." },
  { id: "souris", nom: "Le tapis et la souris", detail: "Un grand tapis noir à droite du clavier." },
  { id: "papiers", nom: "Les papiers et les clés", detail: "Un carnet blanc et un trousseau de clés, au bout droit." },
  { id: "lampe", nom: "La lampe boule", detail: "Une petite boule en papier au bout du bureau, contre l'armoire." },
  { id: "chaise", nom: "La chaise blanche", detail: "Coque blanche, pieds en bois." },
  { id: "suspension", nom: "La suspension", detail: "Une grosse boule en papier blanc, au milieu du plafond.", vue: { camera: [1.0, 1.6, 2.9], cible: [1.32, 2.07, 1.75] } },
  // (sa boîte englobe tout le cordon, jusqu'à l'armoire : le cadrage calculé la montait au-dessus du bureau,
  // derrière la chaise, tour 6) : caméra à 0,75 m, devant le tréteau de droite, chaise hors champ.
  { id: "multiprise", nom: "La multiprise", detail: "Par terre sous le bureau, interrupteur rouge.", depuis: [1.45, 1.7], vue: { camera: [1.8, 0.7, 1.22], cible: [1.64, 0.03, 0.42] } },
  { id: "poubelle", nom: "La poubelle", detail: "Un seau blanc sous le bout droit du bureau." },
  { id: "armoire", nom: "L'armoire à miroir", detail: "La porte coulissante reflète toute la chambre." },
  { id: "tiroirs", nom: "Les tiroirs", detail: "Quatre tiroirs à façade vitrée, dans l'armoire." },
  { id: "penderie", nom: "La penderie", detail: "Pulls noirs et un pull crème sur des cintres blancs, la boîte Les Tropéziennes dessous." },
  { id: "lit", nom: "Le lit", detail: "Couette bleu nuit, tête et pied de lit blancs arrondis, deux grands tiroirs dessous.", depuis: [0.5, 2.55] },
  { id: "oreiller", nom: "L'oreiller", detail: "Taie bleu nuit sur un oreiller crème." },
  { id: "prises", nom: "Les prises", detail: "Deux prises au mur, entre la table de chevet et le lit." },
  { id: "gourde", nom: "La gourde rouge", detail: "Bouchon noir à anse, par terre à côté des prises." },
  { id: "chevet", nom: "La table de chevet", detail: "En bois aux coins arrondis, deux tiroirs tressés ; une pile de livres dessus, la tablette dedans." },
  { id: "interrupteur", nom: "L'interrupteur", detail: "Rond et blanc, entre la porte et la table de chevet." },
];

export type Chambre = {
  murs: Murs;
  /** Le parquet : le toucher, à l'intérieur, fait marcher jusque-là. */
  sol: THREE.Mesh;
  suspension: THREE.Object3D;
  /** La ville vue de l'intérieur (loin) et, pour la vue d'ensemble, collée à la vitre. */
  dehorsLoin: THREE.Object3D;
  dehorsPres: THREE.Object3D;
};

export function construireChambre(scene: THREE.Scene, telephone = false): Chambre {
  viderCache();
  semer(11);
  const structure = construireStructure(scene);
  semer(23);
  construireBureau(scene);
  semer(37);
  construireBibliotheque(scene);
  semer(51);
  construireLit(scene, telephone);
  // La pièce a été raccourcie de 15 cm (lit mesuré) : le coin de la porte garde ses proportions.
  for (const id of ["elastiques", "halteres", "poster"]) {
    const o = scene.getObjectByName(id);
    if (o) o.position.z -= 0.08;
  }
  // Élastiques et sac simulés à part (en coordonnées de la pièce, décalage compris).
  poserElastiques(scene);

  cuireOmbres(scene, structure.sol, structure.plafond, structure.murs);

  // Fusion : un maillage par matériau et par objet (quelques centaines d'appels de dessin).
  for (const o of [...scene.children]) if (o.type === "Group") fusionner(o);

  const murs: Murs = [
    { objets: [structure.plafond, structure.suspension], normale: new THREE.Vector3(0, -1, 0), point: new THREE.Vector3(0, PIECE.h, 0) },
    ...structure.murs.map((m) => ({ objets: [m.groupe, ...m.avec], normale: m.normale, point: m.point })),
  ];
  return { murs, sol: structure.sol, suspension: structure.suspension, dehorsLoin: structure.dehorsLoin, dehorsPres: structure.dehorsPres };
}
