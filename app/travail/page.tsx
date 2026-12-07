"use client";

import { Suspense, useLayoutEffect, useRef, useState } from "react";
import { QUOTA_NOUVELLES, cartesEnAvance, cartesRateesAujourdhui, revisionDuJour as revisionDuJour2 } from "@/lib/revision";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronRight,
  FileText,
  Layers,
  Pencil,
  Plus,
  Trash2,
  BarChart3,
} from "lucide-react";
import { COULEURS, EMOJIS, encre, estDue, pastel, useLuno } from "@/lib/store";
import type { Matiere } from "@/lib/types";
import { lienTravail } from "@/lib/liens";
import { classePastille, usePastille } from "@/lib/pastille";
import {
  Bouton,
  BoutonIcone,
  Champ,
  EnTete,
  EtatVide,
  Fenetre,
  classeSaisie,
  pluriel,
} from "@/components/ui";
import { VueChapitre } from "@/components/travail/VueChapitre";
import { Revision } from "@/components/travail/Revision";
import { VueNotes } from "@/components/travail/Notes";
import { VueBac } from "@/components/travail/Bac";
import { VueErreurs } from "@/components/travail/Erreurs";
import { Emoji } from "@/components/Emoji";

const glisse = {
  // En `transform` plutôt qu'en x : le navigateur l'anime seul, sans le fil principal.
  initial: { opacity: 0, transform: "translate3d(24px, 0, 0)" },
  animate: { opacity: 1, transform: "translate3d(0px, 0, 0)" },
  exit: { opacity: 0, transform: "translate3d(-24px, 0, 0)" },
  transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const },
};

export default function Page() {
  return (
    <Suspense>
      <Travail />
    </Suspense>
  );
}

