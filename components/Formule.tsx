import { Fragment, type ReactNode } from "react";

/**
 * Affiche un texte de contenu en dessinant les notations de physique et de maths.
 *
 * - Vecteurs : « v⃗ » s'écrit avec la flèche combinante U+20D7 après les caractères
 *   concernés (MM'⃗, MᵢMᵢ₊₁⃗, OM₃⃗, 0⃗). Les polices du site n'ont pas ce caractère : une
 *   vraie flèche (trait et pointe ouverte, en SVG) est tracée au-dessus. Le Δ, Σ ou signe
 *   moins qui précède et les indices qui suivent restent sur la même ligne.
 * - Fractions : « {{numérateur // dénominateur}} » s'affiche en fraction superposée, avec
 *   une barre fine. Numérateur et dénominateur peuvent contenir des vecteurs.
 * - Indices en lettres : « v_f » s'affiche avec f en indice (les indices ᵢ, ₀… s'écrivent
 *   directement).
 *
 * Pour un texte brut (recherche, aria-label, comparaison), utiliser `texteBrut()`.
 */
const FLECHE = String.fromCharCode(0x20d7);
// Un indice peut contenir « . » ou « , » suivis d'une lettre : C_m,mère (sans espace).
// Un indice en chiffres s'arrête aux chiffres : « M_2M_4 » = M₂M₄ (et non M avec « 2M »).
const MORCEAU_INDICE = "(?:\\d+(?![a-zà-ÿ])|\\d+[a-zà-ÿ][A-Za-z0-9À-ÿ→/]*|[A-Za-zÀ-ÿ→/][A-Za-z0-9À-ÿ→/]*)(?:[.,][A-Za-z0-9À-ÿ→/]+)*";
const VECTEUR = new RegExp(
  `([ΔΣ−]?)([A-Za-z0-9'’ᵢₓᵧₙₘ₀-₉₊₋ΠΣ]+)${FLECHE}([ᵢₓᵧₙₘ₀-₉₊₋]*)(?:_(${MORCEAU_INDICE}))?`,
  "g",
);
const FRACTION = /\{\{(.+?) \/\/ (.+?)\}\}/g;

function Fleche() {
  return (
    <svg className="vec-fleche" aria-hidden="true" focusable="false">
      <line x1="0.06em" x2="100%" y1="0.17em" y2="0.17em" />
      <svg x="100%" width="1em" height="1em" viewBox="0 0 100 100" overflow="visible">
        <polyline points="-21,3 0,17 -21,31" />
      </svg>
    </svg>
  );
}

const INDICE = new RegExp(`([A-Za-zΑ-ωΔ])_(${MORCEAU_INDICE})`, "g");

/** « v_f » : indice écrit en petit, sous la ligne. */
function indices(texte: string, cle: string): ReactNode {
  if (!texte.includes("_")) return texte;
  const morceaux: ReactNode[] = [];
  let fin = 0;
  for (const m of texte.matchAll(INDICE)) {
    morceaux.push(texte.slice(fin, m.index), m[1]);
    morceaux.push(<sub key={`${cle}i${m.index}`} className="indice">{m[2]}</sub>);
    fin = m.index! + m[0].length;
  }
  morceaux.push(texte.slice(fin));
  return morceaux.map((x, i) => <Fragment key={`${cle}j${i}`}>{x}</Fragment>);
}

function vecteurs(texte: string, cle: string): ReactNode {
  if (!texte.includes(FLECHE)) return indices(texte, cle);
  const morceaux: ReactNode[] = [];
  let fin = 0;
  for (const m of texte.matchAll(VECTEUR)) {
    morceaux.push(indices(texte.slice(fin, m.index), `${cle}p${m.index}`));
    morceaux.push(
      <span key={`${cle}v${m.index}`} className="whitespace-nowrap">
        {m[1]}
        <span className="vec">
          {m[2]}
          <Fleche />
        </span>
        {m[3]}
        {m[4] && <sub className="indice">{m[4]}</sub>}
      </span>,
    );
    fin = m.index! + m[0].length;
  }
  morceaux.push(indices(texte.slice(fin).replaceAll(FLECHE, ""), `${cle}q`));
  return morceaux.map((x, i) => <Fragment key={`${cle}${i}`}>{x}</Fragment>);
}

