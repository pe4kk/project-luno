"use client";

import { attendus, cleEnCours, cleFinal, cleInitial, corriger, equationDe, suivies, type Grille } from "@/lib/avancement";
import type { TableauAvancement } from "@/lib/types";
import { formule } from "@/components/Formule";

/**
 * Tableau d'avancement à remplir case par case, au format du prof (DM corrigé, 2026-12-13) :
 * une ligne « Équation de la réaction », puis « État du système | Avancement | n(A)… »,
 * état initial (0), en cours (x), état final (x_max) ; « excès » ou « solvant » écrits dans
 * leur colonne. Puis x_max et le réactif limitant. Corrigé : chaque case passe au vert ou au
 * rouge, avec la valeur attendue sous les cases fausses (évaluation exigeante, tour 3).
 */
export function GrilleAvancement({
  tableau,
  valeur,
  changer,
  corrige = false,
}: {
  tableau: TableauAvancement;
  valeur: Grille;
  changer?: (g: Grille) => void;
  corrige?: boolean;
}) {
  const verdicts = corrige ? corriger(tableau, valeur) : null;
  const justes = attendus(tableau);
  const ecrire = (cle: string, v: string) => changer?.({ ...valeur, [cle]: v });
  const reactifs = suivies(tableau).filter((e) => e.reactif);

  // Une fonction, pas un composant : un composant défini ici serait recréé à chaque frappe
  // et le champ perdrait le focus.
  const caseDe = (cle: string, label: string, placeholder?: string) => {
    const ok = verdicts?.[cle];
    return (
      <div key={cle} className="w-[104px] shrink-0">
        <input
          value={valeur[cle] ?? ""}
          onChange={(e) => ecrire(cle, e.target.value)}
          readOnly={corrige || !changer}
          aria-label={label}
          placeholder={placeholder}
          inputMode="text"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className={`w-full rounded-lg border bg-bg/60 px-1.5 py-1.5 text-center text-[16px] tabular-nums outline-none transition-colors focus:border-accent ${
            verdicts ? (ok ? "border-ok/60 bg-ok/10" : "border-bad/60 bg-bad/10") : "border-line"
          }`}
        />
        {verdicts && !ok && <p className="mt-0.5 text-center text-[12px] leading-tight text-bad">{justes[cle]}</p>}
      </div>
    );
  };

  const lignes = [
    { titre: "État initial", av: "0", cle: cleInitial, aide: "nᵢ" },
    { titre: "État en cours", av: "x", cle: cleEnCours, aide: "en x" },
    { titre: "État final", av: tableau.xf !== undefined ? "x_f" : "x_max", cle: cleFinal, aide: "valeur" },
  ];
  // Rang de chaque espèce parmi les espèces suivies (les clés des cases), null pour « excès ».
  const suiv = suivies(tableau);
  const rangs = tableau.especes.map((e) => (e.mention ? null : suiv.indexOf(e)));
  const entete = "text-left text-[12px] font-semibold leading-tight text-muted";

  return (
    <div className="grid min-w-0 gap-3">
      {/* La grille défile seule sur un petit écran : la page ne dézoome pas. */}
      <div className="-mx-1 min-w-0 max-w-full overflow-x-auto px-1 pb-1" data-defile>
        <table className="border-separate border-spacing-x-1.5 border-spacing-y-1.5 text-[13.5px]">
          <thead>
            <tr>
              <th colSpan={2} className={entete}>
                Équation de la réaction
              </th>
              <th colSpan={tableau.especes.length} className="whitespace-nowrap rounded-lg bg-blush/60 px-3 py-1.5 text-left text-[14.5px] font-semibold">
                {formule(equationDe(tableau))}
              </th>
            </tr>
            <tr>
              <th className={entete}>État du système</th>
              <th className={entete}>Avancement</th>
              {tableau.especes.map((e) => (
                <th key={e.nom} className="whitespace-nowrap text-center font-semibold">
                  n({e.nom})
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.titre}>
                <th className="whitespace-nowrap pr-1 text-left align-top font-semibold leading-tight">{l.titre}</th>
                <td className="whitespace-nowrap px-1 pt-1.5 text-center align-top">{formule(l.av)}</td>
                {tableau.especes.map((e, j) => (
                  <td key={e.nom} className="align-top">
                    {rangs[j] === null ? (
                      <div className="w-[84px] pt-1.5 text-center italic text-muted">{e.mention}</div>
                    ) : (
                      caseDe(l.cle(rangs[j]!), `${l.titre}, ${e.nom}`, l.aide)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-1 text-[12px] text-muted">Quantités en {tableau.unite}.</p>
      </div>
      {!tableau.sansBilan && (
      <div className="flex flex-wrap items-start gap-x-5 gap-y-3">
        <label className="flex items-start gap-2 text-[14px]">
          <span className="whitespace-nowrap pt-2 font-semibold">{formule("x_max =")}</span>
          {caseDe("xmax", "Avancement maximal", "valeur")}
          <span className="pt-2 text-muted">{tableau.unite}</span>
        </label>
        <div className="text-[14px]">
          <span className="font-semibold">Réactif limitant :</span>
          <div role="radiogroup" aria-label="Réactif limitant" className="mt-1.5 flex flex-wrap gap-1.5">
            {[...reactifs.map((e) => e.nom), "deux"].map((nom) => {
              const choisi = (valeur.lim ?? "") === nom;
              const ok = verdicts?.lim;
              return (
                <button
                  key={nom}
                  type="button"
                  role="radio"
                  aria-checked={choisi}
                  disabled={corrige || !changer}
                  onClick={() => ecrire("lim", nom)}
                  className={`min-h-10 rounded-full border px-3.5 text-[14px] font-semibold transition-colors ${
                    choisi
                      ? verdicts
                        ? ok
                          ? "border-ok bg-ok/15"
                          : "border-bad bg-bad/10"
                        : "border-ink bg-ink text-bg"
                      : "border-line text-muted"
                  }`}
                >
                  {nom === "deux" ? "Les deux" : nom}
                </button>
              );
            })}
          </div>
          {verdicts && !verdicts.lim && (
            <p className="mt-1 text-[12.5px] text-bad">Limitant : {justes.lim}</p>
          )}
        </div>
      </div>
      )}
      {verdicts && (
        <p className="text-[13.5px] font-semibold">
          {Object.values(verdicts).filter(Boolean).length} cases justes sur {Object.keys(verdicts).length}
        </p>
      )}
    </div>
  );
}

/** Lire la grille gardée dans la copie d'une question (« {"grille":{…}} »). */
export function lireGrille(copie?: string): Grille {
  try {
    const v = JSON.parse(copie ?? "");
    return v && typeof v === "object" && v.grille ? (v.grille as Grille) : {};
  } catch {
    return {};
  }
}
export const ecrireGrille = (g: Grille) => JSON.stringify({ grille: g });
