// Chambre de l'élève reconstruite à partir de sa vidéo et de ses photos (2026-12-26).
// Aucune photo n'est dans le dépôt (il est public) : tout est dessiné par le code. Quand
// l'élève est connecté, des images tirées de ses photos (poster, boîtes…) sont lues dans
// son stockage privé et remplacent les dessins (photos.ts).
// Repère : x le long du mur de la fenêtre (0 = mur de la bibliothèque), z vers la porte
// (0 = mur de la fenêtre), y vers le haut. Mesures en mètres, relevées sur ses photos calibrées
// (tour 17) : la pièce fait 2,43 × 4,49 m, 2,48 m sous plafond. Beaucoup d'objets ont été modelés dans
// une première chambre plus courte d'un mètre : places.ts les ramène à leur vraie place.
// Chaque coin a son fichier : chambre-structure, chambre-bureau, chambre-bibliotheque,
// chambre-lit ; outils.ts et textures.ts sont communs.
import * as THREE from "three";
import { PIECE, fusionner, semer, viderCache, type Murs } from "./outils";
import { construireStructure } from "./chambre-structure";
import { construireBureau } from "./chambre-bureau";
import { construireBibliotheque } from "./chambre-bibliotheque";
import { construireLit } from "./chambre-lit";
import { cuireOmbres } from "./chambre-ao";
import { eclairerMurs, oterLueurs } from "./lumiere-murs";
import { poserElastiques } from "./chambre-simules";
import { placer } from "./places";
import type { Etapes } from "./tranches";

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
  { id: "halteres", nom: "L'haltère", detail: "Disques noirs, par terre contre le mur, au bout du tapis.", vue: { camera: [1.0, 0.75, 2.75], cible: [0.125, 0.09, 3.5] } },
  { id: "elastiques", nom: "Les élastiques", detail: "Vert, rose, violet, emmêlés sur le sac et le tapis noirs.", vue: { camera: [1.0, 0.85, 2.75], cible: [0.2, 0.07, 3.1] } },
  { id: "poster", nom: "Le poster de Porquerolles", detail: "Une affiche de voyage bleue, cadre blanc." },
  { id: "bibliotheque", nom: "La bibliothèque en escalier", detail: "Blanche, trois rangées en décalé, plus large en haut." },
  // Coffrets Dresseur d'Élite (« ETB ») : noms français vérifiés le 2026-12-27 (Poképédia, pkmcards), figure lue sur sa photo
  { id: "etb-aventures", nom: "Aventures Ensemble, en\u00a0haut", detail: "EV9. Celui de la pile, sur le dessus de la bibliothèque : rangée du haut, côté porte. N et son Zoroark. Son double est en bas, sur l'étagère.", vue: { camera: [0.6, 1.29, 2.74], cible: [0.085, 1.21, 2.71] } },
  { id: "etb-evoli", nom: "Évolutions Prismatiques, en\u00a0haut", detail: "EV8.5. Celui de la pile, sur le dessus de la bibliothèque : rangée du haut, au milieu. Évoli couronné de cristaux. Son double est en bas, sur l'étagère.", vue: { camera: [0.6, 1.29, 2.55], cible: [0.085, 1.21, 2.52] } },
  { id: "etb-rugit-lune", nom: "Faille Paradoxe, Rugit-Lune", detail: "EV4. Coffret bleu ciel et or, pile, rangée du haut, côté fenêtre : Rugit-Lune.", vue: { camera: [0.6, 1.29, 2.34], cible: [0.085, 1.21, 2.31] } },
  { id: "etb-etincelles", nom: "Étincelles Déferlantes", detail: "EV8. Coffret noir rayé d'or, pile, rangée du milieu, côté porte : Pikachu couronné de cristaux.", vue: { camera: [0.6, 1.18, 2.72], cible: [0.085, 1.10, 2.69] } },
  { id: "etb-garde-de-fer", nom: "Faille Paradoxe, Garde-de-Fer", detail: "EV4. Coffret vert et rose, au centre de la pile : Garde-de-Fer.", vue: { camera: [0.6, 1.18, 2.53], cible: [0.085, 1.10, 2.50] } },
  { id: "etb-fable", nom: "Fable Nébuleuse", detail: "EV6.5. Coffret noir et vert vif, pile, rangée du milieu, côté fenêtre : Félicanis, Fortusimia et Favianos.", vue: { camera: [0.6, 1.18, 2.34], cible: [0.085, 1.10, 2.31] } },
  { id: "etb-zenith", nom: "Zénith Suprême", detail: "EB12.5. Coffret noir et bleu, pile, rangée du bas, côté porte : Lucario, « Crown Zenith » sur le côté.", vue: { camera: [0.6, 1.07, 2.72], cible: [0.085, 0.99, 2.69] } },
  { id: "etb-couronne", nom: "Couronne Stellaire", detail: "EV7. Coffret bleu, pile, rangée du bas, au centre : Terapagos.", vue: { camera: [0.6, 1.07, 2.53], cible: [0.085, 0.99, 2.50] } },
  { id: "etb-mascarade", nom: "Mascarade Crépusculaire", detail: "EV6. Coffret turquoise, pile, rangée du bas, côté fenêtre : Ogerpon et son masque.", vue: { camera: [0.6, 1.07, 2.34], cible: [0.085, 0.99, 2.31] } },
  { id: "piece", nom: "La pièce et les dés", detail: "Devant les boîtes : une grosse pièce noire, des dés dans un sachet.", vue: { camera: [0.42, 1.17, 2.72], cible: [0.13, 0.965, 2.68] } },
  { id: "boite-ronde", nom: "La boîte ronde en métal", detail: "À droite des boîtes, à côté du support noir.", vue: { camera: [0.33, 1.1, 2.43], cible: [0.115, 0.962, 2.34] } },
  { id: "zweig", nom: "Le livre de Zweig", detail: "Posé à plat sur la bibliothèque, couverture rouge.", vue: { camera: [0.5, 1.25, 2.2], cible: [0.14, 0.965, 2.06] } },
  { id: "plante", nom: "La plante en pot", detail: "Un pot de terre cuite et sa soucoupe, au bout du meuble.", vue: { camera: [0.72, 1.25, 2.02], cible: [0.12, 1.12, 1.84] } },
  { id: "tins", nom: "Les boîtes en métal", detail: "Deux boîtes à huit côtés, les bouchons d'oreille orange devant.", vue: { camera: [0.62, 0.93, 2.8], cible: [0.12, 0.665, 2.63] } },
  { id: "romans", nom: "Les romans", detail: "Gone, John Grisham, Wings of Fire ; The Hawthorne Legacy couché dessus.", vue: { camera: [0.86, 0.95, 2.15], cible: [0.1, 0.74, 2.11] } },
  { id: "carte-postale", nom: "La carte postale", detail: "En noir et blanc, appuyée contre les romans.", vue: { camera: [0.82, 0.86, 2.1], cible: [0.17, 0.69, 2.09] } },
  { id: "eventail", nom: "L'éventail", detail: "Blanc, écrit en noir, avec un pompon rouge.", vue: { camera: [0.62, 0.85, 2.1], cible: [0.18, 0.715, 2.05] } },
  { id: "encyclopedies", nom: "Les encyclopédies de l'espace", detail: "Le ciel et l'espace, l'atlas du cosmos." },
  { id: "etb-evoli-2", nom: "Évolutions Prismatiques, en\u00a0bas", detail: "EV8.5. Celui de l'étagère, à côté des grands livres sur l'espace. Son double est en haut, dans la pile.", vue: { camera: [0.62, 0.62, 2.66], cible: [0.09, 0.42, 2.606] } },
  { id: "etb-aventures-2", nom: "Aventures Ensemble, en\u00a0bas", detail: "EV9. Celui de l'étagère, à côté des livres de poche. Son double est en haut, dans la pile.", vue: { camera: [0.62, 0.62, 2.46], cible: [0.08, 0.42, 2.411] } },
  { id: "poches", nom: "Les livres de poche", detail: "Les classiques du lycée, Hernani…" },
  { id: "etui", nom: "L'étui à lunettes", detail: "Noir, posé devant les livres de poche." },
  { id: "bd", nom: "La BD Résistance", detail: "En bas, avec un tissu turquoise.", vue: { camera: [0.85, 0.6, 2.55], cible: [0.16, 0.04, 2.62] } },
  { id: "cherub", nom: "La série Cherub", detail: "En bas à droite, avec La Voie lactée." },
  { id: "boite-plastique", nom: "Les tupperwares de cartes", detail: "Deux boîtes empilées tout en bas de la bibliothèque, pleines de cartes Pokémon." },
  { id: "classeur", nom: "Le classeur à cartes", detail: "Gris, posé à plat en haut d'une pile de classeurs, au bout de la bibliothèque, côté fenêtre.", vue: { camera: [1.09, 0.95, 2.06], cible: [0.2, 0.45, 1.8] } },
  { id: "caisse", nom: "La caisse de cahiers", detail: "Une caisse en bois contre le mur, pleine de cahiers.", vue: { camera: [0.95, 1.4, 1.6], cible: [0.2, 0.2, 1.33] } },
  // (vue plongeante à côté du dossier de la chaise, comme pc_caisse : de face, la chaise en cachait un tiers ; juge A, tour 15)
  { id: "sac", nom: "Le sac à dos", detail: "Noir, debout par terre entre la caisse et la chaise.", vue: { camera: [0.8, 1.1, 1.85], cible: [0.5, 0.22, 1.06] } },
  // (la caisse est juste devant sa façade : vue d'en haut, côté sac, comme pc_caisse)
  { id: "pc", nom: "L'ordinateur", detail: "La tour aux trois ventilateurs violets, la vitre côté bureau.", vue: { camera: [0.55, 1.05, 1.7], cible: [0.14, 0.2, 0.75] } },
  { id: "fenetre", nom: "La fenêtre", detail: "Un seul battant, poignée à droite, un panneau fixe en bas ; dehors, les toits en zinc et les cheminées orange.", depuis: [0.55, 3.2], vue: { camera: [0.6, 1.5, 1.85], cible: [0.5, 1.44, 0] } },
  { id: "rideaux", nom: "Les rideaux bleu nuit", detail: "À œillets : un pan à gauche de la fenêtre, le grand rideau fermé jusqu'à l'armoire.", depuis: [1.0, 3.2], vue: { camera: [1.25, 1.5, 2.3], cible: [1.1, 1.5, 0.05] } },
  { id: "bureau", nom: "Le bureau", detail: "Un plateau en bois sur deux tréteaux blancs." },
  { id: "classeurs", nom: "Les classeurs jaune et bleus", detail: "Empilés au bout gauche du bureau.", vue: { camera: [0.48, 1.3, 0.82], cible: [0.37, 0.78, 0.22] } },
  { id: "trousse", nom: "La trousse rouge", detail: "À côté des classeurs.", vue: { camera: [0.72, 1.08, 0.9], cible: [0.52, 0.8, 0.47] } },
  { id: "casque", nom: "Le casque et les écouteurs", detail: "Un casque noir à micro, posé à plat ; le boîtier blanc des écouteurs devant.", vue: { camera: [0.95, 1.12, 1.0], cible: [0.69, 0.8, 0.5] } },
  { id: "manette", nom: "La manette", detail: "Une manette Xbox vert olive, au bord du bureau." },
  { id: "ecran", nom: "L'écran", detail: "Un fond d'écran manga en noir et blanc, la barre lumineuse au-dessus." },
  { id: "clavier", nom: "Le clavier", detail: "Touches claires, rétroéclairé." },
  { id: "souris", nom: "Le tapis et la souris", detail: "Un grand tapis noir à droite du clavier." },
  { id: "papiers", nom: "Les papiers et les clés", detail: "Un carnet blanc et un trousseau de clés, au bout droit." },
  { id: "lampe", nom: "La lampe boule", detail: "Une petite boule en papier au bout du bureau, contre l'armoire." },
  { id: "chaise", nom: "La chaise blanche", detail: "Coque blanche, pieds en bois.", vue: { camera: [1.75, 1.2, 2.35], cible: [1.1, 0.45, 1.05] } },
  { id: "suspension", nom: "La suspension", detail: "Une grosse boule en papier blanc, au milieu du plafond.", vue: { camera: [0.95, 1.6, 3.35], cible: [1.23, 2.07, 2.2] } },
  // (sa boîte englobe tout le cordon, jusqu'à l'armoire : le cadrage calculé la montait au-dessus du bureau,
  // derrière la chaise, tour 6) : caméra à 0,75 m, devant le tréteau de droite, chaise hors champ.
  { id: "multiprise", nom: "La multiprise", detail: "Par terre sous le bureau, interrupteur rouge.", depuis: [1.45, 1.7], vue: { camera: [1.62, 0.7, 1.38], cible: [1.41, 0.03, 0.6] } },
  { id: "poubelle", nom: "La poubelle", detail: "Un seau blanc sous le bout droit du bureau." },
  { id: "armoire", nom: "L'armoire à miroir", detail: "La porte coulissante reflète toute la chambre." },
  { id: "tiroirs", nom: "Les tiroirs", detail: "Quatre tiroirs à façade vitrée, dans l'armoire.", vue: { camera: [1.15, 0.95, 2.1], cible: [2.08, 0.45, 2.03] } },
  { id: "penderie", nom: "La penderie", detail: "Pulls noirs et un pull crème sur des cintres blancs, la boîte Les Tropéziennes dessous.", vue: { camera: [1.1, 1.5, 2.3], cible: [2.1, 1.42, 2.02] } },
  { id: "lit", nom: "Le lit", detail: "Couette bleu nuit, tête et pied de lit blancs arrondis, deux grands tiroirs dessous.", vue: { camera: [0.5, 1.6, 2.1], cible: [1.9, 0.45, 3.45] } },
  { id: "oreiller", nom: "L'oreiller", detail: "Taie bleu nuit sur un oreiller crème." },
  { id: "prises", nom: "Les prises", detail: "Deux prises au mur, entre la table de chevet et le lit.", vue: { camera: [1.25, 0.7, 3.5], cible: [1.25, 0.24, 4.45] } },
  { id: "gourde", nom: "La gourde rouge", detail: "Bouchon noir à anse, par terre à côté des prises.", vue: { camera: [1.05, 0.5, 3.65], cible: [1.275, 0.14, 4.2] } },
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