function formuleSimple(texte: string): ReactNode {
  if (!texte.includes("{{")) return vecteurs(texte, "");
  const morceaux: ReactNode[] = [];
  let fin = 0;
  for (const m of texte.matchAll(FRACTION)) {
    morceaux.push(vecteurs(texte.slice(fin, m.index), `a${m.index}`));
    morceaux.push(
      <span key={`f${m.index}`} className="frac" role="math" aria-label={texteBrut(m[0])}>
        <span className="frac-haut">{vecteurs(m[1], `n${m.index}`)}</span>
        <span className="frac-bas">{vecteurs(m[2], `d${m.index}`)}</span>
      </span>,
    );
    fin = m.index! + m[0].length;
  }
  morceaux.push(vecteurs(texte.slice(fin), "z"));
  return morceaux.map((x, i) => <Fragment key={i}>{x}</Fragment>);
}

/**
 * Mise en forme d'une copie : [[encadré]], __souligné__, ==surligné==. Le soulignement
 * demande exactement deux « _ », pour ne pas confondre avec les trous « ___ ».
 * {+exemple+} : un exemple « bonus » d'un corrigé, qui ne vient pas du cours du prof
 * (souligné en pointillés cuivrés ; évaluation exigeante, tour 3, demandé le 2026-11-29).
 */
export const MISE_EN_FORME = /\[\[([\s\S]+?)\]\]|(?<!_)__(?!_)([\s\S]+?)(?<!_)__(?!_)|==([\s\S]+?)==|\{\+([\s\S]+?)\+\}/g;

/** Le texte contient-il un exemple bonus ? (pour afficher la légende) */
export const aDesBonus = (texte: string) => /\{\+[\s\S]+?\+\}/.test(texte);

/**
 * Typographie française : espace insécable avant ? ! ; : » et après « (sinon le « ? » d'une
 * question partait seul à la ligne, tour 4, R4). Pour un texte affiché sans `formule()`.
 */
export const insecables = (texte: string) => texte.replace(/ ([?!;:»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");

export function formule(texte: string): ReactNode {
  texte = insecables(texte);
  if (!/\[\[|__|==|\{\+/.test(texte)) return formuleSimple(texte);
  const morceaux: ReactNode[] = [];
  let fin = 0;
  for (const m of texte.matchAll(MISE_EN_FORME)) {
    if (m.index! > fin) morceaux.push(<Fragment key={`t${fin}`}>{formuleSimple(texte.slice(fin, m.index))}</Fragment>);
    const [, cadre, souligne, surligne, bonus] = m;
    morceaux.push(
      bonus !== undefined ? (
        <span key={`m${m.index}`} className="bonus" title="Exemple bonus : il ne vient pas de ton cours">
          {formuleSimple(bonus)}
        </span>
      ) : cadre !== undefined ? (
        <span key={`m${m.index}`} className="encadre">{formuleSimple(cadre)}</span>
      ) : souligne !== undefined ? (
        <span key={`m${m.index}`} className="souligne">{formuleSimple(souligne)}</span>
      ) : (
        <mark key={`m${m.index}`} className="surligne">{formuleSimple(surligne ?? "")}</mark>
      ),
    );
    fin = m.index! + m[0].length;
  }
  if (fin < texte.length) morceaux.push(<Fragment key={`t${fin}`}>{formuleSimple(texte.slice(fin))}</Fragment>);
  return morceaux;
}

/** Retire la mise en forme ([[ ]], __ __, == ==) et garde le texte. */
export const sansMiseEnForme = (texte: string) => texte.replace(MISE_EN_FORME, (_, a, b, c, d) => a ?? b ?? c ?? d ?? "");

/** Vrai si la réponse contient au moins un encadré. */
export const aEncadre = (texte: string) => /\[\[[\s\S]*?\S[\s\S]*?\]\]/.test(texte);

/** Le même texte sans balisage : « {{a − b // c}} » devient « (a − b) / c ». */
export function texteBrut(texte: string): string {
  const groupe = (s: string) => (/[ +−×·]/.test(s.trim()) ? `(${s.trim()})` : s.trim());
  return sansMiseEnForme(texte)
    .replace(FRACTION, (_, h: string, b: string) => `${groupe(h)} / ${groupe(b)}`)
    .replaceAll(FLECHE, "")
    // Indice en chiffres écrit en petit (« v_3 » → « v₃ »), sinon collé (« v_f » → « vf »).
    .replace(INDICE, (_, l: string, i: string) => l + (/^\d+$/.test(i) ? i.replace(/\d/g, (c) => "₀₁₂₃₄₅₆₇₈₉"[Number(c)]) : i));
}

/** Petite fraction a sur b pour les touches (au lieu du « ⁄ », coupé en deux à l'écran). */
export function IconeFraction() {
  return (
    <span className="inline-flex flex-col items-center text-[12.5px] font-semibold leading-[1.05]" aria-hidden>
      <span className="px-0.5">a</span>
      <span className="w-full border-t-[1.5px] border-current px-0.5 pt-px">b</span>
    </span>
  );
}
