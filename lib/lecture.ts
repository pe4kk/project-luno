import type { Chapitre, Flashcard } from "./types";
import { texteBrut } from "@/components/Formule";

/**
 * Lecture active (2026-12-12, maquette B choisie) : on relit la fiche passage par passage, et
 * chaque flashcard y est surlignée là où le cours en parle. L'élève touche un passage surligné
 * et dit si la carte est essentielle, normale ou secondaire, ou la retire.
 *
 * Une carte va à la phrase de la fiche qui partage le plus de mots rares avec elle ; dans cette
 * phrase, on surligne du premier au dernier mot commun. Deux cartes qui se chevauchent dans une
 * phrase partagent un même surlignage. Une carte sans phrase assez proche est listée sous le
 * passage le plus proche (« Cartes sans passage précis »).
 */

export type Morceau = { texte: string; cartes?: Flashcard[] };
export type PassageLu = { titre: string; points: Morceau[][]; seules: Flashcard[] };

const plat = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
const MOT = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;
// Mots trop courants pour dire de quoi parle une carte.
const VIDES = new Set(
  "dans pour avec sans sont elle elles leur leurs plus tous tout toute toutes cette ces dont mais apres avant entre vers chez etre avoir fait font nous vous ils comme aussi donc ainsi alors pendant depuis encore meme autre autres celui celle ceux quand selon sous"
    .split(" "),
);
const utile = (m: string) => m.length >= 4 && !VIDES.has(m);
const motsDe = (t: string) => (plat(t).match(MOT) ?? []).filter(utile);

type Phrase = { section: number; point: number; debut: number; fin: number; texte: string };

/** Les phrases d'un point, avec leur place dans le texte. */
function phrases(texte: string) {
  const res: { debut: number; fin: number }[] = [];
  const re = /[^.!?;]+(?:[.!?;]+(?=\s|$)|$)/g;
  for (const m of texte.matchAll(re)) {
    if (!m[0].trim()) continue;
    res.push({ debut: m.index!, fin: m.index! + m[0].length });
  }
  return res.length ? res : [{ debut: 0, fin: texte.length }];
}

