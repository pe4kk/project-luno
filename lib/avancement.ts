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

/** x_max : la plus petite des hypothèses « n₀ − a·x = 0 » sur les réactifs. */
export function xmaxDe(t: TableauAvancement) {
  return Math.min(...t.especes.filter((e) => e.reactif).map((e) => e.n0 / e.coef));
}

/** Les réactifs limitants (deux s'ils sont en proportions stœchiométriques). */
export function limitants(t: TableauAvancement) {
  const x = xmaxDe(t);
  return t.especes.filter((e) => e.reactif && Math.abs(e.n0 / e.coef - x) <= 1e-9 * Math.max(1, x)).map((e) => e.nom);
}

const quantiteEnCours = (e: TableauAvancement["especes"][number], x: number) => (e.reactif ? e.n0 - e.coef * x : e.n0 + e.coef * x);

/** Écriture française d'une quantité, avec les chiffres significatifs des données
 *  (« 1,00 × 10⁻⁴ », pas « 1 × 10⁻⁴ ») et la puissance de 10 sous 0,01. */
export function ecrire(n: number, cs = 2) {
  if (Math.abs(n) < 1e-15) return "0";
  const exp = Math.floor(Math.log10(Math.abs(n)));
  const texte = ecrireAvecCs(n, cs);
  if (exp >= -2 || texte.includes("×")) return texte;
  // ecrireAvecCs n'emploie la puissance de 10 que sous 10⁻³ : ici dès 10⁻³.
  const m = n / 10 ** exp;
  const sup = String(exp).replace("-", "⁻").replace(/\d/g, (c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)]);
  return `${m.toFixed(cs - 1).replace(".", ",")} × 10${sup}`;
}

/** Expression attendue de la ligne « en cours » : « 3,0 − 2x », « 2x ». */
export function expressionAttendue(e: TableauAvancement["especes"][number], cs = 2) {
  const ax = `${e.coef === 1 ? "" : e.coef}x`;
  if (e.reactif) return `${ecrire(e.n0, cs)} − ${ax}`;
  return e.n0 ? `${ecrire(e.n0, cs)} + ${ax}` : ax;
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
  return v !== null && (proche(v, attendu) || ecrireAvecCs(v, cs) === ecrireAvecCs(attendu, cs));
}

export type Verdicts = Record<string, boolean>;

/** Chaque case : juste ou non. */
export function corriger(t: TableauAvancement, g: Grille): Verdicts {
  const x = t.xf ?? xmaxDe(t);
  const v: Verdicts = {};
  t.especes.forEach((e, k) => {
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
  t.especes.forEach((e, k) => {
    a[cleInitial(k)] = ecrire(e.n0, t.cs);
    a[cleEnCours(k)] = expressionAttendue(e, t.cs);
    a[cleFinal(k)] = ecrire(quantiteEnCours(e, x), t.cs);
  });
  a.xmax = ecrire(xmaxDe(t), t.cs);
  const lim = limitants(t);
  a.lim = lim.length > 1 ? "les deux (mélange stœchiométrique)" : lim[0];
  return a;
}
