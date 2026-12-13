/**
 * Saisie de formules au clavier du téléphone (S'exercer : problèmes, calculs, interro).
 *
 * Raccourcis remplacés pendant la frappe : « del » → Δ, « sig » → Σ, « -> » → →,
 * « => » → ⇒, « * » → ·, « ^2 » → ², « ^-1 » → ⁻¹, « sqrt » → √, « ~= » → ≈…
 * Les fractions s'écrivent avec « / » : « m·Δv/Δt », « (x3 - x1)/(t3 - t1) ». L'aperçu
 * les dessine superposées (voir `versNotation`).
 */

const LETTRE = "A-Za-zÀ-ÿ";

/** Indices tapés après « _ » : « M_i-1 » → Mᵢ₋₁, « v_2 » → v₂ (chiffres, i, x, y, n, m, + et −). */
const BAS: Record<string, string> = Object.fromEntries(
  [..."0123456789ixynm+-−"].map((c, i) => [c, "₀₁₂₃₄₅₆₇₈₉ᵢₓᵧₙₘ₊₋₋"[i]]),
);
const enIndice = (_: string, s: string) => [...s].map((c) => BAS[c] ?? c).join("");
const INDICE_TAPE = "[0-9ixynm+\\-−]+";

/**
 * « Mi-1 », « ti+1 », « xi » devant un chiffre ou une lettre : l'écriture la plus courante
 * en physique pour Mᵢ₋₁, tᵢ₊₁ (chronophotographie, méthode d'Euler).
 */
const indicesImplicites = (t: string) =>
  t.replace(/(?<![A-Za-zÀ-ÿ])([A-Za-z])i([+\-−])1(?![0-9])/g, (_, l, s) => `${l}ᵢ${s === "+" ? "₊" : "₋"}₁`);

