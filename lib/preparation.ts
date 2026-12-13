import { peutSExercer } from "./contenu";
import { dansJours, joursAvant } from "./dates";
import { lienTravail } from "./liens";
import { dansLeQuiz } from "./apprendre";
import type { Chapitre, Dst, ErreurNotee } from "./types";
import { PROGRAMME_BAC } from "@/contenu/bac-francais";
import { EXOS_TYPES } from "@/contenu/exos-types";

/** Œuvre à explorer (onglet Bac) rattachée à un chapitre publié : `publieId` → id de l'œuvre. */
const DISSERTATION_DU_CHAPITRE = new Map(
  PROGRAMME_BAC.flatMap((g) =>
    g.oeuvre?.chapitrePublie && g.oeuvre.dissertation ? [[g.oeuvre.chapitrePublie, g.oeuvre.dissertation] as const] : [],
  ),
);
const OEUVRE_DU_CHAPITRE = new Map(
  PROGRAMME_BAC.flatMap((g) =>
    g.oeuvre?.chapitrePublie && g.oeuvre.explorer ? [[g.oeuvre.chapitrePublie, g.oeuvre.explorer] as const] : [],
  ),
);

/**
 * Programme de révision d'une évaluation (page « Préparer une éval ») : la liste des
 * étapes est déduite de ce que contiennent les chapitres au programme, puis répartie
 * sur les jours qui restent. Rien n'est rédigé ici : chaque étape renvoie à un écran
 * existant (fiche, définitions, dates, cartes, exercices, erreurs, interro blanche).
 */

export type EtapePreparation = {
  /** Identifiant stable, gardé dans `preparation.faits` quand l'étape est cochée. */
  id: string;
  titre: string;
  detail: string;
  href: string;
  /** Durée indicative, en minutes. */
  minutes: number;
  /** Étape de fin : à garder pour la veille. */
  veille?: boolean;
  /**
   * Révision de tête à refaire chaque jour (répétition espacée) : `repartir` en pose une
   * part sur chaque jour, en début de séance, au lieu d'une seule fois.
   */
  recurrente?: boolean;
  /** Durée valable pour chaque jour (un passage complet), au lieu d'être répartie. */
  parJour?: boolean;
  /** Hors du temps choisi pour l'éval : proposée « si tu as plus de temps », pas planifiée. */
  facultatif?: boolean;
  /** « Apprendre le cours » : nombre de notions en tout, réparties sur les jours. */
  notions?: number;
  /** Le cours appris en flashcards au lieu du mode Apprendre (`reglages.methodeCours`). */
  enCartes?: boolean;
  /**
   * Version courte d'un exercice long (demandé le 2026-11-30 : « avec exercices, ça peut aussi
   * vouloir dire réfléchir 20 minutes puis regarder la correction ») : gardée à la place de
   * l'étape entière quand le temps choisi ne permet pas celle-ci.
   */
  court?: { titre: string; detail: string; minutes: number; href?: string };
};

/**
 * Durées réalistes, comptées d'après la quantité de travail (demandé le 2026-11-30 : « faut que
 * tu apprennes à estimer le temps »), jamais une durée fixe :
 * - une notion à apprendre : 1,5 min (deux ou trois paliers de 30 s) ;
 * - une date : 30 s (la frise, la remettre dans l'ordre, la retrouver) ;
 * - un point de fiche à comprendre puis redire de tête : 40 s ;
 * - une définition mot pour mot : 1,5 min ;
 * - un exercice : le temps de le chercher, plus environ la moitié pour corriger et comprendre.
 */
const MIN_PAR_DATE = 0.5;
const MIN_PAR_POINT = 0.67;
const MIN_PAR_DEF = 1.5;
const entre = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)));
/** Comment chercher un exercice en temps limité, puis profiter de la correction. */
const CHERCHER_PUIS_CORRIGER =
  "Sans regarder la correction. Bloqué plus de 5 min sur une question : regarde seulement la correction de celle-là, puis continue. À la fin, relis toute la correction en t'expliquant chaque étape, et note ce que tu n'aurais pas trouvé seul.";

/** Environ 1,5 min par notion (deux ou trois paliers de 30 s) : une manche de 7 ≈ 10 min. */
const MIN_PAR_NOTION = 1.5;
/**
 * Environ 1 min par flashcard sur la préparation : chercher de tête, retourner, se noter (20 à
 * 30 s), et la carte revient une ou deux fois les jours suivants.
 */
const MIN_PAR_CARTE = 1;

/**
 * La part du jour `i` (sur `nb`) d'une révision de tête. Pour « Apprendre le cours », le titre
 * dit combien de notions ce jour-là, pas le total : « 51 notions » en 10 min ne se fait pas
 * (vu le 2026-11-30). Si le temps ne suffit pas pour tout voir, l'étape le dit.
 */
