"use client";

import { Fragment, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, BookOpen, Check, ChevronDown, ChevronRight, Eye, EyeOff, Mic, Printer, RotateCcw } from "lucide-react";
import { LienPdf } from "@/components/LecteurPdf";
import { formule, insecables } from "@/components/Formule";
import { Bouton, ZoneAction, pluriel } from "@/components/ui";
import { PROGRAMME_BAC, TEXTES_BAC } from "@/contenu/bac-francais";
import { OEUVRES } from "@/contenu/oeuvres";
import { PoemePrive } from "@/components/travail/PoemePrive";
import { VueOeuvre } from "@/components/travail/Oeuvre";
import { DISSERTATIONS } from "@/contenu/dissertations";
import { VueDissertation } from "@/components/travail/Dissertation";
import {
  GENRES_BAC,
  ORAL_BAC,
  categoriesDe,
  estTexte,
  titreDansPhrase,
  type AnnotationBac,
  type CategorieBac,
  type PassageBac,
  type TexteBac,
} from "@/lib/bac";
import { lienFichier, lienTravail } from "@/lib/liens";
import { annoterPoeme, type Ecart } from "@/lib/poeme-prive";
import { encre, pastel, useLuno } from "@/lib/store";
import type { Matiere } from "@/lib/types";

/** Fond d'un passage surligné : la couleur de la catégorie, fondue dans la carte. */
const fond = (couleur: string, pct = 34) => `color-mix(in oklab, ${couleur} ${pct}%, var(--surface))`;

type Vue = "annote" | "fiche" | "recite";
const VUES: { id: Vue; label: string }[] = [
  { id: "annote", label: "Texte annoté" },
  { id: "fiche", label: "Fiche" },
  { id: "recite", label: "Je récite" },
];

/**
 * Onglet « Bac » de la matière Français : les seize textes de l'oral classés par genre,
 * puis, pour un texte, le texte annoté, la fiche et l'entraînement « Je récite ».
 */
export function VueBac({
  matiere,
  texteId,
  vue,
  perso = null,
  sujet = null,
}: {
  matiere: Matiere;
  texteId: string | null;
  vue: string | null;
  perso?: string | null;
  sujet?: string | null;
}) {
  const diss = DISSERTATIONS.find((d) => d.id === texteId);
  if (diss) return <VueDissertation matiere={matiere} diss={diss} vue={vue} sujetId={sujet} />;
  const oeuvre = OEUVRES.find((o) => o.id === texteId);
  if (oeuvre) return <VueOeuvre matiere={matiere} oeuvre={oeuvre} vue={vue} perso={perso} />;
  const texte = TEXTES_BAC.find((t) => t.id === texteId);
  return texte ? (
    <VueTexte matiere={matiere} texte={texte} vue={VUES.some((v) => v.id === vue) ? (vue as Vue) : "annote"} />
  ) : (
    <Descriptif matiere={matiere} />
  );
}

