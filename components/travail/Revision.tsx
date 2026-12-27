"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { Check, ChevronDown, EyeOff, HelpCircle, Undo2, X } from "lucide-react";
import { comparer } from "@/lib/apprendre";
import { garderSeance, oublierSeance, repriseFaite, seanceAReprendre } from "@/lib/reprise";
import { contexteCarte, estDefinitionDuCours, joursReussis } from "@/lib/parties";
import { MotPourMot } from "@/components/MotPourMot";
import { chargeParJour, cleCarte, encre, estSangsue, limiteAvantEval, optionsDe, pastel, prochaineRevision, useLuno, type NoteCarte } from "@/lib/store";
import { FenetreExplication } from "./Explications";
import { Bouton, BoutonIcone, ZoneAction, pluriel } from "@/components/ui";
import { formule } from "@/components/Formule";
import { DessinSchema } from "@/components/Schema";
import { Emoji } from "@/components/Emoji";
import { Curseur } from "@/components/Curseur";
import { importanceDe } from "@/lib/importance";

/** Mélange de Fisher-Yates : chaque ordre a la même chance. */
function melanger<T>(liste: T[]): T[] {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

const NOTES: { note: NoteCarte; label: string; classe: string }[] = [
  { note: 0, label: "À revoir", classe: "!border-bad/40 !text-bad hover:!bg-bad/10" },
  { note: 1, label: "Difficile", classe: "!bg-ink/10 !text-ink hover:!bg-ink/15" },
  // Thème clair : dégradé cuivré de la pastille d'onglet (choisi le 2026-11-16, la
  // terracotta tirait trop sur le rouge) ; thème sombre inchangé (globals.css).
  { note: 2, label: "Je savais", classe: "bouton-je-savais hover:!opacity-90" },
  { note: 3, label: "Facile", classe: "!bg-ok/15 !text-ok hover:!bg-ok/25" },
];
const delai = (j: number) => (j === 0 ? "tout à l'heure" : j === 1 ? "demain" : j < 30 ? `${j} j` : `${Math.round(j / 30)} mois`);

export type CarteARevoir = { chapitreId: string; carteId: string };
/** `retour` : carte ratée qui repasse une fois, quelques cartes plus loin, dans la même séance. */
type Passage = CarteARevoir & { retour?: boolean };

/** Écran d'ordinateur (≥ 1024 px) : la carte et son schéma s'agrandissent. */
function useGrandEcran() {
  return useSyncExternalStore(
    (f) => {
      const mq = window.matchMedia("(min-width: 1024px)");
      mq.addEventListener("change", f);
      return () => mq.removeEventListener("change", f);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => false,
  );
}

export function Revision({
  cartes,
  terminer,
}: {
  cartes: CarteARevoir[];
  terminer: () => void;
}) {
  const { chapitres, matieres, dsts, revisions, noterFlashcard, annulerRevision, suspendreCarte, importanceCarte, reglages } = useLuno();
  // Délais affichés sous les boutons : mêmes réglages et même étalement que la vraie réponse.
  const options = useMemo(() => ({ ...optionsDe(reglages), charge: chargeParJour(chapitres) }), [reglages, chapitres]);
  const grandEcran = useGrandEcran();
  const [explication, setExplication] = useState<string | null>(null);
  // Pour « Annuler » : l'état de la séance avant chaque réponse ou suspension.
  // `enregistree` : la réponse a été notée dans la répétition espacée (pas pour un retour).
  type Etape = { index: number; sues: number; ratees: number; paquet: Passage[]; quoi: "reponse" | "suspension"; enregistree: boolean; chapitreId: string; carteId: string };
  const [historique, setHistorique] = useState<Etape[]>([]);
  const memoriser = (quoi: Etape["quoi"], enregistree: boolean) =>
    courant &&
    setHistorique((h) => [...h.slice(-29), { index, sues, ratees, paquet, quoi, enregistree, chapitreId: courant.chapitreId, carteId: courant.carteId }]);
  /** Annule la dernière réponse (ou suspension) : la carte revient, comme avant. */
  const annuler = () => {
    const e = historique[historique.length - 1];
    if (!e) return;
    if (e.quoi === "reponse" && e.enregistree) annulerRevision();
    if (e.quoi === "suspension") suspendreCarte(e.chapitreId, e.carteId, false);
    setHistorique((h) => h.slice(0, -1));
    setPaquet(e.paquet);
    setSues(e.sues);
    setRatees(e.ratees);
    setIndex(e.index);
    setRetournee(e.quoi === "reponse");
    setEssai("");
  };
  const suspendre = () => {
    if (!courant) return;
    memoriser("suspension", false);
    suspendreCarte(courant.chapitreId, courant.carteId, true);
    setRetournee(false);
    setEssai("");
    setIndex((i) => i + 1);
  };
  // Le paquet est mélangé, puis figé, au début de chaque séance (demandé le 2026-11-14) :
  // les cartes ne reviennent jamais dans le même ordre.
  // Une carte publiée dans deux chapitres (« Référentiel ») ne passe qu'une fois.
  // Après « Recharger » (nouvelle version), la séance reprend là où elle en était (lib/reprise.ts).
  const [reprise] = useState(() => seanceAReprendre());
  const [paquet, setPaquet] = useState<Passage[]>(() => {
    if (reprise) return reprise.paquet;
    const vues = new Set<string>();
    return melanger(
      cartes.filter((x) => {
        const f = chapitres.find((c) => c.id === x.chapitreId)?.flashcards.find((k) => k.id === x.carteId);
        if (!f) return true;
        const cle = cleCarte(f);
        if (vues.has(cle)) return false;
        vues.add(cle);
        return true;
      }),
    );
  });
  const [index, setIndex] = useState(reprise?.index ?? 0);
  const [retournee, setRetournee] = useState(false);
  const [essai, setEssai] = useState("");
  const [sues, setSues] = useState(reprise?.sues ?? 0);
  // Cartes ratées (« À revoir ») : les seules qui restent vraiment pour aujourd'hui.
  const [ratees, setRatees] = useState(reprise?.ratees ?? 0);
  // Nombre de cartes de la séance, sans les retours.
  const [total] = useState(() => reprise?.total ?? paquet.length);
  useEffect(() => {
    if (reprise) repriseFaite();
  }, [reprise]);
  // La séance est notée à chaque réponse, pour la reprendre après « Recharger ».
  useEffect(() => {
    if (index >= paquet.length) oublierSeance();
    else garderSeance({ cartes, paquet, index, sues, ratees, total });
  }, [cartes, paquet, index, sues, ratees, total]);

  const courant = paquet[index];
  const chapitre =
    courant && chapitres.find((c) => c.id === courant.chapitreId);
  const carte = chapitre?.flashcards.find((f) => f.id === courant.carteId);
  // La veille de l'éval de son chapitre au plus tard (demandé le 2026-11-30).
  const avantEval = carte ? limiteAvantEval(carte, chapitres, dsts) : undefined;
  const optionsCarte = { ...options, limite: avantEval?.jours };
  // Le passage de la fiche, ouvert d'office pour une carte ratée qui revient.
  const [ouvertPour, setOuvertPour] = useState<string | null>(null);
  const contexte = carte && chapitre ? contexteCarte(chapitre.fiche, carte) : null;
  const contexteOuvert = carte ? (ouvertPour === carte.id ? true : ouvertPour === `x${carte.id}` ? false : !!courant?.retour) : false;
  const reussis = carte ? Math.min(3, joursReussis(revisions ?? [], cleCarte(carte))) : 0;
  const verifie = carte && essai.trim() ? comparer(essai, carte.verso, carte.recto) : null;
  const matiere = chapitre && matieres.find((m) => m.id === chapitre.matiereId);
  const couleur = matiere?.couleur ?? "#b5573d";
  const fini = index >= paquet.length;

  // Le raccourci clavier appelle toujours la dernière version de `repondre`.
  const repondreRef = useRef<(n: NoteCarte) => void>(() => {});
  // Fonction simple (pas de useCallback) : elle lit l'état de la séance à jour.
  const repondre = (note: NoteCarte) => {
      if (!courant) return;
      memoriser("reponse", !courant.retour);
      // Le retour ne compte pas une deuxième fois dans la répétition espacée : il sert
      // seulement à revoir la carte tant qu'elle est fraîche.
      if (!courant.retour) {
        const revient = carte && prochaineRevision(carte, note, optionsCarte).intervalle === 0;
        noterFlashcard(courant.chapitreId, courant.carteId, note);
        // « Difficile » n'est pas « su du premier coup ».
        if (note >= 2) setSues((n) => n + 1);
        if (note === 0) setRatees((n) => n + 1);
        if (revient)
          setPaquet((l) => {
            const ou = Math.min(index + 4, l.length);
            return [...l.slice(0, ou), { ...courant, retour: true }, ...l.slice(ou)];
          });
      }
      setRetournee(false);
      setEssai("");
      setIndex((i) => i + 1);
  };

  useEffect(() => {
    repondreRef.current = repondre;
  });

  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (fini) return;
      // On écrit sa réponse : les touches (espace, chiffres) vont dans le champ.
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setRetournee((r) => !r);
      } else if (retournee && e.key === "ArrowRight") repondreRef.current(2);
      else if (retournee && e.key === "ArrowLeft") repondreRef.current(0);
      else if (retournee && ["1", "2", "3", "4"].includes(e.key)) repondreRef.current((Number(e.key) - 1) as NoteCarte);
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [fini, retournee]);

  if (fini) {
    // Le message suit les délais choisis (tour 5, T1) : « Difficile » revient demain, pas
    // aujourd'hui, et une carte ratée a déjà été revue dans la séance.
    const difficiles = total - sues - ratees;
    const aRevoir = ratees;
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="mx-auto flex max-w-[460px] flex-col items-center rounded-[18px] border border-line bg-surface p-8 text-center shadow-card sm:p-10"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            type: "spring",
            stiffness: 260,
            damping: 14,
            delay: 0.1,
          }}
          className="mb-4 flex size-16 items-center justify-center rounded-full bg-ok/15 text-ok"
        >
          <Check size={30} />
        </motion.div>
        <h2 className="text-[28px]">Séance terminée</h2>
        <p className="mt-1 text-[15px] text-muted">
          {pluriel(sues, "carte sue", "cartes sues")} du premier coup sur {total}.
        </p>
        <p className="mt-2 text-[13.5px] text-muted">
          {[
            difficiles > 0 ? `${pluriel(difficiles, "carte difficile revient", "cartes difficiles reviennent")} demain.` : "",
            aRevoir > 0
              ? `${pluriel(aRevoir, "carte ratée a été revue", "cartes ratées ont été revues")} dans la séance ; elles reviendront vite.`
              : "",
            "Les autres reviendront plus tard, de plus en plus espacées.",
          ]
            .filter(Boolean)
            .join(" ")}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {historique.length > 0 && (
            <Bouton variante="fantome" onClick={annuler}>
              <Undo2 size={16} /> Annuler la dernière réponse
            </Bouton>
          )}
          <Link
            href="/statistiques"
            className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-line bg-surface px-4 text-[14.5px] font-medium hover:border-ink/30"
          >
            Statistiques
          </Link>
          <Bouton onClick={terminer}>Terminer</Bouton>
        </div>
      </motion.div>
    );
  }

  // Carte supprimée pendant la séance : on propose de passer à la suivante.
  if (!carte) {
    return (
      <div className="mx-auto max-w-[460px] text-center">
        <p className="text-[15px] text-muted">
          Cette carte n&apos;existe plus.
        </p>
        <Bouton className="mt-4" onClick={() => setIndex((i) => i + 1)}>
          Carte suivante
        </Bouton>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[560px] lg:max-w-[720px]">
      <div className="mb-2 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-line">
          <motion.div
            className="h-full rounded-full"
            style={{ background: couleur }}
            animate={{ width: `${(index / paquet.length) * 100}%` }}
          />
        </div>
        <span className="text-[13px] font-semibold text-muted">
          {index + 1} / {paquet.length}
        </span>
        {historique.length > 0 && (
          <BoutonIcone label="Annuler la dernière réponse" onClick={annuler}>
            <Undo2 size={18} />
          </BoutonIcone>
        )}
        <BoutonIcone label="Suspendre cette carte (elle ne reviendra plus)" onClick={suspendre}>
          <EyeOff size={18} />
        </BoutonIcone>
        <BoutonIcone
          label="Quitter la révision"
          onClick={terminer}
          className="-mr-2"
        >
          <X size={18} />
        </BoutonIcone>
      </div>
      <div className="mb-3 flex items-center gap-3">
        <p className="min-w-0 flex-1 truncate text-[13px] text-muted">
          <Emoji e={matiere?.emoji} /> {matiere?.nom} · {chapitre?.titre}
        </p>
        {/* Jauge (demandé le 2026-11-30) : réussie de tête sur 3 jours différents = vraiment sue. */}
        <span
          className="flex shrink-0 items-center gap-1 text-[12px] font-semibold text-muted"
          title="Jours où tu l'as sue de tête, depuis ton dernier oubli : à 3, elle est vraiment sue."
          aria-label={`Sue de tête ${reussis} jour${reussis > 1 ? "s" : ""} sur 3`}
        >
          {[0, 1, 2].map((i) => (
            <span key={i} className={`size-2 rounded-full ${i < reussis ? "bg-accent" : "border border-line bg-transparent"}`} />
          ))}
          <span className="ml-0.5">{reussis >= 3 ? "Sue" : `${reussis}/3`}</span>
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={carte.id}
          initial={{ opacity: 0, transform: "translate3d(60px, 0, 0) rotate(2deg)" }}
          animate={{ opacity: 1, transform: "translate3d(0px, 0, 0) rotate(0deg)" }}
          exit={{ opacity: 0, transform: "translate3d(-60px, 0, 0) rotate(-2deg)" }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
          className="flip-scene"
        >
          <motion.button
            onClick={() => setRetournee((r) => !r)}
            animate={{ rotateY: retournee ? 180 : 0 }}
            transition={{ type: "spring", stiffness: 180, damping: 22 }}
            style={{ transformStyle: "preserve-3d" }}
            className={`relative block w-full cursor-pointer text-center ${
              carte.schema
                ? "h-[min(400px,calc(100dvh-440px))] min-h-[300px] lg:h-[min(620px,calc(100dvh-320px))] lg:min-h-[380px]"
                : "h-[min(320px,calc(100dvh-530px))] min-h-[160px]"
            }`}
            aria-label={retournee ? "Voir le recto" : "Voir la réponse"}
          >
            <span
              className="flip-face absolute inset-0 flex flex-col items-center justify-center rounded-[18px] border-[1.5px] border-ink p-6 shadow-[6px_6px_0_var(--blush)]"
              style={{ background: pastel(couleur, 14) }}
            >
              <span
                className="font-display text-[26px] italic leading-tight sm:text-[32px]"
                style={{ color: encre(couleur) }}
              >
                {formule(carte.recto)}
              </span>
              {courant.retour && (
                <span className="absolute top-4 rounded-full bg-surface/80 px-2.5 py-0.5 text-[12px] font-semibold text-muted">
                  Elle revient : tu l&apos;avais ratée
                </span>
              )}
              <span className="absolute bottom-4 text-[13px] text-muted">
                Touche la carte pour la retourner
              </span>
            </span>
            <span
              className="flip-face absolute inset-0 flex flex-col items-center gap-4 overflow-y-auto [&>:first-child]:mt-auto [&>:last-child]:mb-auto rounded-[18px] border-[1.5px] border-ink bg-surface p-6 shadow-[6px_6px_0_var(--blush)]"
              style={{ transform: "rotateY(180deg)" }}
            >
              {/* La question reste visible au dos : on sait à quoi on répondait. */}
              <span className="text-[13px] font-semibold leading-snug text-muted">{formule(carte.recto)}</span>
              {chapitre && estDefinitionDuCours(chapitre, carte) && <MotPourMot />}
              <span
                className={
                  carte.schema
                    ? "text-[15.5px] leading-snug sm:text-[18px]"
                    : "text-[17px] leading-relaxed sm:text-[19px]"
                }
              >
                {formule(carte.verso)}
              </span>
              {carte.schema && (
                <DessinSchema
                  schema={carte.schema}
                  dansBouton
                  hauteurMax={grandEcran ? 260 : 150}
                  className="w-full max-w-[640px] shrink-0 !mb-auto !px-3 !py-2.5"
                />
              )}
            </span>
          </motion.button>
        </motion.div>
      </AnimatePresence>

      {/* Écrire sa réponse avant de retourner (facultatif) : chercher et produire la réponse
          fait mieux retenir que la reconnaître (effet de génération). */}
      {!retournee ? (
        <input
          value={essai}
          onChange={(e) => setEssai(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.stopPropagation();
              setRetournee(true);
            }
          }}
          placeholder="Écris ta réponse (facultatif), puis retourne"
          aria-label="Ta réponse avant de retourner la carte"
          className="mt-4 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[16px] outline-none focus:border-accent"
        />
      ) : (
        essai.trim() && (
          <p className="mt-4 rounded-xl bg-ink/5 px-3.5 py-2.5 text-[14.5px]">
            <span className="mr-1.5 text-[12px] font-semibold uppercase tracking-wider text-muted">Tu as écrit</span>
            {essai}
            {verifie?.dateJuste && (
              <span className="mt-1.5 block text-[13px] font-semibold text-ok">Date juste : c&apos;est l&apos;essentiel.</span>
            )}
            {verifie && !verifie.dateJuste && verifie.cles.length > 0 && (
              <span className="mt-1.5 block text-[13px] leading-snug">
                <span className={verifie.part >= 0.6 ? "font-semibold text-ok" : "font-semibold text-bad"}>
                  {verifie.presents.size} mot{verifie.presents.size > 1 ? "s" : ""} clé{verifie.presents.size > 1 ? "s" : ""} sur {verifie.cles.length}
                </span>
                {verifie.manquants.length > 0 && (
                  <span className="text-muted"> · oublié{verifie.manquants.length > 1 ? "s" : ""} : {verifie.manquants.slice(0, 6).join(", ")}</span>
                )}
              </span>
            )}
            {verifie?.contresens.map((c) => (
              <span key={c.ecrit} className="mt-1 block text-[13px] leading-snug">
                <span className="font-semibold text-bad">Contresens :</span> tu as écrit « {c.ecrit} », le cours dit « {c.attendu} ».
              </span>
            ))}
          </p>
        )
      )}
      {/* Quatre réponses, comme Anki : le délai affiché sous chaque bouton dit quand la
          carte reviendra. « Difficile » la ramène plus tôt, « Facile » l'espace plus vite. */}
      <ZoneAction cle={retournee ? carte.id + "r" : carte.id} pasAuDebut className="mt-6 grid grid-cols-4 gap-2">
        {NOTES.map(({ note, label, classe }) => (
          <Bouton
            key={note}
            variante={note === 0 ? "contour" : "plein"}
            className={`!flex-col !gap-0.5 !px-1 !py-2.5 ${classe}`}
            disabled={!retournee}
            onClick={() => repondre(note)}
          >
            <span className="text-[14px] font-semibold leading-tight">{label}</span>
            <span className="text-[11.5px] font-normal leading-tight opacity-80">
              {delai(prochaineRevision(carte, note, optionsCarte).intervalle)}
            </span>
          </Bouton>
        ))}
      </ZoneAction>
      {/* Exemple daté (à l'essai depuis le 2026-11-30, resserré le 2026-12-02 : « exemple daté » n'avait pas
          de sens sur la Bastille, déjà datée) : en histoire seulement, sur une question générale. */}
      {retournee && demandeUnExemple(matiere?.nom, carte.recto, carte.verso) && (
        <p className="mt-3 text-center text-[13px] leading-snug text-muted">
          Avant de te noter : peux-tu le justifier par <strong className="font-semibold text-ink">un exemple daté</strong> ?
        </p>
      )}
      {/* La carte dans son cours, sans quitter la révision (demandé le 2026-11-30). */}
      {retournee && contexte && (
        <div className="mt-4 rounded-xl border border-line bg-surface">
          <button
            type="button"
            onClick={() => setOuvertPour(contexteOuvert ? `x${carte.id}` : carte.id)}
            aria-expanded={contexteOuvert}
            className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-[13.5px] font-semibold"
          >
            <span className="min-w-0">
              Dans ta fiche <span className="font-normal text-muted">· {formule(contexte.titre)}</span>
            </span>
            <ChevronDown size={16} className={`shrink-0 transition-transform ${contexteOuvert ? "rotate-180" : ""}`} />
          </button>
          <div className="repli" data-ouvert={contexteOuvert}>
            <div>
              <ul className="grid grid-cols-1 gap-1.5 px-3.5 pb-3 text-[14px] leading-relaxed">
                {contexte.points.map((t) => (
                  <li key={t} className="flex gap-2">
                    <span className="mt-[9px] size-1.5 shrink-0 rounded-full bg-accent" />
                    <span>{formule(t)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
      {/* Importance de la carte (demandé le 2026-11-30) : elle change le taux de réussite visé,
          donc les délais affichés sous les boutons, tout de suite. */}
      {retournee && courant && (
        <div className="mt-4 rounded-xl border border-line bg-surface px-3.5 py-3">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[13.5px] font-semibold">Importance de cette carte</span>
            <span className="text-[13.5px] font-semibold text-accent">{IMPORTANCES[importanceDe(carte) - 1].nom}</span>
          </div>
          <Curseur
            key={carte.id}
            min={1}
            max={3}
            value={importanceDe(carte)}
            onChange={(v) => importanceCarte(courant.chapitreId, courant.carteId, v as 1 | 2 | 3)}
            label="Importance de cette carte"
            valueText={IMPORTANCES[importanceDe(carte) - 1].nom}
            reperes
            className="mt-2"
          />
          <p className="mt-2 text-[12.5px] leading-snug text-muted">
            {carte.importance === undefined && importanceDe(carte) !== 2 ? "Choisie par Luno, d'après ton cours. " : ""}
            {IMPORTANCES[importanceDe(carte) - 1].aide}
          </p>
        </div>
      )}
      {retournee && avantEval && (
        <p className="mt-2 text-[12.5px] leading-snug text-muted">
          Éval de ce chapitre dans {avantEval.jours + 1} jours : la carte reviendra au plus tard la veille.
        </p>
      )}
      {/* Raccourcis clavier, seulement avec une souris (évaluation exigeante, tour 1, P20). */}
      <p className="mt-2 hidden text-center text-[12px] text-muted [@media(hover:hover)_and_(pointer:fine)]:block">
        Clavier : Espace pour retourner, puis 1 à 4 pour répondre.
      </p>
      {/* Carte « sangsue » (comme Anki) : oubliée encore et encore, elle est sans doute mal
          formulée ou mal comprise ; la revoir ne suffit plus. */}
      {retournee && estSangsue(carte) && (
        <div className="mt-4 rounded-xl border border-copper/50 bg-accent-soft px-3.5 py-3 text-[13.5px] leading-relaxed">
          <p>
            <strong>Tu as oublié cette carte {carte.oublis} fois.</strong> La revoir ne suffit plus : demande une
            explication, réécris-la avec tes mots, ou mets-la de côté.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Bouton variante="contour" className="!min-h-10 !py-1.5" onClick={() => setExplication(`${carte.recto} : ${carte.verso}`)}>
              <HelpCircle size={15} /> Demander une explication
            </Bouton>
            <Bouton variante="fantome" className="!min-h-10 !py-1.5" onClick={suspendre}>
              <EyeOff size={15} /> Suspendre
            </Bouton>
          </div>
        </div>
      )}
      <p className="mt-3 text-center text-[12.5px] text-muted">
        Retourne la carte, puis dis honnêtement si tu la savais : c&apos;est ce qui règle quand elle revient.
      </p>
      {chapitre && matiere && (
        <FenetreExplication
          passage={explication}
          fermer={() => setExplication(null)}
          chapitre={chapitre}
          matiere={matiere.nom}
          onglet="flashcards"
        />
      )}
    </div>
  );
}

/** Les trois crans d'importance d'une carte (`retentionCarte()` dans lib/store.ts). */
const IMPORTANCES = [
  { nom: "Secondaire", aide: "Elle revient moins souvent : un détail que tu peux te permettre d'oublier un peu (vise environ 80 % de réussite)." },
  { nom: "Normale", aide: "Le rythme habituel (vise environ 90 % de réussite)." },
  { nom: "Essentielle", aide: "Elle revient plus souvent : à savoir à coup sûr le jour de l'éval (vise environ 95 % de réussite)." },
];

/**
 * Demander un exemple daté seulement quand il a un sens : histoire, géo ou HGGSP, réponse développée,
 * question générale (« En quoi… », « Pourquoi… », « Comment… », « Quelles sont… ») qui ne porte pas déjà
 * sur un événement daté (pas d'année dans la question). Jamais pour « Qui est… », « Que se passe-t-il… ».
 */
function demandeUnExemple(matiere: string | undefined, recto: string, verso: string) {
  if (!/histoire|hggsp|g[ée]o/i.test(matiere ?? "")) return false;
  if (verso.split(/\s+/).length < 12) return false;
  if (/\b1[0-9]{3}\b|\b20[0-9]{2}\b/.test(recto)) return false;
  return /^(en quoi|pourquoi|comment|quel(le)?s sont)\b/i.test(recto.trim());
}