function partDuJour(e: EtapePreparation, i: number, nb: number): EtapePreparation {
  const minutes = e.parJour ? (i === 0 ? e.minutes : Math.max(5, Math.round(e.minutes / 2))) : Math.max(10, Math.round(e.minutes / nb));
  const suite = (t: string) => (nb > 1 && i > 0 ? t.replace(/^Apprendre/, "Continuer d'apprendre").replace(/^Réviser/, "Revoir") : t);
  if (!e.notions) return { ...e, titre: suite(e.titre), minutes };
  const total = e.notions;
  const unite = e.enCartes ? "cartes" : "notions";
  const parJour = Math.min(total, Math.max(1, Math.round(minutes / (e.enCartes ? MIN_PAR_CARTE : MIN_PAR_NOTION))));
  const vues = Math.min(total, parJour * nb);
  const dejaVues = Math.min(total, parJour * i);
  const verbe = e.enCartes ? "Réviser" : "Apprendre";
  let titre: string;
  if (parJour >= total)
    titre = i === 0 ? (e.enCartes ? `Réviser les ${total} flashcards du cours` : `Apprendre le cours (${total} notions)`) : `Revoir de tête les ${total} ${unite}`;
  else if (dejaVues >= total) titre = e.enCartes ? "Revoir les flashcards qui reviennent" : "Revoir de tête les notions apprises";
  else
    titre =
      i === 0
        ? `${verbe} ${parJour} ${e.enCartes ? "flashcards" : "notions"} (sur ${total})`
        : `${verbe} ${Math.min(parJour, total - dejaVues)} ${e.enCartes ? "flashcards" : "notions"} de plus (sur ${total})`;
  const manque =
    vues < total && i === 0
      ? ` À ce rythme, tu en verras environ ${vues} sur ${total} avant l'éval : pour tout voir, il faut environ ${Math.round(total * (e.enCartes ? MIN_PAR_CARTE : MIN_PAR_NOTION))} min en tout. Donne plus de temps à cette éval pour tout voir.`
      : "";
  // En flashcards, la séance s'arrête d'elle-même au nombre de cartes du jour.
  const href = e.enCartes ? `${e.href}&n=${parJour}` : e.href;
  return { ...e, titre, minutes, href, detail: e.detail + manque };
}