function Travail() {
  const s = useLuno();
  const router = useRouter();
  const params = useSearchParams();
  const { matieres, chapitres } = s;
  const matiere = matieres.find((m) => m.id === params.get("m")) ?? null;
  const chapitre =
    chapitres.find(
      (c) => c.id === params.get("c") && c.matiereId === matiere?.id,
    ) ?? null;
  const revisionDuJour = params.get("r") === "tout";
  // Révisions sur mesure, lancées depuis les statistiques.
  const surMesure = params.get("r") === "ratees" ? "ratees" : params.get("r") === "avance" ? "avance" : null;
  // « Préparer » un DST depuis l'accueil : toutes les cartes de ses chapitres.
  const dstRevise = s.dsts.find((d) => d.id === params.get("r"));
  const quota = s.reglages?.nouvellesParJour ?? QUOTA_NOUVELLES;
  const duJour = revisionDuJour2(chapitres, s.dsts, s.jour, quota);
  // L'onglet « Bac » (épreuve anticipée) n'existe que dans la matière Français.
  const avecBac = matiere?.nom === "Français";
  const o = params.get("o");
  const ongletMatiere =
    o === "erreurs" ? "erreurs" : o === "notes" ? "notes" : o === "bac" && avecBac ? "bac" : "chapitres";
  const compact = ongletMatiere !== "chapitres";
  // Dans un texte ou une œuvre du Bac, sur téléphone, l'en-tête de matière et ses onglets
  // disparaissent : le fil d'Ariane du Bac suffit, et le texte commence dès le premier écran
  // (évaluation exigeante, tours 1 et 2, P12).
  const lecture = ongletMatiere === "bac" && Boolean(params.get("t"));
  const cacheEnLecture = lecture ? "max-lg:hidden" : "";
  const { conteneur: ongletsMatiereConteneur, pastille: ongletsMatierePastille } = usePastille(`${matiere?.id}-${ongletMatiere}`);

  // Changer de sous-onglet (Chapitres ↔ Erreurs…) : l'en-tête passe de grand à une ligne.
  // Sans transition, tout sautait d'un coup (vidéo du 2026-12-07). Technique FLIP en
  // transform, opacity et clip-path seulement : le fond de l'en-tête se replie (clip-path),
  // son texte revient en fondu, les onglets glissent de leur ancienne place, le contenu suit.
  const enteteRef = useRef<HTMLDivElement>(null);
  const fondEnteteRef = useRef<HTMLSpanElement>(null);
  const contenuMatiereRef = useRef<HTMLDivElement>(null);
  const emojiRef = useRef<HTMLDivElement>(null);
  const titreRef = useRef<HTMLHeadingElement>(null);
  const boutonsRef = useRef<HTMLDivElement>(null);
  const sousTitreRef = useRef<HTMLParagraphElement>(null);
  type Boite = { x: number; y: number; h: number };
  const avantEntete = useRef<{
    m?: string; o: string; compact: boolean; h: number; haut: number;
    emoji?: Boite; titre?: Boite; boutons?: Boite;
  } | null>(null);
  useLayoutEffect(() => {
    const e = enteteRef.current;
    if (!e) {
      avantEntete.current = null;
      return;
    }
    const onglets = e.nextElementSibling as HTMLElement | null;
    const h = e.getBoundingClientRect().height;
    const haut = onglets ? onglets.getBoundingClientRect().top + window.scrollY : 0;
    const re = e.getBoundingClientRect();
    const boite = (el: HTMLElement | null): Boite | undefined => {
      if (!el) return undefined;
      const r = el.getBoundingClientRect();
      return { x: r.left - re.left, y: r.top - re.top, h: r.height };
    };
    const emoji = boite(emojiRef.current);
    const titre = boite(titreRef.current);
    const boutons = boite(boutonsRef.current);
    const a = avantEntete.current;
    avantEntete.current = { m: matiere?.id, o: ongletMatiere, compact, h, haut, emoji, titre, boutons };
    if (!a || a.m !== matiere?.id || a.o === ongletMatiere) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const doux = { duration: 440, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
    const dy = a.compact !== compact ? a.haut - haut : 0;
    const fond = fondEnteteRef.current;
    if (dy && fond && a.h && h) {
      fond.getAnimations().forEach((x) => x.cancel());
      const max = Math.max(a.h, h);
      fond.style.height = `${max}px`;
      const clip = (H: number) => `inset(0px 0px ${max - H}px 0px round 18px)`;
      const anim = fond.animate([{ clipPath: clip(a.h) }, { clipPath: clip(h) }], doux);
      const finir = () => {
        fond.style.height = "";
      };
      anim.onfinish = finir;
      anim.oncancel = finir;
      // L'emoji et le titre rétrécissent ou grandissent depuis leur ancienne place, le crayon
      // et la poubelle glissent : rien ne disparaît pour réapparaître ailleurs.
      const glisser = (el: HTMLElement | null, de?: Boite, vers?: Boite, echelle = false) => {
        if (!el || !de || !vers || !vers.h) return;
        const k = echelle ? de.h / vers.h : 1;
        el.style.transformOrigin = "0 0";
        el.animate(
          [
            { transform: `translate3d(${de.x - vers.x}px, ${de.y - vers.y}px, 0) scale(${k})` },
            { transform: "translate3d(0, 0, 0) scale(1)" },
          ],
          doux,
        );
      };
      glisser(emojiRef.current, a.emoji, emoji, true);
      glisser(titreRef.current, a.titre, titre, true);
      glisser(boutonsRef.current, a.boutons, boutons);
      sousTitreRef.current?.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: 260, delay: 160, easing: "ease-out", fill: "backwards" },
      );
      onglets?.animate(
        [{ transform: `translate3d(0, ${dy}px, 0)` }, { transform: "translate3d(0, 0, 0)" }],
        doux,
      );
    }
    contenuMatiereRef.current?.animate(
      [
        { opacity: 0, transform: `translate3d(0, ${dy + 10}px, 0)` },
        { opacity: 1, transform: "translate3d(0, 0, 0)" },
      ],
      { ...doux, duration: 400 },
    );
  });

  // Fenêtre de matière : `true` pour une création, la matière pour une modification.
  const [fenetre, setFenetre] = useState<Matiere | true | null>(null);
  const [titreChapitre, setTitreChapitre] = useState("");

  if (surMesure) {
    const cartes = surMesure === "ratees" ? cartesRateesAujourdhui(chapitres, s.revisions ?? []) : cartesEnAvance(chapitres, 3);
    return (
      <div>
        <EnTete
          titre={surMesure === "ratees" ? "Les cartes ratées aujourd'hui" : "Réviser en avance"}
          sousTitre={
            surMesure === "ratees"
              ? "Une deuxième chance avant de dormir : tes réponses comptent comme d'habitude."
              : "Les cartes prévues dans les 3 prochains jours. Utile la veille d'un contrôle ; sinon, mieux vaut attendre leur jour."
          }
        />
        {cartes.length > 0 ? (
          <Revision cartes={cartes} terminer={() => router.push("/statistiques")} />
        ) : (
          <EtatVide icone={<Check size={26} />} titre="Rien à revoir ici" texte="Aucune carte ne correspond pour l'instant." />
        )}
      </div>
    );
  }
  if (revisionDuJour || dstRevise) {
    const deDst = dstRevise
      ? chapitres.filter((c) => dstRevise.chapitreIds.includes(c.id))
      : [];
    const duesDst = deDst.flatMap((c) =>
      c.flashcards.filter(estDue).map((f) => ({ chapitreId: c.id, carteId: f.id })),
    );
    // Rien de dû pour ce DST : on repasse quand même toutes ses cartes.
    const toutesDues = dstRevise
      ? duesDst.length
        ? duesDst
        : deDst.flatMap((c) => c.flashcards.map((f) => ({ chapitreId: c.id, carteId: f.id })))
      : duJour.cartes;
    // « Réviser 17 flashcards (sur 51) » d'un planning : les cartes déjà commencées d'abord, puis
    // des nouvelles, jusqu'au nombre du jour (`&n=`).
    const n = Number(params.get("n"));
    const niveau = (x: { chapitreId: string; carteId: string }) =>
      chapitres.find((c) => c.id === x.chapitreId)?.flashcards.find((f) => f.id === x.carteId)?.niveau ?? 0;
    const dues =
      dstRevise && n > 0 ? [...toutesDues].sort((a, b) => Number(niveau(b) > 0) - Number(niveau(a) > 0)).slice(0, n) : toutesDues;
    return (
      <div>
        <EnTete
          titre={dstRevise ? `Préparer : ${dstRevise.titre}` : "Révision du jour"}
          sousTitre={
            dstRevise
              ? `Les cartes de ${pluriel(deDst.length, "chapitre")} au programme.`
              : duJour.plusTard
                ? `Tes cartes à revoir, et ${quota} nouvelles au plus par jour : ${pluriel(duJour.plusTard, "nouvelle carte", "nouvelles cartes")} t'attendent les jours suivants.`
                : "Toutes tes cartes à revoir, toutes matières confondues."
          }
        />
        {dues.length > 0 ? (
          <Revision cartes={dues} terminer={() => router.push("/")} />
        ) : (
          <EtatVide
            icone={<Check size={26} />}
            titre="Rien à revoir aujourd'hui"
            texte="Tes cartes reviendront d'elles-mêmes quand il sera temps de les revoir."
            action={
              <Bouton onClick={() => router.push("/travail")}>
                Voir mes matières
              </Bouton>
            }
          />
        )}
      </div>
    );
  }

  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        {chapitre && matiere ? (
          <motion.div key={chapitre.id} {...glisse}>
            <VueChapitre
              matiere={matiere}
              chapitre={chapitre}
              onglet={params.get("o")}
            />
          </motion.div>
        ) : matiere ? (
          <motion.div key={matiere.id} {...glisse}>
            <Link
              href="/travail"
              className={`-ml-1 mb-2 inline-flex min-h-11 items-center gap-1.5 px-1 text-[14px] font-semibold text-muted transition-colors hover:text-ink ${cacheEnLecture}`}
            >
              <ArrowLeft size={16} /> Toutes les matières
            </Link>
            <div
              ref={enteteRef}
              data-aligne-panneau
              className={`relative flex justify-between gap-3 ${cacheEnLecture} ${
                // Dans un sous-onglet, l'en-tête se réduit à une ligne : le contenu (un poème,
                // ses erreurs) commence dès le premier écran du téléphone.
                compact ? "mb-4 items-center px-4 py-2.5 sm:px-5" : "mb-6 items-start p-6 sm:p-8"
              }`}
            >
              <span
                ref={fondEnteteRef}
                aria-hidden
                className="absolute inset-x-0 top-0 h-full rounded-[18px]"
                style={{ background: pastel(matiere.couleur, 16) }}
              />
              <div className={compact ? "relative flex min-w-0 items-center gap-2.5" : "relative min-w-0"}>
                <div ref={emojiRef} className={compact ? "w-fit text-[24px] leading-none" : "w-fit text-[44px] leading-none"}>
                  <Emoji e={matiere.emoji} />
                </div>
                <h1
                  ref={titreRef}
                  className={compact ? "truncate text-[22px] leading-tight" : "mt-3 text-[34px] leading-tight sm:text-[44px]"}
                  style={{ color: encre(matiere.couleur) }}
                >
                  {matiere.nom}
                </h1>
                {!compact && (
                  <p ref={sousTitreRef} className="mt-1 text-[15px] text-ink/70">
                    {pluriel(
                      chapitres.filter((c) => c.matiereId === matiere.id).length,
                      "chapitre",
                    )}
                  </p>
                )}
              </div>
              <div ref={boutonsRef} className="relative flex shrink-0">
                <BoutonIcone
                  label="Modifier la matière"
                  className="!text-ink/70"
                  onClick={() => setFenetre(matiere)}
                >
                  <Pencil size={17} />
                </BoutonIcone>
                <BoutonIcone
                  label="Supprimer la matière"
                  className="!text-ink/70 hover:!text-bad"
                  onClick={() => {
                    s.supprimerMatiere(matiere.id);
                    router.replace("/travail");
                  }}
                >
                  <Trash2 size={17} />
                </BoutonIcone>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Contenu de la matière"
              ref={ongletsMatiereConteneur}
              className={`relative mb-5 inline-flex max-w-full overflow-x-auto rounded-full border border-line bg-surface p-1 shadow-card [scrollbar-width:none] ${cacheEnLecture}`}
            >
              <span ref={ongletsMatierePastille} className={`${classePastille} rounded-full bg-ink`} />
              {[
                { id: "chapitres", label: "Chapitres" },
                {
                  id: "erreurs",
                  court: "Erreurs",
                  label: `Mes erreurs${
                    s.erreurs.some((e) => e.matiereId === matiere.id)
                      ? ` (${s.erreurs.filter((e) => e.matiereId === matiere.id).length})`
                      : ""
                  }`,
                },
                {
                  id: "notes",
                  label: `Notes${
                    s.notes.some((n) => n.matiereId === matiere.id)
                      ? ` (${s.notes.filter((n) => n.matiereId === matiere.id).length})`
                      : ""
                  }`,
                },
                ...(avecBac ? [{ id: "bac", label: "Bac" }] : []),
              ].map((o) => {
                const actif = ongletMatiere === o.id;
                return (
                  <button
                    key={o.id}
                    role="tab"
                    aria-selected={actif}
                    data-actif={actif}
                    onClick={() =>
                      router.replace(
                        lienTravail({ m: matiere.id, o: o.id === "chapitres" ? undefined : o.id }),
                        { scroll: false },
                      )
                    }
                    className={`relative min-h-10 shrink-0 whitespace-nowrap rounded-full px-2.5 text-[13px] min-[360px]:px-3 min-[360px]:text-[14.5px] min-[420px]:px-3.5 sm:px-4 font-semibold transition-colors duration-300 ${
                      actif ? "text-bg" : "text-muted hover:text-ink"
                    }`}
                  >
                    {"court" in o && o.court ? (
                      <>
                        <span className="relative max-[419px]:hidden">{o.label}</span>
                        <span className="relative min-[420px]:hidden">{o.label.replace("Mes erreurs", o.court)}</span>
                      </>
                    ) : (
                      <span className="relative">{o.label}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div ref={contenuMatiereRef}>
            {ongletMatiere === "erreurs" ? (
              <VueErreurs matiere={matiere} />
            ) : ongletMatiere === "notes" ? (
              <VueNotes matiere={matiere} noteId={params.get("n")} />
            ) : ongletMatiere === "bac" ? (
              <VueBac matiere={matiere} texteId={params.get("t")} vue={params.get("v")} perso={params.get("p")} sujet={params.get("s")} />
            ) : (
            <>
            <form
              className="mb-5 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!titreChapitre.trim()) return;
                s.ajouterChapitre(matiere.id, titreChapitre.trim());
                setTitreChapitre("");
              }}
            >
              <input
                aria-label="Titre du nouveau chapitre"
                required
                className={classeSaisie + " !bg-surface"}
                placeholder="Titre du nouveau chapitre"
                value={titreChapitre}
                onChange={(e) => setTitreChapitre(e.target.value)}
              />
              <Bouton
                type="submit"
                className="shrink-0"
              >
                <Plus size={17} /> Ajouter
              </Bouton>
            </form>

            <div className="flex flex-col gap-3">
              {chapitres
                .filter((c) => c.matiereId === matiere.id)
                .map((c, i) => {
                  const dues = duJour.parChapitre[c.id] ?? 0;
                  return (
                    <motion.div
                      key={c.id}
                      initial={{ opacity: 0, transform: "translate3d(0, 10px, 0)" }}
                      animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
                      whileHover={{ x: 4 }}
                    >
                      <Link
                        href={lienTravail({ m: matiere.id, c: c.id })}
                        className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5"
                      >
                        <span
                          className="flex size-11 shrink-0 items-center justify-center rounded-xl font-display text-[18px]"
                          style={{
                            background: pastel(matiere.couleur, 16),
                            color: encre(matiere.couleur),
                          }}
                        >
                          {i + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 text-[16px] font-semibold leading-snug sm:text-[17px]">
                            {c.titre}
                          </span>
                          <span className="mt-0.5 flex flex-wrap gap-x-4 text-[13px] text-muted">
                            <span className="flex items-center gap-1">
                              <FileText size={13} />{" "}
                              {c.documents.length > 0
                                ? pluriel(c.documents.length, "document")
                                : c.cours.trim()
                                  ? "Cours ajouté"
                                  : "Pas de cours"}
                            </span>
                            <span className="flex items-center gap-1">
                              <Layers size={13} />{" "}
                              {pluriel(c.flashcards.length, "flashcard")}
                            </span>
                          </span>
                        </span>
                        {dues > 0 && (
                          <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-1 text-[12px] font-semibold text-accent">
                            {dues} à revoir
                          </span>
                        )}
                        <ChevronRight
                          size={20}
                          className="shrink-0 text-muted transition-transform group-hover:translate-x-1"
                        />
                      </Link>
                    </motion.div>
                  );
                })}
              {chapitres.every((c) => c.matiereId !== matiere.id) && (
                <p className="rounded-2xl border border-dashed border-ink/20 p-6 text-center text-[14.5px] text-muted">
                  Aucun chapitre pour l&apos;instant. Ajoute le premier
                  ci-dessus.
                </p>
              )}
            </div>
            </>
            )}
            </div>
          </motion.div>
        ) : (
          <motion.div key="matieres" {...glisse}>
            <EnTete
              titre="Matières"
              sousTitre="Tes matières, leurs chapitres, tes cours, flashcards et fiches."
              action={
                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/statistiques"
                    className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-line bg-surface px-4 text-[14.5px] font-medium transition-colors hover:border-ink/30"
                  >
                    <BarChart3 size={17} /> Statistiques
                  </Link>
                  <Bouton onClick={() => setFenetre(true)}>
                    <Plus size={17} /> Nouvelle matière
                  </Bouton>
                </div>
              }
            />
            {matieres.length === 0 ? (
              <EtatVide
                icone={<BookOpen size={26} />}
                titre="Aucune matière"
                texte="Crée ta première matière. Les chapitres publiés apparaissent aussi ici tout seuls."
                action={
                  <>
                    <Bouton onClick={() => setFenetre(true)}>
                      Créer une matière
                    </Bouton>
                  </>
                }
              />
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                {matieres.map((m, i) => {
                  const chaps = chapitres.filter((c) => c.matiereId === m.id);
                  const nbCartes = chaps.reduce(
                    (n, c) => n + c.flashcards.length,
                    0,
                  );
                  return (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, transform: "translate3d(0, 16px, 0)" }}
                      animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
                      transition={{ delay: i * 0.05, duration: 0.4 }}
                      whileHover={{ y: -5 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Link
                        href={lienTravail({ m: m.id })}
                        className="relative block h-full overflow-hidden rounded-[18px] p-4 shadow-card transition-shadow hover:shadow-pop sm:p-6"
                        style={{ background: pastel(m.couleur, 15) }}
                      >
                        <span
                          className="absolute -right-8 -top-8 size-24 rounded-full opacity-25 sm:size-32"
                          style={{ background: m.couleur }}
                        />
                        <span className="relative block text-[30px] leading-none sm:text-[38px]">
                          <Emoji e={m.emoji} />
                        </span>
                        <span
                          className="relative mt-6 block hyphens-auto break-words font-display text-[18px] leading-tight sm:mt-10 sm:text-[24px]"
                          style={{ color: encre(m.couleur) }}
                        >
                          {m.nom}
                        </span>
                        <span className="relative mt-1 block text-[12.5px] text-ink/70 sm:text-[13.5px]">
                          {pluriel(chaps.length, "chapitre")}
                          <span className="hidden sm:inline">
                            {" "}
                            · {pluriel(nbCartes, "flashcard")}
                          </span>
                          <span className="block sm:hidden">
                            {pluriel(nbCartes, "flashcard")}
                          </span>
                        </span>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {fenetre && (
        <FenetreMatiere
          key={fenetre === true ? "nouvelle" : fenetre.id}
          matiere={fenetre === true ? null : fenetre}
          fermer={() => setFenetre(null)}
        />
      )}
    </>
  );
}

function FenetreMatiere({
  matiere,
  fermer,
}: {
  matiere: Matiere | null;
  fermer: () => void;
}) {
  const ajouter = useLuno((s) => s.ajouterMatiere);
  const modifier = useLuno((s) => s.modifierMatiere);
  const [nom, setNom] = useState(matiere?.nom ?? "");
  const [couleur, setCouleur] = useState(matiere?.couleur ?? COULEURS[0]);
  const [emoji, setEmoji] = useState(matiere?.emoji ?? EMOJIS[0]);

  return (
    <Fenetre
      ouverte
      fermer={fermer}
      titre={matiere ? "Modifier la matière" : "Nouvelle matière"}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!nom.trim()) return;
          const m = { nom: nom.trim(), couleur, emoji };
          if (matiere) modifier(matiere.id, m);
          else ajouter(m);
          fermer();
        }}
      >
        <Champ label="Nom">
          <input
            autoFocus
            required
            className={classeSaisie}
            placeholder="Ex. Mathématiques"
            value={nom}
            onChange={(e) => setNom(e.target.value)}
          />
        </Champ>
        <div>
          <span className="mb-1.5 block text-[13px] font-semibold text-muted">
            Couleur
          </span>
          <div
            className="flex flex-wrap gap-1"
            role="radiogroup"
            aria-label="Couleur"
          >
            {COULEURS.map((c, i) => (
              <button
                type="button"
                key={c}
                role="radio"
                aria-checked={couleur === c}
                aria-label={`Couleur ${i + 1}`}
                onClick={() => setCouleur(c)}
                className="flex size-11 items-center justify-center rounded-full"
              >
                <span
                  className="size-8 rounded-full transition-transform"
                  style={{
                    background: c,
                    boxShadow:
                      couleur === c
                        ? `0 0 0 3px var(--surface), 0 0 0 5px ${c}`
                        : undefined,
                    transform: couleur === c ? "scale(1.05)" : undefined,
                  }}
                />
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-1.5 block text-[13px] font-semibold text-muted">
            Symbole
          </span>
          <div
            className="flex flex-wrap gap-1"
            role="radiogroup"
            aria-label="Symbole"
          >
            {EMOJIS.map((e) => (
              <button
                type="button"
                key={e}
                role="radio"
                aria-checked={emoji === e}
                aria-label={e === "🇬🇧" ? "Drapeau britannique" : e === "🇪🇸" ? "Drapeau espagnol" : `Symbole ${e}`}
                onClick={() => setEmoji(e)}
                className={`size-11 rounded-xl text-[20px] transition-all ${
                  emoji === e
                    ? "bg-accent-soft ring-2 ring-accent"
                    : "hover:bg-ink/5"
                }`}
              >
                <Emoji e={e} />
              </button>
            ))}
          </div>
        </div>
        <Bouton type="submit" className="mt-1 self-end">
          {matiere ? "Enregistrer" : "Créer"}
        </Bouton>
      </form>
    </Fenetre>
  );
}
