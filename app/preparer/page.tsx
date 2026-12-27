"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Check, ChevronRight, PencilLine, Target } from "lucide-react";
import { Emoji } from "@/components/Emoji";
import { Bouton, EnTete, EtatVide, pluriel } from "@/components/ui";
import { compteARebours, dateLongue, dureeLisible, joursAvant } from "@/lib/dates";
import { ajusterAuBudget, budgetAuto, etapes as listerEtapes, planifierSemaine, PLAFOND_PAR_DEFAUT, type EtapePreparation, type PlanSemaine } from "@/lib/preparation";
import { encre, pastel, useLuno } from "@/lib/store";
import { useSynchro } from "@/lib/synchro";
import { estScientifique } from "@/lib/saisie";
import type { Dst } from "@/lib/types";

export default function Page() {
  return (
    <Suspense>
      <Preparer />
    </Suspense>
  );
}

const TYPES = [
  {
    id: "cours" as const,
    titre: "Éval de cours",
    texte: "Le cours à connaître : fiche, définitions, dates, flashcards.",
    icone: BookOpen,
  },
  {
    id: "exos" as const,
    titre: "Éval avec exercices",
    texte: "Le cours, puis des exercices : séries, calculs, problèmes à rédiger.",
    icone: PencilLine,
  },
];

/**
 * Le planning commun de toutes les évals préparées (évaluation exigeante, tour 3) : chaque
 * page « Préparer » et la vue « Ta semaine » en lisent la même version.
 */
/**
 * Le temps d'une éval : celui que l'élève a choisi ; sinon sa part du temps visé par jour
 * (« Auto ») ; `budget: 0` = sans limite.
 */
function budgetDe(d: Dst, s: ReturnType<typeof useLuno.getState>): number | undefined {
  const b = d.preparation?.budget;
  if (b === 0) return undefined;
  return b ?? budgetAuto(d, s.dsts, s.reglages?.plafondJour ?? PLAFOND_PAR_DEFAUT);
}

/**
 * Chapitres de cette éval déjà au programme d'une éval préparée plus proche : on ne les
 * apprend qu'une fois, pour la plus proche (tour 7, P2).
 */
function communsDe(d: Dst, s: ReturnType<typeof useLuno.getState>): { chapitres: Set<string>; titre: string } | undefined {
  const avant = s.dsts.filter(
    (x) => x.id !== d.id && x.preparation && joursAvant(x.date) >= 0 && x.date < d.date && x.chapitreIds.some((c) => d.chapitreIds.includes(c)),
  );
  if (!avant.length) return undefined;
  const chapitres = new Set(avant.flatMap((x) => x.chapitreIds).filter((c) => d.chapitreIds.includes(c)));
  return { chapitres, titre: avant.sort((a, b) => a.date.localeCompare(b.date))[0].titre };
}

/** Les étapes d'une éval préparée, ajustées au temps que l'élève veut y passer. */
function etapesAjustees(d: Dst, s: ReturnType<typeof useLuno.getState>): EtapePreparation[] {
  if (!d.preparation) return [];
  const brutes = listerEtapes(
    d,
    s.chapitres,
    s.erreurs,
    d.preparation.type,
    estScientifique(s.matieres.find((x) => x.id === d.matiereId)?.nom),
    s.reglages?.methodeCours ?? "apprendre",
    communsDe(d, s),
  );
  return ajusterAuBudget(brutes, budgetDe(d, s), d.date, s.reglages?.plafondJour ?? PLAFOND_PAR_DEFAUT);
}

function usePlanSemaine(): PlanSemaine {
  const s = useLuno();
  const evals = s.dsts
    .filter((d) => d.preparation && joursAvant(d.date) >= 0)
    .map((d) => ({ dst: d, etapes: etapesAjustees(d, s) }));
  return planifierSemaine(evals, s.reglages?.plafondJour ?? PLAFOND_PAR_DEFAUT);
}

