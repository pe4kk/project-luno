import { rectoAJour } from "@/contenu/renommages";
import type { Chapitre, ChapitrePublie, Donnees, Flashcard, Matiere } from "./types";

/** Ce qui est synchronisé entre les appareils d'un même compte. */
export type DonneesSynchro = Donnees & {
  publies: Record<string, number>;
  calendrier: string[] | null;
};

/**
 * Retire des chapitres publiés ce que le site sait reconstruire tout seul (fiche,
 * exercices, documents, schémas des cartes) : on ne synchronise que ce qui est propre à
 * l'utilisateur, ce qui garde les envois légers.
 */
export function alleger(d: DonneesSynchro, bibliotheque: ChapitrePublie[]): DonneesSynchro {
  const publies = new Set(bibliotheque.map((p) => p.id));
  return {
    ...d,
    chapitres: d.chapitres.map((c) =>
      c.publieId && publies.has(c.publieId)
        ? {
            ...c,
            fiche: null,
            exercices: [],
            documents: [],
            definitions: [],
            dates: [],
            problemes: [],
            calculs: [],
            flashcards: c.flashcards.map((f) => ({ ...f, schema: undefined })),
          }
        : c,
    ),
  };
}

/** L'inverse d'`alleger()` : remet le contenu publié dans les chapitres qui en viennent. */
export function regonfler(
  d: DonneesSynchro,
  bibliotheque: ChapitrePublie[],
  retires: string[] = [],
): DonneesSynchro {
  const parId = new Map(bibliotheque.map((p) => [p.id, p]));
  return {
    ...d,
    // Un chapitre publié puis retiré ne revient pas par un autre appareil.
    chapitres: d.chapitres.filter((c) => !c.publieId || !retires.includes(c.publieId)).map((c) => {
      const p = c.publieId ? parId.get(c.publieId) : undefined;
      if (!p) return c;
      const schemas = new Map(
        p.flashcards.filter((k) => k.schema).map((k) => [k.recto.toLowerCase(), k.schema]),
      );
      return {
        ...c,
        fiche: c.fiche ?? p.fiche,
        definitions: c.definitions?.length ? c.definitions : (p.definitions ?? []),
        dates: c.dates?.length ? c.dates : (p.dates ?? []),
        problemes: c.problemes?.length ? c.problemes : (p.problemes ?? []),
        calculs: c.calculs?.length ? c.calculs : (p.calculs ?? []),
        exercices: c.exercices.length ? c.exercices : p.exercices,
        documents: c.documents.length ? c.documents : (p.documents ?? []),
        flashcards: c.flashcards.map((carte) => {
          // Une carte reformulée depuis (contenu/renommages.ts) prend son nouveau recto.
          const f = { ...carte, recto: rectoAJour(carte.recto) };
          const s = schemas.get(f.recto.toLowerCase());
          return s && !f.schema ? { ...f, schema: s } : f;
        }),
      };
    }),
  };
}

/** De deux versions d'une même carte, garde celle qui a le plus progressé. */
function meilleureCarte(a: Flashcard, b: Flashcard) {
  const c = b.intervalle !== a.intervalle ? (b.intervalle > a.intervalle ? b : a) : b.echeance > a.echeance ? b : a;
  // Le palier du mode Apprendre : le plus avancé des deux appareils.
  const apprendre = Math.max(a.apprendre ?? 0, b.apprendre ?? 0);
  // L'importance choisie : celle de l'appareil prioritaire, sinon celle de l'autre.
  const importance = a.importance ?? b.importance;
  const exclus = [...new Set([...(a.trousExclus ?? []), ...(b.trousExclus ?? [])])];
  return {
    ...c,
    ...(apprendre ? { apprendre } : {}),
    ...(importance ? { importance } : {}),
    ...(exclus.length ? { trousExclus: exclus } : {}),
  };
}

