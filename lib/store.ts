"use client";

import { rectoAJour } from "@/contenu/renommages";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  Chapitre,
  ChapitrePublie,
  Donnees,
  Dst,
  EntreeQuiz,
  ErreurNotee,
  EvenementPublie,
  Flashcard,
  Matiere,
  NoteMatiere,
  Schema,
  Tache,
  ProgresQuestion,
  EntreeRevision,
  Reglages,
} from "./types";
import { dansJours, joursAvant, todayISO } from "./dates";
import { delaiPour, reviser, type EtatFsrs, type Grade } from "./fsrs";
import { reconnaitreDate } from "./echeance";
import { importanceDe } from "./importance";
import {
  CALENDRIER_EVENEMENTS,
  CALENDRIER_MATIERES,
} from "@/contenu/calendrier";

export const COULEURS = [
  "#b5573d",
  "#c98b6b",
  "#d98a8a",
  "#55555c",
  "#7d9a84",
  "#6f8fae",
  "#c9a24a",
  "#8a5a78",
];

export const EMOJIS = [
  "📐",
  "⚗️",
  "🧬",
  "🌍",
  "📚",
  "🗣️",
  "🇬🇧",
  "🇪🇸",
  "💶",
  "🏛️",
  "💻",
  "🎨",
  "🎵",
  "⚽",
];

const uid = () => crypto.randomUUID();
/**
 * Les anciennes données d'exemple (retirées le 2026-11-11) portaient ce préfixe :
 * `normaliser()` les efface des navigateurs qui les avaient chargées.
 */
const EX = "ex-";

/** Identifiants des données d'exemple de la toute première version du site (sans préfixe). */
const ANCIENS_EXEMPLES = new Set([
  "m-maths",
  "m-pc",
  "m-hg",
  "m-fr",
  "m-svt",
  "m-ang",
  "c-deriv",
  "c-suites",
  "c-gf",
  "c-meca",
  "c-adn",
  "d1",
  "d2",
  "d3",
  "d4",
]);
const estExemple = (id: string) =>
  id.startsWith(EX) || ANCIENS_EXEMPLES.has(id);

const nouvelleCarte = (c: { recto: string; verso: string; schema?: Schema }): Flashcard => ({
  ...c,
  id: uid(),
  niveau: 0,
  intervalle: 0,
  echeance: todayISO(),
});

export const estDue = (c: Flashcard) => !c.suspendue && c.echeance <= todayISO();

type Etat = Donnees & {
  /** Versions des chapitres publiés déjà repris dans ce navigateur. */
  publies: Record<string, number>;
  /**
   * Révisions du jour sur cet appareil : nouvelles cartes découvertes (le quota en
   * dépend) et cartes revues (pour la progression affichée).
   */
  jour: { date: string; nouvelles: number; revues: number };
  /** Matières choisies pour le calendrier du lycée, ou `null` s'il n'a pas été repris. */
  calendrier: string[] | null;
  importerCalendrier: (noms: string[], silencieux?: boolean) => void;
  /** Dernière suppression, tant qu'elle peut être annulée. */
  annulation: {
    message: string;
    avant: Donnees & { calendrier: string[] | null };
  } | null;
  annuler: () => void;
  oublierAnnulation: () => void;

  ajouterMatiere: (m: Omit<Matiere, "id">) => string;
  modifierMatiere: (id: string, m: Omit<Matiere, "id">) => void;
  supprimerMatiere: (id: string) => void;

  ajouterChapitre: (matiereId: string, titre: string) => string;
  renommerChapitre: (id: string, titre: string) => void;
  supprimerChapitre: (id: string) => void;
  majCours: (chapitreId: string, cours: string) => void;
  majTailleFiche: (chapitreId: string, taille: number) => void;
  ajouterFlashcards: (
    chapitreId: string,
    cartes: { recto: string; verso: string }[],
  ) => number;
  modifierFlashcard: (
    chapitreId: string,
    carteId: string,
    c: { recto: string; verso: string },
  ) => void;
  supprimerFlashcard: (chapitreId: string, carteId: string) => void;
  /**
   * Réponse à une carte : false / 0 = à revoir, 1 = difficile, true / 2 = bien,
   * 3 = facile.
   */
  noterFlashcard: (chapitreId: string, carteId: string, note: boolean | NoteCarte) => void;
  /** Mode Apprendre : garde une réponse dans le journal (lu par Claude pour améliorer les quiz). */
  noterQuiz: (e: EntreeQuiz) => void;
  signalerQuiz: (id: string, signal: NonNullable<EntreeQuiz["signal"]>, remarque?: string) => void;
  /** Annule la dernière réponse à une flashcard (faux bouton). Renvoie faux s'il n'y a rien à annuler. */
  annulerRevision: () => boolean;
  /** Suspend une carte (elle ne revient plus en révision) ou la réactive. */
  suspendreCarte: (chapitreId: string, carteId: string, suspendue: boolean) => void;
  /** Importance d'une carte (1 secondaire, 2 normale, 3 essentielle) : change sa fréquence. */
  importanceCarte: (chapitreId: string, carteId: string, importance: 1 | 2 | 3) => void;
  /** Mots du texte à trous jugés pas pertinents : ne plus les cacher pour cette carte. */
  exclureTrous: (chapitreId: string, carteId: string, mots: string[]) => void;
  majReglages: (r: Partial<Reglages>) => void;
  marquerConnue: (id: string, connue: boolean) => void;
  /** Exos types : enregistre la copie ou la note d'une question (clé « publié/exo/numéro »). */
  majExo: (cle: string, p: Partial<Omit<ProgresQuestion, "date">>) => void;
  /** Garde le meilleur résultat d'un sujet de Rédiger (synchronisé). */
  garderRedige: (id: string, r: { score: number; total: number; le: string }) => void;
  /** Mode Apprendre : enregistre le palier atteint par une carte. */
  majPalier: (chapitreId: string, carteId: string, palier: number) => void;

  ajouterTaches: (
    taches: (string | { texte: string; echeance: string })[],
  ) => number;
  modifierTache: (id: string, t: Partial<Omit<Tache, "id">>) => void;
  supprimerTache: (id: string) => void;
  effacerTachesFaites: () => void;

  ajouterErreurs: (
    matiereId: string,
    liste: Omit<ErreurNotee, "id" | "matiereId" | "date">[],
    origine?: string,
  ) => number;
  modifierErreur: (id: string, e: Partial<Omit<ErreurNotee, "id" | "matiereId">>) => void;
  supprimerErreur: (id: string) => void;

  ajouterNote: (matiereId: string, n?: Partial<Pick<NoteMatiere, "id" | "titre" | "texte" | "documents">>) => string;
  modifierNote: (id: string, n: Partial<Pick<NoteMatiere, "titre" | "texte" | "documents">>) => void;
  supprimerNote: (id: string) => void;

  enregistrerDst: (d: Omit<Dst, "id"> & { id?: string }) => void;
  supprimerDst: (id: string) => void;
  /** Modifie un DST sans le remplacer (chapitres au programme, programme de révision). */
  majDst: (id: string, d: Partial<Pick<Dst, "chapitreIds" | "preparation">>) => void;

  importerPublie: (p: ChapitrePublie, prefixe?: string) => string;
  importerEvenement: (e: EvenementPublie) => void;
  toutEffacer: () => void;
  remplacerTout: (d: Donnees) => void;
};