export function etapes(
  dst: Dst,
  chapitres: Chapitre[],
  erreurs: ErreurNotee[],
  type: "cours" | "exos",
  scientifique = true,
  methode: "apprendre" | "flashcards" = "apprendre",
  /** Chapitres déjà au programme d'une éval plus proche (tour 7, P2 : le chap. 3 était appris deux fois). */
  communs?: { chapitres: Set<string>; titre: string },
): EtapePreparation[] {
  const auProgramme = chapitres.filter((c) => dst.chapitreIds.includes(c.id));
  const plusieurs = auProgramme.length > 1;
  const nom = (c: Chapitre) => (plusieurs ? ` · ${c.titre}` : "");
  const lien = (c: Chapitre, o: string) => lienTravail({ m: c.matiereId, c: c.id, o });
  const exos = (mode: string) => `/exercices?mode=${mode}&dst=${encodeURIComponent(dst.id)}`;
  const liste: EtapePreparation[] = [];

  // 0. Une œuvre intégrale (bac de français) : l'explorer dans l'onglet Bac, où sont
  // l'immeuble, les familles et le quiz (demandé le 2026-11-24 : il n'apparaissait pas ici).
  for (const c of auProgramme) {
    const oeuvre = c.publieId ? OEUVRE_DU_CHAPITRE.get(c.publieId) : undefined;
    if (!oeuvre) continue;
    const bac = (v?: string) => lienTravail({ m: c.matiereId, o: "bac", t: oeuvre, v });
    liste.push(
      {
        id: `oeuvre-immeuble:${oeuvre}`,
        titre: "Situer chaque personnage dans l'immeuble",
        detail: "Onglet Bac → Explorer l'œuvre : touche chaque étage, puis fais glisser le curseur des chapitres pour voir qui déménage.",
        href: bac(),
        minutes: 15,
      },
      {
        id: `oeuvre-familles:${oeuvre}`,
        titre: "Apprendre les familles et les liaisons",
        detail: "Les arbres de chaque famille, puis « Amants et maîtresses » et « Qui sert qui ».",
        href: bac("familles"),
        minutes: 15,
      },
      {
        id: `oeuvre-chapitres:${oeuvre}`,
        titre: "Relire le résumé des chapitres",
        detail: "Un chapitre à la fois : redis de tête ce qui s'y passe avant de l'ouvrir.",
        href: bac("chapitres"),
        minutes: 20,
      },
      {
        id: `oeuvre-quiz:${oeuvre}`,
        titre: "Quiz « Qui est-ce ? »",
        detail: "Des QCM comme à l'éval : qui habite où, quel lien, qui a dit quoi. Commence par « L'essentiel », puis « À connaître ».",
        href: bac("quiz"),
        minutes: 10,
        recurrente: true,
        parJour: true,
      },
    );
  }

  // 0 bis. Une œuvre avec une préparation de dissertation (onglet Bac) : la méthode, des plans,
  // les citations. Proposé pour une éval « avec exercices » (la dissertation est un exercice).
  if (type === "exos")
    for (const c of auProgramme) {
      const diss = c.publieId ? DISSERTATION_DU_CHAPITRE.get(c.publieId) : undefined;
      if (!diss) continue;
      const lien = (v?: string) => lienTravail({ m: c.matiereId, o: "bac", t: diss, v });
      liste.push(
        {
          id: `diss-methode:${diss}`,
          titre: "Revoir la méthode de la dissertation",
          detail: "Analyser le sujet, problématique, plan, introduction : les sept étapes et leur durée.",
          href: lien("methode"),
          minutes: 15,
        },
        {
          id: `diss-sujets:${diss}`,
          titre: "Faire le plan de deux sujets",
          detail: "Fais ton plan au brouillon, puis compare avec le plan proposé et coche la grille.",
          href: lien(),
          minutes: 60,
          court: { titre: "Faire le plan d'un sujet en 20 min", detail: "Ton plan au brouillon, chrono lancé, puis compare avec le plan proposé et coche la grille.", minutes: 30 },
        },
        {
          id: `diss-citations:${diss}`,
          titre: "Apprendre les citations",
          detail: "« De quel poème ? » : une citation sue, c'est un argument prêt le jour J.",
          href: lien("citations"),
          minutes: 10,
          recurrente: true,
          parJour: true,
        },
      );
    }

  // 1. Le cours, chapitre par chapitre : comprendre (fiche), puis apprendre par cœur.
  for (const c of auProgramme) {
    const parties = c.fiche?.decoupage && c.fiche.decoupage.length > 1 ? c.fiche.decoupage : null;
    // Une fiche liée à d'autres chapitres (`pour`) n'est proposée que si l'un d'eux est au programme.
    const publies = new Set(auProgramme.map((x) => x.publieId).filter(Boolean));
    if (parties)
      parties.forEach((p, i) => {
        if (p.pour && !p.pour.some((id) => publies.has(id))) return;
        liste.push({
          id: `fiche:${c.id}:${i}`,
          titre: `Comprendre la fiche « ${p.titre} »${nom(c)}`,
          detail: `${p.sujet} Lis-la, puis ferme-la et redis de tête l'essentiel.`,
          href: lienTravail({ m: c.matiereId, c: c.id, o: "fiche", f: i || (c.fiche?.decoupage?.length ?? 0) >= 6 ? String(i) : undefined }),
          minutes: entre(pointsStandard(p.sections.map((k) => c.fiche!.sections[k]).filter(Boolean)) * MIN_PAR_POINT, 5, 45),
        });
      });
    else if (c.fiche)
      liste.push({
        id: `fiche:${c.id}`,
        titre: `Comprendre la fiche${nom(c)}`,
        detail: "Lis-la en taille « Standard », puis ferme-la et redis de tête les points essentiels. Relire ne suffit pas : c'est se tester qui fait retenir.",
        href: lien(c, "fiche"),
        minutes: entre(pointsStandard(c.fiche.sections) * MIN_PAR_POINT, 5, 45),
      });
    else if (c.cours.trim())
      liste.push({
        id: `cours:${c.id}`,
        titre: `Relire le cours${nom(c)}`,
        detail: "Tes notes de cours.",
        href: lien(c, "cours"),
        minutes: 15,
      });
    const nbDefs = c.definitions?.length ?? 0;
    // Les définitions sont déjà des notions du mode Apprendre (même contenu) : une seule file
    // « cours » au lieu de trois (évaluation exigeante, tour 1, P1).
    const couvertes = c.flashcards.some((f) => dansLeQuiz(c, f));
    if (nbDefs && !couvertes)
      liste.push({
        id: `defs:${c.id}`,
        titre: `Apprendre les ${nbDefs} définitions${nom(c)}`,
        detail: "Mot pour mot, comme ton prof les a écrites.",
        href: lien(c, "defs"),
        minutes: entre(nbDefs * MIN_PAR_DEF, 10, 90),
      });
    const nbDates = c.dates?.length ?? 0;
    // Hors sciences, un sujet à rédiger veut un exemple daté par argument : les dates
    // essentielles passent dans le temps choisi, avant le deuxième sujet (tour 7, P2).
    const essentielles = (c.dates ?? []).filter((x) => x.importance === 1).length;
    if (type === "exos" && !scientifique && essentielles >= 5 && essentielles < nbDates)
      liste.push({
        id: `dates-cles:${c.id}`,
        titre: `Apprendre les ${essentielles} dates essentielles${nom(c)}`,
        detail: "Coche « Seulement les essentielles », puis « Quelle date ? » : ce sont les exemples datés de tes arguments.",
        href: lien(c, "dates"),
        minutes: entre(essentielles * MIN_PAR_DATE, 10, 30),
      });
    if (nbDates)
      liste.push({
        id: `dates:${c.id}`,
        titre: `Apprendre les ${nbDates} dates${nom(c)}`,
        detail: "La frise, puis « Remettre dans l'ordre » et « Quelle date ? ».",
        href: lien(c, "dates"),
        minutes: entre(nbDates * MIN_PAR_DATE, 10, 45),
      });
  }
  const nbCartes = auProgramme.reduce((n, c) => n + c.flashcards.length, 0);
  // Les notions d'un chapitre déjà appris pour une éval plus proche ne s'apprennent pas deux
  // fois : on les revoit de tête (ci-dessous).
  const dejaAppris = (c: Chapitre) => !!communs?.chapitres.has(c.id);
  const nbNotions = auProgramme.reduce((n, c) => n + (dejaAppris(c) ? 0 : c.flashcards.filter((f) => dansLeQuiz(c, f)).length), 0);
  const nbARevoir = auProgramme.reduce((n, c) => n + (dejaAppris(c) ? c.flashcards.filter((f) => dansLeQuiz(c, f)).length : 0), 0);
  if (nbARevoir && communs && methode !== "flashcards")
    liste.push({
      id: "revoir-commun",
      titre: `Revoir de tête les ${nbARevoir} notions déjà apprises`,
      detail: `Elles sont aussi au programme de « ${communs.titre} », plus tôt : tu les apprends pour cette éval-là, ici tu les redis de tête seulement.`,
      href: exos("apprendre"),
      minutes: entre(nbARevoir * 0.5, 5, 20),
      recurrente: true,
      parJour: true,
    });
  const nbDefsCouvertes = auProgramme.reduce(
    (n, c) => n + (c.flashcards.some((f) => dansLeQuiz(c, f)) ? (c.definitions?.length ?? 0) : 0),
    0,
  );
  // Le cours en flashcards (demandé le 2026-11-30 : « pas besoin d'écrire, c'est moins galère ») :
  // une seule file avec toutes les cartes, la jauge des 3 jours réussis dit quand une carte est sue.
  if (methode === "flashcards" && nbCartes)
    liste.push({
      id: "apprendre",
      titre: `Réviser les ${nbCartes} flashcards du cours`,
      detail:
        "Cherche la réponse de tête avant de retourner, puis dis honnêtement si tu la savais. Une carte est sue quand ses 3 pastilles sont pleines (3 jours réussis).",
      href: lienTravail({ r: dst.id }),
      minutes: Math.round(nbCartes * MIN_PAR_CARTE),
      recurrente: true,
      notions: nbCartes,
      enCartes: true,
    });
  else if (nbNotions)
    liste.push({
      id: "apprendre",
      titre: `Apprendre le cours (${nbNotions} notions)`,
      detail: `${nbDefsCouvertes ? "Définitions comprises, mot pour mot. " : ""}Les compléter, puis les écrire de tête, par manches de 7 : tes flashcards avancent en même temps. Une notion n'est maîtrisée qu'après une réussite de tête un autre jour.`,
      href: exos("apprendre"),
      // Environ 1,5 min par notion (deux ou trois paliers de 30 s), réparti sur les jours.
      minutes: Math.round(nbNotions * MIN_PAR_NOTION),
      recurrente: true,
      notions: nbNotions,
    });
  // Les cartes du quiz avancent déjà avec « Apprendre » : on ne fait revoir à part que les
  // autres (méthodes, exemples), pour ne pas apprendre deux fois le même contenu.
  // Moins de 5 cartes hors quiz : pas une étape de 10 min par jour pour elles (tour 2, N4).
  const nbQuiz = nbNotions + nbARevoir;
  const nbAutres = nbCartes - nbQuiz;
  if (methode !== "flashcards" && (nbQuiz ? nbAutres >= 5 : nbCartes > 0))
    liste.push({
      id: "cartes",
      titre: nbQuiz ? `Revoir les ${nbAutres} autres cartes` : `Réviser les ${nbCartes} flashcards`,
      detail: nbQuiz
        ? "Méthodes et exemples, hors quiz : dis honnêtement si tu les savais."
        : "Les cartes des chapitres au programme : dis honnêtement si tu les savais.",
      href: lienTravail({ r: dst.id }),
      // Environ 20 s par carte (lire, chercher de tête, retourner, se noter), à chaque passage.
      minutes: Math.max(5, Math.round((nbQuiz ? nbAutres : nbCartes) / 3)),
      recurrente: true,
      parJour: true,
    });

  // 2. Les exercices, seulement pour une éval avec exercices.
  if (type === "exos") {
    // Hors sciences (HGGSP, histoire), un DST « avec exercices », c'est une dissertation
    // ou une étude critique : on rédige un sujet, pas une série de QCM.
    const aRediger = auProgramme.some((c) => (c.problemes?.length ?? 0) > 0);
    // Le DST n'est qu'un sujet à rédiger : l'essentiel du temps va à l'épreuve elle-même
    // (évaluation exigeante, tour 1, P1) : un plan express, un sujet rédigé, puis la veille
    // un sujet complet en temps réel à la place de l'interro de cours.
    if (!scientifique && aRediger)
      liste.push(
        {
          id: "problemes",
          titre: "Rédiger un sujet (introduction et plan détaillé)",
          detail: "Introduction et plan détaillé au brouillon, puis compare au corrigé étape par étape. Relis d'abord la méthode dans Leçons → Méthodes.",
          href: exos("problemes"),
          // 45 min de rédaction, 20 pour comparer au corrigé et corriger son plan.
          minutes: 65,
          court: {
            titre: "Chercher un sujet 20 min, puis lire le corrigé",
            detail: `Au brouillon : problématique et grandes parties, avec un exemple daté par partie. Puis « Lire le corrigé complet » : compare ta problématique et ton plan, et note ce qui manquait.`,
            minutes: 30,
          },
        },
        {
          id: "plan-express",
          titre: "Plan express : un autre sujet en 20 minutes",
          detail: "Problématique et plan (parties, sous-parties, un exemple daté par argument), chrono lancé, puis « Lire le corrigé complet » pour comparer.",
          // Un sujet pas encore fait, chrono de 20 min (tour 4, S13).
          href: `${exos("problemes")}&sujet=suivant&chrono=20`,
          // 20 min de plan, 10 pour le comparer au corrigé.
          minutes: 30,
        },
      );
    if (scientifique && auProgramme.some(peutSExercer))
      liste.push({
        id: "serie",
        titre: "Faire une série d'exercices",
        detail: "QCM, vrai ou faux, textes à trous : pour vérifier que le cours est su.",
        href: exos("serie"),
        minutes: 15,
      });
    if (auProgramme.some((c) => (c.calculs?.length ?? 0) > 0))
      liste.push({
        id: "calculs",
        titre: "S'entraîner aux calculs",
        detail: "Valeurs tirées au hasard : formule, unité, chiffres significatifs.",
        href: exos("calculs"),
        minutes: 20,
        court: { titre: "Faire deux calculs", detail: "Formule, unité, chiffres significatifs : deux calculs suffisent pour vérifier la méthode.", minutes: 10 },
      });
    // Les exos types : les plus proches d'un vrai sujet, avec leur suivi par question
    // (évaluation exigeante, tour 2, N5).
    for (const c of auProgramme) {
      const types = c.publieId ? EXOS_TYPES[c.publieId] : undefined;
      if (!scientifique || !types?.exos.length) continue;
      const nbTypes = (x: (typeof types.exos)[number]) => new Set(x.questions.flatMap((q) => q.types)).size;
      const meilleur = [...types.exos].sort((a, b) => nbTypes(b) - nbTypes(a))[0];
      liste.push({
        id: `exos-types:${c.id}`,
        titre: `Faire un exo type${nom(c)}`,
        // L'exo qui couvre le plus de types d'abord (fer-permanganate : tableau compris).
        detail: `Commence par « ${meilleur.titre} », le plus complet : ta copie d'abord, puis la correction, question par question.`,
        href: lienTravail({ m: c.matiereId, c: c.id, o: "exos", e: meilleur.id }),
        // Un sujet de DST : environ 30 min de copie, 15 pour corriger et comprendre.
        minutes: 45,
        court: {
          titre: `Chercher « ${meilleur.titre} » 20 min, puis la correction`,
          detail: CHERCHER_PUIS_CORRIGER,
          minutes: 30,
        },
      });
    }
    if (scientifique && aRediger)
      liste.push({
        id: "problemes",
        titre: "Rédiger un problème",
        detail: "Étape par étape, comme sur ta copie, avec le barème.",
        href: exos("problemes"),
        minutes: 30,
        court: { titre: "Chercher un problème 15 min, puis la correction", detail: CHERCHER_PUIS_CORRIGER, minutes: 20 },
      });
  }

  // 3. La veille : ses erreurs passées, puis une répétition générale.
  const nbErreurs = erreurs.filter((e) => e.matiereId === dst.matiereId).length;
  if (nbErreurs)
    liste.push({
      id: "erreurs",
      titre: `Relire mes ${nbErreurs} erreurs`,
      detail: "Ce qui t'a coûté des points aux évals d'avant.",
      href: lienTravail({ m: dst.matiereId, o: "erreurs" }),
      minutes: 10,
      veille: true,
    });
  const sujetBlanc = type === "exos" && !scientifique && auProgramme.some((c) => (c.problemes?.length ?? 0) > 0);
  if (sujetBlanc)
    liste.push({
      id: "sujet-blanc",
      titre: "Un sujet complet en conditions réelles",
      detail: `Un sujet que tu n'as pas encore fait, en ${dst.dureeMin > 0 ? `${dst.dureeMin} min` : "temps limité"}, sans regarder le cours, puis compare au corrigé et coche le barème.`,
      href: `${exos("problemes")}&sujet=suivant${dst.dureeMin > 0 ? `&chrono=${dst.dureeMin}` : ""}`,
      // La durée de l'épreuve, plus 20 min pour comparer au corrigé et cocher le barème.
      minutes: (dst.dureeMin > 0 ? dst.dureeMin : 90) + 20,
      veille: true,
      court: {
        titre: "Un sujet en temps réduit : introduction et plan en 40 min",
        detail: "Un sujet pas encore fait, sans le cours : introduction rédigée et plan détaillé en 40 min, puis « Lire le corrigé complet » et le barème.",
        minutes: 55,
        href: `${exos("problemes")}&sujet=suivant&chrono=40`,
      },
    });
  else if (auProgramme.some((c) => (c.definitions?.length ?? 0) + (c.calculs?.length ?? 0) > 0))
    liste.push({
      id: "interro",
      titre: "Faire une interro blanche",
      detail:
        type === "exos"
          ? "Questions de cours et calculs, chronométrés, avec une note sur 20."
          : "Questions de cours tirées de tes définitions, avec une note sur 20.",
      href: exos("interro"),
      // L'interro blanche par défaut dure 1 h (14 questions de cours).
      minutes: 60,
      veille: true,
    });
  return liste;
}

