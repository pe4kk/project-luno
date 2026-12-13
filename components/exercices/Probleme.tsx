"use client";

import { donneesDe } from "@/lib/donnees";
import { useEffect, useState, type ReactNode } from "react";
import { AvecBrouillon } from "@/components/Brouillon";
import { AnimatePresence, motion } from "motion/react";
import { BookOpen, Check, CheckCircle2, ChevronRight, Eye, EyeOff, PenLine, RotateCcw, X } from "lucide-react";
import { aDesBonus, aEncadre, formule } from "@/components/Formule";
import { DessinSchema } from "@/components/Schema";
import { SaisieFormule } from "@/components/SaisieFormule";
import { Bouton, BoutonIcone, ZoneAction } from "@/components/ui";
import { estScientifique, versNotation, parleDeChimie } from "@/lib/saisie";
import { useLuno } from "@/lib/store";
import type { Chapitre, Probleme } from "@/lib/types";

const pointsEtape = (e: Probleme["etapes"][number]) => e.points ?? 1;

type Mode = "plan" | "developpe";

/** Durée d'un sujet en minutes, lue dans « 1 h 30 (DST) », « 4 h (bac) », « 10 min ». */
export function minutesDe(duree?: string): number | null {
  if (!duree) return null;
  const h = /(\d+)\s*h\s*(\d+)?/.exec(duree);
  if (h) return Number(h[1]) * 60 + Number(h[2] ?? 0);
  const m = /(\d+)\s*min/.exec(duree);
  return m ? Number(m[1]) : null;
}

/** Meilleurs résultats par sujet (« Fait · 18/21 » dans la liste), gardés dans ce navigateur. */
export type ResultatSujet = { score: number; total: number; le: string };
const CLE_RESULTATS = "luno-redige";
export function lireResultats(): Record<string, ResultatSujet> {
  try {
    return JSON.parse(localStorage.getItem(CLE_RESULTATS) ?? "{}");
  } catch {
    return {};
  }
}
/**
 * Les résultats de Rédiger : ceux des données synchronisées (`redige`, depuis le 2026-11-29 :
 * tour 4, ils restaient dans un seul navigateur), plus les anciens gardés dans ce navigateur.
 */
export function resultatsRedige(redige: Record<string, ResultatSujet> | undefined): Record<string, ResultatSujet> {
  const tous = { ...lireResultats() };
  for (const [k, r] of Object.entries(redige ?? {})) if (!tous[k] || r.score / r.total >= tous[k].score / tous[k].total) tous[k] = r;
  return tous;
}
/** Sans accents ni majuscules, pour comparer des mots. */
const plat = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const MOTS_COURANTS = new Set("comment quelle quelles quels pourquoi qu'est entre apres avant depuis contre pendant toute toutes leurs autres cette elles notre votre".split(" "));

/**
 * Le vocabulaire d'un chapitre : mots de 5 lettres et plus des rectos, des termes définis et
 * des dates. Une étape de rédaction doit en contenir pour compter (tour 4, S2 : du faux texte
 * avec « 1789 » obtenait 21/21).
 */
/** Sujets dont l'élève a lu le corrigé complet (navigateur seulement) : « sujet suivant » les évite. */
const CLE_LUS = "luno-corriges-lus";
export function corrigesLus(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(CLE_LUS) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}
function noterCorrigeLu(id: string) {
  try {
    localStorage.setItem(CLE_LUS, JSON.stringify([...corrigesLus().add(id)]));
  } catch {}
}

/** Part des suites de 5 mots de la copie qu'on retrouve telles quelles dans le corrigé. */
function partRecopiee(copie: string, corrige: string) {
  const mots = (t: string) => plat(t).split(/[^a-z0-9]+/).filter(Boolean);
  const c = mots(copie);
  if (c.length < 10) return 0;
  const k = mots(corrige).join(" ");
  let n = 0;
  for (let i = 0; i + 5 <= c.length; i++) if (k.includes(c.slice(i, i + 5).join(" "))) n++;
  return n / (c.length - 4);
}