export function passagesDeLecture(c: Chapitre): PassageLu[] {
  const sections = c.fiche?.sections ?? [];
  if (!sections.length) return [];
  const textes = sections.map((s) => s.points.map((p) => texteBrut(p.t)));
  const toutes: Phrase[] = [];
  textes.forEach((pts, si) =>
    pts.forEach((t, pi) => {
      for (const ph of phrases(t)) toutes.push({ section: si, point: pi, ...ph, texte: t.slice(ph.debut, ph.fin) });
    }),
  );
  // Un mot présent dans beaucoup de phrases compte peu.
  const freq = new Map<string, number>();
  const motsPhrases = toutes.map((p) => new Set(motsDe(p.texte)));
  for (const m of motsPhrases) for (const x of m) freq.set(x, (freq.get(x) ?? 0) + 1);

  // Surlignages par point : [début, fin, cartes].
  const zones = new Map<string, { debut: number; fin: number; cartes: Flashcard[] }[]>();
  const seules: Flashcard[][] = sections.map(() => []);

  for (const carte of c.flashcards) {
    const siens = new Set(motsDe(`${texteBrut(carte.recto)} ${texteBrut(carte.verso)}`));
    // Carte de vocabulaire (« Disette ») : la phrase qui contient le mot compte beaucoup.
    const terme = plat(texteBrut(carte.recto)).replace(/[^a-z0-9' -]/g, "").trim();
    const vocabulaire = !/\?/.test(carte.recto) && terme.split(" ").length <= 4 && terme.length >= 4;
    let best = -1;
    let bestScore = 0;
    motsPhrases.forEach((m, i) => {
      const avecTerme = vocabulaire && plat(toutes[i].texte).includes(terme);
      let s = avecTerme ? 1 : 0;
      let n = avecTerme ? 2 : 0;
      for (const x of m)
        if (siens.has(x)) {
          s += 1 / (freq.get(x) ?? 1);
          n++;
        }
      // Un seul mot commun ne suffit pas (« sein », « pendant »).
      if (n >= 2 && s > bestScore) {
        bestScore = s;
        best = i;
      }
    });
    if (best < 0 || bestScore < 0.6) {
      // Pas de phrase assez proche : sous la section qui en parle le plus, sinon la première.
      const parSection = sections.map((_, si) =>
        toutes.reduce((n, p, i) => (p.section === si ? n + [...motsPhrases[i]].filter((x) => siens.has(x)).length : n), 0),
      );
      const si = parSection.indexOf(Math.max(...parSection));
      seules[Math.max(0, si)].push(carte);
      continue;
    }
    const ph = toutes[best];
    // Du premier au dernier mot commun, dans la phrase.
    let debut = -1;
    let fin = -1;
    for (const m of ph.texte.matchAll(MOT)) {
      const x = plat(m[0]);
      if (utile(x) && siens.has(x)) {
        if (debut < 0) debut = m.index!;
        fin = m.index! + m[0].length;
      }
    }
    // Un seul mot commun après une virgule, au début d'un groupe qui continue (« Ancien
    // Régime, monarchie constitutionnelle (1789-1792) ») : ce mot est à la période suivante,
    // on s'arrête avant la virgule (tour 7, P12).
    {
      const morceau = ph.texte.slice(debut, fin);
      const v = morceau.lastIndexOf(",");
      if (v > 0) {
        const queue = morceau.slice(v + 1);
        const communs = [...queue.matchAll(MOT)].filter((m) => utile(plat(m[0])) && siens.has(plat(m[0]))).length;
        const suite = ph.texte.slice(fin).match(/^[^,:;.!?]*/)![0];
        if (communs === 1 && suite.trim().length > 12) fin = debut + v;
      }
    }
    // Un bout de phrase très court avant ou après (« Le 14 », « du roi ») est pris avec.
    const avant = ph.texte.slice(0, debut);
    const coupure = Math.max(avant.lastIndexOf(":"), avant.lastIndexOf(","), avant.lastIndexOf(";"));
    const depart = coupure >= 0 ? coupure + 1 : 0;
    if (ph.texte.slice(depart, debut).trim().length <= 12) debut = depart + (ph.texte.slice(depart).length - ph.texte.slice(depart).trimStart().length);
    const apres = ph.texte.slice(fin).match(/^[^,:;.!?]*/)![0];
    if (apres.trim().length <= 12) fin += apres.replace(/\s+$/, "").length;
    // Une parenthèse ouverte dans le surlignage est refermée.
    const morceau = ph.texte.slice(debut, fin);
    if ((morceau.match(/\(/g)?.length ?? 0) > (morceau.match(/\)/g)?.length ?? 0)) {
      const f = ph.texte.indexOf(")", fin);
      if (f >= 0) fin = f + 1;
    }
    const cle = `${ph.section}/${ph.point}`;
    const liste = zones.get(cle) ?? [];
    liste.push({ debut: ph.debut + debut, fin: ph.debut + fin, cartes: [carte] });
    zones.set(cle, liste);
  }

  return sections.map((s, si) => ({
    titre: s.titre,
    seules: seules[si],
    points: textes[si].map((t, pi) => {
      // Les surlignages qui se chevauchent n'en font qu'un.
      const liste = (zones.get(`${si}/${pi}`) ?? []).sort((a, b) => a.debut - b.debut);
      const fusion: typeof liste = [];
      for (const z of liste) {
        const der = fusion[fusion.length - 1];
        if (der && z.debut < der.fin) {
          der.fin = Math.max(der.fin, z.fin);
          der.cartes.push(...z.cartes);
        } else fusion.push({ ...z, cartes: [...z.cartes] });
      }
      const morceaux: Morceau[] = [];
      let i = 0;
      for (const z of fusion) {
        if (z.debut > i) morceaux.push({ texte: t.slice(i, z.debut) });
        morceaux.push({ texte: t.slice(z.debut, z.fin), cartes: z.cartes });
        i = z.fin;
      }
      if (i < t.length) morceaux.push({ texte: t.slice(i) });
      return morceaux;
    }),
  }));
}

/** Une carte est jugée quand l'élève a choisi son importance ou l'a retirée. */
export const estJugee = (f: Flashcard) => f.importance !== undefined || !!f.suspendue;