export type JourPreparation = { date: string; etapes: EtapePreparation[] };

/**
 * Répartit les étapes sur les jours qui restent, d'aujourd'hui à la veille (cinq jours
 * au plus). Le cours à comprendre est réparti à parts à peu près égales ; les révisions
 * de tête (`recurrente`) reviennent chaque jour, en début de séance, pour revoir ce qui
 * a été appris la veille (répétition espacée), avec une part de la durée totale ; les
 * étapes de fin vont la veille. Une étape répétée a un identifiant par jour
 * (« apprendre@2026-11-16 »), pour être cochée jour par jour.
 */
/** Ce que les autres évals préparées demandent déjà : minutes par jour et jours d'éval. */
/** Jour 1 : apprendre le cours d'abord, puis s'exercer, puis les révisions de tête
 *  (tour 5, P5 : les exercices passaient avant « Apprendre 15 notions »). */
const rangJour1 = (e: EtapePreparation) => (e.notions || e.id.startsWith("apprendre") ? 0 : e.recurrente ? 2 : 1);

export type AutresEvals = { charge: Record<string, number>; joursEval: Record<string, string> };

export function repartir(liste: EtapePreparation[], dateDst: string, autres?: AutresEvals): JourPreparation[] {
  const reste = joursAvant(dateDst);
  // Éval aujourd'hui ou déjà passée : tout tient en une journée.
  const nb = Math.max(1, Math.min(5, reste));
  const premier = Math.max(0, reste - nb);
  const jours: JourPreparation[] = Array.from({ length: nb }, (_, i) => ({ date: dansJours(premier + i), etapes: [] }));
  const debut = liste.filter((e) => !e.veille && !e.recurrente);
  const recurrentes = liste.filter((e) => e.recurrente);
  const fin = liste.filter((e) => e.veille);
  // La répétition générale va la veille, sauf si la veille est le jour d'une autre éval :
  // elle passe alors l'avant-veille (tour 2, N3 : deux interros blanches le jour du DST
  // d'histoire).
  // Et si la veille est déjà très chargée par les autres évals, l'avant-veille, plus légère,
  // la reçoit (tour 3, R2 : 4 h 22 la veille du DST d'histoire).
  const poids = (i: number) => (autres?.charge[jours[i].date] ?? 0) + (autres?.joursEval[jours[i].date] ? 120 : 0);
  const jourFin = nb > 2 && poids(nb - 1) > poids(nb - 2) + 30 ? nb - 2 : nb - 1;
  // Avec plusieurs jours, le jour de la répétition générale n'a rien d'autre.
  const libres = nb > 1 && fin.length ? jourFin : nb;
  // Révisions de tête : chaque jour (veille comprise), en tête de séance.
  jours.forEach((j, i) => {
    for (const e of recurrentes) {
      // Les cartes : un passage complet le premier jour, puis seulement celles qui
      // reviennent (environ la moitié). Les notions : la durée totale répartie.
      j.etapes.push({ ...partDuJour(e, i, nb), id: nb > 1 ? `${e.id}@${j.date}` : e.id });
    }
  });
  // Charge déjà prise ce jour-là : les révisions de tête, plus les autres évals ; un jour
  // d'éval compte comme une grosse séance, pour qu'on n'y pose rien de lourd (tour 1, P2).
  const charge = jours.map(
    (j) =>
      j.etapes.reduce((n, e) => n + e.minutes, 0) +
      (autres?.charge[j.date] ?? 0) +
      (autres?.joursEval[j.date] ? 90 : 0),
  );
  // Équilibrer sans changer l'ordre (comprendre avant de s'entraîner) : on passe au jour
  // suivant quand celui-ci dépasse la moyenne visée (tour 1, P1 : 2 h 04 puis 29 min).
  const totalDebut = debut.reduce((n, e) => n + e.minutes, 0);
  const cible = (totalDebut + charge.slice(0, libres).reduce((a, b) => a + b, 0)) / libres;
  let d = 0;
  for (const e of debut) {
    // On passe au jour suivant si celui-ci déborderait, sauf s'il est encore peu rempli
    // (une grosse étape, comme un sujet de 60 min, va alors sur le jour le plus léger).
    while (d < libres - 1 && charge[d] >= cible * 0.7 && charge[d] + e.minutes > cible * 1.1) d++;
    jours[d].etapes.push(e);
    charge[d] += e.minutes;
  }
  // Jour 1 : on comprend le cours avant de se tester dessus.
  jours[0].etapes.sort((a, b) => rangJour1(a) - rangJour1(b));
  jours[jourFin].etapes.push(...fin);
  return jours.filter((j) => j.etapes.length > 0);
}