/** « Ta semaine » : le temps de révision de chaque jour, toutes évals préparées. */
function TaSemaine({ plan }: { plan: PlanSemaine }) {
  const s = useLuno();
  const plafond = s.reglages?.plafondJour ?? PLAFOND_PAR_DEFAUT;
  const jours = Object.keys(plan.charge)
    .filter((d) => joursAvant(d) >= 0 && plan.charge[d] > 0)
    .sort()
    .slice(0, 7);
  if (!jours.length) return null;
  // Le nom court de l'éval (« Physique-Chimie · tableau d'avancement »), pour distinguer deux
  // évals de la même matière (tour 4, S12).
  const nomEval = (d: Dst) =>
    `${s.matieres.find((m) => m.id === d.matiereId)?.nom ?? ""} · ${d.titre.replace(/^(DST|Éval|Interro|Devoir)\s*:\s*/i, "").replace(/\s*\(.*\)$/, "")}`;
  const parEval = (date: string) =>
    [...plan.parEval].flatMap(([id, js]) => {
      const d = s.dsts.find((x) => x.id === id);
      const etapes = (js.find((j) => j.date === date)?.etapes ?? []).filter((e) => !d?.preparation?.faits.includes(e.id));
      const min = etapes.reduce((n, e) => n + e.minutes, 0);
      return d && etapes.length ? [{ d, min, etapes }] : [];
    });
  return (
    <section className="mb-5 rounded-[18px] border border-line bg-surface p-4 shadow-card sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[19px]">Ta semaine</h2>
        <span className="text-[12.5px] text-muted">temps visé : {dureeLisible(plafond)} par jour</span>
      </div>
      <ul className="mt-2 flex flex-col">
        {jours.map((date) => {
          const total = plan.charge[date];
          return (
            <li key={date} className="border-t border-line first:border-t-0">
              <details className="group py-2.5">
                <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[14.5px] font-semibold">
                      {jourLisible(date)}
                      {plan.joursEval[date] && <span className="font-normal text-muted"> · jour d&apos;éval</span>}
                    </span>
                    <span className={`text-[13px] tabular-nums ${total > plafond + 30 ? "font-semibold text-bad" : "text-muted"}`}>
                      {dureeLisible(total)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
                    <div
                      className={`h-full origin-left rounded-full ${total > plafond + 30 ? "bg-bad" : "bg-copper"}`}
                      style={{ transform: `scaleX(${Math.min(1, total / Math.max(plafond, total))})` }}
                    />
                  </div>
                  <p className="mt-1 text-[12.5px] leading-snug text-muted">
                    {parEval(date)
                      .map(({ d, min }) => `${nomEval(d)} ${min ? dureeLisible(min) : "(comptée ailleurs)"}`)
                      .join(" · ")}
                    <span className="ml-1 text-accent group-open:hidden">· voir le détail</span>
                  </p>
                </summary>
                <div className="mt-2 grid grid-cols-1 gap-2">
                  {parEval(date).map(({ d, etapes }) => (
                    <Link key={d.id} href={`/preparer?d=${encodeURIComponent(d.id)}`} className="block rounded-xl bg-bg/60 px-3 py-2">
                      <span className="block text-[13px] font-semibold">{nomEval(d)}</span>
                      <span className="block text-[12.5px] leading-snug text-muted">
                        {etapes.map((e) => `${e.titre} (${e.minutes} min)`).join(" · ")}
                      </span>
                    </Link>
                  ))}
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const jourLisible = (iso: string) => {
  const j = joursAvant(iso);
  return j === 0 ? "Aujourd'hui" : j === 1 ? "Demain" : dateLongue(iso);
};

/**
 * « Préparer une éval » : on choisit une évaluation du calendrier, on dit si c'est une
 * éval de cours ou avec exercices, et Luno répartit le travail sur les jours qui restent.
 */
function Preparer() {
  const s = useLuno();
  const params = useSearchParams();
  const dst = s.dsts.find((d) => d.id === params.get("d"));
  const aVenir = s.dsts
    .filter((d) => joursAvant(d.date) >= 0)
    .sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure));
  const matiere = (id: string) => s.matieres.find((m) => m.id === id);
  const plan = usePlanSemaine();

  if (dst) return <Programme key={dst.id} dst={dst} />;

  return (
    <div className="mx-auto max-w-[860px]">
      <EnTete titre="Préparer une éval" sousTitre="Quelle éval veux-tu préparer ?" />
      {aVenir.length === 0 ? (
        <EtatVide
          icone={<CalendarDays size={26} />}
          titre="Aucune éval à venir"
          texte="Ajoute tes DST et tes interros dans le calendrier : tu pourras ensuite préparer chacune ici."
          action={
            <Link href="/calendrier">
              <Bouton>Ouvrir le calendrier</Bouton>
            </Link>
          }
        />
      ) : (
        <>
        <TaSemaine plan={plan} />
        <ul className="flex flex-col gap-2.5">
          {aVenir.map((d, i) => {
            const m = matiere(d.matiereId);
            const nb = s.chapitres.filter((c) => d.chapitreIds.includes(c.id)).length;
            const total = d.preparation ? (plan.parEval.get(d.id) ?? []).flatMap((x) => x.etapes) : [];
            const faites = total.filter((e) => d.preparation?.faits.includes(e.id)).length;
            const j = joursAvant(d.date);
            return (
              <motion.li
                key={d.id}
                initial={{ opacity: 0, transform: "translate3d(0, 10px, 0)" }}
                animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
                transition={{ delay: Math.min(i, 8) * 0.03 }}
              >
                <Link
                  href={`/preparer?d=${encodeURIComponent(d.id)}`}
                  className="group flex items-center gap-3 rounded-[18px] border border-line bg-surface p-4 shadow-card transition-colors hover:border-ink/25"
                >
                  <span className="w-1.5 shrink-0 self-stretch rounded-full" style={{ background: m?.couleur }} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-semibold leading-snug">
                      <Emoji e={m?.emoji} /> {m?.nom} <span className="font-normal text-muted">· {d.titre}</span>
                    </span>
                    <span className="mt-0.5 block text-[13px] text-muted">
                      {[
                        dateLongue(d.date),
                        d.dureeMin > 0 ? dureeLisible(d.dureeMin) : "",
                        d.preparation
                          ? `${faites}/${total.length} étapes faites`
                          : nb
                            ? pluriel(nb, "chapitre")
                            : "chapitres à choisir",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    {d.preparation && total.length > 0 && (
                      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-accent-soft">
                        <span className="copper-bg block h-full rounded-full" style={{ width: `${(faites / total.length) * 100}%` }} />
                      </span>
                    )}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[12px] font-bold ${
                      j <= 3 ? "bg-accent-soft text-accent" : "bg-ink/5 text-muted"
                    }`}
                  >
                    {compteARebours(d.date)}
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
                </Link>
              </motion.li>
            );
          })}
        </ul>
        </>
      )}
    </div>
  );
}

function Programme({ dst }: { dst: Dst }) {
  const s = useLuno();
  const connecte = useSynchro((e) => Boolean(e.session));
  const m = s.matieres.find((x) => x.id === dst.matiereId);
  const couleur = m?.couleur ?? "var(--copper)";
  const foncee = encre(couleur);
  const deLaMatiere = s.chapitres.filter((c) => c.matiereId === dst.matiereId);
  const auProgramme = deLaMatiere.filter((c) => dst.chapitreIds.includes(c.id));
  const [choix, setChoix] = useState(auProgramme.length === 0);
  const type = dst.preparation?.type;
  const faits = dst.preparation?.faits ?? [];
  // Un seul planning pour toutes les évals préparées : plafond par jour, interros blanches du
  // même jour fusionnées, rien de lourd un jour d'éval (évaluation exigeante, tour 3).
  const plan = usePlanSemaine();
  const plafond = s.reglages?.plafondJour ?? PLAFOND_PAR_DEFAUT;
  const jours = type ? (plan.parEval.get(dst.id) ?? []) : [];
  // Ce qui ne tient pas dans le temps choisi pour l'éval.
  const facultatives = type ? etapesAjustees(dst, s).filter((e) => e.facultatif) : [];
  // Les révisions de tête sont répétées chaque jour : on compte chaque séance.
  const liste = jours.flatMap((j) => j.etapes);
  const nbFaites = liste.filter((e) => faits.includes(e.id)).length;
  const minutes = liste.filter((e) => !faits.includes(e.id)).reduce((n, e) => n + e.minutes, 0);

  const basculerChapitre = (id: string) =>
    s.majDst(dst.id, {
      chapitreIds: dst.chapitreIds.includes(id) ? dst.chapitreIds.filter((x) => x !== id) : [...dst.chapitreIds, id],
    });
  const cocher = (id: string) =>
    type &&
    s.majDst(dst.id, {
      preparation: { ...dst.preparation!, type, faits: faits.includes(id) ? faits.filter((x) => x !== id) : [...faits, id] },
    });

  const titre = (n: number, t: string) => (
    <h2 className="mb-2.5 mt-7 flex items-center gap-2.5 text-[21px]">
      <span
        className="flex size-7 shrink-0 items-center justify-center rounded-full font-sans text-[13px] font-semibold"
        style={{ background: pastel(couleur, 18), color: foncee }}
      >
        {n}
      </span>
      {t}
    </h2>
  );

  return (
    <div className="mx-auto max-w-[860px]">
      <Link
        href="/preparer"
        className="-ml-1 mb-2 inline-flex min-h-11 items-center gap-1.5 px-1 text-[14px] font-semibold text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft size={16} /> Toutes les évals
      </Link>
      <div data-aligne-panneau className="rounded-[18px] p-6 sm:p-7" style={{ background: pastel(couleur, 16) }}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="surtitre" style={{ color: foncee }}>
              <Emoji e={m?.emoji} /> {m?.nom}
            </p>
            <h1 className="mt-1 text-[30px] leading-tight sm:text-[38px]" style={{ color: foncee }}>
              {dst.titre}
            </h1>
            <p className="mt-1 text-[14.5px] text-ink/70">
              {[dateLongue(dst.date), dst.heure, dst.dureeMin > 0 ? dureeLisible(dst.dureeMin) : ""].filter(Boolean).join(" · ")}
            </p>
          </div>
          <span className="rounded-full bg-surface px-3 py-1 font-display text-[20px]" style={{ color: foncee }}>
            {compteARebours(dst.date)}
          </span>
        </div>
        {type && liste.length > 0 && (
          <>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface">
              <div className="copper-bg h-full rounded-full transition-[width] duration-500" style={{ width: `${(nbFaites / liste.length) * 100}%` }} />
            </div>
            <p className="mt-1.5 text-[13px] text-ink/70">
              {nbFaites === liste.length
                ? "Programme terminé : tu es prêt."
                : `${nbFaites}/${liste.length} étapes faites · encore environ ${dureeLisible(minutes)}`}
            </p>
          </>
        )}
      </div>

      {titre(1, "Qu'est-ce qui est au programme ?")}
      {deLaMatiere.length === 0 ? (
        <p className="rounded-[18px] border border-dashed border-line px-5 py-4 text-[14.5px] text-muted">
          Il n&apos;y a pas encore de chapitre en {m?.nom}. Ajoute ton cours dans{" "}
          <Link href="/travail" className="font-semibold text-accent underline-offset-2 hover:underline">
            Matières
          </Link>{" "}
          (ou envoie-le à Claude), puis reviens ici.
        </p>
      ) : choix || auProgramme.length === 0 ? (
        <div className="rounded-[18px] border border-line bg-surface px-4 py-2 shadow-card">
          {/* DST du calendrier du lycée : rien n'est coché. On propose de tout prendre d'un coup
              (le prof n'a souvent pas encore dit ce qui tombe). */}
          {auProgramme.length === 0 && deLaMatiere.length > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2.5">
              <p className="text-[13.5px] text-muted">Tu ne sais pas encore ce qui tombe ?</p>
              <Bouton
                variante="doux"
                onClick={() => {
                  s.majDst(dst.id, { chapitreIds: [...new Set([...dst.chapitreIds, ...deLaMatiere.map((c) => c.id)])] });
                  setChoix(false);
                }}
              >
                Prendre les {deLaMatiere.length} chapitres
              </Bouton>
            </div>
          )}
          <ul>
            {deLaMatiere.map((c) => {
              const coche = dst.chapitreIds.includes(c.id);
              return (
                <li key={c.id} className="border-t border-line first:border-t-0">
                  <button role="checkbox" aria-checked={coche} onClick={() => basculerChapitre(c.id)} className="flex min-h-12 w-full items-center gap-3 py-2 text-left">
                    <Case coche={coche} />
                    <span className="min-w-0 text-[15px] font-medium leading-snug">{c.titre}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {auProgramme.length > 0 && (
            <Bouton variante="doux" className="mb-2 mt-1" onClick={() => setChoix(false)}>
              Valider {pluriel(auProgramme.length, "chapitre")}
            </Bouton>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {auProgramme.map((c) => (
            <span key={c.id} className="rounded-full px-3 py-1.5 text-[13.5px] font-semibold" style={{ background: pastel(couleur, 16), color: foncee }}>
              {c.titre}
            </span>
          ))}
          <button onClick={() => setChoix(true)} className="min-h-9 px-2 text-[13.5px] font-semibold text-muted underline-offset-2 hover:text-ink hover:underline">
            Modifier
          </button>
        </div>
      )}

      {auProgramme.length > 0 && (
        <>
          {titre(2, "C'est quel genre d'éval ?")}
          <div role="radiogroup" aria-label="Genre d'éval" className="grid gap-2.5 sm:grid-cols-2">
            {TYPES.map(({ id, titre: t, texte, icone: Icone }) => {
              const actif = type === id;
              return (
                <button
                  key={id}
                  role="radio"
                  aria-checked={actif}
                  onClick={() => s.majDst(dst.id, { preparation: { ...dst.preparation, type: id, faits } })}
                  className={`flex items-start gap-3 rounded-[18px] border-2 bg-surface p-4 text-left shadow-card transition-colors ${
                    actif ? "border-ink" : "border-line hover:border-ink/25"
                  }`}
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl" style={{ background: pastel(couleur, 16), color: foncee }}>
                    <Icone size={19} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-[18px] leading-snug">{t}</span>
                    <span className="mt-0.5 block text-[13.5px] leading-snug text-muted">
                      {/* Hors sciences, pas de séries ni de calculs : des sujets à rédiger (tour 4, S15). */}
                      {id === "exos" && !estScientifique(m?.nom) ? "Le cours, puis des sujets à rédiger comme le jour J." : texte}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {type && auProgramme.length > 0 && (
        <>
          {titre(3, "Ton programme")}
          {liste.length === 0 ? (
            <p className="rounded-[18px] border border-dashed border-line px-5 py-4 text-[14.5px] text-muted">
              {joursAvant(dst.date) < 0 ? (
                <>Cette éval est passée : plus de programme à suivre. Relis plutôt tes erreurs de la copie quand tu l&apos;auras
                récupérée.</>
              ) : (
                <>Ces chapitres n&apos;ont pas encore de fiche, de définitions ni de flashcards. Envoie le cours à Claude
                depuis le chapitre : le programme se remplira tout seul.</>
              )}
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="rounded-[18px] border border-line bg-surface p-4 shadow-card">
                <p className="text-[15px] font-semibold">Combien de temps veux-tu passer sur cette éval&nbsp;?</p>
                <div role="radiogroup" aria-label="Temps pour cette éval" className="mt-2 flex flex-wrap gap-1.5">
                  {[undefined, 60, 120, 180, 300, 480, 0].map((v) => {
                    const actif = dst.preparation?.budget === v;
                    return (
                      <button
                        key={String(v)}
                        role="radio"
                        aria-checked={actif}
                        onClick={() =>
                          type && s.majDst(dst.id, { preparation: { type, faits, ...(v !== undefined ? { budget: v } : {}) } })
                        }
                        className={`min-h-10 rounded-full border px-3.5 text-[14px] font-semibold transition-colors duration-200 ${
                          actif ? "border-ink bg-ink text-bg" : "border-line text-muted hover:text-ink"
                        }`}
                      >
                        {v === undefined ? "Auto" : v ? `${dureeLisible(v)} en tout` : "Sans limite"}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[13px] leading-snug text-muted">
                  {dst.preparation?.budget === 0
                    ? "Tout le programme, réparti sur les jours qui restent."
                    : `${
                        dst.preparation?.budget === undefined
                          ? `Auto : ta part de ton temps par jour, partagé avec tes autres évals, soit environ ${dureeLisible(budgetDe(dst, s) ?? 0)} en tout. `
                          : ""
                      }Luno garde ce qui rapporte le plus de points dans ce temps : faire l'épreuve et se tester d'abord, relire ensuite.${
                        facultatives.length ? ` ${pluriel(facultatives.length, "étape")} en plus, plus bas, si tu as le temps.` : ""
                      }`}
                </p>
              </div>
              {/* Demandé le 2026-11-30 : apprendre le cours en flashcards plutôt qu'en écrivant. */}
              <div className="flex flex-wrap items-center gap-2 text-[13.5px] text-muted">
                <span>Pour apprendre le cours :</span>
                <div role="radiogroup" aria-label="Méthode pour apprendre le cours" className="inline-flex rounded-full border border-line bg-surface p-0.5">
                  {(
                    [
                      ["apprendre", "Écrire de tête"],
                      ["flashcards", "Flashcards"],
                    ] as const
                  ).map(([v, nom]) => {
                    const actif = (s.reglages?.methodeCours ?? "apprendre") === v;
                    return (
                      <button
                        key={v}
                        role="radio"
                        aria-checked={actif}
                        onClick={() => s.majReglages({ methodeCours: v })}
                        className={`min-h-9 rounded-full px-3 text-[13px] font-semibold transition-colors duration-200 ${
                          actif ? "bg-ink text-bg" : "text-muted hover:text-ink"
                        }`}
                      >
                        {nom}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[13.5px] text-muted">
                <span>Ton temps de révision par jour, toutes évals :</span>
                <div role="radiogroup" aria-label="Temps par jour" className="inline-flex rounded-full border border-line bg-surface p-0.5">
                  {[60, 90, 120, 150, 180].map((v) => (
                    <button
                      key={v}
                      role="radio"
                      aria-checked={plafond === v}
                      onClick={() => s.majReglages({ plafondJour: v })}
                      className={`min-h-9 rounded-full px-2.5 text-[13px] font-semibold transition-colors duration-200 ${
                        plafond === v ? "bg-ink text-bg" : "text-muted hover:text-ink"
                      }`}
                    >
                      {dureeLisible(v)}
                    </button>
                  ))}
                </div>
              </div>
              {joursAvant(dst.date) > 5 && (
                <p className="text-[13.5px] text-muted">
                  Tu as le temps : le programme tient sur les cinq jours avant l&apos;éval. Rien ne t&apos;empêche de
                  commencer plus tôt.
                </p>
              )}
              {jours.map((jour, i) => (
                <motion.section
                  key={jour.date}
                  initial={{ opacity: 0, transform: "translate3d(0, 10px, 0)" }}
                  animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
                  transition={{ delay: i * 0.05 }}
                  className="rounded-[18px] border border-line bg-surface px-4 pb-1.5 pt-3.5 shadow-card sm:px-5"
                >
                  <div className="mb-1 flex items-baseline justify-between gap-3">
                    <h3 className="font-display text-[18px]" style={{ color: foncee }}>
                      {jourLisible(jour.date)}
                    </h3>
                    <span className="text-[12.5px] text-muted">
                      environ {dureeLisible(jour.etapes.reduce((n, e) => n + e.minutes, 0))}
                    </span>
                  </div>
                  {(() => {
                    const mien = jour.etapes.filter((e) => !faits.includes(e.id)).reduce((n, e) => n + e.minutes, 0);
                    const tout = plan.charge[jour.date] ?? mien;
                    const autreEval = jour.date !== dst.date ? plan.joursEval[jour.date] : undefined;
                    return tout > mien || autreEval ? (
                      <p className="mb-1.5 text-[13px] leading-snug text-muted">
                        {autreEval ? `Jour d'éval : ${autreEval}. ` : ""}
                        {tout > mien ? `Toutes évals : environ ${dureeLisible(tout)} ce jour-là (ton temps visé : ${dureeLisible(plafond)}).` : ""}
                      </p>
                    ) : null;
                  })()}
                  {(plan.charge[jour.date] ?? 0) > plafond + 30 && (
                    // Trop pour une journée (éval le lendemain) : ce qui rapporte le plus d'abord.
                    <p className="mb-1.5 rounded-lg bg-accent-soft px-3 py-2 text-[13px] leading-snug text-ink">
                      Plus que ton temps visé ce jour-là.{" "}
                      {jour.etapes.some((e) => e.id.startsWith("oeuvre-"))
                        ? "Priorité : l'immeuble et les familles, puis plusieurs manches du quiz « Qui est-ce ? »."
                        : liste.some((e) => e.id === "sujet-blanc")
                          ? `Priorité : rédiger un sujet, puis ${s.reglages?.methodeCours === "flashcards" ? "tes flashcards" : "une manche « Apprendre »"} pour les exemples datés.`
                          : type === "exos"
                          ? "Priorité : un exo type complet, puis les calculs ; le cours seulement là où tu bloques."
                          : `Priorité : les définitions, puis ${s.reglages?.methodeCours === "flashcards" ? "tes flashcards" : "une ou deux manches « Apprendre »"} et l'interro blanche.`}{" "}
                      Se tester rapporte plus que relire.
                    </p>
                  )}
                  <ul>
                    {jour.etapes.map((e) => {
                      const fait = faits.includes(e.id);
                      return (
                        <li key={e.id} className="flex items-center gap-3 border-t border-line py-2.5 first:border-t-0">
                          <button
                            role="checkbox"
                            aria-checked={fait}
                            aria-label={`${e.titre} : ${fait ? "fait" : "à faire"}`}
                            onClick={() => cocher(e.id)}
                            className="flex size-11 shrink-0 items-center justify-center"
                          >
                            <Case coche={fait} />
                          </button>
                          <Link href={e.href} className="group flex min-w-0 flex-1 items-center gap-2">
                            <span className="min-w-0 flex-1">
                              <span className={`block text-[15px] font-medium leading-snug ${fait ? "text-muted line-through" : ""}`}>
                                {e.titre}
                              </span>
                              <span className="block text-[12.5px] leading-snug text-muted">
                                {e.detail} · {e.minutes ? `${e.minutes} min` : "temps déjà compté dans l'autre éval"}
                              </span>
                            </span>
                            <ArrowRight size={16} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </motion.section>
              ))}
              {facultatives.length > 0 && (
                <details className="rounded-[18px] border border-dashed border-line px-4 py-3">
                  <summary className="cursor-pointer text-[15px] font-semibold">
                    Si tu as plus de temps · {pluriel(facultatives.length, "étape")}, environ{" "}
                    {dureeLisible(facultatives.reduce((n, e) => n + e.minutes, 0))}
                    <span className="mt-0.5 block text-[13px] font-normal text-muted">
                      Pas dans ton temps choisi :{" "}
                      {(() => {
                        // Sans le nom du chapitre, deux étapes peuvent se lire pareil : une seule fois.
                        const noms = [
                          ...new Set(
                            facultatives.map((e) =>
                              e.titre.replace(/ · Chap\. \d+ · .*$/, "").replace(/^\p{Lu}/u, (c) => c.toLowerCase()),
                            ),
                          ),
                        ];
                        return noms.slice(0, 3).join(", ") + (noms.length > 3 ? "…" : ".");
                      })()}
                    </span>
                  </summary>
                  <ul className="mt-1">
                    {facultatives.map((e) => {
                      const fait = faits.includes(e.id);
                      return (
                        <li key={e.id} className="flex items-center gap-3 border-t border-line py-2.5 first:border-t-0">
                          <button
                            role="checkbox"
                            aria-checked={fait}
                            aria-label={`${e.titre} : ${fait ? "fait" : "à faire"}`}
                            onClick={() => cocher(e.id)}
                            className="flex size-11 shrink-0 items-center justify-center"
                          >
                            <Case coche={fait} />
                          </button>
                          <Link href={e.href} className="group flex min-w-0 flex-1 items-center gap-2">
                            <span className="min-w-0 flex-1">
                              <span className={`block text-[15px] font-medium leading-snug ${fait ? "text-muted line-through" : ""}`}>
                                {e.titre}
                              </span>
                              <span className="block text-[12.5px] leading-snug text-muted">
                                {e.detail} · {e.minutes ? `${e.minutes} min` : "temps déjà compté dans l'autre éval"}
                              </span>
                            </span>
                            <ArrowRight size={16} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              )}
              <p className="flex items-start gap-2 text-[13px] text-muted">
                <Target size={15} className="mt-0.5 shrink-0" />
                Touche une étape pour l&apos;ouvrir, puis coche-la quand c&apos;est fait. {connecte
                  ? "Ton avancement est gardé sur tous tes appareils."
                  : "Ton avancement est gardé dans ce navigateur (connecte-toi dans « Mes données » pour le retrouver sur tes autres appareils)."}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Case({ coche }: { coche: boolean }) {
  return (
    <span
      className={`flex size-[22px] shrink-0 items-center justify-center rounded-[7px] border-2 transition-colors ${
        coche ? "border-ok bg-ok text-bg" : "border-line"
      }`}
    >
      {coche && <Check size={14} strokeWidth={3} />}
    </span>
  );
}