/** Construit la pièce. À dérouler avec `parTranches()` : d'une traite, le téléphone se figeait plusieurs secondes. */
export function* construireChambre(scene: THREE.Scene, telephone = false, carteMurs: THREE.Texture | null = null): Etapes<Chambre> {
  viderCache();
  semer(11);
  const structure = yield* construireStructure(scene);
  semer(23);
  yield* construireBureau(scene);
  semer(37);
  yield* construireBibliotheque(scene);
  semer(51);
  yield* construireLit(scene, telephone);
  // (décalage de la première chambre, que les modèles simulés ont déjà)
  for (const id of ["elastiques", "halteres"]) {
    const o = scene.getObjectByName(id);
    if (o) o.position.z -= 0.08;
  }
  // Élastiques et sac simulés à part (en coordonnées de la première chambre, décalage compris).
  poserElastiques(scene);
  yield;
  // Chaque objet à sa vraie place, avant les ombres.
  placer(scene);

  // (murs, sol et plafond : leurs ombres sont dans la lumière calculée d'avance, quand elle est là ; au sol, il reste
  // le contact des pieds, trop fin pour elle)
  yield* cuireOmbres(scene, structure.sol, carteMurs ? null : structure.plafond, carteMurs ? [] : structure.murs, !!carteMurs);

  // Fusion : un maillage par matériau et par objet (quelques centaines d'appels de dessin).
  for (const o of [...scene.children]) {
    if (o.type === "Group") fusionner(o);
    yield;
  }
  if (carteMurs) {
    eclairerMurs(scene, carteMurs);
    oterLueurs(scene);
  }

  const murs: Murs = [
    { objets: [structure.plafond, structure.suspension], normale: new THREE.Vector3(0, -1, 0), point: new THREE.Vector3(0, PIECE.h, 0) },
    ...structure.murs.map((m) => ({ objets: [m.groupe, ...m.avec], normale: m.normale, point: m.point })),
  ];
  return { murs, sol: structure.sol, suspension: structure.suspension, dehorsLoin: structure.dehorsLoin, dehorsPres: structure.dehorsPres };
}
