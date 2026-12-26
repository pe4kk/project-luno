import { ecrireAvecCs, evaluer, lireNombre } from "./calcul";
import type { TableauAvancement } from "./types";

/**
 * Correction d'un tableau d'avancement rempli case par case : quantités initiales et finales
 * (nombres), ligne « en cours » (expressions en x : « 3,0 − x », « 5,0-2x », « 2x »),
 * avancement maximal et réactif limitant.
 */

export type Grille = Record<string, string>;
export const cleInitial = (k: number) => `i-${k}`;
export const cleEnCours = (k: number) => `c-${k}`;
export const cleFinal = (k: number) => `f-${k}`;

/** Les espèces suivies (sans celles en excès ou solvant) : les clés des cases (i-0, c-1…)
 *  se comptent parmi elles, pour que les copies déjà gardées restent à leur place. */
export const suivies = (t: TableauAvancement) => t.especes.filter((e) => !e.mention);

/** Équation de la première ligne du tableau. */
export function equationDe(t: TableauAvancement) {
  if (t.equation) return t.equation;
  const cote = (r: boolean) => t.especes.filter((e) => e.reactif === r).map((e) => `${e.coef > 1 ? `${e.coef} ` : ""}${e.nom}`).join(" + ");
  return `${cote(true)} → ${cote(false)}`;
}

/** x_max : la plus petite des hypothèses « nᵢ − a·x_max = 0 » sur les réactifs. */
export function xmaxDe(t: TableauAvancement) {
  return Math.min(...suivies(t).filter((e) => e.reactif).map((e) => e.n0 / e.coef));
}

/** Les réactifs limitants (deux s'ils sont en proportions stœchiométriques). */
export function limitants(t: TableauAvancement) {
  const x = xmaxDe(t);
  return suivies(t).filter((e) => e.reactif && Math.abs(e.n0 / e.coef - x) <= 1e-9 * Math.max(1, x)).map((e) => e.nom);
}

const quantiteEnCours = (e: TableauAvancement["especes"][number], x: number) => (e.reactif ? e.n0 - e.coef * x : e.n0 + e.coef * x);

/** Écriture française d'une quantité, avec les chiffres significatifs des données
 *  (« 1,00 × 10⁻⁴ », pas « 1 × 10⁻⁴ ») et la puissance de 10 sous 0,01. */
export function ecrire(n: number, cs = 2) {
  if (Math.abs(n) < 1e-15) return "0";
  // ecrireAvecCs arrondit juste (retenue comprise) et passe en puissance de 10 sous 0,1 :
  // une seule écriture dans la grille (« 10,0 × 10⁻³ » et « 0,010 » à côté de
  // « 4,2 × 10⁻³ » déroutaient, tour 7, P3).
  return ecrireAvecCs(n, cs);
}

/** Expression attendue de la ligne « en cours » : « 3,0 − 2x », « +2x » (comme le prof). */
export function expressionAttendue(e: TableauAvancement["especes"][number], cs = 2) {
  const ax = `${e.coef === 1 ? "" : e.coef}x`;
  if (e.reactif) return `${ecrire(e.n0, cs)} − ${ax}`;
  return e.n0 ? `${ecrire(e.n0, cs)} + ${ax}` : `+${ax}`;
}

/** Une saisie d'élève rendue calculable : virgules, signes, ×10⁻², « 2x ». */
function enExpression(saisie: string) {
  const sup = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  return saisie
    .trim()
    .replace(/(\d)\s*[.\s]\s*10(?=\s*(\^|[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]))/g, "$1×10")
    .replace(/\s+/g, "")
    .replace(/[−–]/g, "-")
    .replace(/,/g, ".")
    .replace(/[×·]/g, "*")
    .replace(/10⁻([⁰-⁹¹²³]+)/g, (_, e: string) => `10^(-${[...e].map((c) => sup.indexOf(c)).join("")})`)
    .replace(/^\*/, "")
    .replace(/(\d|\))x/gi, "$1*x")
    .replace(/X/g, "x")
    .replace(/x_?max|xf|x_f/gi, "x");
}

const proche = (a: number, b: number) => Math.abs(a - b) <= 0.011 * Math.max(Math.abs(b), 1e-12) + 1e-12;