export type NoteCarte = 0 | 1 | 2 | 3;

/**
 * Répétition espacée FSRS, comme Anki (`lib/fsrs.ts`) : stabilité et difficulté de chaque
 * carte recalculées à chaque réponse selon le temps écoulé, prochain délai choisi pour
 * avoir 90 % de chances de s'en souvenir. Une carte ratée revient le jour même. Une carte
 * revue avec l'ancien système (intervalle qui doublait, puis SM-2) reprend son intervalle
 * comme stabilité de départ, et sa facilité comme difficulté.
 */
export type OptionsRevision = {
  /** Poids FSRS ajustés sur l'historique (sinon ceux par défaut). */
  poids?: number[];
  /** Taux de réussite visé (0,9 par défaut). */
  retention?: number;
  /** Nombre de cartes déjà prévues par date (AAAA-MM-JJ), pour étaler la charge. */
  charge?: Map<string, number>;
  /**
   * Délai le plus long permis, en jours : la carte revient au plus tard la veille de l'éval de
   * son chapitre (`limiteAvantEval()`, demandé le 2026-11-30).
   */
  limite?: number;
};

/**
 * Jours avant la veille de la prochaine éval qui porte sur cette carte (un de ses chapitres,
 * ou une carte identique d'un autre chapitre). `undefined` s'il n'y en a pas, ou si l'éval
 * est demain : la carte revient alors comme d'habitude.
 */
export function limiteAvantEval(f: Flashcard, chapitres: Chapitre[], dsts: Dst[]): { jours: number; dst: Dst } | undefined {
  const cle = cleCarte(f);
  const ids = new Set(chapitres.filter((c) => c.flashcards.some((x) => x.id === f.id || cleCarte(x) === cle)).map((c) => c.id));
  let meilleur: { jours: number; dst: Dst } | undefined;
  for (const d of dsts) {
    const reste = joursAvant(d.date);
    if (reste < 2 || !d.chapitreIds.some((id) => ids.has(id))) continue;
    if (!meilleur || reste - 1 < meilleur.jours) meilleur = { jours: reste - 1, dst: d };
  }
  return meilleur;
}

/**
 * Étalement de la charge (comme Anki) : un délai de 3 jours ou plus peut bouger d'environ
 * 5 à 10 %, vers le jour qui a le moins de cartes prévues. Sans cela, toutes les cartes
 * apprises le même soir reviendraient le même jour.
 */
function etaler(intervalle: number, charge?: Map<string, number>) {
  if (intervalle < 3 || !charge) return intervalle;
  const marge = Math.max(1, Math.round(intervalle * (intervalle < 20 ? 0.1 : 0.05)));
  let meilleur = intervalle, min = Infinity;
  for (let d = intervalle - marge; d <= intervalle + marge; d++) {
    // À charge égale, le jour le plus proche du délai calculé.
    const n = (charge.get(dansJours(d)) ?? 0) + Math.abs(d - intervalle) * 0.01;
    if (n < min) {
      min = n;
      meilleur = d;
    }
  }
  return meilleur;
}