/**
 * Réunit les données de deux appareils, la première (`a`) étant prioritaire en cas de
 * doublon. Sert quand un appareil se connecte pour la première fois avec des données à
 * lui, ou quand les deux ont changé chacun de leur côté : rien n'est perdu.
 *
 * Les appareils ont repris les mêmes contenus publiés chacun de leur côté, avec des
 * identifiants différents : les matières se reconnaissent à leur nom, les chapitres
 * publiés à `publieId` (sinon matière et titre), les cartes à leur recto.
 */
export function fusionner(a: DonneesSynchro, b: DonneesSynchro): DonneesSynchro {
  // Matières
  const matieres: Matiere[] = [...a.matieres];
  const idMatiere = new Map<string, string>();
  for (const m of b.matieres) {
    const meme =
      matieres.find((x) => x.id === m.id) ??
      matieres.find((x) => x.nom.trim().toLowerCase() === m.nom.trim().toLowerCase());
    if (meme) idMatiere.set(m.id, meme.id);
    else {
      matieres.push(m);
      idMatiere.set(m.id, m.id);
    }
  }
  const matiere = (id: string) => idMatiere.get(id) ?? id;

  // Chapitres
  const cle = (c: Chapitre, mid: string) =>
    c.publieId ? `p:${c.publieId}` : `t:${mid}:${c.titre.trim().toLowerCase()}`;
  const chapitres: Chapitre[] = a.chapitres.map((c) => ({ ...c }));
  const parCle = new Map(chapitres.map((c, i) => [cle(c, c.matiereId), i]));
  const parIdChap = new Map(chapitres.map((c, i) => [c.id, i]));
  const idChapitre = new Map<string, string>();
  for (const c of b.chapitres) {
    const mid = matiere(c.matiereId);
    const i = parIdChap.get(c.id) ?? parCle.get(cle(c, mid));
    if (i === undefined) {
      chapitres.push({ ...c, matiereId: mid });
      idChapitre.set(c.id, c.id);
      continue;
    }
    const x = chapitres[i];
    idChapitre.set(c.id, x.id);
    const cartes = new Map(x.flashcards.map((f) => [rectoAJour(f.recto).trim().toLowerCase(), f]));
    for (const f of c.flashcards) {
      const k = rectoAJour(f.recto).trim().toLowerCase();
      const deja = cartes.get(k);
      cartes.set(k, deja ? { ...meilleureCarte(deja, f), id: deja.id } : f);
    }
    chapitres[i] = {
      ...x,
      cours: x.cours.trim() ? x.cours : c.cours,
      flashcards: [...cartes.values()],
    };
  }
  const chapitre = (id: string) => idChapitre.get(id) ?? id;

  // DST : même identifiant (calendrier du lycée, dates publiées) ou même devoir.
  const dsts = [...a.dsts];
  for (const d of b.dsts) {
    const x = {
      ...d,
      matiereId: matiere(d.matiereId),
      chapitreIds: d.chapitreIds.map(chapitre),
    };
    const i = dsts.findIndex(
      (y) =>
        y.id === x.id ||
        (y.date === x.date &&
          y.matiereId === x.matiereId &&
          y.titre.trim().toLowerCase() === x.titre.trim().toLowerCase()),
    );
    if (i < 0) dsts.push(x);
    else
      dsts[i] = {
        ...dsts[i],
        heure: dsts[i].heure || x.heure,
        salle: dsts[i].salle || x.salle,
        notes: dsts[i].notes || x.notes,
        chapitreIds: [...new Set([...dsts[i].chapitreIds, ...x.chapitreIds])],
        // Programme de révision : le type du premier appareil, les étapes faites des deux.
        ...(dsts[i].preparation || x.preparation
          ? {
              preparation: {
                type: (dsts[i].preparation ?? x.preparation)!.type,
                faits: [...new Set([...(dsts[i].preparation?.faits ?? []), ...(x.preparation?.faits ?? [])])],
                ...((dsts[i].preparation ?? x.preparation)?.budget !== undefined
                  ? { budget: (dsts[i].preparation ?? x.preparation)!.budget }
                  : {}),
              },
            }
          : {}),
      };
  }

  // Tâches : même identifiant ou même texte.
  const taches = [...a.taches];
  for (const t of b.taches) {
    const i = taches.findIndex(
      (y) => y.id === t.id || y.texte.trim().toLowerCase() === t.texte.trim().toLowerCase(),
    );
    if (i < 0) taches.push(t);
    else if (t.fait && !taches[i].fait) taches[i] = { ...taches[i], fait: true };
  }

  // Erreurs notées : même identifiant ou même titre dans la même matière.
  const erreurs = [...(a.erreurs ?? [])];
  for (const e of b.erreurs ?? []) {
    const x = { ...e, matiereId: matiere(e.matiereId) };
    const meme = erreurs.some(
      (y) =>
        y.id === x.id ||
        (y.matiereId === x.matiereId &&
          y.titre.trim().toLowerCase() === x.titre.trim().toLowerCase()),
    );
    if (!meme) erreurs.push(x);
  }

  // Notes : même identifiant, on garde la version modifiée en dernier.
  const notes = [...(a.notes ?? [])];
  for (const n of b.notes ?? []) {
    const x = { ...n, matiereId: matiere(n.matiereId) };
    const i = notes.findIndex((y) => y.id === x.id);
    if (i < 0) notes.push(x);
    else if ((x.modifie ?? 0) > (notes[i].modifie ?? 0)) notes[i] = x;
  }

  // Journal du quiz : union par identifiant (un signalement fait sur un appareil reste),
  // dans l'ordre des dates, les plus récentes seulement.
  const journal = new Map((a.journal ?? []).map((e) => [e.id, e]));
  for (const e of b.journal ?? []) {
    const deja = journal.get(e.id);
    journal.set(e.id, deja ? { ...e, ...deja, signal: deja.signal ?? e.signal, remarque: deja.remarque ?? e.remarque } : e);
  }

  // Exos types : par question, la meilleure note gagne ; la copie la plus récente reste.
  const rang = { rate: 1, aide: 2, seul: 3 } as const;
  const exos = { ...(b.exos ?? {}) };
  for (const [k, x] of Object.entries(a.exos ?? {})) {
    const y = exos[k];
    if (!y) {
      exos[k] = x;
      continue;
    }
    const recent = x.date >= y.date ? x : y;
    const note = (rang[x.note ?? "rate"] ?? 0) >= (rang[y.note ?? "rate"] ?? 0) ? (x.note ?? y.note) : y.note;
    exos[k] = { ...recent, note };
  }

  // Rédiger : pour chaque sujet, le meilleur résultat des deux appareils.
  const redige = { ...(b.redige ?? {}) };
  for (const [k, x] of Object.entries(a.redige ?? {})) {
    const y = redige[k];
    if (!y || x.score / x.total > y.score / y.total) redige[k] = x;
  }

  // Historique des révisions : union par identifiant, dans l'ordre des dates.
  const revisions = new Map((b.revisions ?? []).map((r) => [r.id, r]));
  for (const r of a.revisions ?? []) revisions.set(r.id, r);

  const publies = { ...b.publies };
  for (const [k, v] of Object.entries(a.publies)) publies[k] = Math.max(v, publies[k] ?? 0);

  return {
    matieres,
    chapitres,
    dsts,
    taches,
    erreurs,
    notes,
    journal: [...journal.values()].sort((x, y) => x.date.localeCompare(y.date)).slice(-400),
    exos,
    redige,
    revisions: [...revisions.values()].sort((x, y) => x.date.localeCompare(y.date)).slice(-6000),
    reglages: { ...(b.reglages ?? {}), ...(a.reglages ?? {}) },
    connues: [...new Set([...(b.connues ?? []), ...(a.connues ?? [])])],
    publies,
    calendrier: a.calendrier ?? b.calendrier,
  };
}
