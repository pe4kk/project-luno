"use client";

import { Fragment, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight, Check } from "lucide-react";
import { formule } from "@/components/Formule";
import { MotPourMot } from "@/components/MotPourMot";
import { Bouton, Carte, pluriel } from "@/components/ui";
import { importanceDe } from "@/lib/importance";
import { estJugee, passagesDeLecture, type Morceau } from "@/lib/lecture";
import { lienTravail } from "@/lib/liens";
import { estDefinitionDuCours } from "@/lib/parties";
import { useLuno } from "@/lib/store";
import type { Chapitre, Flashcard, Matiere } from "@/lib/types";

/**
 * Trier en lisant (maquette B choisie le 2026-12-12) : la fiche passage par passage, chaque
 * flashcard surlignée là où le cours en parle. Toucher un surlignage ouvre ses cartes : l'élève
 * dit si elles sont essentielles, normales ou secondaires, ou les retire des révisions.
 * Une définition recopiée du cours demande une confirmation avant Secondaire ou Retirer.
 */

const NOMS = ["Secondaire", "Normale", "Essentielle"] as const;

/** Style du surlignage selon l'importance (fond plein et gras, fond, pointillés). */
function classeSurlignage(cartes: Flashcard[]) {
  const restantes = cartes.filter((f) => !f.suspendue);
  if (!restantes.length) return "text-muted line-through decoration-muted/60";
  const imp = Math.max(...restantes.map(importanceDe));
  if (imp === 3) return "rounded-[4px] bg-[color-mix(in_srgb,var(--copper)_34%,transparent)] font-semibold";
  if (imp === 2) return "rounded-[4px] bg-[color-mix(in_srgb,var(--copper)_20%,transparent)]";
  return "border-b-2 border-dotted border-copper";
}