/**
 * Charge des autres évals préparées (minutes pas encore faites, par jour) et jours d'éval,
 * pour que chaque programme tienne compte des autres (tour 1, P2).
 */
export function autresEvals(
  dst: Dst,
  tous: Dst[],
  programme: (d: Dst) => JourPreparation[],
): AutresEvals {
  const charge: Record<string, number> = {};
  const joursEval: Record<string, string> = {};
  for (const d of tous) {
    if (d.id === dst.id || joursAvant(d.date) < 0) continue;
    joursEval[d.date] = d.titre;
    if (!d.preparation) continue;
    for (const j of programme(d))
      charge[j.date] =
        (charge[j.date] ?? 0) +
        j.etapes.filter((e) => !d.preparation!.faits.includes(e.id)).reduce((n, e) => n + e.minutes, 0);
  }
  return { charge, joursEval };
}

// ———————————————————— Planning de la semaine ————————————————————

export const PLAFOND_PAR_DEFAUT = 90;

export type PlanSemaine = {
  /** Le programme de chaque éval préparée, jour par jour. */
  parEval: Map<string, JourPreparation[]>;
  /** Minutes de révision par jour, toutes évals confondues (étapes pas encore faites). */
  charge: Record<string, number>;
  /** Jours d'éval : date → titre. */
  joursEval: Record<string, string>;
};