export function vocabulaireDe(c: Chapitre): string[] {
  const textes = [
    ...c.flashcards.map((f) => f.recto),
    ...(c.definitions ?? []).map((d) => d.terme),
    ...(c.dates ?? []).map((d) => d.evenement),
  ];
  const mots = new Set<string>();
  for (const t of textes)
    for (const m of plat(t).split(/[^a-z0-9]+/)) if (m.length >= 5 && !MOTS_COURANTS.has(m)) mots.add(m);
  return [...mots];
}

const chrono = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Un sujet a deux modes s'il a des étapes propres à un mode ou une version développée. */
export const aDeuxModes = (p: Probleme) => p.etapes.some((e) => e.developpe || e.seulement);

/** Les étapes d'un mode : celles des deux modes, plus les siennes, en version développée au besoin. */
function etapesDuMode(p: Probleme, mode: Mode): Probleme["etapes"] {
  return p.etapes
    .filter((e) => !e.seulement || e.seulement === mode)
    .map((e) =>
      mode === "developpe" && e.developpe
        ? {
            ...e,
            consigne: e.developpe.consigne ?? e.consigne,
            attendu: e.developpe.attendu,
            criteres: e.developpe.criteres ?? e.criteres,
            points: e.developpe.points ?? e.points,
          }
        : e,
    );
}

/**
 * Un problème rédigé, étape par étape, avec le barème à cocher. Un sujet d'histoire ou de
 * dissertation se travaille en deux modes : « Intro et plan détaillé » (le format du DST)
 * ou « Copie développée » (tout rédigé, avec la conclusion). Changer de mode recommence.
 */