/**
 * Taux de réussite visé pour une carte : celui des réglages (90 % par défaut), plus haut pour
 * une carte essentielle (elle revient plus souvent), plus bas pour une carte secondaire.
 */
export function retentionCarte(f: Pick<Flashcard, "importance" | "recto">, base = 0.9) {
  const i = importanceDe(f);
  if (i === 3) return Math.min(0.97, base + 0.05);
  if (i === 1) return Math.max(0.75, base - 0.1);
  return base;
}

export function prochaineRevision(f: Flashcard, note: boolean | NoteCarte, o: OptionsRevision = {}) {
  const n: NoteCarte = note === true ? 2 : note === false ? 0 : note;
  const g = (n + 1) as Grade;
  const aujourdhui = todayISO();
  const etat: EtatFsrs | null = f.stabilite
    ? { stabilite: f.stabilite, difficulte: f.difficulte ?? 5 }
    : f.niveau > 0 && f.intervalle > 0
      ? {
          stabilite: f.intervalle,
          // Facilité SM-2 (1,3 difficile à 3 facile) → difficulté FSRS (10 à 1).
          difficulte: f.facilite ? Math.min(10, Math.max(1, 10 - ((f.facilite - 1.3) / 1.7) * 9)) : 5,
        }
      : null;
  const jours = f.revueLe ? Math.max(0, -joursAvant(f.revueLe)) : f.intervalle;
  const suivant = reviser(etat, g, jours, o.poids?.length === 17 ? o.poids : undefined);
  const base = {
    stabilite: Math.round(suivant.stabilite * 100) / 100,
    difficulte: Math.round(suivant.difficulte * 100) / 100,
    revueLe: aujourdhui,
  };
  if (g === 1) return { ...base, niveau: 1 as const, intervalle: 0, echeance: aujourdhui };
  let intervalle = etaler(delaiPour(suivant.stabilite, retentionCarte(f, o.retention)), o.charge);
  // Toujours une révision avant l'éval de son chapitre, au plus tard la veille.
  if (o.limite !== undefined && o.limite >= 1 && intervalle > o.limite) intervalle = o.limite;
  return { ...base, niveau: 2 as const, intervalle, echeance: dansJours(intervalle) };
}

/** Options de révision tirées des réglages de l'élève. */
export const optionsDe = (r?: Reglages): OptionsRevision => ({ poids: r?.poids, retention: r?.retention });

/** Nombre de cartes prévues par date, toutes matières confondues (cartes suspendues exclues). */
export function chargeParJour(chapitres: Chapitre[]) {
  const vues = new Set<string>();
  const charge = new Map<string, number>();
  for (const c of chapitres)
    for (const f of c.flashcards) {
      const cle = cleCarte(f);
      if (f.suspendue || f.niveau === 0 || vues.has(cle)) continue;
      vues.add(cle);
      charge.set(f.echeance, (charge.get(f.echeance) ?? 0) + 1);
    }
  return charge;
}

/** Une carte oubliée au moins 6 fois après avoir été sue : mal formulée ou mal comprise. */
export const SEUIL_SANGSUE = 6;
export const estSangsue = (f: Flashcard) => (f.oublis ?? 0) >= SEUIL_SANGSUE;
/** Nombre de réponses gardées dans l'historique (environ deux ans de révisions régulières). */
export const HISTORIQUE_MAX = 6000;

/**
 * Annuler : les états d'avant les dernières réponses (en mémoire seulement, 30 au plus).
 * Une réponse annulée remet la carte, le compteur du jour et l'historique comme avant.
 */
const pileAnnulation: { chapitres: Chapitre[]; jour: { date: string; nouvelles: number; revues: number }; revisions: EntreeRevision[] }[] = [];

/**
 * Une même carte peut être publiée dans deux chapitres (« Référentiel » en chap. 9 et
 * 11) : même recto et même verso. Sa progression avance alors dans les deux.
 */
export const cleCarte = (f: { recto: string; verso: string }) =>
  `${f.recto.trim().toLowerCase()}|${f.verso.trim().toLowerCase()}`;

/** Applique `f` à la carte `carteId` du chapitre `id` et à ses jumelles des autres chapitres. */
const majCarte = (liste: Chapitre[], id: string, carteId: string, f: (c: Flashcard) => Flashcard) => {
  const carte = liste.find((c) => c.id === id)?.flashcards.find((x) => x.id === carteId);
  if (!carte) return liste;
  const cle = cleCarte(carte);
  return liste.map((c) =>
    c.flashcards.some((x) => x.id === carteId || cleCarte(x) === cle)
      ? { ...c, flashcards: c.flashcards.map((x) => (x.id === carteId || cleCarte(x) === cle ? f(x) : x)) }
      : c,
  );
};

/** Nombre de réponses au quiz gardées dans le journal. */
export const JOURNAL_MAX = 400;