/**
 * Un seul planning pour toutes les évals préparées (évaluation exigeante, tour 3 : chaque plan
 * calculé seul donnait 4 h la veille d'un DST et deux interros blanches le même jour) :
 * - les révisions de tête de chaque éval reviennent chaque jour de sa fenêtre (cinq jours au plus) ;
 * - deux interros blanches de la même matière le même jour n'en font qu'une ;
 * - la répétition générale va la veille, ou plus tôt si la veille est le jour d'une autre éval ;
 * - le reste est posé dans l'ordre, l'éval la plus proche d'abord, sur le premier jour qui
 *   reste sous le plafond ; un jour d'éval ne reçoit que la moitié du plafond ; si rien ne
 *   tient, le jour le moins chargé.
 */
export function planifierSemaine(
  evals: { dst: Dst; etapes: EtapePreparation[] }[],
  plafond = PLAFOND_PAR_DEFAUT,
): PlanSemaine {
  const charge: Record<string, number> = {};
  const joursEval: Record<string, string> = {};
  const parEval = new Map<string, JourPreparation[]>();
  for (const { dst } of evals) joursEval[dst.date] = joursEval[dst.date] ? `${joursEval[dst.date]} · ${dst.titre}` : dst.titre;
  const faitsDe = (d: Dst) => new Set(d.preparation?.faits ?? []);
  // Deux comptes : `charge` (ce qui reste à faire, affiché) et `pose` (tout ce qui est posé,
  // fait ou non) pour placer les étapes. Placer d'après `charge` faisait remonter le travail
  // du lendemain dès qu'on cochait une étape (tour 5, P5 : 2 h 02 aujourd'hui).
  const pose: Record<string, number> = {};
  const ajouter = (d: Dst, j: JourPreparation, e: EtapePreparation) => {
    j.etapes.push(e);
    pose[j.date] = (pose[j.date] ?? 0) + e.minutes;
    if (!faitsDe(d).has(e.id)) charge[j.date] = (charge[j.date] ?? 0) + e.minutes;
  };
  const capacite = (date: string, d: Dst) => (joursEval[date] && date !== d.date ? plafond / 2 : plafond);

  // Fenêtre de chaque éval : d'aujourd'hui (ou cinq jours avant) à la veille.
  const fenetres = new Map(
    evals.map(({ dst }) => {
      const reste = joursAvant(dst.date);
      const nb = Math.max(1, Math.min(5, reste));
      const premier = Math.max(0, reste - nb);
      return [dst.id, Array.from({ length: nb }, (_, i) => ({ date: dansJours(premier + i), etapes: [] as EtapePreparation[] }))];
    }),
  );

  // Interros blanches communes : même matière, même jour d'éval.
  const interroCommune = new Map<string, string[]>();
  for (const { dst, etapes } of evals)
    if (etapes.some((e) => e.id === "interro" && !e.facultatif)) {
      const cle = `${dst.matiereId}|${dst.date}`;
      interroCommune.set(cle, [...(interroCommune.get(cle) ?? []), dst.id]);
    }

  const ordre = [...evals].sort((a, b) => a.dst.date.localeCompare(b.dst.date));
  // 1. Révisions de tête, chaque jour de la fenêtre.
  for (const { dst, etapes } of ordre) {
    const jours = fenetres.get(dst.id)!;
    const nb = jours.length;
    jours.forEach((j, i) => {
      // La veille d'une éval plus proche, ses révisions de tête passent d'abord : celles-ci
      // sont réduites de moitié ce jour-là (tour 7, P2).
      const veilleAutre = evals.some((x) => x.dst.id !== dst.id && x.dst.date < dst.date && dansJours(joursAvant(x.dst.date) - 1) === j.date);
      for (const e of etapes.filter((x) => x.recurrente && !x.facultatif)) {
        const part = partDuJour(veilleAutre ? { ...e, minutes: Math.max(5, Math.round(e.minutes / 2)) } : e, i, nb);
        ajouter(dst, j, { ...part, id: nb > 1 ? `${e.id}@${j.date}` : e.id });
      }
    });
  }
  // 2. La répétition générale (la veille, sauf jour d'une autre éval).
  const jourFin = new Map<string, number>();
  for (const { dst, etapes } of ordre) {
    const jours = fenetres.get(dst.id)!;
    // La veille, même si c'est le jour d'une autre éval : le soir, après ce DST, reste du temps
    // (tour 4, S1 : l'interro de physique tombait l'avant-veille, déjà la plus chargée).
    const k = jours.length - 1;
    jourFin.set(dst.id, k);
    const cle = `${dst.matiereId}|${dst.date}`;
    const groupe = interroCommune.get(cle) ?? [];
    for (const e of etapes.filter((x) => x.veille && !x.facultatif)) {
      if (e.id === "interro" && groupe.length > 1) {
        const titres = groupe.map((id) => evals.find((x) => x.dst.id === id)!.dst.titre);
        const premier = groupe[0] === dst.id;
        const autre = titres.find((_, n) => groupe[n] !== dst.id) ?? "";
        ajouter(dst, jours[k], {
          ...e,
          titre: premier ? "Faire une interro blanche commune" : `Interro blanche commune (comptée avec « ${autre} »)`,
          detail: `Une seule interro pour les évals du même jour : ${titres.map((t) => `« ${t} »`).join(" et ")}.`,
          href: `/exercices?mode=interro&dst=${groupe.map(encodeURIComponent).join(",")}`,
          // Comptée une seule fois dans la journée.
          minutes: premier ? e.minutes : 0,
        });
      } else {
        // Un sujet complet qui ferait déborder la veille (110 min un jour déjà chargé, tour 7,
        // P2) va l'avant-veille si elle a plus de place.
        const deborde = (i: number) => (pose[jours[i].date] ?? 0) + e.minutes - capacite(jours[i].date, dst);
        const j = k > 0 && e.minutes >= 45 && deborde(k) > 0 && deborde(k - 1) < deborde(k) ? k - 1 : k;
        ajouter(dst, jours[j], e);
      }
    }
  }
  // 3. Le reste, dans l'ordre, sous le plafond.
  for (const { dst, etapes } of ordre) {
    const jours = fenetres.get(dst.id)!;
    const avecFin = etapes.some((e) => e.veille && !e.facultatif);
    const libres = jours.length > 1 && avecFin ? Math.max(1, jourFin.get(dst.id)!) : jours.length;
    let d = 0;
    for (const e of etapes.filter((x) => !x.veille && !x.recurrente && !x.facultatif)) {
      let k = d;
      while (k < libres && (pose[jours[k].date] ?? 0) + e.minutes > capacite(jours[k].date, dst)) k++;
      if (k >= libres) {
        // Rien ne tient : le jour le moins chargé, sans avancer le curseur (sinon tout le
        // surplus s'entassait sur un seul jour). Un jour d'une autre éval compte comme déjà
        // à moitié plein : le surplus n'y va qu'en dernier (tour 5, P4 : 1 h 25 le jour de
        // deux DST).
        const poids = (i: number) =>
          (pose[jours[i].date] ?? 0) + (joursEval[jours[i].date] && jours[i].date !== dst.date ? plafond / 2 : 0);
        let m = 0;
        for (let i = 0; i < libres; i++) if (poids(i) < poids(m)) m = i;
        ajouter(dst, jours[m], e);
        continue;
      }
      ajouter(dst, jours[k], e);
      d = k;
    }
    // Jour 1 : on comprend le cours avant de se tester dessus.
    jours[0].etapes.sort((a, b) => rangJour1(a) - rangJour1(b));
    parEval.set(dst.id, jours.filter((j) => j.etapes.length > 0));
  }
  return { parEval, charge, joursEval };
}