/** Une expression en x juste pour l'espèce (testée en trois valeurs de x). */
function expressionJuste(saisie: string, e: TableauAvancement["especes"][number]) {
  if (!/x/i.test(saisie)) return false;
  const expr = enExpression(saisie);
  try {
    return [0.0013, 0.37, 1.9].every((x) => proche(evaluer(expr, { x }), quantiteEnCours(e, x)));
  } catch {
    return false;
  }
}

function nombreJuste(saisie: string, attendu: number, cs = 2) {
  const v = lireNombre(saisie) ?? (() => {
    try {
      return evaluer(enExpression(saisie), {});
    } catch {
      return null;
    }
  })();
  // Juste aussi si la valeur est l'arrondi affiché dans la correction (3,25 → « 3,3 » à
  // 2 c.s.) : recopier la correction ne doit jamais être compté faux (tour 6, P2).
  // Un 5 final s'arrondit dans les deux sens selon les profs (0,125 → 0,13 ou 0,12) : les deux comptent.
  return (
    v !== null &&
    (proche(v, attendu) ||
      ecrireAvecCs(v, cs) === ecrireAvecCs(attendu, cs) ||
      ecrireAvecCs(v, cs) === ecrireAvecCs(attendu * (1 - 1e-9), cs))
  );
}

export type Verdicts = Record<string, boolean>;

/** Chaque case : juste ou non. */
export function corriger(t: TableauAvancement, g: Grille): Verdicts {
  const x = t.xf ?? xmaxDe(t);
  const v: Verdicts = {};
  suivies(t).forEach((e, k) => {
    v[cleInitial(k)] = nombreJuste(g[cleInitial(k)] ?? "", e.n0, t.cs);
    v[cleEnCours(k)] = expressionJuste(g[cleEnCours(k)] ?? "", e);
    // L'état final s'écrit en valeur (« 0,5 ») ou en x_f (« 3,0 − x_f »), comme la correction.
    const f = g[cleFinal(k)] ?? "";
    // Une expression doit employer x_f ou x_max : recopier la ligne « en cours » (en x) ne suffit pas.
    v[cleFinal(k)] = /x/i.test(f) ? /x\s*_?\s*(max|f)/i.test(f) && expressionJuste(f, e) : nombreJuste(f, quantiteEnCours(e, x), t.cs);
  });
  if (t.sansBilan) return v;
  v.xmax = nombreJuste(g.xmax ?? "", xmaxDe(t), t.cs);
  const lim = limitants(t);
  v.lim = (g.lim ?? "") === (lim.length > 1 ? "deux" : lim[0]);
  return v;
}

/** Valeur attendue de chaque case, pour la correction. */
export function attendus(t: TableauAvancement): Record<string, string> {
  const x = t.xf ?? xmaxDe(t);
  const a: Record<string, string> = {};
  suivies(t).forEach((e, k) => {
    a[cleInitial(k)] = ecrire(e.n0, t.cs);
    a[cleEnCours(k)] = expressionAttendue(e, t.cs);
    a[cleFinal(k)] = ecrire(quantiteEnCours(e, x), t.cs);
  });
  a.xmax = ecrire(xmaxDe(t), t.cs);
  const lim = limitants(t);
  a.lim = lim.length > 1 ? "les deux (mélange stœchiométrique)" : lim[0];
  return a;
}

/** Réactions simples pour un exercice « réactif limitant et bilan » tiré au hasard. */
const REACTIONS: { equation: string; especes: { nom: string; coef: number; reactif: boolean }[] }[] = [
  { equation: "Fe(s) + 2 H⁺(aq) → Fe²⁺(aq) + H₂(g)", especes: [{ nom: "Fe", coef: 1, reactif: true }, { nom: "H⁺", coef: 2, reactif: true }, { nom: "Fe²⁺", coef: 1, reactif: false }, { nom: "H₂", coef: 1, reactif: false }] },
  { equation: "2 H₂(g) + O₂(g) → 2 H₂O(l)", especes: [{ nom: "H₂", coef: 2, reactif: true }, { nom: "O₂", coef: 1, reactif: true }, { nom: "H₂O", coef: 2, reactif: false }] },
  { equation: "2 Al(s) + 6 H⁺(aq) → 2 Al³⁺(aq) + 3 H₂(g)", especes: [{ nom: "Al", coef: 2, reactif: true }, { nom: "H⁺", coef: 6, reactif: true }, { nom: "Al³⁺", coef: 2, reactif: false }, { nom: "H₂", coef: 3, reactif: false }] },
  { equation: "CH₄(g) + 2 O₂(g) → CO₂(g) + 2 H₂O(g)", especes: [{ nom: "CH₄", coef: 1, reactif: true }, { nom: "O₂", coef: 2, reactif: true }, { nom: "CO₂", coef: 1, reactif: false }, { nom: "H₂O", coef: 2, reactif: false }] },
  { equation: "C₃H₈(g) + 5 O₂(g) → 3 CO₂(g) + 4 H₂O(g)", especes: [{ nom: "C₃H₈", coef: 1, reactif: true }, { nom: "O₂", coef: 5, reactif: true }, { nom: "CO₂", coef: 3, reactif: false }, { nom: "H₂O", coef: 4, reactif: false }] },
];