function Descriptif({ matiere }: { matiere: Matiere }) {
  const chapitres = useLuno((s) => s.chapitres);
  const foncee = encre(matiere.couleur);
  const prets = TEXTES_BAC.length;
  return (
    <div className="mx-auto max-w-[860px]">
      <div className="rounded-[18px] border border-line bg-surface p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="surtitre" style={{ color: foncee }}>
              Oral · {ORAL_BAC.periode}
            </p>
            <h2 className="mt-1 text-[24px]">
              {pluriel(prets, "texte prêt", "textes prêts")} sur {ORAL_BAC.textes}
            </h2>
          </div>
          <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[12px] font-semibold text-accent">
            coefficient {ORAL_BAC.coefficient}
          </span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-accent-soft">
          <div className="copper-bg h-full rounded-full" style={{ width: `${Math.max(3, (prets / ORAL_BAC.textes) * 100)}%` }} />
        </div>
        <ul className="mt-4 grid grid-cols-5 gap-1.5">
          {ORAL_BAC.parties.map((p) => (
            <li key={p.nom} className="min-w-0 rounded-xl border border-line px-0.5 py-2 text-center">
              <span className="block font-display text-[15px] leading-tight sm:text-[17px]">{p.valeur}</span>
              <span className="block hyphens-auto break-words text-[9.5px] leading-tight text-muted min-[400px]:text-[10.5px] sm:text-[12px]" lang="fr">{p.nom}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">
          L&apos;examinateur choisit un de tes {ORAL_BAC.textes} textes. 20 minutes d&apos;oral : lecture,
          explication linéaire et grammaire (12 min), puis l&apos;œuvre que tu as choisie (8 min). Écrit le{" "}
          {ORAL_BAC.ecrit}.
        </p>
      </div>

      {PROGRAMME_BAC.map((g) => {
        const genre = GENRES_BAC[g.genre];
        const nb = g.places.filter(estTexte).length;
        const chapitre = g.oeuvre?.chapitrePublie
          ? chapitres.find((c) => c.publieId === g.oeuvre!.chapitrePublie)
          : undefined;
        return (
          <section key={g.genre} className="mt-6">
            <div className="mb-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="text-[20px]">{genre.emoji}</span>
              <h3 className="text-[21px]">{genre.nom}</h3>
              <span className="text-[13px] text-muted">{nb} / 4</span>
              <span className="ml-auto flex gap-1" aria-label={`Code couleur : ${genre.categories.map((c) => c.nom).join(", ")}`}>
                {genre.categories.map((c) => (
                  <span key={c.id} title={c.nom} className="size-3 rounded-full" style={{ background: c.couleur }} />
                ))}
              </span>
            </div>
            {g.oeuvre ? (
              <div className="rounded-[18px] border border-line bg-surface px-5 pb-1.5 pt-4 shadow-card">
                <p className="font-display text-[18px] leading-snug">
                  {g.oeuvre.auteur}, <i>{g.oeuvre.titre}</i>
                </p>
                <p className="mt-0.5 text-[13px] text-muted">
                  {g.oeuvre.parcours ? `Parcours : ${g.oeuvre.parcours}` : "Parcours : pas encore donné par le prof"}
                  {chapitre && (
                    <>
                      {" · "}
                      <Link
                        href={lienTravail({ m: chapitre.matiereId, c: chapitre.id, o: "fiche" })}
                        className="font-semibold text-accent underline-offset-2 hover:underline"
                      >
                        Fiche de l&apos;œuvre
                      </Link>
                    </>
                  )}
                </p>
                {g.oeuvre.dissertation && (
                  <Link
                    href={lienTravail({ m: matiere.id, o: "bac", t: g.oeuvre.dissertation })}
                    scroll={false}
                    className="group mt-3 flex items-center gap-3 rounded-[14px] p-3 transition-transform active:scale-[0.99]"
                    style={{ background: pastel(matiere.couleur, 18) }}
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-surface text-[22px] shadow-card">✍️</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15.5px] font-semibold leading-snug">Préparer la dissertation</span>
                      <span className="block text-[12.5px] leading-snug text-muted">
                        Sujets avec plans détaillés, citations à savoir, méthode
                      </span>
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
                  </Link>
                )}
                {g.oeuvre.explorer && (
                  <Link
                    href={lienTravail({ m: matiere.id, o: "bac", t: g.oeuvre.explorer })}
                    scroll={false}
                    className="group mt-3 flex items-center gap-3 rounded-[14px] p-3 transition-transform active:scale-[0.99]"
                    style={{ background: pastel(matiere.couleur, 18) }}
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-surface text-[22px] shadow-card">🏢</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15.5px] font-semibold leading-snug">Explorer l&apos;œuvre</span>
                      <span className="block text-[12.5px] leading-snug text-muted">
                        L&apos;immeuble étage par étage, les familles, les personnages, les chapitres, le quiz
                      </span>
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
                  </Link>
                )}
                <ol className="mt-3">
                  {g.places.map((p, i) => {
                    const numero = (
                      <span
                        className="flex size-8 shrink-0 items-center justify-center rounded-[10px] text-[13.5px] font-semibold"
                        style={{ background: pastel(matiere.couleur, 16), color: foncee }}
                      >
                        {i + 1}
                      </span>
                    );
                    return (
                      <li key={p.titre} className="border-t border-line">
                        {estTexte(p) ? (
                          <Link
                            href={lienTravail({ m: matiere.id, o: "bac", t: p.id })}
                            scroll={false}
                            className="group flex min-h-14 items-center gap-3 py-2.5"
                          >
                            {numero}
                            <span className="min-w-0 flex-1">
                              <span className="block text-[15.5px] font-medium leading-snug">{p.titre}</span>
                              <span className="block text-[12.5px] text-muted">
                                {p.parcours ? `${p.auteur} · parcours` : "Texte annoté · fiche · je récite"}
                              </span>
                            </span>
                            <span className="rounded-full px-2 py-0.5 text-[11.5px] font-semibold text-ok" style={{ background: "color-mix(in oklab, var(--ok) 15%, var(--surface))" }}>
                              prêt
                            </span>
                            <ChevronRight size={17} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        ) : (
                          <div className="flex min-h-14 items-center gap-3 py-2.5">
                            {numero}
                            <span className="min-w-0 flex-1">
                              <span className="block text-[15px] font-medium leading-snug text-muted">{p.titre}</span>
                              <span className="block text-[12.5px] text-muted">
                                {p.parcours ? "Parcours · " : ""}
                                {p.attente}
                              </span>
                            </span>
                            <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[11.5px] font-semibold text-muted">à venir</span>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            ) : (
              <p className="rounded-[18px] border border-dashed border-line px-5 py-4 text-[14px] text-muted">
                Œuvre pas encore commencée. Envoie le texte et l&apos;explication de ton prof dans le chat : ils
                arrivent ici.
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}

/** Une ligne découpée en morceaux : texte simple, ou passage annoté. */
type Morceau = { t: string; n?: number };

/**
 * Retrouve dans les lignes d'un passage les extraits annotés. Chaque annotation est
 * placée une fois, à sa première occurrence ; deux extraits ne se chevauchent pas.
 */
function decouper(passage: PassageBac, premier: number): Morceau[][] {
  const restants = passage.annotations.map((a, i) => ({ a, n: premier + i }));
  return passage.lignes.map((ligne) => {
    const trouves: { debut: number; fin: number; n: number }[] = [];
    for (const r of [...restants]) {
      const debut = ligne.indexOf(r.a.extrait);
      if (debut < 0) continue;
      const fin = debut + r.a.extrait.length;
      if (trouves.some((x) => debut < x.fin && fin > x.debut)) continue;
      trouves.push({ debut, fin, n: r.n });
      restants.splice(restants.indexOf(r), 1);
    }
    trouves.sort((x, y) => x.debut - y.debut);
    const morceaux: Morceau[] = [];
    let curseur = 0;
    for (const x of trouves) {
      if (x.debut > curseur) morceaux.push({ t: ligne.slice(curseur, x.debut) });
      morceaux.push({ t: ligne.slice(x.debut, x.fin), n: x.n });
      curseur = x.fin;
    }
    if (curseur < ligne.length) morceaux.push({ t: ligne.slice(curseur) });
    return morceaux;
  });
}

/** Numérote les annotations d'un bout à l'autre du texte et découpe les lignes. */
function numeroter(texte: TexteBac, garder: (a: AnnotationBac) => boolean = () => true) {
  let n = 1;
  return texte.mouvements.map((m) => ({
    titre: m.titre,
    passages: m.passages.map((tout) => {
      const brut = { ...tout, annotations: tout.annotations.filter(garder) };
      // Les remarques sont numérotées dans l'ordre où leurs passages apparaissent.
      const place = (a: AnnotationBac) => {
        const l = brut.lignes.findIndex((x) => x.includes(a.extrait));
        return (l < 0 ? 999 : l) * 1000 + (l < 0 ? 0 : brut.lignes[l].indexOf(a.extrait));
      };
      const p = { ...brut, annotations: [...brut.annotations].sort((a, b) => place(a) - place(b)) };
      const premier = n;
      n += p.annotations.length;
      return { passage: p, premier, lignes: decouper(p, premier) };
    }),
  }));
}

function VueTexte({ matiere, texte, vue }: { matiere: Matiere; texte: TexteBac; vue: Vue }) {
  const router = useRouter();
  const foncee = encre(matiere.couleur);
  const genre = GENRES_BAC[texte.genre];
  // Texte protégé : les remarques se posent dans le poème complet que l'élève a collé.
  const colle = useLuno((s) => (texte.extraits ? s.notes.find((n) => n.id === `bac-${texte.id}`)?.texte : undefined));
  const complet = useMemo(() => (colle?.trim() ? annoterPoeme(texte, colle) : null), [texte, colle]);
  const aller = (v: Vue) =>
    router.replace(lienTravail({ m: matiere.id, o: "bac", t: texte.id, v: v === "annote" ? undefined : v }), {
      scroll: false,
    });

  return (
    <div>
      <Link
        href={lienTravail({ m: matiere.id, o: "bac" })}
        scroll={false}
        className="-ml-1 mb-2 inline-flex min-h-11 items-center gap-1.5 px-1 text-[14px] font-semibold text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft size={16} /> Bac · {genre.nom}
      </Link>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="surtitre" style={{ color: foncee }}>
            {genre.nom} · {texte.auteur}
          </p>
          <h2 className="mt-1 text-[28px] leading-tight sm:text-[36px]">{texte.titre}</h2>
          <p className="mt-0.5 text-[13.5px] text-muted">{[texte.date, texte.forme].filter(Boolean).join(" · ")}</p>
          {texte.provisoire && (
            <p className="mt-2 rounded-xl bg-accent-soft px-3 py-1.5 text-[13px] leading-snug text-ink">{texte.provisoire}</p>
          )}
        </div>
        <div role="tablist" aria-label="Affichage du texte" className="inline-flex max-w-full rounded-full border border-line bg-surface p-1 shadow-card">
          {VUES.map((v) => (
            <button
              key={v.id}
              role="tab"
              aria-selected={vue === v.id}
              onClick={() => aller(v.id)}
              className={`min-h-10 whitespace-nowrap rounded-full px-3.5 text-[14px] font-semibold transition-colors duration-200 sm:px-4 ${
                vue === v.id ? "bg-ink text-bg" : "text-muted hover:text-ink"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={vue}
          initial={{ opacity: 0, transform: "translate3d(0, 10px, 0)" }}
          animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {vue === "annote" && <TexteAnnote matiere={matiere} texte={complet?.texte ?? texte} perdues={complet?.perdues} ecarts={complet?.ecarts} foncee={foncee} />}
          {vue === "fiche" && <FicheTexte texte={texte} matiere={matiere} />}
          {vue === "recite" && <JeRecite texte={complet?.texte ?? texte} matiere={matiere} versFiche={() => aller("annote")} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Legende({
  categories,
  className = "",
  filtre,
  choisir,
}: {
  categories: CategorieBac[];
  className?: string;
  /** Avec `choisir`, toucher une couleur n'affiche que cette famille de remarques. */
  filtre?: string | null;
  choisir?: (cat: string | null) => void;
}) {
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`} aria-label="Code couleur">
      {categories.map((c) => {
        const eteinte = filtre && filtre !== c.id;
        const style = { background: fond(c.couleur, eteinte ? 14 : 38), boxShadow: filtre === c.id ? `0 0 0 2px ${c.couleur}` : undefined };
        return (
          <li key={c.id}>
            {choisir ? (
              <button
                type="button"
                aria-pressed={filtre === c.id}
                onClick={() => choisir(filtre === c.id ? null : c.id)}
                className={`min-h-8 rounded-full px-2.5 py-1 text-[12px] font-semibold transition-opacity ${eteinte ? "opacity-60" : ""}`}
                style={style}
              >
                {c.nom}
              </button>
            ) : (
              <span className="block rounded-full px-2.5 py-1 text-[12px] font-semibold" style={style}>
                {c.nom}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

type ModeAnnotations = "essentiel" | "tout";
const CLE_MODE = "luno-bac-annotations";
function lireMode(): ModeAnnotations {
  try {
    return localStorage.getItem(CLE_MODE) === "tout" ? "tout" : "essentiel";
  } catch {
    return "essentiel";
  }
}

function Note({
  a,
  n,
  couleur,
  categorie,
  actif,
  carte = false,
}: {
  a: AnnotationBac;
  n: number;
  couleur: string;
  categorie: string;
  actif?: boolean;
  carte?: boolean;
}) {
  return (
    <div
      id={carte ? undefined : `note-${n}`}
      className={`border-l-4 py-1.5 pl-3 text-[14px] leading-relaxed transition-colors duration-300 ${
        carte ? "rounded-r-2xl border border-l-4 border-line bg-surface px-4 py-3 shadow-card" : "rounded-r-lg"
      }`}
      style={{ borderLeftColor: couleur, background: actif && !carte ? fond(couleur, 14) : undefined }}
    >
      {carte && (
        <p className="surtitre mb-1" style={{ color: `color-mix(in oklab, ${couleur} 70%, var(--mix-fg))` }}>
          {categorie}
        </p>
      )}
      <p>
        <span className="font-semibold">
          {n} · {a.titre}
        </span>{" "}
        : {formule(a.texte)}
      </p>
      {a.retenir && <p className="font-hand mt-0.5 text-[19px] leading-snug text-accent">→ {a.retenir}</p>}
    </div>
  );
}

/** Une partie repliable de la fiche. */
function PartieFiche({ id, nom, couleur, children }: { id: string; nom: string; couleur: string; children: ReactNode }) {
  return (
    <details id={`fiche-${id}`} data-partie className="group scroll-mt-24 border-t border-line">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 [&::-webkit-details-marker]:hidden">
        <span className="font-display text-[19px] leading-snug" style={{ color: couleur }}>
          {nom}
        </span>
        <ChevronDown size={18} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

function TexteAnnote({
  matiere,
  texte,
  perdues,
  ecarts,
  foncee,
}: {
  matiere: Matiere;
  texte: TexteBac;
  /** Remarques sans passage dans le poème collé ; absent si le texte affiché n'est pas celui de l'élève. */
  perdues?: number;
  ecarts?: Ecart[];
  foncee: string;
}) {
  const categories = categoriesDe(texte);
  const couleur = (cat: string) => categories.find((c) => c.id === cat)?.couleur ?? "var(--copper)";
  const nomCat = (cat: string) => categories.find((c) => c.id === cat)?.nom ?? "";
  const [visibles, setVisibles] = useState(true);
  const [choisi, setChoisi] = useState<number | null>(null);
  // Deux modes (demandé le 2026-11-19) : « L'essentiel » (les remarques `cle`, allégées) et
  // « Tout » (l'explication complète du prof). Un texte sans remarque `cle` montre tout.
  const [mode, setMode] = useState<ModeAnnotations>(lireMode);
  const [filtre, setFiltre] = useState<string | null>(null);
  const aDesCles = texte.mouvements.some((m) => m.passages.some((p) => p.annotations.some((a) => a.cle)));
  const essentiel = mode === "essentiel" && aDesCles;
  const changerMode = (m: ModeAnnotations) => {
    setMode(m);
    setChoisi(null);
    try {
      localStorage.setItem(CLE_MODE, m);
    } catch {}
  };

  const [legende, setLegende] = useState(false);
  const blocs = useMemo(
    () => numeroter(texte, (a) => (!essentiel || a.cle === true) && (!filtre || a.cat === filtre)),
    [texte, essentiel, filtre],
  );
  const total = texte.mouvements.reduce((n, m) => n + m.passages.reduce((k, p) => k + p.annotations.length, 0), 0);
  const affichees = blocs.reduce((n, m) => n + m.passages.reduce((k, p) => k + p.passage.annotations.length, 0), 0);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-line bg-surface px-4 py-2.5 shadow-card">
        <div className="flex w-full flex-wrap items-center justify-between gap-2 lg:w-auto lg:flex-nowrap">
        {aDesCles && (
          <div role="group" aria-label="Quantité de remarques" className="flex rounded-full border border-line p-0.5">
            {(
              [
                ["essentiel", "L’essentiel"],
                ["tout", "Tout"],
              ] as const
            ).map(([m, nom]) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => changerMode(m)}
                className={`min-h-9 rounded-full px-3 text-[13px] font-semibold transition-colors ${
                  mode === m ? "bg-ink text-bg" : "text-muted hover:text-ink"
                }`}
              >
                {nom}
              </button>
            ))}
          </div>
        )}
        <button
          onClick={() => {
            setVisibles((v) => !v);
            setChoisi(null);
          }}
          aria-pressed={visibles}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold text-muted transition-colors hover:bg-ink/5 hover:text-ink"
        >
          {visibles ? <EyeOff size={15} /> : <Eye size={15} />}
          <span className="sm:hidden">{visibles ? "Cacher" : "Afficher"}</span>
          <span className="max-sm:hidden">{visibles ? "Cacher les annotations" : "Afficher les annotations"}</span>
        </button>
        {/* Sur téléphone, la légende des couleurs se replie : le poème commence dès le premier
            écran (évaluation exigeante, tour 4, S9). */}
        <button
          type="button"
          onClick={() => setLegende((v) => !v)}
          aria-expanded={legende}
          className="inline-flex min-h-9 items-center rounded-full px-2.5 text-[13px] font-semibold text-muted transition-colors hover:bg-ink/5 hover:text-ink lg:hidden"
        >
          Couleurs{filtre ? " · 1 famille" : ""}
        </button>
        </div>
        <Legende
          categories={categories}
          className={`${visibles ? "" : "opacity-40"} ${legende ? "" : "max-lg:hidden"}`}
          filtre={filtre}
          choisir={(c) => {
            setFiltre(c);
            setChoisi(null);
          }}
        />

      </div>
      {texte.extraits && <PoemePrive matiere={matiere} texte={texte} perdues={perdues} ecarts={ecarts} />}
      {visibles && (
        <p className="mb-1 text-[12.5px] text-muted">
          {affichees} remarque{affichees > 1 ? "s" : ""} sur {total}
          {filtre ? ` · ${categories.find((c) => c.id === filtre)?.nom}` : ""}
          <span className="lg:hidden"> · touche un passage en couleur pour lire la remarque</span>
          {!filtre && <span className="hidden lg:inline"> · touche une couleur pour n’afficher qu’une famille</span>}
        </p>
      )}

      {blocs.map((m, i) => (
        <section key={m.titre}>
          <h3 className="surtitre mb-1 mt-5 flex items-center gap-2.5" style={{ color: foncee }}>
            <span className="min-w-0 leading-snug sm:shrink-0">
              Mouvement {["I", "II", "III", "IV"][i]} · {m.titre}
            </span>
            <span className="hidden h-px min-w-6 flex-1 bg-line sm:block" />
          </h3>
          {m.passages.map(({ passage, premier, lignes }, j) => {
            const ouverte =
              choisi !== null && choisi >= premier && choisi < premier + passage.annotations.length
                ? passage.annotations[choisi - premier]
                : null;
            return (
              <div
                key={j}
                className={`grid gap-x-9 border-t border-line py-3.5 first:border-t-0 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] ${
                  i === 0 && j === 0 ? "border-t-0" : ""
                }`}
              >
                <div
                  className={`font-display text-[16.5px] leading-[1.85] sm:text-[18px] ${
                    passage.nonEtudie ? "italic opacity-45" : ""
                  } ${passage.chapeau ? "text-center lg:text-left" : ""}`}
                >
                  {lignes.map((ligne, k) => (
                    <p
                      key={k}
                      className={
                        passage.chapeau && k === 0
                          ? "text-[20px] sm:text-[22px]"
                          : passage.chapeau
                            ? "text-[14.5px] italic"
                            : // Retrait suspendu : la suite d'un vers trop long est décalée, on voit où il finit.
                              "pl-6 -indent-6"
                      }
                    >
                      {ligne.map((mo, x) => {
                        if (mo.n === undefined || !visibles) return <Fragment key={x}>{insecables(mo.t)}</Fragment>;
                        const a = passage.annotations[mo.n - premier];
                        const c = couleur(a.cat);
                        return (
                          <Fragment key={x}>
                            {/* Un <span> et pas un <button> : un passage long se coupe en fin de ligne comme le
                                reste du vers, au lieu de partir d'un bloc à la ligne suivante. */}
                            <span
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key !== "Enter" && e.key !== " ") return;
                                e.preventDefault();
                                e.currentTarget.click();
                              }}
                              onClick={() => {
                                setChoisi(choisi === mo.n ? null : mo.n!);
                                const grand = window.matchMedia("(min-width: 1024px)").matches;
                                const cible = grand ? `note-${mo.n}` : "note-ouverte";
                                // Sur téléphone, la remarque s'ouvre sous la strophe : on la fait
                                // remonter au-dessus de la barre d'onglets.
                                setTimeout(
                                  () => document.getElementById(cible)?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
                                  grand ? 0 : 60,
                                );
                              }}
                              aria-label={`${a.extrait} : ${a.titre}`}
                              className="cursor-pointer rounded-[5px] px-[3px] py-px transition-shadow"
                              style={{
                                background: fond(c),
                                boxShadow: choisi === mo.n ? `0 0 0 2px ${c}` : undefined,
                                boxDecorationBreak: "clone",
                                WebkitBoxDecorationBreak: "clone",
                              }}
                            >
                              {/* Le numéro reste collé au dernier mot : il ne part pas seul à la ligne. */}
                              {insecables(mo.t).replace(/\S+$/, "")}
                              <span className="whitespace-nowrap">
                                {insecables(mo.t).match(/\S+$/)?.[0]}
                                <sup
                                  aria-hidden
                                  className="ml-0.5 inline-flex size-[16px] items-center justify-center rounded-full bg-ink indent-0 align-super font-sans text-[10px] font-semibold not-italic text-bg"
                                >
                                  {mo.n}
                                </sup>
                              </span>
                            </span>
                          </Fragment>
                        );
                      })}
                    </p>
                  ))}
                  {passage.nonEtudie && j > 0 && !m.passages[j - 1].passage.nonEtudie && (
                    <p className="font-sans text-[12px] not-italic">Strophes à lire, mais pas à expliquer.</p>
                  )}
                </div>

                {/* Ordinateur : toutes les remarques dans la marge. */}
                <div className="hidden flex-col gap-1.5 lg:flex">
                  {visibles &&
                    passage.annotations.map((a, k) => (
                      <Note key={k} a={a} n={premier + k} couleur={couleur(a.cat)} categorie={nomCat(a.cat)} actif={choisi === premier + k} />
                    ))}
                </div>
                {/* Téléphone : la remarque du passage touché, sous la strophe. */}
                {ouverte && visibles && (
                  <motion.div
                    key={choisi}
                    initial={{ opacity: 0, transform: "translate3d(0, -6px, 0)" }}
                    animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
                    id="note-ouverte"
                    className="mt-2.5 scroll-mb-28 lg:hidden"
                  >
                    <Note a={ouverte} n={choisi!} couleur={couleur(ouverte.cat)} categorie={nomCat(ouverte.cat)} carte />
                  </motion.div>
                )}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}

function FicheTexte({ texte, matiere }: { texte: TexteBac; matiere: Matiere }) {
  const foncee = encre(matiere.couleur);
  const categories = categoriesDe(texte);
  const puces = (points: string[]) => (
    <ul className="flex flex-col gap-1.5">
      {points.map((p, i) => (
        <li key={i} className="flex gap-2.5 text-[15px] leading-relaxed">
          <span className="mt-[10px] size-1.5 shrink-0 rounded-full" style={{ background: matiere.couleur }} />
          <span className="min-w-0">{formule(p)}</span>
        </li>
      ))}
    </ul>
  );
  // La fiche faisait une dizaine d'écrans sur téléphone : chaque partie se replie, l'essentiel
  // et la problématique restent ouverts, un sommaire mène à chaque partie.
  const parties = [
    { id: "intro", nom: "Introduction" },
    ...texte.mouvements.map((m, i) => ({ id: `m${i}`, nom: ["I", "II", "III", "IV"][i] })),
    { id: "conclusion", nom: "Conclusion" },
    { id: "grammaire", nom: "Grammaire" },
  ];
  const zone = useRef<HTMLDivElement>(null);
  const ouvrir = (id: string) => {
    const d = zone.current?.querySelector<HTMLDetailsElement>(`#fiche-${id}`);
    if (!d) return;
    d.open = true;
    d.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const toutOuvrir = (ouvert: boolean) =>
    zone.current?.querySelectorAll<HTMLDetailsElement>("details[data-partie]").forEach((d) => (d.open = ouvert));
  return (
    <div className="mx-auto max-w-[820px] rounded-[22px] border border-line bg-surface px-5 pb-7 pt-5 shadow-card sm:px-9 sm:pt-7">
      <div className="rounded-2xl px-4 py-3" style={{ background: pastel(matiere.couleur, 13) }}>
        <p className="surtitre" style={{ color: foncee }}>
          Problématique
        </p>
        {(() => {
          // « … ? (Autre problématique possible : …) » : la seconde sur sa propre ligne.
          const m = texte.problematique.match(/^(.*?)\s*\(Autre problématique possible : (.*)\)$/);
          return m ? (
            <>
              <p className="mt-1 text-[15.5px] leading-relaxed">{insecables(m[1])}</p>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">
                <span className="font-semibold">Autre problématique possible : </span>
                {insecables(m[2])}
              </p>
            </>
          ) : (
            <p className="mt-1 text-[15.5px] leading-relaxed">{insecables(texte.problematique)}</p>
          );
        })()}
      </div>

      {texte.imprimable && (
        <LienPdf
          href={lienFichier(texte.imprimable)}
          titre="Fiches à imprimer"
          className="mt-3 flex min-h-11 items-center gap-2.5 rounded-xl border border-line px-3 py-2 text-[14px] font-medium transition-colors hover:border-ink/30"
        >
          <Printer size={17} className="shrink-0 text-accent" />
          <span className="min-w-0 flex-1">Fiche à imprimer · une page A4</span>
        </LienPdf>
      )}

      {texte.essentiel && (
        <div className="mt-4 rounded-2xl border border-line px-4 py-3">
          <p className="surtitre" style={{ color: foncee }}>
            L&apos;essentiel en une minute
          </p>
          <ul className="mt-1.5 flex flex-col gap-1.5">
            {texte.essentiel.map((p, i) => (
              <li key={i} className="flex gap-2.5 text-[15px] leading-relaxed">
                <span className="mt-[3px] shrink-0 font-semibold tabular-nums" style={{ color: foncee }}>
                  {i + 1}.
                </span>
                <span className="min-w-0">{formule(p)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {texte.lecture && (
        <p className="mt-4 flex gap-2.5 text-[14px] leading-relaxed text-muted">
          <Mic size={16} className="mt-1 shrink-0" />
          <span>
            <span className="font-semibold text-ink">Lecture (2 points).</span> {insecables(texte.lecture)}
          </span>
        </p>
      )}

      <nav aria-label="Parties de la fiche" className="mt-5 flex flex-wrap items-center gap-1.5">
        {parties.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => ouvrir(p.id)}
            className="min-h-9 rounded-full border border-line px-3 text-[13px] font-semibold text-ink transition-colors hover:border-ink/30"
          >
            {p.nom}
          </button>
        ))}
        <button type="button" onClick={() => toutOuvrir(true)} className="min-h-9 px-2 text-[13px] font-semibold text-accent">
          Tout déplier
        </button>
        <button type="button" onClick={() => toutOuvrir(false)} className="min-h-9 px-2 text-[13px] font-semibold text-muted">
          Tout replier
        </button>
      </nav>

      <div ref={zone} className="mt-2">
        <PartieFiche id="intro" nom="Introduction" couleur={foncee}>
          {puces(texte.introduction)}
          <div className="mt-4 rounded-2xl border border-line px-4 py-3">
            <p className="surtitre text-muted">Annonce du plan</p>
            <ol className="mt-1.5 flex flex-col gap-1 text-[15px]">
              {texte.mouvements.map((m, i) => (
                <li key={m.titre}>
                  <span className="font-semibold">{["I", "II", "III", "IV"][i]}.</span> {m.titre}
                </li>
              ))}
            </ol>
          </div>
        </PartieFiche>

        {texte.mouvements.map((m, i) => (
          <PartieFiche key={m.titre} id={`m${i}`} nom={`${["I", "II", "III", "IV"][i]}. ${m.titre}`} couleur={foncee}>
            {puces(m.fiche)}
            <p className="surtitre mb-1.5 mt-4 text-muted">Citations et procédés à placer</p>
            <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
              {m.passages
                .flatMap((p) => p.annotations)
                .filter((a) => a.cle || a.cat === "figure" || a.cat === "vers")
                .map((a, k) => (
                  <li key={k} className="flex items-baseline gap-2 text-[14px] leading-snug">
                    <span
                      className="relative top-[1px] size-2.5 shrink-0 rounded-full"
                      style={{ background: categories.find((c) => c.id === a.cat)?.couleur }}
                    />
                    <span className="min-w-0">
                      <i className="font-display">{insecables(`« ${a.extrait} »`)}</i> : {titreDansPhrase(a.titre)}
                    </span>
                  </li>
                ))}
            </ul>
          </PartieFiche>
        ))}

        <PartieFiche id="conclusion" nom="Conclusion" couleur={foncee}>
          {puces(texte.conclusion)}
        </PartieFiche>

        <PartieFiche id="grammaire" nom="Question de grammaire" couleur={foncee}>
          {texte.grammaire ? (
            <div className="text-[15px] leading-relaxed">
              <p className="font-semibold">{formule(texte.grammaire.question)}</p>
              <p className="mt-1">{formule(texte.grammaire.reponse)}</p>
            </div>
          ) : (
            <p className="text-[14px] text-muted">
              Ton prof n&apos;en a pas encore donné pour ce texte. Envoie-la dans le chat quand tu l&apos;auras.
            </p>
          )}
        </PartieFiche>
      </div>
      <Legende categories={categories} className="mt-6 border-t border-line pt-4" />
    </div>
  );
}

/** Une idée à dire : une remarque du texte, ou un point de l'introduction ou de la conclusion. */
type IdeeRecite = { extrait?: string; couleur?: string; titre?: string; texte: string };
type EtapeRecite = { nom: string; mouvement?: string; consigne: string; passage?: PassageBac; idees: IdeeRecite[] };

/** Les étapes de « Je récite » : introduction, chaque passage expliqué, conclusion. */
function etapesRecite(texte: TexteBac, essentiel: boolean): EtapeRecite[] {
  const categories = categoriesDe(texte);
  const romains = ["I", "II", "III", "IV"];
  const passages = texte.mouvements.flatMap((m, i) =>
    m.passages
      .filter((p) => !p.nonEtudie)
      .map((p) => ({ p, idees: p.annotations.filter((a) => !essentiel || a.cle) }))
      .filter(({ idees }) => idees.length > 0)
      .map(({ p, idees }) => ({
        mouvement: `${romains[i]} · ${m.titre}`,
        consigne: "Explique ce passage à voix haute, comme devant l'examinateur : les procédés, puis ce qu'ils montrent.",
        passage: p,
        idees: idees.map((a) => ({
          extrait: a.extrait,
          couleur: categories.find((c) => c.id === a.cat)?.couleur,
          titre: a.titre,
          texte: a.texte,
        })),
      })),
  );
  return [
    {
      nom: "Introduction",
      consigne: "Dis ton introduction à voix haute : l'auteur, l'œuvre et le texte, puis la problématique et le plan.",
      idees: [
        ...texte.introduction.map((t) => ({ texte: t })),
        { titre: "Problématique", texte: texte.problematique },
        { titre: "Plan", texte: texte.mouvements.map((m, i) => `${romains[i]}. ${m.titre}`).join(" ; ") },
      ],
    },
    ...passages.map((e, i) => ({ ...e, nom: `Passage ${i + 1}` })),
    {
      nom: "Conclusion",
      consigne: "Dis ta conclusion à voix haute : la réponse à la problématique, puis une ouverture.",
      idees: texte.conclusion.map((t) => ({ texte: t })),
    },
  ];
}

/** L'explication cachée : on la dit de tête, étape par étape, puis on coche. */
function JeRecite({ texte, matiere, versFiche }: { texte: TexteBac; matiere: Matiere; versFiche: () => void }) {
  const foncee = encre(matiere.couleur);
  // Même choix que le texte annoté : l'explication complète ne tient pas en douze minutes.
  const [mode, setMode] = useState<ModeAnnotations>(lireMode);
  const etapes = useMemo(() => etapesRecite(texte, mode === "essentiel"), [texte, mode]);
  const [rang, setRang] = useState(0);
  const [montre, setMontre] = useState(false);
  const [coches, setCoches] = useState<Set<number>>(new Set());
  const [bilan, setBilan] = useState<{ dites: number; total: number; oublis: { etape: string; idee: IdeeRecite }[] }>({
    dites: 0,
    total: 0,
    oublis: [],
  });
  const etape = etapes[rang];

  const recommencer = () => {
    setRang(0);
    setMontre(false);
    setCoches(new Set());
    setBilan({ dites: 0, total: 0, oublis: [] });
  };
  const changerMode = (m: ModeAnnotations) => {
    if (m === mode) return;
    setMode(m);
    recommencer();
    try {
      localStorage.setItem(CLE_MODE, m);
    } catch {}
  };

  if (!etape) {
    const pct = bilan.total ? Math.round((bilan.dites / bilan.total) * 100) : 0;
    return (
      <div className="mx-auto max-w-[560px] rounded-[22px] border border-line bg-surface p-7 text-center shadow-card">
        <p className="font-display text-[26px]">Texte terminé</p>
        <p className="mt-1 text-[15px] text-muted">
          Tu as pensé à dire {pluriel(bilan.dites, "idée")} sur {bilan.total} ({pct} %).
        </p>
        <p className="font-hand mt-2 text-[22px] text-accent">
          {pct >= 80 ? "Tu tiens ton explication." : pct >= 50 ? "Encore un passage et ce sera solide." : "Relis le texte annoté, puis recommence."}
        </p>
        {bilan.oublis.length > 0 && (
          <div className="mt-4 text-left">
            <p className="text-[13.5px] font-semibold text-bad">À retravailler ({bilan.oublis.length})</p>
            <ul className="mt-1.5 grid gap-1.5 text-[14px] leading-snug">
              {bilan.oublis.map(({ etape: e, idee: o }, k) => (
                <li key={k} className="flex gap-2">
                  <span className="w-[76px] shrink-0 text-[12.5px] font-semibold text-muted">{e}</span>
                  <span className="min-w-0">
                    {o.extrait && <span className="font-display">{insecables(`« ${o.extrait} » : `)}</span>}
                    {o.titre ? <span className="font-semibold">{insecables(o.titre)}</span> : <span className="line-clamp-2">{formule(o.texte)}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Bouton variante="contour" onClick={versFiche}>
            <BookOpen size={16} /> Texte annoté
          </Bouton>
          <Bouton onClick={recommencer}>
            <RotateCcw size={16} /> Recommencer
          </Bouton>
        </div>
      </div>
    );
  }

  const p = etape.passage;
  return (
    <div className="mx-auto max-w-[640px]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Quantité d'idées à dire" className="flex rounded-full border border-line p-0.5">
          {(
            [
              ["essentiel", "L’essentiel"],
              ["tout", "Tout"],
            ] as const
          ).map(([m, nom]) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => changerMode(m)}
              className={`min-h-9 rounded-full px-3 text-[13px] font-semibold transition-colors ${
                mode === m ? "bg-ink text-bg" : "text-muted hover:text-ink"
              }`}
            >
              {nom}
            </button>
          ))}
        </div>
        <span className="text-[12.5px] text-muted">{etapes.reduce((n, e) => n + e.idees.length, 0)} idées en tout</span>
      </div>
      <p className="surtitre" style={{ color: foncee }}>
        {etape.nom}
        {p ? ` sur ${etapes.length - 2} · ${etape.mouvement}` : ""}
      </p>
      <div className="mb-3 mt-2 h-1.5 overflow-hidden rounded-full bg-accent-soft">
        <div className="copper-bg h-full rounded-full transition-[width] duration-300" style={{ width: `${(rang / etapes.length) * 100}%` }} />
      </div>
      {p && (
        <div
          className={`rounded-[18px] border border-line bg-surface px-5 py-4 font-display text-[17px] leading-[1.75] shadow-card ${p.chapeau ? "text-center" : ""}`}
          style={{ borderTop: `4px solid ${matiere.couleur}` }}
        >
          {p.lignes.map((l, i) => (
            <p key={i} className={p.chapeau ? (i > 0 ? "text-[14.5px] italic" : "") : "pl-6 -indent-6"}>
              {insecables(l)}
            </p>
          ))}
        </div>
      )}

      {!montre ? (
        <>
          <p className="mt-4 text-[14.5px] leading-relaxed text-muted">
            {insecables(etape.consigne)} {pluriel(etape.idees.length, "idée")} à retrouver.
          </p>
          <ZoneAction cle={etape}>
            <Bouton className="mt-3 w-full" onClick={() => setMontre(true)}>
              <Eye size={16} /> J&apos;ai fini : voir ce qu&apos;il fallait dire
            </Bouton>
          </ZoneAction>
        </>
      ) : (
        <>
          <p className="mb-1.5 mt-4 text-[14px] text-muted">Coche ce que tu as pensé à dire :</p>
          <ul className="rounded-[18px] border border-line bg-surface px-4 py-1.5 shadow-card">
            {etape.idees.map((a, i) => {
              const coche = coches.has(i);
              return (
                <li key={i} className="border-t border-line first:border-t-0">
                  <button
                    role="checkbox"
                    aria-checked={coche}
                    onClick={() =>
                      setCoches((s) => {
                        const n = new Set(s);
                        if (n.has(i)) n.delete(i);
                        else n.add(i);
                        return n;
                      })
                    }
                    className="flex w-full items-start gap-3 py-2.5 text-left"
                  >
                    <span
                      className={`mt-0.5 flex size-[22px] shrink-0 items-center justify-center rounded-[7px] border-2 transition-colors ${
                        coche ? "border-ok bg-ok text-bg" : "border-line"
                      }`}
                    >
                      {coche && <Check size={14} strokeWidth={3} />}
                    </span>
                    <span className="min-w-0 text-[14.5px] leading-relaxed">
                      {a.extrait && (
                        <>
                          <span className="rounded-[5px] px-1 font-display" style={{ background: fond(a.couleur ?? "var(--copper)") }}>
                            {insecables(a.extrait)}
                          </span>{" "}
                        </>
                      )}
                      {a.titre && <span className="font-semibold">{insecables(`${a.titre} : `)}</span>}
                      {formule(a.texte)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <Bouton
            className="mt-3 w-full"
            onClick={() => {
              // Les idées non cochées : le bilan dira sur quoi revenir, étape par étape.
              setBilan((b) => ({
                dites: b.dites + coches.size,
                total: b.total + etape.idees.length,
                oublis: [
                  ...b.oublis,
                  ...etape.idees.filter((_, i) => !coches.has(i)).map((idee) => ({ etape: etape.nom, idee })),
                ],
              }));
              setCoches(new Set());
              setMontre(false);
              setRang((r) => r + 1);
            }}
          >
            {rang + 1 < etapes.length ? "Suite" : "Voir mon bilan"} · {coches.size}/{etape.idees.length}
          </Bouton>
        </>
      )}
    </div>
  );
}