// ———————————————————— Temps choisi pour une éval ————————————————————

/**
 * Rendement d'une étape (1 = ce qui rapporte le plus de points par minute) : faire l'épreuve
 * et se tester passent avant relire (récupération active, puis pratique de l'épreuve).
 */
function priorite(e: EtapePreparation): number {
  const id = e.id.split(":")[0];
  const table: Record<string, number> = {
    // Le cours d'abord : sans lui, aucun sujet ne se réussit (2026-11-30 : avec 2 h, le sujet
    // complet prenait tout et il ne restait rien pour apprendre).
    apprendre: 0,
    "revoir-commun": 1,
    "dates-cles": 2,
    "sujet-blanc": 1,
    problemes: 2,
    "exos-types": 2,
    interro: 2,
    "diss-sujets": 2,
    calculs: 3,
    "oeuvre-quiz": 3,
    "diss-citations": 3,
    erreurs: 3,
    "plan-express": 4,
    dates: 4,
    defs: 4,
    "oeuvre-immeuble": 4,
    "oeuvre-familles": 4,
    serie: 5,
    fiche: 5,
    cours: 5,
    "diss-methode": 5,
    "oeuvre-chapitres": 5,
    cartes: 6,
  };
  return table[id] ?? 5;
}

/** Minutes que coûte une étape sur toute la préparation (une étape quotidienne compte chaque jour). */
function cout(e: EtapePreparation, nbJours: number) {
  if (!e.recurrente) return e.minutes;
  return e.parJour ? Math.round(e.minutes * (1 + (nbJours - 1) / 2)) : Math.max(e.minutes, 10 * nbJours);
}