const majChapitre = (
  liste: Chapitre[],
  id: string,
  f: (c: Chapitre) => Chapitre,
) => liste.map((c) => (c.id === id ? f(c) : c));

const photo = (s: Donnees & { calendrier: string[] | null }) => ({
  matieres: s.matieres,
  chapitres: s.chapitres,
  dsts: s.dsts,
  taches: s.taches,
  erreurs: s.erreurs,
  notes: s.notes,
  journal: s.journal,
  exos: s.exos,
  redige: s.redige,
  revisions: s.revisions,
  reglages: s.reglages,
  connues: s.connues,
  calendrier: s.calendrier,
});

export const useLuno = create<Etat>()(
  persist(
    (set, get) => ({
      matieres: [],
      chapitres: [],
      dsts: [],
      taches: [],
      erreurs: [],
      notes: [],
      journal: [],
      exos: {},
      redige: {},
      revisions: [],
      reglages: {},
      connues: [],
      marquerConnue: (id, connue) =>
        set((s) => ({
          connues: connue ? [...new Set([...(s.connues ?? []), id])] : (s.connues ?? []).filter((x) => x !== id),
        })),
      annulerRevision: () => {
        const avant = pileAnnulation.pop();
        if (!avant) return false;
        set({ chapitres: avant.chapitres, jour: avant.jour, revisions: avant.revisions });
        return true;
      },
      exclureTrous: (id, carteId, mots) =>
        set((s) => ({
          chapitres: majCarte(s.chapitres, id, carteId, (f) => ({
            ...f,
            trousExclus: [...new Set([...(f.trousExclus ?? []), ...mots])],
          })),
        })),
      importanceCarte: (id, carteId, importance) =>
        set((s) => ({
          chapitres: majCarte(s.chapitres, id, carteId, (f) => ({ ...f, importance })),
        })),
      suspendreCarte: (id, carteId, suspendue) =>
        set((s) => ({ chapitres: majCarte(s.chapitres, id, carteId, (f) => ({ ...f, suspendue: suspendue || undefined })) })),
      majReglages: (r) => set((s) => ({ reglages: { ...(s.reglages ?? {}), ...r } })),
      garderRedige: (id, r) =>
        set((s) => {
          const avant = (s.redige ?? {})[id];
          if (avant && avant.score / avant.total > r.score / r.total) return {};
          return { redige: { ...(s.redige ?? {}), [id]: r } };
        }),
      majExo: (cle, p) =>
        set((s) => ({
          exos: { ...(s.exos ?? {}), [cle]: { ...(s.exos ?? {})[cle], ...p, date: new Date().toISOString() } },
        })),
      noterQuiz: (e) => set((s) => ({ journal: [...(s.journal ?? []), e].slice(-JOURNAL_MAX) })),
      signalerQuiz: (id, signal, remarque) =>
        set((s) => ({
          journal: (s.journal ?? []).map((e) => (e.id === id ? { ...e, signal, ...(remarque ? { remarque } : {}) } : e)),
        })),
      ajouterNote: (matiereId, n = {}) => {
        const id = n.id ?? uid();
        set((s) => ({
          notes: [
            {
              id,
              matiereId,
              titre: n.titre ?? "",
              texte: n.texte ?? "",
              documents: n.documents ?? [],
              date: todayISO(),
              modifie: Date.now(),
            },
            ...s.notes,
          ],
        }));
        return id;
      },
      modifierNote: (id, n) =>
        set((s) => ({
          notes: s.notes.map((x) => (x.id === id ? { ...x, ...n, modifie: Date.now() } : x)),
        })),
      supprimerNote: (id) =>
        set((s) => ({
          annulation: {
            message: `Note « ${s.notes.find((x) => x.id === id)?.titre || "sans titre"} » supprimée`,
            avant: photo(s),
          },
          notes: s.notes.filter((x) => x.id !== id),
        })),
      ajouterErreurs: (matiereId, liste, origine) => {
        const neuves: ErreurNotee[] = liste
          .filter((e) => e.titre?.trim() && e.correction?.trim())
          .map((e) => ({
            ...e,
            id: uid(),
            matiereId,
            date: todayISO(),
            source: e.source ?? origine,
          }));
        set((s) => ({ erreurs: [...neuves, ...s.erreurs] }));
        return neuves.length;
      },
      modifierErreur: (id, e) =>
        set((s) => ({
          erreurs: s.erreurs.map((x) => (x.id === id ? { ...x, ...e } : x)),
        })),
      supprimerErreur: (id) =>
        set((s) => ({
          annulation: { message: "Erreur retirée de la fiche", avant: photo(s) },
          erreurs: s.erreurs.filter((x) => x.id !== id),
        })),
      ajouterTaches: (liste) => {
        const neuves: Tache[] = liste
          // Une tâche écrite sans date reçoit celle qu'elle mentionne (« pour vendredi »).
          .map((t) => (typeof t === "string" ? { texte: t, echeance: reconnaitreDate(t)?.iso ?? "" } : t))
          .map((t) => ({ texte: t.texte.trim(), echeance: t.echeance }))
          .filter((t) => t.texte)
          .map((t) => ({
            id: uid(),
            texte: t.texte,
            fait: false,
            echeance: t.echeance,
          }));
        set((s) => ({ taches: [...s.taches, ...neuves] }));
        return neuves.length;
      },
      modifierTache: (id, t) =>
        set((s) => ({
          taches: s.taches.map((x) => (x.id === id ? { ...x, ...t } : x)),
        })),
      supprimerTache: (id) =>
        set((s) => ({
          annulation: { message: "Tâche supprimée", avant: photo(s) },
          taches: s.taches.filter((x) => x.id !== id),
        })),
      effacerTachesFaites: () =>
        set((s) => ({
          annulation: { message: "Tâches terminées effacées", avant: photo(s) },
          taches: s.taches.filter((x) => !x.fait),
        })),
      publies: {},
      jour: { date: "", nouvelles: 0, revues: 0 },
      calendrier: null,
      // Reprend le calendrier du lycée pour les matières choisies. Les DST repris portent
      // un identifiant « cal-… » : un nouvel import les remplace en gardant ce que
      // l'utilisateur y a ajouté (heure, salle, notes, chapitres).
      importerCalendrier: (noms, silencieux = false) =>
        set((s) => {
          const matieres = [...s.matieres];
          const idDe = (nom: string) => {
            let m = matieres.find(
              (x) => x.nom.toLowerCase() === nom.toLowerCase(),
            );
            if (!m) {
              const c = CALENDRIER_MATIERES.find((x) => x.nom === nom)!;
              m = { id: uid(), nom: c.nom, couleur: c.couleur, emoji: c.emoji };
              matieres.push(m);
            }
            return m.id;
          };
          const anciens = new Map(
            s.dsts.filter((d) => d.id.startsWith("cal-")).map((d) => [d.id, d]),
          );
          const repris: Dst[] = [];
          CALENDRIER_EVENEMENTS.forEach((ev, i) => {
            if (!noms.includes(ev.matiere)) return;
            const id = `cal-${i}`;
            const avant = anciens.get(id);
            repris.push({
              id,
              matiereId: idDe(ev.matiere),
              titre: ev.titre ?? "DST",
              date: ev.date,
              heure: avant?.heure ?? "",
              dureeMin: ev.dureeMin,
              salle: avant?.salle ?? "",
              notes: avant?.notes ?? "",
              chapitreIds: avant?.chapitreIds ?? [],
              // Le programme de révision et un titre complété restent (un nouvel import les effaçait).
              ...(avant?.preparation ? { preparation: avant.preparation } : {}),
              ...(avant?.titre && avant.titre !== "DST" ? { titre: avant.titre } : {}),
            });
          });
          return {
            annulation: {
              message: "Calendrier du lycée mis à jour",
              avant: photo(s),
            },
            matieres,
            dsts: [
              ...s.dsts.filter((d) => !d.id.startsWith("cal-")),
              ...repris,
            ],
            calendrier: noms,
            ...(silencieux ? { annulation: s.annulation } : {}),
          };
        }),
      annulation: null,
      annuler: () =>
        set((s) =>
          s.annulation ? { ...s.annulation.avant, annulation: null } : {},
        ),
      oublierAnnulation: () => set({ annulation: null }),

      ajouterMatiere: (m) => {
        const id = uid();
        set((s) => ({ matieres: [...s.matieres, { ...m, id }] }));
        return id;
      },
      modifierMatiere: (id, m) =>
        set((s) => ({
          matieres: s.matieres.map((x) => (x.id === id ? { ...m, id } : x)),
        })),
      supprimerMatiere: (id) =>
        set((s) => ({
          annulation: {
            message: `Matière « ${s.matieres.find((m) => m.id === id)?.nom ?? ""} » supprimée`,
            avant: photo(s),
          },
          matieres: s.matieres.filter((m) => m.id !== id),
          chapitres: s.chapitres.filter((c) => c.matiereId !== id),
          dsts: s.dsts.filter((d) => d.matiereId !== id),
          erreurs: s.erreurs.filter((e) => e.matiereId !== id),
          notes: s.notes.filter((n) => n.matiereId !== id),
        })),

      ajouterChapitre: (matiereId, titre) => {
        const id = uid();
        set((s) => ({
          chapitres: [
            ...s.chapitres,
            {
              id,
              matiereId,
              titre,
              cours: "",
              documents: [],
              flashcards: [],
              fiche: null,
              tailleFiche: 3,
              exercices: [],
            },
          ],
        }));
        return id;
      },
      renommerChapitre: (id, titre) =>
        set((s) => ({
          chapitres: majChapitre(s.chapitres, id, (c) => ({ ...c, titre })),
        })),
      supprimerChapitre: (id) =>
        set((s) => ({
          annulation: {
            message: `Chapitre « ${s.chapitres.find((c) => c.id === id)?.titre ?? ""} » supprimé`,
            avant: photo(s),
          },
          chapitres: s.chapitres.filter((c) => c.id !== id),
          dsts: s.dsts.map((d) => ({
            ...d,
            chapitreIds: d.chapitreIds.filter((x) => x !== id),
          })),
        })),
      majCours: (id, cours) =>
        set((s) => ({
          chapitres: majChapitre(s.chapitres, id, (c) => ({ ...c, cours })),
        })),
      majTailleFiche: (id, tailleFiche) =>
        set((s) => ({
          chapitres: majChapitre(s.chapitres, id, (c) => ({
            ...c,
            tailleFiche,
          })),
        })),
      ajouterFlashcards: (id, cartes) => {
        const chapitre = get().chapitres.find((c) => c.id === id);
        if (!chapitre) return 0;
        const deja = new Set(
          chapitre.flashcards.map((f) => f.recto.toLowerCase()),
        );
        const neuves = cartes
          .filter((k) => !deja.has(k.recto.toLowerCase()))
          .map(nouvelleCarte);
        set((s) => ({
          chapitres: majChapitre(s.chapitres, id, (c) => ({
            ...c,
            flashcards: [...c.flashcards, ...neuves],
          })),
        }));
        return neuves.length;
      },
      modifierFlashcard: (id, carteId, k) =>
        set((s) => ({
          chapitres: majChapitre(s.chapitres, id, (c) => ({
            ...c,
            flashcards: c.flashcards.map((f) =>
              f.id === carteId ? { ...f, ...k } : f,
            ),
          })),
        })),
      supprimerFlashcard: (id, carteId) =>
        set((s) => ({
          annulation: { message: "Flashcard supprimée", avant: photo(s) },
          chapitres: majChapitre(s.chapitres, id, (c) => ({
            ...c,
            flashcards: c.flashcards.filter((f) => f.id !== carteId),
          })),
        })),
      // Répétition espacée simple : l'intervalle double à chaque bonne réponse
      // (1, 2, 4, 8… jours) et repart de zéro à la moindre erreur.
      majPalier: (id, carteId, palier) =>
        set((s) => ({
          chapitres: majCarte(s.chapitres, id, carteId, (f) =>
            // Une carte sans date (progression d'avant le 2026-11-15) en reçoit une, sinon
            // elle ne pourrait jamais devenir maîtrisée « un autre jour ».
            (f.apprendre ?? 0) === palier && f.apprendreJour ? f : { ...f, apprendre: palier, apprendreJour: todayISO() },
          ),
        })),
      noterFlashcard: (id, carteId, note) =>
        set((s) => {
          const carte = s.chapitres.find((c) => c.id === id)?.flashcards.find((f) => f.id === carteId);
          const j = s.jour.date === todayISO() ? s.jour : { date: todayISO(), nouvelles: 0, revues: 0 };
          if (!carte) return {};
          pileAnnulation.push({ chapitres: s.chapitres, jour: s.jour, revisions: s.revisions ?? [] });
          if (pileAnnulation.length > 30) pileAnnulation.shift();
          const n: NoteCarte = note === true ? 2 : note === false ? 0 : note;
          const suite = prochaineRevision(carte, n, {
            ...optionsDe(s.reglages),
            charge: chargeParJour(s.chapitres),
            limite: limiteAvantEval(carte, s.chapitres, s.dsts)?.jours,
          });
          const chapitre = s.chapitres.find((c) => c.id === id);
          const entree: EntreeRevision = {
            id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
            carte: cleCarte(carte),
            chapitre: chapitre?.publieId ?? id,
            date: new Date().toISOString(),
            note: n,
            intervalle: suite.intervalle,
            ...(carte.niveau === 0 ? { nouvelle: true } : {}),
          };
          return {
          jour: { ...j, nouvelles: j.nouvelles + (carte.niveau === 0 ? 1 : 0), revues: j.revues + 1 },
          revisions: [...(s.revisions ?? []), entree].slice(-HISTORIQUE_MAX),
          chapitres: majCarte(s.chapitres, id, carteId, (f) => ({
            ...f,
            ...suite,
            // Un oubli = « À revoir » sur une carte qu'on savait déjà.
            ...(n === 0 && f.niveau === 2 ? { oublis: (f.oublis ?? 0) + 1 } : {}),
          })),
          };
        }),

      enregistrerDst: (d) =>
        set((s) => {
          if (d.id) {
            return {
              dsts: s.dsts.map((x) =>
                x.id === d.id ? ({ ...d, id: d.id } as Dst) : x,
              ),
            };
          }
          return { dsts: [...s.dsts, { ...d, id: uid() }] };
        }),
      majDst: (id, d) => set((s) => ({ dsts: s.dsts.map((x) => (x.id === id ? { ...x, ...d } : x)) })),
      supprimerDst: (id) =>
        set((s) => ({
          annulation: { message: "DST supprimé", avant: photo(s) },
          dsts: s.dsts.filter((d) => d.id !== id),
        })),

      // Reprend un chapitre publié : crée la matière et le chapitre au besoin,
      // ajoute les flashcards manquantes, remplace la fiche et les exercices.
      // Ajoute (ou met à jour) une date publiée par Claude. Une fois reprise, elle n'est plus
      // recréée si l'utilisateur la supprime, sauf si sa version augmente.
      importerEvenement: (ev) =>
        set((s) => {
          const matieres = [...s.matieres];
          let matiere = matieres.find(
            (m) => m.nom.toLowerCase() === ev.matiere.nom.toLowerCase(),
          );
          if (!matiere) {
            matiere = { ...ev.matiere, id: uid() };
            matieres.push(matiere);
          }
          const chapitreIds = (ev.chapitres ?? [])
            .map((pid) => s.chapitres.find((c) => c.publieId === pid)?.id)
            .filter((x): x is string => Boolean(x));
          // DST déjà repris du calendrier du lycée : on le complète, sans doublon.
          const duLycee = ev.calendrier
            ? s.dsts.find((d) => d.id.startsWith("cal-") && d.date === ev.date && d.matiereId === matiere!.id)
            : undefined;
          if (duLycee) {
            // Un ancien import séparé (« pub-… », avant `calendrier: true`) est fondu dans le
            // DST du lycée puis retiré : plus de doublon (évaluation exigeante, tour 1, P19).
            const ancien = s.dsts.find((d) => d.id === `pub-${ev.id}`);
            const notePerimee = (n: string) => !n || ev.notesPrecedentes?.includes(n);
            const complete: Dst = {
              ...duLycee,
              titre: !duLycee.titre || duLycee.titre === "DST" ? ev.titre : duLycee.titre,
              notes: (!notePerimee(duLycee.notes) ? duLycee.notes : "") || ev.notes || "",
              heure: duLycee.heure || ancien?.heure || "",
              chapitreIds: [...new Set([...duLycee.chapitreIds, ...(ancien?.chapitreIds ?? []), ...chapitreIds])],
              preparation: duLycee.preparation ?? ancien?.preparation,
            };
            return {
              matieres,
              dsts: s.dsts.filter((d) => d.id !== ancien?.id).map((d) => (d.id === duLycee.id ? complete : d)),
              publies: { ...s.publies, [`evt:${ev.id}`]: ev.version },
            };
          }
          const id = `pub-${ev.id}`;
          const avant = s.dsts.find((d) => d.id === id);
          const dst: Dst = {
            id,
            matiereId: matiere.id,
            titre: ev.titre,
            date: ev.date,
            heure: avant?.heure || ev.heure || "",
            dureeMin: ev.dureeMin,
            salle: avant?.salle ?? "",
            notes: (avant?.notes && !ev.notesPrecedentes?.includes(avant.notes) ? avant.notes : "") || ev.notes || "",
            chapitreIds: [
              ...new Set([...(avant?.chapitreIds ?? []), ...chapitreIds]),
            ],
          };
          return {
            matieres,
            dsts: avant
              ? s.dsts.map((d) => (d.id === id ? dst : d))
              : [...s.dsts, dst],
            publies: { ...s.publies, [`evt:${ev.id}`]: ev.version },
          };
        }),
      importerPublie: (p, prefixe = "") => {
        const s = get();
        let matiere = s.matieres.find(
          (m) => m.nom.toLowerCase() === p.matiere.nom.toLowerCase(),
        );
        const matieres = [...s.matieres];
        if (!matiere) {
          matiere = { ...p.matiere, id: prefixe + uid() };
          matieres.push(matiere);
        }
        const existant = s.chapitres.find(
          (c) =>
            c.publieId === p.id ||
            (c.matiereId === matiere!.id &&
              c.titre.toLowerCase() === p.titre.toLowerCase()),
        );
        const base: Chapitre = existant ?? {
          id: prefixe + uid(),
          matiereId: matiere.id,
          titre: p.titre,
          cours: "",
          documents: [],
          flashcards: [],
          fiche: null,
          tailleFiche: 3,
          exercices: [],
        };
        // Cartes reformulées : l'ancien recto prend le nouveau, la progression reste.
        base.flashcards = base.flashcards.map((f) => ({ ...f, recto: rectoAJour(f.recto) }));
        const deja = new Set(base.flashcards.map((f) => f.recto.toLowerCase()));
        // Cartes retirées de la publication (fusionnées dans une autre, par exemple).
        const retirees = new Set((p.cartesRetirees ?? []).map((r) => r.toLowerCase()));
        const chapitre: Chapitre = {
          ...base,
          publieId: p.id,
          // Le titre suit la publication (le 2026-11-20 : « Chap. 11 » renuméroté « Chap. 13 »).
          titre: p.titre,
          cours: base.cours.trim() ? base.cours : (p.cours ?? ""),
          documents: p.documents ?? base.documents ?? [],
          // Une carte déjà reprise garde sa progression ; son verso suit la publication
          // (corrections, notation des formules).
          flashcards: [
            ...base.flashcards.filter((f) => !retirees.has(f.recto.toLowerCase())).map((f) => {
              const k = p.flashcards.find(
                (x) => x.recto.toLowerCase() === f.recto.toLowerCase(),
              );
              return k ? { ...f, verso: k.verso, schema: k.schema, horsQuiz: k.horsQuiz, partie: k.partie ?? f.partie } : f;
            }),
            ...p.flashcards
              .filter((k) => !deja.has(k.recto.toLowerCase()))
              .map(nouvelleCarte),
          ],
          fiche: p.fiche ?? base.fiche,
          // Une publication peut vider Déf (méthodes passées dans la fiche) : on la suit.
          definitions: p.definitions ?? base.definitions ?? [],
          dates: p.dates?.length ? p.dates : (base.dates ?? []),
          problemes: p.problemes?.length ? p.problemes : (base.problemes ?? []),
          calculs: p.calculs?.length ? p.calculs : (base.calculs ?? []),
          exercices: p.exercices.length ? p.exercices : base.exercices,
        };
        set({
          matieres,
          chapitres: existant
            ? s.chapitres.map((c) => (c.id === existant.id ? chapitre : c))
            : [...s.chapitres, chapitre],
          publies: { ...s.publies, [p.id]: p.version },
        });
        return chapitre.id;
      },

      toutEffacer: () =>
        set((s) => ({
          annulation: {
            message: "Toutes les données ont été effacées",
            avant: photo(s),
          },
          matieres: [],
          chapitres: [],
          dsts: [],
          taches: [],
          erreurs: [],
          notes: [],
          journal: [],
          exos: {},
          redige: {},
          revisions: [],
          reglages: {},
          connues: [],
          publies: {},
          calendrier: null,
        })),
      remplacerTout: (d) =>
        set((s) => ({
          annulation: { message: "Données importées", avant: photo(s) },
          ...d,
        })),
    }),
    {
      name: "luno-v1",
      version: 4,
      partialize: (s) => ({
        matieres: s.matieres,
        chapitres: s.chapitres,
        dsts: s.dsts,
        taches: s.taches,
        erreurs: s.erreurs,
        notes: s.notes,
        journal: s.journal,
        exos: s.exos,
        redige: s.redige,
        revisions: s.revisions,
        reglages: s.reglages,
        connues: s.connues,
        publies: s.publies,
        calendrier: s.calendrier,
        jour: s.jour,
      }),
      migrate: (ancien) => ({ jour: { date: "", nouvelles: 0, revues: 0 }, ...normaliser(ancien as Partial<Donnees>) }),
    },
  ),
);