/**
 * Un exercice « réactif limitant et bilan de matière » neuf à chaque interro : réaction
 * différente de celle du tableau déjà posé, quantités tirées (tour 7, P5).
 */
export function exerciceLimitant(exclus: string[] = [], hasard = Math.random): { question: string; corrige: string } {
  const pris = new Set(exclus);
  const possibles = REACTIONS.filter((r) => !r.especes.filter((e) => e.reactif).every((e) => pris.has(e.nom)));
  const r = possibles[Math.floor(hasard() * possibles.length)] ?? REACTIONS[0];
  const [a, b] = r.especes.filter((e) => e.reactif);
  const t = (x: number) => Number(x.toPrecision(2));
  let na = 0;
  let nb = 0;
  // Pas de mélange stœchiométrique par hasard : un réactif limitant net.
  // Et un x_max qui tombe juste à 2 c.s. (2,5 / 2 = 1,25 laissait « 2,5 − 2 × 1,3 »).
  const juste = (n: number, k: number) => Math.abs(t(n / k) * k - n) < 1e-9;
  for (let k = 0; k < 200; k++) {
    na = t(0.5 + hasard() * 2.5);
    nb = t(0.5 + hasard() * 2.5);
    const limite = na / a.coef <= nb / b.coef ? juste(na, a.coef) : juste(nb, b.coef);
    if (limite && Math.abs(na / a.coef - nb / b.coef) > 0.05 * Math.max(na / a.coef, nb / b.coef)) break;
  }
  const f = (x: number) => ecrireAvecCs(x, 2);
  const xa = na / a.coef;
  const xb = nb / b.coef;
  const xmax = Math.min(xa, xb);
  const lim = xa <= xb ? a : b;
  const c = (k: number) => (k === 1 ? "" : `${k}`);
  // La phrase du prof (DM corrigé, 2026-12-13) : « Si … est le réactif limitant, alors d'après
  // le tableau d'avancement, à l'état final : n_f(…) = 0 = nᵢ(…) − a x_max ».
  const hyp = (e: typeof a, n: number, x: number) =>
    `Si ${e.nom} est le réactif limitant, alors d'après le tableau d'avancement, à l'état final : n_f(${e.nom}) = 0 = ${f(n)} − ${c(e.coef)}x_max, donc x_max = ${e.coef === 1 ? "" : `${f(n)} / ${e.coef} = `}${f(x)} mol.`;
  const bilan = r.especes
    .map((e) => {
      const n0 = e === a ? na : e === b ? nb : 0;
      // Avec x_max arrondi, comme l'élève le recopie (« 2 × 0,42 = 0,84 », pas 0,83).
      const xr = lireNombre(f(xmax)) ?? xmax;
      const nf = e === lim ? 0 : e.reactif ? n0 - e.coef * xr : e.coef * xr;
      const fois = e.coef === 1 ? f(xmax) : `${e.coef} × ${f(xmax)}`;
      const resultat = Math.abs(nf) < 1e-9 ? "0" : f(nf);
      if (!e.reactif) return e.coef === 1 ? `n_f(${e.nom}) = x_max = ${resultat} mol` : `n_f(${e.nom}) = ${fois} = ${resultat} mol`;
      return `n_f(${e.nom}) = ${f(n0)} − ${fois} = ${resultat} mol`;
    })
    .join(" ; ");
  return {
    question: `${r.equation}, avec nᵢ(${a.nom}) = ${f(na)} mol et nᵢ(${b.nom}) = ${f(nb)} mol. Trouve le réactif limitant et fais le bilan de matière (transformation totale).`,
    corrige: `${hyp(a, na, xa)} ${hyp(b, nb, xb)} Donc x_max = ${f(xmax)} mol : ${lim.nom} est le réactif limitant. Bilan : ${bilan}.`,
  };
}