/**
 * Garde, dans le temps choisi, les étapes qui rapportent le plus ; les révisions de tête sont
 * raccourcies plutôt que retirées ; le reste devient facultatif (« si tu as plus de temps »).
 * L'ordre d'origine est gardé (comprendre avant de s'entraîner).
 */
export function ajusterAuBudget(
  liste: EtapePreparation[],
  budget: number | undefined,
  dateDst: string,
  plafondJour?: number,
): EtapePreparation[] {
  // Une étape d'un seul tenant plus longue que le temps visé par jour (sujet complet de 2 h 10
  // pour 1 h 30 par jour) ne tient dans aucune journée : sa version courte (tour 7, P2).
  if (plafondJour)
    liste = liste.map((e) => (e.court && !e.recurrente && e.minutes > plafondJour ? { ...e, ...e.court, court: undefined } : e));
  if (!budget) return liste;
  const nbJours = Math.max(1, Math.min(5, joursAvant(dateDst)));
  const ordre = liste.map((e, i) => ({ e, i })).sort((a, b) => priorite(a.e) - priorite(b.e) || a.i - b.i);
  let reste = budget;
  const gardees = new Map<number, EtapePreparation>();
  for (const { e: brute, i } of ordre) {
    // Une révision de tête ne prend pas plus du tiers du temps choisi : il en faut pour
    // s'entraîner à l'épreuve.
    // Apprendre le cours est la base de tout le reste : jusqu'à la moitié du temps.
    const plafondTete = budget * (brute.notions ? 0.5 : 0.35);
    const e =
      brute.recurrente && cout(brute, nbJours) > plafondTete
        ? { ...brute, minutes: Math.max(5, Math.round((brute.minutes * plafondTete) / cout(brute, nbJours))) }
        : brute;
    const c = cout(e, nbJours);
    if (c <= reste) {
      gardees.set(i, e);
      reste -= c;
    } else if (e.court && e.court.minutes <= reste) {
      // Trop long pour le temps choisi : la version courte (chercher, puis la correction).
      gardees.set(i, { ...e, ...e.court, court: undefined });
      reste -= e.court.minutes;
    } else if (e.recurrente && reste >= 5 * nbJours) {
      // Une révision de tête raccourcie vaut mieux que pas de révision du tout.
      const part = reste / c;
      gardees.set(i, { ...e, minutes: Math.max(5, Math.round(e.minutes * part)) });
      reste = 0;
    }
  }
  return liste.map((e, i) => gardees.get(i) ?? { ...e, facultatif: true });
}

/**
 * Temps « automatique » d'une éval sans temps choisi : sa part du temps visé par jour, sur les
 * jours de sa fenêtre, partagée avec les autres évals préparées en même temps (tour 4, S1 : le
 * temps visé par jour ne réduisait rien).
 */
/**
 * Poids d'une éval dans le partage du temps : sa durée (une heure si elle n'est pas connue,
 * un DST de 2 h pèse deux fois plus), et un peu plus par chapitre au programme.
 */
export function poidsEval(d: Dst) {
  const heures = Math.min(4, Math.max(0.5, (d.dureeMin || 60) / 60));
  const chapitres = Math.max(1, d.chapitreIds?.length ?? 1);
  return heures * (1 + 0.25 * (chapitres - 1));
}

export function budgetAuto(dst: Dst, tous: Dst[], plafond: number): number {
  const fenetre = (d: Dst) => {
    const reste = joursAvant(d.date);
    const nb = Math.max(1, Math.min(5, reste));
    const premier = Math.max(0, reste - nb);
    return Array.from({ length: nb }, (_, i) => dansJours(premier + i));
  };
  // Part proportionnelle à la taille de l'éval, pas une part égale (tour 5, P4 : le DST de
  // maths de 2 h avait autant que l'interro de 1 h, et l'histoire n'avait plus ses dates).
  // Et l'urgence : chaque jour, une éval pèse d'autant plus qu'elle est proche (tour 6, P1 :
  // l'éval du surlendemain tombait à 30 min dès qu'un DST plus lointain était préparé).
  const poidsLeJour = (d: Dst, jour: string) => poidsEval(d) / Math.max(1, joursAvant(d.date) - joursAvant(jour));
  const autres = tous
    .filter((d) => d.preparation && joursAvant(d.date) >= 0 && d.id !== dst.id)
    .map((d) => ({ d, jours: fenetre(d) }));
  // La veille d'une éval, elle passe d'abord : au moins 90 % du temps visé (tour 7, P2 :
  // l'éval du lendemain n'avait qu'1 h sur 1 h 30, et 29 min allaient aux évals lointaines).
  const veille = (d: Dst, jour: string) => joursAvant(d.date) - joursAvant(jour) === 1;
  return Math.round(
    fenetre(dst).reduce((n, jour) => {
      const ici = autres.filter((a) => a.jours.includes(jour));
      const mien = poidsLeJour(dst, jour);
      const reste = ici.reduce((t, a) => t + poidsLeJour(a.d, jour), 0);
      const part = (plafond * mien) / (mien + reste);
      const veilles = ici.filter((a) => veille(a.d, jour)).length + (veille(dst, jour) ? 1 : 0);
      if (!veilles || !ici.length) return n + part;
      if (veille(dst, jour)) return n + Math.max(part, (plafond * 0.9) / veilles);
      // Les autres se partagent ce qui reste, à proportion de leur poids.
      const autresPoids = ici.filter((a) => !veille(a.d, jour)).reduce((t, a) => t + poidsLeJour(a.d, jour), 0) + mien;
      return n + Math.min(part, (plafond * 0.1 * mien) / autresPoids);
    }, 0),
  );
}

/** Nombre de points d'une fiche en taille « Standard » (niveaux 1 à 3). */
function pointsStandard(sections: { points: { n?: number }[] }[]) {
  return sections.reduce((n, sec) => n + sec.points.filter((p) => (p.n ?? 1) <= 3).length, 0);
}
