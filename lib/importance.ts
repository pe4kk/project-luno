import { BIBLIOTHEQUE } from "@/contenu/bibliotheque";
import type { Flashcard } from "./types";

/**
 * Importance de départ des cartes publiées (demandé le 2026-11-30 : « marque toi-même
 * l'importance, mais laisse-moi la possibilité de changer »). L'élève peut toujours la changer
 * sous la carte retournée ; son choix (`importance` de la carte) passe devant.
 *
 * Critère : « est-ce que ça tombera ? », pas « est-ce difficile ? » (la difficulté, FSRS s'en
 * charge déjà).
 * - Essentielle : un terme que le prof fait définir (il est dans l'onglet Déf du chapitre),
 *   les formules et lois à connaître par cœur, la méthode de rédaction notée au DST, les
 *   personnages et les faits principaux d'une œuvre.
 * - Secondaire : anecdotes, chiffres de sondage, détails que le prof a dits hors DST,
 *   personnages de second plan.
 * - Normale : tout le reste.
 */
const ESSENTIELLES = [
  // Maths, dérivation : les formules et définitions de la fiche du prof.
  "Taux de variation de f entre a et a + h",
  "Quand dit-on qu'une fonction f est dérivable en a ?",
  "Nombre dérivé f'(a)",
  "Quelle est l'équation de la tangente à la courbe de f au point d'abscisse a ?",
  "Dérivée d'une constante k",
  "Dérivée de ax + b",
  "Dérivée de x²",
  "Dérivée de xⁿ (n entier non nul)",
  "Dérivée de {{1 // x}}",
  "Dérivée de √x",
  "Dérivée d'une somme u + v",
  "Dérivée de ku (k réel)",
  "Dérivée d'un produit uv",
  "Dérivée de u²",
  "Dérivée de {{1 // v}}",
  "Dérivée d'un quotient {{u // v}}",
  "Dérivée de x ↦ g(ax + b)",
  // Oxydoréduction
  "Couple Ox/Red",
  "Réduction",
  "Oxydation",
  "Quelles sont les 4 étapes pour écrire une demi-équation ?",
  "Quelles sont les 3 étapes pour écrire une équation d'oxydoréduction ?",
  // Méthode de rédaction de physique : ce qui est noté sur chaque copie.
  "La méthode générale",
  "Comment écrire l'application numérique (A.N.) ?",
  "Combien de chiffres significatifs garder dans un résultat ?",
  "La méthode descendante (dilutions, dosages)",
  "Comment convertir des unités dans un calcul ?",
  // Pot-Bouille : l'immeuble et les personnages principaux.
  "Qui habite le 1er étage de l’immeuble de Pot-Bouille ?",
  "Qui habite le 2e étage de l’immeuble de Pot-Bouille ?",
  "Qui habite le 3e étage de l’immeuble de Pot-Bouille ?",
  "Qui habite le 4e étage de l’immeuble de Pot-Bouille ?",
  "Qui est Octave Mouret dans Pot-Bouille ?",
  "Qui est Berthe Josserand dans Pot-Bouille ?",
  "Qui est Auguste Vabre dans Pot-Bouille ?",
  "Qui est Mme Josserand (Éléonore) dans Pot-Bouille ?",
  "Qui est Mme Hédouin (Caroline) dans Pot-Bouille ?",
  "Que signifie le titre « Pot-Bouille » ?",
  "Qui Octave épouse-t-il à la fin de Pot-Bouille ?",
];

const SECONDAIRES = [
  // Anecdotes et chiffres, hors notions du cours.
  "Qui a inventé le calcul différentiel ?",
  "Quelle part des Français se méfie des médias ?",
  // « Très marginal en Première, pas en DST » (le prof).
  "Force de rappel d'un ressort",
  // Pot-Bouille : personnages de second plan.
  "Qui est Gueulin dans Pot-Bouille ?",
  "Qui est Rachel dans Pot-Bouille ?",
  "Qui est Fifi (Fanny Menu) dans Pot-Bouille ?",
  "Qui est Verdier dans Pot-Bouille ?",
  "Qui est Mme Dambreville dans Pot-Bouille ?",
  "Qui est L’abbé Mauduit dans Pot-Bouille ?",
  "Qui est Le docteur Juillerat dans Pot-Bouille ?",
  "Qui est Julie dans Pot-Bouille ?",
  "Qui est Les gens du second dans Pot-Bouille ?",
];

const plat = (t: string) =>
  ` ${t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, " ").trim()} `;

const DEFAUTS = (() => {
  const m = new Map<string, 1 | 3>();
  for (const p of BIBLIOTHEQUE) {
    // Un terme que le prof fait définir : la carte qui le nomme est essentielle.
    const termes = (p.definitions ?? []).map((d) => plat(d.terme));
    for (const f of p.flashcards) {
      const r = plat(f.recto);
      if (termes.some((t) => r === t || (t.trim().length >= 8 && r.includes(t)))) m.set(f.recto.toLowerCase(), 3);
    }
  }
  for (const r of ESSENTIELLES) m.set(r.toLowerCase(), 3);
  for (const r of SECONDAIRES) m.set(r.toLowerCase(), 1);
  return m;
})();

/** Importance d'une carte : le choix de l'élève, sinon celle de départ, sinon normale. */
export function importanceDe(f: Pick<Flashcard, "recto" | "importance">): 1 | 2 | 3 {
  return f.importance ?? DEFAUTS.get(f.recto.toLowerCase()) ?? 2;
}

/** Combien de cartes publiées ont une importance de départ (pour vérifier). */
export const NB_DEFAUTS = { essentielles: [...DEFAUTS.values()].filter((v) => v === 3).length, secondaires: SECONDAIRES.length };