/** Complète des données anciennes ou importées pour qu'elles suivent le format actuel. */
export function normaliser(
  d: Partial<Donnees> & {
    publies?: Record<string, number>;
    calendrier?: string[] | null;
  },
) {
  const aujourdhui = todayISO();
  // Retire les chapitres et DST d'exemple. Une matière d'exemple n'est gardée que si un
  // vrai chapitre ou un vrai DST s'y rattache (par exemple un DST du calendrier du lycée).
  const chapitresGardes = (d.chapitres ?? []).filter((c) => !estExemple(c.id));
  const dstsGardes = (d.dsts ?? []).filter((x) => !estExemple(x.id));
  const utilisees = new Set([
    ...chapitresGardes.map((c) => c.matiereId),
    ...dstsGardes.map((x) => x.matiereId),
  ]);
  const publies = { ...(d.publies ?? {}) };
  delete publies["exemple-derivation"];
  return {
    matieres: (d.matieres ?? []).filter(
      (m) => !estExemple(m.id) || utilisees.has(m.id),
    ),
    chapitres: chapitresGardes.map((c) => ({
      ...c,
      tailleFiche: c.tailleFiche ?? 3,
      documents: c.documents ?? [],
      exercices: c.exercices ?? [],
      definitions: c.definitions ?? [],
      dates: c.dates ?? [],
      problemes: c.problemes ?? [],
      calculs: c.calculs ?? [],
      // Les fiches de l'ancien format (une seule taille) ne sont pas reprises.
      fiche:
        c.fiche &&
        c.fiche.sections?.every((s) =>
          s.points.every((p) => typeof p === "object"),
        )
          ? c.fiche
          : null,
      flashcards: (c.flashcards ?? []).map((f) => ({
        ...f,
        intervalle: f.intervalle ?? 0,
        echeance: f.echeance ?? aujourdhui,
      })),
    })),
    dsts: dstsGardes.map((x) => ({ ...x, chapitreIds: x.chapitreIds ?? [] })),
    taches: (d.taches ?? []).map((x) => ({ ...x, echeance: x.echeance ?? "" })),
    erreurs: d.erreurs ?? [],
    notes: (d.notes ?? []).map((n) => ({ ...n, documents: n.documents ?? [], modifie: n.modifie ?? 0 })),
    journal: (d.journal ?? []).slice(-JOURNAL_MAX),
    exos: d.exos ?? {},
    redige: d.redige ?? {},
    revisions: (d.revisions ?? []).slice(-HISTORIQUE_MAX),
    reglages: d.reglages ?? {},
    connues: d.connues ?? [],
    publies,
    calendrier: d.calendrier ?? null,
  };
}

/** Fond pastel dérivé de la couleur d'une matière. */
export const pastel = (couleur: string, pct = 14) =>
  `color-mix(in oklab, ${couleur} ${pct}%, var(--surface))`;

/** Couleur de texte lisible dérivée de la couleur d'une matière. */
export const encre = (couleur: string, pct = 62) =>
  `color-mix(in oklab, ${couleur} ${pct}%, var(--mix-fg))`;
