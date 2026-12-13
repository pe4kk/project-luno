"use client";

import { useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { Calculator, ChevronRight, PenLine } from "lucide-react";
import { texteBrut } from "@/components/Formule";
import { Emoji } from "@/components/Emoji";
import { EtatVide, pluriel } from "@/components/ui";
import { encre, useLuno } from "@/lib/store";
import type { Calcul, Chapitre, Probleme } from "@/lib/types";
import { prochainDstDe, trierParDst } from "@/lib/revision";
import { compteARebours } from "@/lib/dates";
import { aDeuxModes, LecteurProbleme, resultatsRedige, vocabulaireDe, corrigesLus } from "./Probleme";
import { LecteurCalcul } from "./Calcul";

/** Liste des éléments (problèmes ou calculs) rangés par chapitre. */
function ParChapitre<T extends { id: string; titre: string }>({
  liste,
  choisir,
  detail,
}: {
  liste: { chapitre: Chapitre; elements: T[] }[];
  choisir: (e: T, c: Chapitre) => void;
  detail: (e: T) => ReactNode;
}) {
  const matieres = useLuno((s) => s.matieres);
  const dsts = useLuno((s) => s.dsts);
  // Les chapitres du prochain DST d'abord, comme dans les autres modes (critique du 2026-11-26).
  const triee = trierParDst(liste.map((l) => ({ ...l, id: l.chapitre.id })), dsts);
  return (
    <div className="flex flex-col gap-6">
      {triee.map(({ chapitre, elements }) => {
        const m = matieres.find((x) => x.id === chapitre.matiereId);
        const dst = prochainDstDe(chapitre.id, dsts);
        return (
          <section key={chapitre.id}>
            <p className="mb-2 text-[13px] font-semibold" style={{ color: encre(m?.couleur ?? "#888") }}>
              <Emoji e={m?.emoji} /> {m?.nom} · <span className="text-ink">{chapitre.titre}</span>
              {dst && (
                <span className="ml-2 whitespace-nowrap rounded-full bg-accent-soft px-2 py-0.5 text-[11.5px] font-bold text-accent">
                  DST {compteARebours(dst.date)}
                </span>
              )}
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {elements.map((e, i) => (
                <motion.button
                  key={e.id}
                  initial={{ opacity: 0, transform: "translate3d(0, 10px, 0)" }}
                  animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
                  transition={{ delay: i * 0.04 }}
                  onClick={() => choisir(e, chapitre)}
                  className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-left shadow-card transition-colors duration-200 hover:border-ink/25"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-semibold leading-snug">{e.titre}</span>
                    <span className="mt-1 block text-[14px] leading-loose text-muted">{detail(e)}</span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-0.5" />
                </motion.button>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** Mode A : problèmes rédigés étape par étape, avec le barème du prof. */
export function ModeProblemes({
  entete,
  occupe,
  initiaux = [],
  suivant = false,
  chrono,
}: {
  entete: ReactNode;
  occupe: (b: boolean) => void;
  initiaux?: string[];
  /** Ouvrir tout de suite un sujet pas encore fait (lien d'un plan de révision). */
  suivant?: boolean;
  /** Durée visée en minutes, à la place de celle du sujet (plan express : 20). */
  chrono?: number;
}) {
  const tous = useLuno((s) => s.chapitres);
  const redige = useLuno((s) => s.redige);
  // Depuis un plan de révision (`?dst=`) : seulement les chapitres de cette éval (tour 2, N2).
  const chapitres = initiaux.length ? tous.filter((c) => initiaux.includes(c.id)) : tous;
  const [choix, setChoix] = useState<{ p: Probleme; c: Chapitre } | null>(() => {
    if (!suivant) return null;
    const faits = resultatsRedige(redige);
    const tousSujets = chapitres.flatMap((c) => (c.problemes ?? []).map((p) => ({ p, c })));
    // Un sujet dont on a lu le corrigé complet n'est plus un sujet « blanc » (tour 6, P12).
    const lus = corrigesLus();
    const libre = ({ p }: { p: Probleme }) => !faits[p.id] && !faits[`${p.id}-dev`];
    return (
      tousSujets.find((x) => libre(x) && !lus.has(x.p.id)) ?? tousSujets.find(libre) ?? tousSujets[0] ?? null
    );
  });
  useEffect(() => occupe(choix !== null), [choix, occupe]);
  if (choix)
    return (
      <LecteurProbleme
        key={choix.p.id}
        probleme={chrono ? { ...choix.p, duree: `${chrono} min` } : choix.p}
        matiereId={choix.c.matiereId}
        vocabulaire={vocabulaireDe(choix.c)}
        quitter={() => setChoix(null)}
      />
    );
  const resultats = resultatsRedige(redige);
  const liste = chapitres
    .filter((c) => c.problemes?.length)
    .map((c) => ({ chapitre: c, elements: c.problemes! }));
  return (
    <div>
      {entete}
      <p className="mb-4 max-w-[640px] text-[14.5px] text-muted">
        Un sujet à rédiger comme sur ta copie, étape par étape (en sciences : données, loi, expression
        littérale, A.N. ; en histoire : problématique, plan, arguments). À chaque étape, tu compares
        avec ce que ton prof attend et tu coches.
      </p>
      {liste.length === 0 ? (
        <EtatVide icone={<PenLine size={26} />} titre="Pas encore de problème" texte="Ils arrivent avec les chapitres publiés." />
      ) : (
        <ParChapitre
          liste={liste}
          choisir={(p, c) => setChoix({ p, c })}
          detail={(p) => {
            // Sujets déjà faits, avec leur meilleur résultat : on sait lequel reste à faire.
            const r = [resultats[p.id], resultats[`${p.id}-dev`]].filter(Boolean);
            const fait = r.length
              ? ` · Fait · ${r.map((x) => `${String(x!.score).replace(".", ",")}/${x!.total}`).join(" et ")}`
              : "";
            if (aDeuxModes(p)) return `Plan détaillé ou copie développée${p.duree ? ` · ${p.duree}` : ""}${fait}`;
            return `${pluriel(p.etapes.length, "étape")} · ${String(p.etapes.reduce((t, e) => t + (e.points ?? 1), 0)).replace(".", ",")} pts${p.duree ? ` · ${p.duree}` : ""}${fait}`;
          }}
        />
      )}
    </div>
  );
}

/** Mode C : calculs à valeurs changeantes, vérifiés (valeur, unité, chiffres significatifs). */
export function ModeCalculs({
  entete,
  occupe,
  initiaux = [],
}: {
  entete: ReactNode;
  occupe: (b: boolean) => void;
  initiaux?: string[];
}) {
  const tous = useLuno((s) => s.chapitres);
  // Depuis un plan de révision (`?dst=`) : les calculs de cette éval seulement (tour 3, R6).
  const avecCalculs = tous.filter((c) => initiaux.includes(c.id) && c.calculs?.length);
  const chapitres = avecCalculs.length ? avecCalculs : tous;
  const [choix, setChoix] = useState<Calcul | null>(null);
  useEffect(() => occupe(choix !== null), [choix, occupe]);
  if (choix) return <LecteurCalcul key={choix.id} calcul={choix} quitter={() => setChoix(null)} />;
  const liste = chapitres
    .filter((c) => c.calculs?.length)
    .map((c) => ({ chapitre: c, elements: c.calculs! }));
  return (
    <div>
      {entete}
      <p className="mb-4 max-w-[640px] text-[14.5px] text-muted">
        La même situation avec de nouveaux nombres à chaque fois. Luno vérifie ta valeur, ton unité et tes
        chiffres significatifs.
      </p>
      {liste.length === 0 ? (
        <EtatVide icone={<Calculator size={26} />} titre="Pas encore de calcul" texte="Ils arrivent avec les chapitres publiés." />
      ) : (
        <ParChapitre liste={liste} choisir={(c) => setChoix(c)} detail={(c) => `Calcule ${texteBrut(c.inconnue)}, en ${c.unite}`} />
      )}
    </div>
  );
}