/** [motif, remplacement] appliqués à chaque frappe, dans cet ordre. */
const RACCOURCIS: [RegExp, string | ((...a: string[]) => string)][] = [
  // L'indice se convertit dès la frappe suivante qui n'en fait plus partie (« M_i-1M »).
  [new RegExp(`_(${INDICE_TAPE})(?=[^0-9ixynm+\\-−])`, "g"), enIndice],
  // « delta » et « sigma » en entier, ou « del » / « sig » suivis d'un caractère qui ne
  // continue pas un mot français (« delv » → Δv, mais « au-delà », « délai », « signe »
  // restent intacts). Le remplacement attend donc la frappe suivante.
  [new RegExp(`(^|[^${LETTRE}])delta(?![${LETTRE}])`, "gi"), "$1Δ"],
  [new RegExp(`(^|[^${LETTRE}])sigma(?![${LETTRE}])`, "gi"), "$1Σ"],
  [new RegExp(`(^|[^${LETTRE}-])del(?=[^aàâeéèêiîoôuûyl-])`, "gi"), "$1Δ"],
  [new RegExp(`(^|[^${LETTRE}-])sig(?=[^nm])`, "gi"), "$1Σ"],
  [/<=>/g, "⟺"],
  [/=>/g, "⇒"],
  // Chimie (tour 6, P6) : « <-> » donne la double flèche des demi-équations.
  [/<->/g, "⇄"],
  [/->/g, "→"],
  [/~=/g, "≈"],
  [/!=/g, "≠"],
  // « <= » attend la frappe suivante : « <=> » doit pouvoir donner ⟺ (tour 4, R2).
  [/<=(?=[^>])/g, "≤"],
  [/>=/g, "≥"],
  [/sqrt/gi, "√"],
  // Prime : l'apostrophe typographique de l'iPhone (’) ou « prime » tapé après une lettre.
  [/’/g, "'"],
  [new RegExp(`([${LETTRE}₀-₉])prime(?![${LETTRE}])`, "g"), "$1'"],
  // Charges d'un ion : « H^+ » → H⁺, « MnO_4^- » → MnO₄⁻, « Cu^2+ » → Cu²⁺ (« ^- » attend
  // la frappe suivante : « ^-1 » doit pouvoir donner ⁻¹).
  [/\^\+/g, "⁺"],
  [/\^[-−](?=[^0-9])/g, "⁻"],
  [/([A-Z][a-z]?[₀-₉]*)([²³])\+(?=[\s(=→⇄])/g, "$1$2⁺"],
  [/([A-Z][a-z]?[₀-₉]*)([²³])[-−](?=[\s(=→⇄])/g, "$1$2⁻"],
  // Électron : « 5 e- » → 5 e⁻ (à la frappe suivante).
  [/(^|[\s+])(\d*\s?)e[-−](?=[\s=→⇄)])/g, "$1$2e⁻"],
  [/\^-1/g, "⁻¹"],
  [/\^-2/g, "⁻²"],
  [/\^2/g, "²"],
  [/\^3/g, "³"],
  [/\*/g, "·"],
  [new RegExp(`(^|[^${LETTRE}])pi(?=[^${LETTRE}])`, "g"), "$1π"],
  [new RegExp(`(^|[^${LETTRE}])rho(?=[^${LETTRE}])`, "g"), "$1ρ"],
];

/** Applique les raccourcis à un texte tapé. */
export function raccourcis(texte: string): string {
  let t = indicesImplicites(texte);
  for (const [motif, rempl] of RACCOURCIS) t = t.replace(motif, rempl as string);
  return t;
}

/** Aide affichée sous un champ : ce qu'on tape, ce qu'on obtient. */
export const AIDE_RACCOURCIS: [string, string][] = [
  ["del", "Δ"],
  ["sig", "Σ"],
  ["^2", "²"],
  ["^-1", "⁻¹"],
  ["*", "·"],
  ["->", "→"],
  ["<->", "⇄"],
  ["e-", "e⁻"],
  ["^+", "⁺"],
  ["a/b", "fraction"],
  ["Mprime", "M′"],
  ["M_i-1", "Mᵢ₋₁"],
];

const UNITES = new Set(["m", "km", "cm", "mm", "s", "h", "min", "kg", "g", "N", "L", "mL", "J", "W"]);

/** Groupe entre parenthèses qui finit juste avant `fin` (exclu), ou null. */
function groupeAvant(t: string, fin: number): number | null {
  if (t[fin - 1] !== ")") return null;
  let prof = 0;
  for (let i = fin - 1; i >= 0; i--) {
    if (t[i] === ")") prof++;
    else if (t[i] === "(" && --prof === 0) return i;
  }
  return null;
}
function groupeApres(t: string, debut: number): number | null {
  if (t[debut] !== "(") return null;
  let prof = 0;
  for (let i = debut; i < t.length; i++) {
    if (t[i] === "(") prof++;
    else if (t[i] === ")" && --prof === 0) return i + 1;
  }
  return null;
}

/** Le caractère en `k` coupe-t-il un terme ? Une virgule entre deux chiffres est décimale (9,81). */
function separe(t: string, k: number, motif: RegExp) {
  if (t[k] === "," && /\d/.test(t[k - 1] ?? "") && /\d/.test(t[k + 1] ?? "")) return false;
  return motif.test(t[k]);
}

/**
 * Texte tapé → notation des contenus de Luno (fractions `{{a // b}}`), pour l'aperçu.
 * Le numérateur est le groupe entre parenthèses ou le terme collé avant « / » (produit
 * compris : « m·Δv/Δt ») ; le dénominateur, le groupe ou le terme collé après. Les
 * unités (« m/s », « km/h ») restent en ligne.
 */
export function versNotation(texte: string): string {
  // Un indice encore en cours de frappe (« M_i+1 » en fin de texte) est converti aussi.
  let t = indicesImplicites(texte).replace(new RegExp(`_(${INDICE_TAPE})(?=[^0-9ixynm+\\-−]|$)`, "g"), enIndice);
  let i = t.indexOf("/");
  let garde = 0;
  while (i >= 0 && garde++ < 50) {
    let debutNum: number;
    let num: string;
    const g = groupeAvant(t, i);
    if (g !== null) {
      debutNum = g;
      num = t.slice(g + 1, i - 1);
    } else {
      debutNum = i;
      while (debutNum > 0 && !separe(t, debutNum - 1, /[\s=+−\-,;:(⇒→≈<>\[\]]/) && t.slice(debutNum - 2, debutNum) !== "__") debutNum--;
      num = t.slice(debutNum, i);
    }
    let finDen: number;
    let den: string;
    const h = groupeApres(t, i + 1);
    if (h !== null) {
      finDen = h;
      den = t.slice(i + 2, h - 1);
    } else {
      finDen = i + 1;
      while (finDen < t.length && !separe(t, finDen, /[\s=+−\-,;:)·×⇒→≈<>/\[\]]/) && t.slice(finDen, finDen + 2) !== "__") finDen++;
      den = t.slice(i + 1, finDen);
    }
    const unite = UNITES.has(num.trim()) && UNITES.has(den.trim());
    if (!num.trim() || !den.trim() || unite || num.includes("{{") || den.includes("{{")) {
      i = t.indexOf("/", i + 1);
      continue;
    }
    const frac = `{{${num.trim()} // ${den.trim()}}}`;
    t = t.slice(0, debutNum) + frac + t.slice(finDen);
    i = t.indexOf("/", debutNum + frac.length);
  }
  return t;
}

/**
 * Matière où l'on écrit des formules (Δ, fractions, vecteurs) : maths, physique-chimie,
 * SVT, SES, NSI, sciences de l'ingénieur… Ailleurs (histoire, français, langues), la
 * saisie reste du texte simple : « del » doit rester « au-delà », « 1914/1918 » une date.
 */
export function estScientifique(nomMatiere?: string) {
  const n = (nomMatiere ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
  return /math|physique|chimie|\bpc\b|svt|science|scientifique|\bses\b|economi|\bnsi\b|informatique|\bsi\b|ingenieur|biolog|geolog|technolog/.test(n);
}

/** Le texte parle de chimie (couple, électrons, ions, quantités de matière). */
export function parleDeChimie(t: string) {
  return /⇄|e⁻|demi-équation|oxyd|réduct|avancement|réactif|\bmol\b|mol·|[A-Z][a-z]?[²³]?[⁺⁻]/.test(t);
}

/**
 * Aperçu de chimie : un chiffre collé après un symbole d'élément devient un indice
 * (« MnO4 » → MnO₄, « H2O » → H₂O), jamais un coefficient en tête (« 2H2O » → 2H₂O)
 * ni un exposant déjà écrit (tour 7, P10).
 */
export function indicesChimiques(t: string) {
  const bas = "₀₁₂₃₄₅₆₇₈₉";
  return t.replace(/([A-Z][a-z]?|\))(\d+)(?![\d,.]|\s*[×x*]\s*10|[+\-−](?=[\s),]|$))/g, (_, el: string, n: string) => el + [...n].map((c) => bas[Number(c)]).join(""));
}