export function LecteurProbleme({
  probleme,
  matiereId,
  quitter,
  vocabulaire = [],
}: {
  probleme: Probleme;
  matiereId: string;
  quitter: () => void;
  /** Mots du cours du chapitre (`vocabulaireDe`) : une étape rédigée doit en contenir. */
  vocabulaire?: string[];
}) {
  const deuxModes = aDeuxModes(probleme);
  const [mode, setMode] = useState<Mode>("plan");
  const vue = deuxModes ? { ...probleme, etapes: etapesDuMode(probleme, mode) } : probleme;
  return (
    <LecteurEtapes
      key={mode}
      probleme={vue}
      matiereId={matiereId}
      quitter={quitter}
      vocabulaire={vocabulaire}
      developpe={mode === "developpe"}
      selecteur={
        deuxModes ? (
          <div role="radiogroup" aria-label="Mode" data-glisse className="mt-4 grid grid-cols-2 gap-1 rounded-2xl border border-line bg-bg/60 p-1">
            {(
              [
                ["plan", "Intro et plan détaillé"],
                ["developpe", "Copie développée"],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                role="radio"
                aria-checked={mode === m}
                onClick={() => setMode(m)}
                className={`min-h-11 rounded-xl px-2 text-[14px] font-semibold leading-tight transition-colors duration-200 ${
                  mode === m ? "bg-surface text-ink shadow-card" : "text-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null
      }
    />
  );
}

function LecteurEtapes({
  probleme,
  matiereId,
  quitter,
  developpe,
  selecteur,
  vocabulaire,
}: {
  probleme: Probleme;
  matiereId: string;
  quitter: () => void;
  developpe: boolean;
  selecteur: ReactNode;
  vocabulaire: string[];
}) {
  const ajouterErreurs = useLuno((s) => s.ajouterErreurs);
  const garderRedige = useLuno((s) => s.garderRedige);
  const scientifique = estScientifique(useLuno((s) => s.matieres.find((m) => m.id === matiereId)?.nom));
  const n = probleme.etapes.length;
  const [etape, setEtape] = useState(0);
  const [reponses, setReponses] = useState<string[]>(() => probleme.etapes.map(() => ""));
  const [vu, setVu] = useState<boolean[]>(() => probleme.etapes.map(() => false));
  // Corrigé d'une étape recaché par l'élève (demandé le 2026-12-13) ; la réponse reste figée.
  const [cache, setCache] = useState<boolean[]>(() => probleme.etapes.map(() => false));
  const cacher = (k: number, v: boolean) => setCache((c) => c.map((x, i) => (i === k ? v : x)));
  const [coches, setCoches] = useState<boolean[][]>(() =>
    probleme.etapes.map((e) => e.criteres.map(() => false)),
  );
  const [ajoute, setAjoute] = useState(false);
  const fini = etape >= n;
  // Une étape sans vraie réponse ne compte pas : cocher le barème sur une copie vide donnait
  // « 21 / 21, tout y est » (évaluation exigeante, tour 2, N1, principe 11).
  const seuil = (e: Probleme["etapes"][number]) => (scientifique ? 1 : /^Analyser/.test(e.titre) ? 5 : 15);
  // Et pas de remplissage : des mots variés, et dans une partie au moins une date ou une
  // citation (« 16 bla » passait : tour 3, R1).
  // Pourquoi une étape ne compte pas, pour le dire précisément (tour 7, P9).
  const raisons: (string | null)[] = probleme.etapes.map((e, i) => {
    const mots = reponses[i].trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (mots.length < seuil(e)) return "trop peu écrit";
    if (scientifique) return null;
    if (new Set(mots).size < mots.length * 0.5) return "des mots répétés plutôt qu'une rédaction";
    // Recopier le corrigé n'est pas rédiger (tour 6, P12).
    if (partRecopiee(reponses[i], `${e.attendu}\n${e.developpe?.attendu ?? ""}`) > 0.6)
      return "recopié du corrigé : reformule avec tes mots";
    if (/^Partie/.test(e.titre) && !/\b1[0-9]{3}\b|«/.test(reponses[i])) return "aucun exemple daté ni citation";
    // Des mots du cours : 3 dans une partie, 2 dans l'introduction ou la conclusion, 1 ailleurs.
    if (!vocabulaire.length) return null;
    const dits = new Set(plat(reponses[i]).split(/[^a-z0-9]+/));
    const duCours = vocabulaire.filter((m) => dits.has(m)).length;
    const attendu = /^Partie/.test(e.titre) ? 3 : /^(Rédiger l|Conclusion)/.test(e.titre) ? 2 : 1;
    return duCours < attendu ? "pas assez de mots du cours" : null;
  });
  const vide = raisons.map((r) => r !== null);
  // Chrono qui tourne depuis l'ouverture, comparé à la durée de l'épreuve (tour 2, N2).
  const [debut] = useState(() => Date.now());
  const [secondes, setSecondes] = useState(0);
  const [finEn, setFinEn] = useState<number | null>(null);
  useEffect(() => {
    if (fini) return;
    const t = setInterval(() => setSecondes(Math.floor((Date.now() - debut) / 1000)), 1000);
    return () => clearInterval(t);
  }, [fini, debut]);
  const cibleMin = minutesDe(probleme.duree);
  // Corrigé complet à lire d'un bloc (sujets d'histoire et de dissertation), sans faire les étapes.
  const [corrige, setCorrige] = useState(false);

  const total = probleme.etapes.reduce((t, e) => t + pointsEtape(e), 0);
  const obtenu = probleme.etapes.reduce(
    (t, e, i) =>
      t + (e.criteres.length && !vide[i] ? (pointsEtape(e) * coches[i].filter(Boolean).length) / e.criteres.length : 0),
    0,
  );
  // Réflexe des encadrés : vérifié pour l'habitude, jamais compté dans la note.
  const aEncadrer = probleme.etapes.map((e, i) => (e.encadrer ? aEncadre(reponses[i]) : null));
  const encadresAttendus = aEncadrer.filter((x) => x !== null).length;
  const encadresFaits = aEncadrer.filter((x) => x === true).length;
  const manques = probleme.etapes.flatMap((e, i) =>
    e.criteres.filter((_, k) => vide[i] || !coches[i][k]).map((c) => ({ critere: c, etape: e })),
  );
  const etapesVides = probleme.etapes.flatMap((e, i) => (vide[i] ? [`${e.titre} (${raisons[i]})`] : []));
  // Un sujet bâclé (moins d'un dixième de la durée de l'épreuve) n'est pas compté comme fait.
  const tropRapide = !scientifique && cibleMin !== null && finEn !== null && finEn < cibleMin * 6;
  // Le résultat est gardé pour la liste des sujets (« Fait · 18/21 »).
  useEffect(() => {
    if (!fini || tropRapide) return;
    garderRedige(`${probleme.id}${developpe ? "-dev" : ""}`, {
      score: Math.round(obtenu * 2) / 2,
      total,
      le: new Date().toISOString().slice(0, 10),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fini]);

  const recommencer = () => {
    setEtape(0);
    setReponses(probleme.etapes.map(() => ""));
    setVu(probleme.etapes.map(() => false));
    setCache(probleme.etapes.map(() => false));
    setCoches(probleme.etapes.map((e) => e.criteres.map(() => false)));
    setAjoute(false);
  };

  return (
    <AvecBrouillon cle={`pb-${probleme.id}${developpe ? "-dev" : ""}`} donnees={donneesDe(probleme.enonce, probleme.question)}>
    <div className="mx-auto max-w-[680px]">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex flex-1 gap-1.5" aria-hidden>
          {probleme.etapes.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                i < etape ? "bg-accent" : i === etape ? "bg-copper" : "bg-line"
              }`}
            />
          ))}
        </div>
        <span className="text-[13px] font-semibold text-muted">
          {fini ? "Terminé" : `Étape ${etape + 1} / ${n}`}
        </span>
        {!scientifique && (
          <span
            className={`font-mono text-[13px] tabular-nums ${cibleMin && secondes > cibleMin * 60 ? "text-bad" : "text-muted"}`}
            aria-label="Temps passé"
            title={cibleMin ? `Durée de l'épreuve : ${probleme.duree}` : undefined}
          >
            {chrono(fini && finEn !== null ? finEn : secondes)}
            {cibleMin ? ` / ${Math.floor(cibleMin / 60) ? `${Math.floor(cibleMin / 60)} h ${String(cibleMin % 60).padStart(2, "0")}` : `${cibleMin} min`}` : ""}
          </span>
        )}
        <BoutonIcone label="Quitter le problème" onClick={quitter} className="-mr-2">
          <X size={18} />
        </BoutonIcone>
      </div>

      <div className="rounded-[18px] border border-line border-l-4 bg-surface p-5 shadow-card" style={{ borderLeftColor: "var(--copper)" }}>
        <p className="surtitre text-accent">Énoncé</p>
        <h2 className="mt-1 text-[24px] leading-tight">{probleme.titre}</h2>
        <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{formule(probleme.enonce)}</p>
        <p className="mt-2 text-[15px] font-semibold leading-relaxed">{formule(
            developpe
              ? probleme.question.replace(
                  /[Rr]édige l['’]introduction et le plan détaillé[^.]*\./,
                  "Rédige toute la copie : introduction, développement et conclusion.",
                )
              : probleme.question,
          )}</p>
        {probleme.schema && <DessinSchema schema={probleme.schema} className="mt-3 max-w-[460px]" />}
        {selecteur}
        {selecteur && (
          <p className="mt-2 text-[13px] leading-snug text-muted">
            {developpe
              ? "Toute la copie rédigée : paragraphes argumentés, transitions et conclusion."
              : probleme.etapes.some((e) => /^Conclusion/.test(e.titre))
                ? "Introduction rédigée, plan détaillé et conclusion courte, comme au brouillon de l'épreuve."
                : "Le format du DST : introduction rédigée et plan détaillé, sans conclusion."}
          </p>
        )}
        {selecteur && (
          <Bouton
            variante="contour"
            className="mt-3 w-full"
            onClick={() => {
              if (!corrige) noterCorrigeLu(probleme.id);
              setCorrige(!corrige);
            }}
          >
            {corrige ? (
              <>
                <PenLine size={16} /> Rédiger étape par étape
              </>
            ) : (
              <>
                <BookOpen size={16} /> Lire le corrigé complet
              </>
            )}
          </Bouton>
        )}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {corrige ? (
          <motion.div
            key="corrige"
            initial={{ opacity: 0, transform: "translate3d(0, 12px, 0)" }}
            animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 rounded-[18px] border border-line bg-surface p-5 shadow-card sm:p-7"
          >
            <p className="surtitre text-accent">{developpe ? "Corrigé · copie développée" : "Corrigé · intro et plan détaillé"}</p>
            {probleme.etapes.some((e) => aDesBonus(e.attendu)) && <LegendeBonus />}
            {probleme.etapes.map((e, i) => (
              <section key={i} className={i ? "mt-5 border-t border-line pt-5" : "mt-3"}>
                <p className="surtitre mb-1.5 text-muted">{e.titre}</p>
                <div className="space-y-3 text-[15px] leading-relaxed">
                  {e.attendu.split(/\n\s*\n/).map((para, k) => (
                    <p key={k} className="whitespace-pre-line">
                      {formule(para)}
                    </p>
                  ))}
                </div>
                {e.schema && <DessinSchema schema={e.schema} className="mt-3 max-w-[380px]" />}
              </section>
            ))}
            <Bouton className="mt-6 w-full" onClick={() => setCorrige(false)}>
              <PenLine size={16} /> Rédiger ma copie
            </Bouton>
          </motion.div>
        ) : !fini ? (
          <motion.div
            key={etape}
            initial={{ opacity: 0, transform: "translate3d(30px, 0, 0)" }}
            animate={{ opacity: 1, transform: "translate3d(0px, 0, 0)" }}
            exit={{ opacity: 0, transform: "translate3d(-30px, 0, 0)" }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 rounded-[18px] border border-line bg-surface p-5 shadow-card"
          >
            {(() => {
              const e = probleme.etapes[etape];
              return (
                <>
                  <p className="surtitre text-muted">
                    {e.titre} · {String(pointsEtape(e)).replace(".", ",")} pt{pointsEtape(e) > 1 ? "s" : ""}
                  </p>
                  <p className="mt-1 text-[15.5px] font-semibold">{formule(e.consigne)}</p>
                  <div className="mt-3">
                    <SaisieFormule
                      scientifique={scientifique}
                      chimie={parleDeChimie(`${probleme.enonce} ${e.consigne}`)}
                      label={`Ta réponse : ${e.titre}`}
                      valeur={reponses[etape]}
                      changer={(v) => setReponses(reponses.map((r, i) => (i === etape ? v : r)))}
                      lignes={scientifique ? 3 : developpe ? 12 : 6}
                      placeholder={scientifique ? "Écris la ligne que tu mettrais sur ta copie" : "Rédige ici, comme sur ta copie"}
                      desactive={vu[etape]}
                    />
                  </div>
                  {!vu[etape] ? (
                    <Bouton className="mt-3 w-full" onClick={() => setVu(vu.map((x, i) => (i === etape ? true : x)))}>
                      <Eye size={16} /> Voir ce que ton prof attend
                    </Bouton>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, transform: "translate3d(0, 8px, 0)" }}
                      animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
                    >
                      {cache[etape] ? (
                        <Bouton variante="contour" className="mt-3 w-full" onClick={() => cacher(etape, false)}>
                          <Eye size={16} /> Revoir ce que ton prof attend
                        </Bouton>
                      ) : (
                        <div className="mt-3 rounded-2xl bg-accent-soft p-4">
                          <div className="flex items-start justify-between gap-2">
                            <p className="surtitre text-accent">Ce que ton prof attend</p>
                            <button
                              type="button"
                              onClick={() => cacher(etape, true)}
                              className="-my-2 -mr-2 inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-muted hover:text-ink"
                            >
                              <EyeOff size={15} /> Cacher
                            </button>
                          </div>
                          <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed">{formule(e.attendu)}</p>
                          {aDesBonus(e.attendu) && <LegendeBonus />}
                          {e.schema && <DessinSchema schema={e.schema} className="mt-3 max-w-[380px]" />}
                        </div>
                      )}
                      {e.encadrer && (
                        <p
                          className={`mt-3 flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-[14px] ${
                            aEncadrer[etape] ? "bg-ok/10 text-ok" : "bg-ink/5 text-muted"
                          }`}
                        >
                          <span className="encadre !my-0 shrink-0 text-[12px] leading-[18px]">a</span>
                          {aEncadrer[etape]
                            ? "Résultat encadré : bon réflexe."
                            : "Ton prof attend ce résultat encadré : sélectionne-le puis touche « Encadrer ». Ça ne change pas ta note ici."}
                        </p>
                      )}
                      {vide[etape] ? (
                        <p className="mt-4 rounded-xl bg-ink/5 px-3.5 py-2.5 text-[14px] leading-snug text-muted">
                          Cette étape compte 0 : {raisons[etape]}.
                          {raisons[etape]?.startsWith("recopié") ? "" : " Pour être noté, rédige avant de regarder le corrigé."}
                        </p>
                      ) : (
                        <p className="mt-4 text-[14px] font-semibold">Coche ce que tu as écrit :</p>
                      )}
                      <ul className="mt-1.5 flex flex-col gap-1.5">
                        {e.criteres.map((c, k) => {
                          const ok = coches[etape][k];
                          return (
                            <li key={k}>
                              <button
                                role="checkbox"
                                aria-checked={ok}
                                disabled={vide[etape]}
                                onClick={() =>
                                  setCoches(coches.map((l, i) => (i === etape ? l.map((x, j) => (j === k ? !x : x)) : l)))
                                }
                                className={`flex min-h-11 w-full items-center gap-3 rounded-xl border px-3.5 text-left text-[14.5px] transition-colors duration-200 disabled:opacity-45 ${
                                  ok ? "border-ok/40 bg-ok/10" : "border-line bg-bg/50"
                                }`}
                              >
                                <span
                                  className={`flex size-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                                    ok ? "border-ok bg-ok text-surface" : "border-muted/50"
                                  }`}
                                >
                                  {ok && <Check size={13} strokeWidth={3} />}
                                </span>
                                {formule(c)}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      {/* Le bouton redéfile au-dessus de la barre du bas quand on coche (tour 4, S14). */}
                      <ZoneAction cle={`${etape}-${vu[etape]}-${coches[etape].filter(Boolean).length}`}>
                      <Bouton
                        className="mt-4 w-full"
                        onClick={() => {
                          if (etape + 1 >= n) setFinEn(Math.floor((Date.now() - debut) / 1000));
                          setEtape(etape + 1);
                        }}
                      >
                        {etape + 1 < n ? (
                          <>
                            Étape suivante · {probleme.etapes[etape + 1].titre} <ChevronRight size={16} />
                          </>
                        ) : (
                          "Voir mon résultat"
                        )}
                      </Bouton>
                      </ZoneAction>
                    </motion.div>
                  )}
                </>
              );
            })()}
          </motion.div>
        ) : (
          <motion.div
            key="fin"
            initial={{ opacity: 0, transform: "translate3d(0, 12px, 0)" }}
            animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
            className="mt-4 rounded-[18px] border border-line bg-surface p-6 shadow-pop"
          >
            <p className="surtitre text-accent">Ta copie</p>
            <p className="mt-1 font-display text-[44px] leading-none text-accent">
              {String(Math.round(obtenu * 2) / 2).replace(".", ",")}
              <span className="text-[20px] text-ink"> / {String(total).replace(".", ",")}</span>
            </p>
            {!scientifique && finEn !== null && (
              <p className="mt-2 text-[13.5px] text-muted">
                Temps : {chrono(finEn)}
                {tropRapide
                  ? " · trop rapide pour compter : ce sujet n'est pas marqué « Fait »"
                  : cibleMin
                    ? finEn > cibleMin * 60
                      ? ` · plus que les ${probleme.duree?.replace(/\s*\(.*\)/, "")} de l'épreuve`
                      : " · dans le temps de l'épreuve"
                    : ""}
              </p>
            )}
            {etapesVides.length > 0 && (
              <p className="mt-2 text-[14px] leading-snug text-bad">
                Non comptées : {etapesVides.join(" ; ")}.
              </p>
            )}
            {manques.length === 0 ? (
              <p className="mt-3 flex items-center gap-2 text-[15px] text-ok">
                <CheckCircle2 size={18} /> Tout y est : c&apos;est la copie que ton prof attend.
              </p>
            ) : (
              <>
                <p className="mt-3 text-[14.5px]">À ne pas oublier la prochaine fois :</p>
                <ul className="mt-1.5 flex list-disc flex-col gap-1 pl-5 text-[14.5px] text-muted">
                  {manques.map((m, i) => (
                    <li key={i}>{formule(m.critere)}</li>
                  ))}
                </ul>
              </>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              {manques.length > 0 && (
                <Bouton
                  disabled={ajoute}
                  onClick={() => {
                    ajouterErreurs(
                      matiereId,
                      manques.map((m) => ({
                        titre: texteSansNotation(m.critere),
                        erreur: `Oublié dans « ${probleme.titre} » (${m.etape.titre.toLowerCase()}).`,
                        correction: m.etape.attendu,
                        source: `Problème « ${probleme.titre} »`,
                      })),
                    );
                    setAjoute(true);
                  }}
                >
                  {ajoute ? <Check size={16} /> : null}
                  {ajoute ? "Ajouté à Mes erreurs" : "Ajouter à Mes erreurs"}
                </Bouton>
              )}
              <Bouton variante="contour" onClick={recommencer}>
                <RotateCcw size={16} /> Recommencer
              </Bouton>
              <Bouton variante="contour" onClick={quitter}>
                Autre problème
              </Bouton>
            </div>
            {encadresAttendus > 0 && (
              <p className={`mt-3 text-[14px] ${encadresFaits === encadresAttendus ? "text-ok" : "text-muted"}`}>
                Réflexe : {encadresFaits} résultat{encadresFaits > 1 ? "s" : ""} encadré{encadresFaits > 1 ? "s" : ""} sur{" "}
                {encadresAttendus}
                {encadresFaits === encadresAttendus ? ", comme ton prof l'attend." : " (sans effet sur ta note)."}
              </p>
            )}
            {reponses.some(Boolean) && (
              <details className="mt-5 text-[14px]">
                <summary className="cursor-pointer font-semibold">Relire ta rédaction</summary>
                <ol className="mt-2 flex list-decimal flex-col gap-1.5 pl-5 text-muted">
                  {reponses.map((r, i) => (
                    <li key={i}>{r ? formule(scientifique ? versNotation(r) : r) : <em>(vide)</em>}</li>
                  ))}
                </ol>
              </details>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    </AvecBrouillon>
  );
}

/** Ce que veulent dire les pointillés cuivrés d'un corrigé. */
function LegendeBonus() {
  return (
    <p className="mt-2 text-[12.5px] leading-snug text-muted">
      <span className="bonus">En pointillés</span> : exemples bonus, qui ne viennent pas de ton cours. Ils enrichissent
      la copie, mais ton cours suffit.
    </p>
  );
}

/** Titre d'erreur lisible : sans la notation des formules. */
function texteSansNotation(s: string) {
  return s.replace(/\{\{(.+?) \/\/ (.+?)\}\}/g, "$1/$2");
}
