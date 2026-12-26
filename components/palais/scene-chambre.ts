// Chambre de l'élève reconstruite à partir de sa vidéo et de ses photos (2026-12-26).
// Aucune photo n'est utilisée : le dépôt est public, tout est dessiné par le code.
// Repère : x le long du mur de la fenêtre (0 = mur de la bibliothèque), z vers la porte
// (0 = mur de la fenêtre), y vers le haut. Mesures en mètres, estimées d'après les meubles
// standard (lit 90 × 200, armoire de 150 cm, bureau sur tréteaux de 180 cm).
// Chaque coin a son fichier : chambre-structure, chambre-bureau, chambre-bibliotheque,
// chambre-lit ; outils.ts et textures.ts sont communs.
import * as THREE from "three";
import { PIECE, fusionner, semer, viderCache, type Murs } from "./outils";
import { construireStructure } from "./chambre-structure";
import { construireBureau } from "./chambre-bureau";
import { construireBibliotheque } from "./chambre-bibliotheque";
import { construireLit } from "./chambre-lit";
import { cuireOmbres } from "./chambre-ao";

export { PIECE };
export type { Murs };

export type ObjetPalais = { id: string; nom: string; detail: string };

/** Les lieux du parcours, dans l'ordre : on part de la porte et on fait le tour de la chambre. */
export const OBJETS: ObjetPalais[] = [
  { id: "porte", nom: "La porte", detail: "Blanche, charnières côté bibliothèque, butée ronde au sol." },
  { id: "feuille", nom: "La feuille quadrillée", detail: "Par terre, au pied du meuble en osier." },
  { id: "halteres", nom: "L'haltère", detail: "Couché le long du mur, deux disques noirs." },
  { id: "elastiques", nom: "Les élastiques", detail: "Vert, rose, violet, emmêlés sur le tapis noir." },
  { id: "poster", nom: "Le poster de Porquerolles", detail: "Une affiche de voyage bleue, cadre blanc." },
  { id: "bibliotheque", nom: "La bibliothèque en escalier", detail: "Blanche, trois rangées en décalé, plus large en haut." },
  { id: "boites", nom: "Les neuf boîtes", detail: "Empilées trois par trois sur la bibliothèque." },
  { id: "piece", nom: "La pièce et les dés", detail: "Devant les boîtes : une grosse pièce noire, des dés dans un sachet." },
  { id: "boite-ronde", nom: "La boîte ronde en métal", detail: "À droite des boîtes, à côté du support noir." },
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
  { id: "boite-plastique", nom: "La boîte en plastique", detail: "Tout en bas, au bout de la bibliothèque." },
  { id: "classeur", nom: "La pochette bleu marine", detail: "Appuyée contre la bibliothèque, au-dessus du sac Carrefour." },
  { id: "sac-courses", nom: "Le sac Carrefour", detail: "Par terre, entre la bibliothèque et la caisse." },
  { id: "caisse", nom: "La caisse de cahiers", detail: "Une caisse en bois dans le coin, pleine de cahiers." },
  { id: "pc", nom: "L'ordinateur", detail: "La tour aux trois ventilateurs violets, la vitre côté bureau." },
  { id: "fenetre", nom: "La fenêtre", detail: "Deux battants ; en face, les toits en zinc, les lucarnes et les cheminées." },
  { id: "rideaux", nom: "Les rideaux bleu nuit", detail: "Ils couvrent tout le mur, du plafond au sol." },
  { id: "radiateur", nom: "Le radiateur", detail: "Sous la fenêtre, derrière le bureau." },
  { id: "bureau", nom: "Le bureau", detail: "Un plateau en bois sur deux tréteaux blancs." },
  { id: "classeurs", nom: "Les classeurs jaune et bleus", detail: "Empilés au bout gauche du bureau." },
  { id: "trousse", nom: "La trousse rouge", detail: "À côté des classeurs." },
  { id: "manette", nom: "La manette", detail: "Grise, au bord du bureau." },
  { id: "ecran", nom: "L'écran", detail: "Avec sa barre lumineuse, devant la fenêtre." },
  { id: "clavier", nom: "Le clavier", detail: "Touches claires, rétroéclairé." },
  { id: "souris", nom: "Le tapis et la souris", detail: "Un grand tapis noir à droite du clavier." },
  { id: "papiers", nom: "Les papiers et les clés", detail: "Un carnet blanc et un trousseau de clés." },
  { id: "lampe", nom: "La lampe boule", detail: "Une boule en papier, au bout droit du bureau." },
  { id: "chaise", nom: "La chaise blanche", detail: "Coque blanche, pieds en bois." },
  { id: "multiprise", nom: "La multiprise", detail: "Par terre sous le bureau, interrupteur rouge." },
  { id: "sac", nom: "Le sac à dos", detail: "Noir, posé par terre à côté de la chaise." },
  { id: "poubelle", nom: "La poubelle", detail: "Un seau blanc sous le bout du bureau." },
  { id: "armoire", nom: "L'armoire à miroir", detail: "La porte coulissante reflète toute la chambre." },
  { id: "tiroirs", nom: "Les tiroirs", detail: "Quatre tiroirs à façade vitrée, dans l'armoire." },
  { id: "penderie", nom: "La penderie", detail: "Les vêtements noirs sur la tringle, la boîte Les Tropéziennes, un cintre par terre." },
  { id: "lit", nom: "Le lit", detail: "Couette bleu nuit, tête de lit blanche arrondie." },
  { id: "oreiller", nom: "L'oreiller", detail: "Taie bleu nuit sur un oreiller blanc." },
  { id: "prises", nom: "Les prises", detail: "Deux prises au mur, à côté de la tête de lit." },
  { id: "gourde", nom: "La gourde rouge", detail: "Par terre près des prises, un mouchoir froissé à côté." },
  { id: "vetements", nom: "Les vêtements par terre", detail: "Un tas noir près du lit, et un sac en papier blanc." },
  { id: "tote-bag", nom: "Le tote bag", detail: "Blanc, gribouillé de rouge, au pied du lit." },
  { id: "panier", nom: "Le meuble en osier", detail: "Entre le lit et la porte, deux tiroirs tressés." },
];

export type Chambre = {
  murs: Murs;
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

  cuireOmbres(scene, structure.sol, structure.plafond, structure.murs);

  // Fusion : un maillage par matériau et par objet (quelques centaines d'appels de dessin).
  for (const o of [...scene.children]) if (o.type === "Group") fusionner(o);

  const murs: Murs = [
    { objets: [structure.plafond], normale: new THREE.Vector3(0, -1, 0), point: new THREE.Vector3(0, PIECE.h, 0) },
    ...structure.murs.map((m) => ({ objets: [m.groupe, ...m.avec], normale: m.normale, point: m.point })),
  ];
  return { murs, dehorsLoin: structure.dehorsLoin, dehorsPres: structure.dehorsPres };
}
