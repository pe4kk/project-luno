import { texteBrut } from "@/components/Formule";

/**
 * Données d'un énoncé, pour les touches de la calculette du brouillon (demandé le 2026-12-13) :
 * « C = 2,00 × 10⁻² mol·L⁻¹ » donne une touche « C » qui écrit 2,00×10^-2. La valeur est
 * recopiée telle quelle, sans conversion : 10,5 mL reste 10,5 (convertir, c'est le travail de
 * l'élève, et souvent ce qui est noté).
 */
export type Donnee = { nom: string; valeur: string; unite: string };

const EXPOSANTS: Record<string, string> = { "⁻": "-", "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };

// Nom : une lettre (latine ou grecque), éventuellement une 2e minuscule collée seulement après
// Δ (Δt), un indice (₀, ᵢ, chiffres, « f », « max »…), une précision entre parenthèses (n₀(A)).
const NOM = String.raw`((?:[A-Z][₀-₉]*[A-Z][₀-₉]*(?![a-z])|Δ[A-Za-z]|[A-Za-zρλθαβμσωτ])(?:[₀-₉ᵢₘₐₓ]+|_?(?:max|min|eq|éq|tot|\d+|[a-z](?![a-zà-ÿ])))?(?:\([A-Za-z0-9₀-₉⁺⁻²³ ]{1,10}\))?)`;
// Nombre : 2,00 · −3,5 · 2,00 × 10⁻² · 1,5×10^-3 · 10⁻³
const NOMBRE = String.raw`([−-]?\d+(?:[,.]\d+)?(?:\s*[×x·]\s*10\s*(?:\^\s*\(?\s*[−-]?\d+\s*\)?|[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?|10\s*(?:\^\s*\(?\s*[−-]?\d+\s*\)?|[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))`;
// Unité : un mot court collé (mL, mol·L⁻¹, g/mol, m·s⁻², °C, %), jamais un mot de la phrase.
const UNITE = String.raw`(?:\s?((?:°C|%|[A-Za-zΩμ°]{1,4}(?:[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?(?:[·./][A-Za-zΩμ°]{1,4}(?:[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?){0,3}))(?![\p{L}\d]))?`;
const MOTIF = new RegExp(String.raw`(?<![\p{L}\d_₀-₉'’])${NOM}\s*=\s*${NOMBRE}${UNITE}`, "gu");

const PAS_UNITE = new Set(["et", "de", "à", "a", "le", "la", "les", "un", "une", "on", "en", "du", "des", "sur", "pour", "par", "soit", "puis", "donc", "ou", "si", "il", "est", "au", "avec", "dans", "lors", "the"]);

/** « 2,00 × 10⁻² » → « 2,00×10^-2 », lisible par la calculette. */
function pourCalculette(n: string) {
  return n
    .replace(/\s/g, "")
    .replace(/^-/, "−")
    .replace(/[x·]10/, "×10")
    .replace(/10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/, (_, e: string) => `10^${[...e].map((c) => EXPOSANTS[c]).join("")}`)
    .replace(/10\^\(?([−-]?\d+)\)?$/, (_, e: string) => `10^${e.replace("−", "-")}`);
}

// Valeur sans nom (« de masse 1,5 t », « à 90 km/h ») : gardée seulement avec une vraie unité.
const UNITES = new Set(["t", "kg", "g", "mg", "km/h", "m/s", "m·s⁻¹", "m·s⁻²", "s", "ms", "min", "h", "N", "kN", "m", "cm", "mm", "km", "L", "mL", "mol", "mmol", "µmol", "mol·L⁻¹", "mol/L", "mmol·L⁻¹", "g·mol⁻¹", "g/mol", "g/L", "g·L⁻¹", "°", "°C", "J", "kJ", "W", "kW", "Pa", "hPa", "V", "A", "Ω", "N/kg", "K"]);
const SANS_NOM = new RegExp(String.raw`(?<![\p{L}\d_₀-₉,.^⁻×]|[=×]\s*)${NOMBRE}${UNITE}`, "gu");

export function donneesDe(...textes: (string | undefined | null)[]): Donnee[] {
  const vues = new Map<string, Donnee>();
  for (const t of textes) {
    if (!t) continue;
    const brut = texteBrut(t).replace(/\u00a0|\u202f/g, " ");
    for (const m of brut.matchAll(MOTIF)) {
      const nom = m[1];
      if (vues.has(nom)) continue;
      // « f(x) = 5x² − 3 » : une fonction, pas une donnée.
      if (/\([a-z]\)$/.test(nom)) continue;
      // « à t = 0 s », « x = 0 » : un zéro n'aide pas à calculer.
      if (/^[−-]?0+(?:[,.]0+)?$/.test(m[2])) continue;
      const unite = m[3] && !PAS_UNITE.has(m[3].toLowerCase()) ? m[3] : "";
      vues.set(nom, { nom, valeur: pourCalculette(m[2]), unite });
      if (vues.size >= 12) break;
    }
  }
  for (const t of textes) {
    if (!t) continue;
    const brut = texteBrut(t).replace(/\u00a0|\u202f/g, " ");
    for (const m of brut.matchAll(SANS_NOM)) {
      const unite = m[2] ?? "";
      if (!UNITES.has(unite)) continue;
      const valeur = pourCalculette(m[1]);
      if ([...vues.values()].some((d) => d.valeur === valeur && d.unite === unite)) continue;
      const cle = `${valeur} ${unite}`;
      if (!vues.has(cle)) vues.set(cle, { nom: "", valeur, unite });
      if (vues.size >= 12) break;
    }
  }
  return [...vues.values()];
}