export function LectureActive({ chapitre, matiere, index }: { chapitre: Chapitre; matiere: Matiere; index: number }) {
  const router = useRouter();
  const passages = useMemo(() => passagesDeLecture(chapitre), [chapitre]);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const i = Math.min(passages.length - 1, Math.max(0, index));
  const passage = passages[i];
  const total = chapitre.flashcards.length;
  const jugees = chapitre.flashcards.filter(estJugee).length;
  const ici = passage
    ? [...passage.points.flatMap((p) => p.flatMap((m) => m.cartes ?? [])), ...passage.seules]
    : [];
  const actuelles = (ids: Flashcard[]) => ids.map((f) => chapitre.flashcards.find((x) => x.id === f.id) ?? f);

  const aller = (n: number) => {
    setOuvert(null);
    router.replace(lienTravail({ m: matiere.id, c: chapitre.id, o: "flashcards", v: "lire", f: String(n) }), { scroll: false });
    document.getElementById("lecture-active")?.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const fermer = () => router.replace(lienTravail({ m: matiere.id, c: chapitre.id, o: "flashcards" }), { scroll: false });

  if (!passage) return null;

  return (
    <div id="lecture-active" className="scroll-mt-24">
      <div className="mb-3 flex items-center justify-between gap-3 text-[13.5px] text-muted">
        <button type="button" onClick={fermer} className="inline-flex min-h-10 items-center gap-1 font-semibold hover:text-ink">
          <ArrowLeft size={16} /> Flashcards
        </button>
        <span>
          Passage {i + 1} sur {passages.length}
        </span>
      </div>
      <div className="mb-1 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full rounded-full bg-copper transition-[width] duration-500" style={{ width: `${(jugees / Math.max(1, total)) * 100}%` }} />
      </div>
      <p className="mb-4 text-[13px] text-muted">
        {jugees} sur {pluriel(total, "carte")} triées dans le chapitre. Touche un passage surligné : tombera-t-il ?
      </p>

      <Carte>
        <h3 className="mb-3 font-display text-[19px] leading-snug">{formule(passage.titre)}</h3>
        {passage.points.map((morceaux, pi) => {
          const actif = morceaux.findIndex((_, mi) => ouvert === `${pi}-${mi}`);
          return (
            <Fragment key={pi}>
              <p className="mb-2.5 text-[15.5px] leading-[1.65]">
                {morceaux.map((m, mi) =>
                  m.cartes ? (
                    <Surlignage
                      key={mi}
                      morceau={{ ...m, cartes: actuelles(m.cartes) }}
                      actif={actif === mi}
                      basculer={() => setOuvert(actif === mi ? null : `${pi}-${mi}`)}
                    />
                  ) : (
                    <Fragment key={mi}>{m.texte}</Fragment>
                  ),
                )}
              </p>
              {actif >= 0 && (
                <div className="relative mb-4 mt-1 rounded-2xl border border-line bg-bg p-3.5">
                  {actuelles(morceaux[actif].cartes!).map((f) => (
                    <CarteATrier key={f.id} chapitre={chapitre} carte={f} />
                  ))}
                </div>
              )}
            </Fragment>
          );
        })}
        {ici.length === 0 && (
          <p className="mt-2 text-[14px] text-muted">Pas de carte dans ce passage : lis-le, puis passe au suivant.</p>
        )}
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded-[3px] bg-[color-mix(in_srgb,var(--copper)_34%,transparent)] px-1 font-semibold text-ink">Abc</span>
            Essentielle
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded-[3px] bg-[color-mix(in_srgb,var(--copper)_20%,transparent)] px-1 text-ink">Abc</span>
            Normale
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="border-b-2 border-dotted border-copper text-ink">Abc</span>
            Secondaire
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-1.5 rounded-full bg-accent" /> pas encore triée
          </span>
        </div>
      </Carte>

      {passage.seules.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-[13.5px] font-semibold text-muted">
            {passage.seules.length > 1 ? "Cartes sans passage précis" : "Carte sans passage précis"}
          </p>
          <div className="flex flex-col gap-3">
            {actuelles(passage.seules).map((f) => (
              <div key={f.id} className="rounded-2xl border border-line bg-surface p-3.5">
                <CarteATrier chapitre={chapitre} carte={f} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 flex gap-2">
        {i > 0 && (
          <Bouton variante="contour" onClick={() => aller(i - 1)} aria-label="Passage précédent">
            <ChevronLeft size={16} />
          </Bouton>
        )}
        {i < passages.length - 1 ? (
          <Bouton className="flex-1" onClick={() => aller(i + 1)}>
            Passage suivant <ChevronRight size={16} />
          </Bouton>
        ) : (
          <Bouton className="flex-1" onClick={fermer}>
            <Check size={16} /> Terminer
          </Bouton>
        )}
      </div>
    </div>
  );
}

function Surlignage({ morceau, actif, basculer }: { morceau: Morceau & { cartes: Flashcard[] }; actif: boolean; basculer: () => void }) {
  const aTrier = morceau.cartes.some((f) => !estJugee(f));
  return (
    <span
      role="button"
      tabIndex={0}
      aria-expanded={actif}
      aria-label={`${morceau.texte} : ${pluriel(morceau.cartes.length, "carte")} à trier`}
      onClick={basculer}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          basculer();
        }
      }}
      className={`cursor-pointer px-[1px] [box-decoration-break:clone] [-webkit-box-decoration-break:clone] ${classeSurlignage(morceau.cartes)} ${
        actif ? "outline outline-2 outline-offset-1 outline-accent" : ""
      }`}
    >
      {aTrier ? (
        <>
          {morceau.texte.replace(/\S+$/, "")}
          {/* Le point « pas encore triée » reste collé au dernier mot. */}
          <span className="whitespace-nowrap">
            {morceau.texte.match(/\S+$/)?.[0]}
            <span aria-hidden className="ml-0.5 inline-block size-1.5 -translate-y-1.5 rounded-full bg-accent" />
          </span>
        </>
      ) : (
        morceau.texte
      )}
    </span>
  );
}

function CarteATrier({ chapitre, carte }: { chapitre: Chapitre; carte: Flashcard }) {
  const s = useLuno();
  const [confirmer, setConfirmer] = useState<"secondaire" | "retirer" | null>(null);
  const imp = importanceDe(carte);
  const duCours = estDefinitionDuCours(chapitre, carte);
  const choisir = (v: 1 | 2 | 3) => {
    if (v === 1 && duCours && imp !== 1 && confirmer !== "secondaire") return setConfirmer("secondaire");
    setConfirmer(null);
    s.importanceCarte(chapitre.id, carte.id, v);
  };
  const retirer = () => {
    if (duCours && confirmer !== "retirer") return setConfirmer("retirer");
    setConfirmer(null);
    s.suspendreCarte(chapitre.id, carte.id, true);
  };
  return (
    <div className="[&+&]:mt-4 [&+&]:border-t [&+&]:border-line [&+&]:pt-4">
      <p className={`text-[15px] font-semibold ${carte.suspendue ? "text-muted line-through" : ""}`}>{formule(carte.recto)}</p>
      <p className="mt-0.5 text-[13.5px] leading-snug text-muted">{formule(carte.verso)}</p>
      {duCours && <MotPourMot className="mt-1.5" />}
      {carte.suspendue ? (
        <p className="mt-2.5 text-[13.5px] text-muted">
          Retirée de tes révisions.{" "}
          <button type="button" className="font-semibold text-ink underline" onClick={() => s.suspendreCarte(chapitre.id, carte.id, false)}>
            La remettre
          </button>
        </p>
      ) : (
        <>
          <div role="group" aria-label="Importance de la carte" className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl bg-line/60 p-1">
            {NOMS.map((nom, k) => {
              const v = (k + 1) as 1 | 2 | 3;
              const pris = imp === v;
              return (
                <button
                  key={nom}
                  type="button"
                  aria-pressed={pris}
                  onClick={() => choisir(v)}
                  className={`min-h-10 rounded-[9px] text-[13px] font-semibold transition-colors ${
                    pris ? (v === 3 ? "bg-accent text-on-accent" : "bg-surface text-ink shadow-card") : "text-muted hover:text-ink"
                  }`}
                >
                  {nom}
                </button>
              );
            })}
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-3 text-[12.5px] text-muted">
            <span>{carte.importance === undefined ? "Choisie par Luno" : "Choisie par toi"}</span>
            <button type="button" onClick={retirer} className="min-h-8 underline hover:text-ink">
              Retirer cette carte
            </button>
          </div>
        </>
      )}
      {confirmer && (
        <div className="mt-2.5 rounded-xl bg-accent-soft p-3 text-[13.5px]">
          <p>
            C&apos;est une définition de ton cours, mot pour mot : elle peut tomber telle quelle.{" "}
            {confirmer === "retirer" ? "La retirer quand même ?" : "La passer quand même en Secondaire ?"}
          </p>
          <div className="mt-2 flex gap-2">
            <Bouton variante="contour" className="!min-h-9" onClick={() => (confirmer === "retirer" ? retirer() : choisir(1))}>
              Oui
            </Bouton>
            <Bouton variante="fantome" className="!min-h-9" onClick={() => setConfirmer(null)}>
              Non, la garder
            </Bouton>
          </div>
        </div>
      )}
    </div>
  );
}
