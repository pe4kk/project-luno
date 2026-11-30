import type { Chapitre, Fiche, Flashcard } from "./types";

/**
 * Les fiches d'un chapitre découpé (« La frise », « Une nouvelle France »…) et les flashcards
 * de chacune, pour réviser une partie seulement (demandé le 2026-11-30). Une carte va à la
 * fiche dont le texte partage le plus de mots avec elle (les mots rares comptent plus) ; une
 * carte peut aussi nommer sa fiche à la main (`partie`, titre de la fiche).
 */

const plat = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[={}[\]_]/g, " ");
const mots = (t: string) => plat(t).split(/[^a-z0-9]+/).filter((m) => m.length >= 4);

type Partie = NonNullable<Fiche["decoupage"]>[number];

/** Le texte d'une fiche du découpage : titres et points de ses sections. */
export function texteDePartie(fiche: Fiche, p: Partie) {
  return p.sections
    .map((i) => fiche.sections[i])
    .filter(Boolean)
    .map((s) => `${s.titre} ${s.points.map((x) => x.t).join(" ")}`)
    .join(" ");
}

export type PartieCartes = { titre: string; cartes: Flashcard[] };

export function partiesDuChapitre(c: Chapitre): PartieCartes[] {
  const fiche = c.fiche;
  const decoupage = fiche?.decoupage;
  if (!fiche || !decoupage || decoupage.length < 2) return [];
  const textes = decoupage.map((p) => new Set(mots(texteDePartie(fiche, p))));
  // Un mot présent dans une seule fiche dit beaucoup plus qu'un mot présent partout.
  const frequence = new Map<string, number>();
  for (const t of textes) for (const m of t) frequence.set(m, (frequence.get(m) ?? 0) + 1);
  const parties: PartieCartes[] = decoupage.map((p) => ({ titre: p.titre, cartes: [] }));
  for (const carte of c.flashcards) {
    // Cartes nommées par une fiche (« cartes », rectos) : en plus de leur place habituelle.
    decoupage.forEach((p, i) => {
      if (p.cartes?.includes(carte.recto)) parties[i].cartes.push(carte);
    });
    const imposee = carte.partie ? decoupage.findIndex((p) => p.titre === carte.partie) : -1;
    if (imposee >= 0) {
      parties[imposee].cartes.push(carte);
      continue;
    }
    const siens = new Set(mots(`${carte.recto} ${carte.verso}`));
    const scores = textes.map((t) => {
      let s = 0;
      for (const m of siens) if (t.has(m)) s += 1 / (frequence.get(m) ?? 1);
      return s;
    });
    const max = Math.max(...scores);
    if (max <= 0) continue;
    // Dans la fiche la plus proche, et aussi dans une autre presque aussi proche (une carte sur
    // le Directoire va dans « Le Directoire » et dans « La frise »).
    scores.forEach((sc, i) => {
      if (sc >= max * 0.8 && !parties[i].cartes.includes(carte)) parties[i].cartes.push(carte);
    });
  }
  return parties.filter((p) => p.cartes.length > 0);
}

/** Les mots-clés à retenir d'une fiche du découpage : les siens, sinon ceux du chapitre qu'elle contient. */
export function aRetenirDe(fiche: Fiche, p: Partie | null | undefined): string[] {
  if (!p) return fiche.aRetenir;
  if (p.aRetenir) return p.aRetenir;
  const decoupage = fiche.decoupage ?? [p];
  const textes = decoupage.map((x) => ` ${plat(texteDePartie(fiche, x)).replace(/[^a-z0-9]+/g, " ")} `);
  const ici = decoupage.indexOf(p);
  // Un mot-clé va à la fiche qui en parle le plus (mot entier), pas à toutes celles qui le citent.
  return fiche.aRetenir.filter((m) => {
    const cle = ` ${plat(m).replace(/[^a-z0-9]+/g, " ").trim()} `;
    const fois = textes.map((t) => t.split(cle).length - 1);
    const max = Math.max(...fois);
    return max > 0 && fois[ici] === max;
  });
}

/**
 * Le passage de la fiche d'où vient une carte (demandé le 2026-11-30 : voir la carte dans son
 * contexte sans quitter la révision) : la section qui partage le plus de mots rares avec la
 * carte, et ses deux points les plus proches. `null` si rien ne correspond vraiment.
 */
export function contexteCarte(fiche: Fiche | null | undefined, carte: Flashcard) {
  if (!fiche?.sections.length) return null;
  const siens = new Set(mots(`${carte.recto} ${carte.verso}`));
  if (!siens.size) return null;
  // Un mot présent dans beaucoup de points compte peu.
  const frequence = new Map<string, number>();
  for (const s of fiche.sections)
    for (const p of s.points) for (const m of new Set(mots(p.t))) frequence.set(m, (frequence.get(m) ?? 0) + 1);
  const score = (t: string) => {
    let n = 0;
    for (const m of new Set(mots(t))) if (siens.has(m)) n += 1 / (frequence.get(m) ?? 1);
    return n;
  };
  let meilleur: { section: Fiche["sections"][number]; points: { t: string; s: number }[]; total: number } | null = null;
  for (const section of fiche.sections) {
    const points = section.points.map((p) => ({ t: p.t, s: score(p.t) })).filter((p) => p.s > 0);
    const total = points.reduce((n, p) => n + p.s, 0) + score(section.titre);
    if (!meilleur || total > meilleur.total) meilleur = { section, points, total };
  }
  if (!meilleur || meilleur.total < 0.6) return null;
  const garder = new Set(
    [...meilleur.points].sort((a, b) => b.s - a.s).slice(0, 2).map((p) => p.t),
  );
  return {
    titre: meilleur.section.titre,
    // Dans l'ordre de la fiche.
    points: meilleur.section.points.map((p) => p.t).filter((t) => garder.has(t)),
  };
}

/**
 * Réussites de tête d'une carte sur des jours différents, depuis son dernier oubli (pour la
 * jauge de la révision : une carte est vraiment sue après 3 jours réussis, Rawson et Dunlosky).
 */
export function joursReussis(revisions: { carte: string; date: string; note: number }[], cle: string) {
  const siennes = revisions.filter((r) => r.carte === cle).sort((a, b) => a.date.localeCompare(b.date));
  const jours = new Set<string>();
  for (const r of siennes) {
    if (r.note === 0) jours.clear();
    else jours.add(r.date.slice(0, 10));
  }
  return jours.size;
}

/**
 * La carte reprend-elle mot pour mot une définition du cours (onglet Déf) ? Toute la
 * définition, ou un passage exact de celle-ci (demandé le 2026-11-30 : un petit signe pour
 * savoir quand c'est « une vraie définition du cours, mot pour mot »). Une reformulation, même
 * fidèle, ne compte pas.
 */
export function estDefinitionDuCours(c: Pick<Chapitre, "definitions">, carte: Pick<Flashcard, "verso">) {
  const net = (t: string) =>
    t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[=_[\]{}*]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const v = net(carte.verso);
  if (v.length < 12) return false;
  return (c.definitions ?? []).some((d) => {
    const t = net(d.texte);
    return t === v || (t.length > 20 && t.includes(v));
  });
}
