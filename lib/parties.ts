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
