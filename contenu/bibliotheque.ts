import type { ChapitrePublie } from "@/lib/types";
import { HGGSP_THEME_4 } from "./hggsp-theme4";
import { FRANCAIS_RIMBAUD } from "./francais-rimbaud";
import { PHYSIQUE_MOUVEMENT } from "./physique-mouvement";
import { PHYSIQUE_METHODE } from "./physique-methode";
import { MATHS_DERIVATION } from "./maths-derivation";
import { PHYSIQUE_OXYDOREDUCTION } from "./physique-oxydoreduction";
import { FRANCAIS_POT_BOUILLE } from "./francais-pot-bouille";
import { HISTOIRE_REVOLUTION_EMPIRE } from "./histoire-revolution-empire";
import { PHYSIQUE_AVANCEMENT } from "./physique-avancement";
import { ES_RAYONNEMENT } from "./es-rayonnement-solaire";

/**
 * Chapitres rédigés par Claude à partir des cours envoyés par l'utilisateur.
 *
 * Tout ce qui est ajouté ici arrive automatiquement chez tous les utilisateurs
 * à leur prochaine visite : la matière est créée si elle n'existe pas (on
 * compare les noms), puis le chapitre reçoit ses flashcards, sa fiche et ses
 * exercices. Pour corriger un chapitre déjà publié, modifier son contenu et
 * augmenter `version`. Format : voir `hggsp-theme4.ts`.
 */
const net = (t: string) =>
  t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[=_[\]{}*]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const terme = (t: string) => net(t.replace(/\(.*?\)/g, ""));

/**
 * Cartes de définitions mot pour mot (demandé le 2026-11-30 : « quand c'est des définitions qui
 * sont du cours, mets mot pour mot ») : une carte dont le recto est un terme de l'onglet Déf du
 * chapitre prend exactement le texte du cours au verso, au lieu d'une reformulation. Le chapitre
 * changé passe à une demi-version de plus, pour que les navigateurs reprennent les versos (la
 * progression des cartes est gardée).
 */
/**
 * Définitions du cours qui ne tiennent pas seules sur une carte (morceaux d'une liste du cours,
 * qui supposent le titre au-dessus : « Ou le Marais, le plus modéré… », vu le 2026-11-30, « pas
 * clair ») : la carte garde sa version complète, rédigée pour être comprise seule.
 */
// « Il donne… » (tableau d'avancement) ne dit pas ce que c'est : la carte garde « Tableau qui donne… » (tour 7, P12).
const NE_TIENNENT_PAS_SEULES = new Set(["les girondins", "les montagnards", "la plaine (ou le marais)", "tableau d'avancement"]);

function definitionsMotPourMot(p: ChapitrePublie): ChapitrePublie {
  const defs = new Map((p.definitions ?? []).map((d) => [terme(d.terme), d.texte]));
  let change = false;
  const flashcards = p.flashcards.map((f) => {
    const texte = defs.get(terme(f.recto));
    if (!texte || NE_TIENNENT_PAS_SEULES.has(f.recto.toLowerCase())) return f;
    const v = net(f.verso), t = net(texte);
    if (v === t || (t.length > 20 && t.includes(v))) return f;
    change = true;
    return { ...f, verso: texte };
  });
  return change ? { ...p, flashcards, version: p.version + 0.5 } : p;
}

export const BIBLIOTHEQUE: ChapitrePublie[] = [
  ...HGGSP_THEME_4,
  FRANCAIS_RIMBAUD,
  ...PHYSIQUE_MOUVEMENT,
  PHYSIQUE_METHODE,
  MATHS_DERIVATION,
  PHYSIQUE_OXYDOREDUCTION,
  FRANCAIS_POT_BOUILLE,
  HISTOIRE_REVOLUTION_EMPIRE,
  PHYSIQUE_AVANCEMENT,
  ES_RAYONNEMENT,
].map(definitionsMotPourMot);

/**
 * Chapitres publiés puis retirés : ils sont effacés des navigateurs qui les avaient
 * repris. Les méthodes d'HGGSP sont devenues des leçons d'Apprendre (2026-11-12).
 */
export const PUBLIES_RETIRES = [
  "hggsp-1re-methode-etude-critique",
  "hggsp-1re-methode-dissertation",
  "hg-1re-convention-terreur",
];

/**
 * Chapitres publiés fondus dans un autre (2026-11-26 : la Terreur rentre dans le H1 d'histoire).
 * Avant d'effacer l'ancien, la progression de ses cartes passe aux cartes de même recto du
 * nouveau, et les DST qui le citaient pointent vers le nouveau.
 */
export const PUBLIES_FUSIONNES: Record<string, string> = {
  "hg-1re-convention-terreur": "hg-1re-revolution-empire",
};
