"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ZoneDictee } from "@/components/Dictee";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  BookMarked,
  Check,
  ChevronLeft,
  ChevronRight,
  CalendarClock,
  FileDown,
  Printer,
  FileText,
  Highlighter,
  Layers,
  Pencil,
  Play,
  Plus,
  ScrollText,
  Search,
  ClipboardCheck,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import type { Chapitre, Flashcard, Matiere, TextePoeme } from "@/lib/types";
import { encre, estDue, pastel, useLuno } from "@/lib/store";
import { demandeCours, repererDefinitions } from "@/lib/contenu";
import { joursAvant } from "@/lib/dates";
import { lienFichier, lienTravail } from "@/lib/liens";
import { LienPdf } from "@/components/LecteurPdf";
import {
  Bouton,
  BoutonIcone,
  Carte,
  Champ,
  EnvoyerAClaude,
  EtatVide,
  Fenetre,
  classeSaisie,
  pluriel,
} from "@/components/ui";
import { seanceAReprendre } from "@/lib/reprise";
import { Revision, type CarteARevoir } from "./Revision";
import { LectureActive } from "./LectureActive";
import { estJugee } from "@/lib/lecture";
import { aRetenirDe, estDefinitionDuCours, partiesDuChapitre } from "@/lib/parties";
import { MotPourMot } from "@/components/MotPourMot";
import { formule, texteBrut } from "@/components/Formule";
import { DessinSchema } from "@/components/Schema";
import { Curseur } from "@/components/Curseur";
import { OngletDefinitions } from "./Definitions";
import { OngletDates } from "./Dates";
import { OngletExosTypes, exosTypesDe } from "./ExosTypes";
import { ZoneExplicable } from "./Explications";
import { Illustration } from "@/components/Illustration";
import { classePastille, usePastille } from "@/lib/pastille";
import { Emoji } from "@/components/Emoji";

const ONGLETS = [
  { id: "cours", label: "Cours", icone: FileText },
  { id: "defs", label: "Déf", icone: BookMarked },
  { id: "dates", label: "Dates", icone: CalendarClock },
  { id: "flashcards", label: "Flashcards", icone: Layers },
  { id: "fiche", label: "Fiche", icone: ScrollText },
  { id: "exos", label: "Exos types", icone: ClipboardCheck },
] as const;
type Onglet = (typeof ONGLETS)[number]["id"];

const TAILLES = ["Express", "Courte", "Standard", "Détaillée", "Complète"];

export function VueChapitre({
  matiere,
  chapitre,
  onglet: ongletDemande,
}: {
  matiere: Matiere;
  chapitre: Chapitre;
  onglet: string | null;
}) {
  const s = useLuno();
  const router = useRouter();
  // Pas de définitions dans ce chapitre : pas d'onglet Déf (demandé le 2026-11-12).
  // Onglet Dates : seulement si le chapitre en a (matières non scientifiques).
  const onglets: (typeof ONGLETS)[number][] = ONGLETS.filter(
    (o) =>
      (o.id !== "defs" || (chapitre.definitions?.length ?? 0) > 0) &&
      (o.id !== "dates" || (chapitre.dates?.length ?? 0) > 0) &&
      // Exos types : chapitres scientifiques qui en ont (contenu/exos-types.ts).
      (o.id !== "exos" || exosTypesDe(chapitre) !== undefined),
  );
  // Chapitre publié : son « Cours » est presque vide (le contenu est dans les autres onglets).
  // Il passe en dernier, et le chapitre s'ouvre sur la fiche (critique de design du 2026-11-26).
  if (chapitre.publieId) onglets.push(...onglets.splice(onglets.findIndex((o) => o.id === "cours"), 1));
  const ongletParDefaut: Onglet = !chapitre.publieId
    ? "cours"
    : chapitre.fiche
      ? "fiche"
      : (chapitre.definitions?.length ?? 0) > 0
        ? "defs"
        : "flashcards";
  const onglet: Onglet = onglets.some((o) => o.id === ongletDemande)
    ? (ongletDemande as Onglet)
    : ongletParDefaut;
  const setOnglet = (o: Onglet) =>
    router.replace(lienTravail({ m: matiere.id, c: chapitre.id, o }), {
      scroll: false,
    });
  const [renommer, setRenommer] = useState(false);
  const [titre, setTitre] = useState(chapitre.titre);
  const [envoi, setEnvoi] = useState(false);
  const foncee = encre(matiere.couleur);

  // Flèches gauche et droite pour passer d'un onglet à l'autre.
  const surTouche = (e: React.KeyboardEvent) => {
    const i = onglets.findIndex((o) => o.id === onglet);
    const pas = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!pas) return;
    e.preventDefault();
    const suivant = onglets[(i + pas + onglets.length) % onglets.length].id;
    setOnglet(suivant);
    document.getElementById(`onglet-${suivant}`)?.focus();
  };

  const { conteneur: sousOngletsConteneur, pastille: sousOngletsPastille } = usePastille(onglet);
  return (
    <div>
      <Link
        href={lienTravail({ m: matiere.id })}
        className="-ml-1 mb-2 inline-flex min-h-11 items-center gap-1.5 px-1 text-[14px] font-semibold text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft size={16} /> <Emoji e={matiere.emoji} /> {matiere.nom}
      </Link>
      <div className="mb-5 flex items-start justify-between gap-2">
        <h1 className={`min-w-0 text-balance leading-tight sm:text-[40px] ${chapitre.titre.length > 45 ? "text-[21px] max-[379px]:text-[19px]" : "text-[25px]"}`}>
          {chapitre.titre}
        </h1>
        <div className="flex shrink-0">
          <BoutonIcone
            label="Renommer le chapitre"
            onClick={() => {
              setTitre(chapitre.titre);
              setRenommer(true);
            }}
          >
            <Pencil size={17} />
          </BoutonIcone>
          <BoutonIcone
            label="Supprimer le chapitre"
            className="hover:!text-bad"
            onClick={() => {
              s.supprimerChapitre(chapitre.id);
              router.replace(lienTravail({ m: matiere.id }));
            }}
          >
            <Trash2 size={17} />
          </BoutonIcone>
        </div>
      </div>

      <div
        ref={sousOngletsConteneur}
        className="relative mb-6 inline-flex max-w-full rounded-2xl border border-line bg-surface p-1 shadow-card"
        role="tablist"
        data-aligne-panneau
        aria-label="Contenu du chapitre"
        onKeyDown={surTouche}
      >
        <span
          ref={sousOngletsPastille}
          className={`${classePastille} rounded-xl`}
          style={{ background: pastel(matiere.couleur, 18) }}
        />
        {onglets.map(({ id, label, icone: Icone }) => (
          <button
            key={id}
            id={`onglet-${id}`}
            role="tab"
            aria-selected={onglet === id}
            data-actif={onglet === id}
            aria-controls="panneau-chapitre"
            tabIndex={onglet === id ? 0 : -1}
            onClick={() => setOnglet(id)}
            // Cinq onglets doivent tenir à 320 px : moins de marge et pas de compteur sur petit écran.
            className="relative flex min-h-11 items-center gap-2 rounded-xl px-2.5 py-2 text-[14.5px] font-semibold transition-colors duration-300 max-[379px]:px-1.5 max-[379px]:text-[13.5px] sm:px-5"
            style={{ color: onglet === id ? foncee : "var(--muted)" }}
          >
            <Icone size={16} className="relative hidden sm:block" />
            {/* « Exos types » devient « Exos » sur petit écran : cinq onglets tiennent à 320 px. */}
            <span className="relative">
              {id === "exos" ? (
                <>
                  <span className="max-[419px]:hidden">{label}</span>
                  <span className="min-[420px]:hidden">Exos</span>
                </>
              ) : id === "fiche" && (chapitre.fiche?.decoupage?.length ?? 0) > 1 ? (
                "Fiches"
              ) : (
                label
              )}
            </span>
            {id === "flashcards" && chapitre.flashcards.length > 0 && (
              <span className="relative rounded-full bg-ink/10 px-1.5 text-[11.5px] max-[419px]:hidden">
                {chapitre.flashcards.length}
              </span>
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={onglet}
          id="panneau-chapitre"
          role="tabpanel"
          aria-labelledby={`onglet-${onglet}`}
          initial={{ opacity: 0, transform: "translate3d(0, 10px, 0)" }}
          animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
          exit={{ opacity: 0, transform: "translate3d(0, -6px, 0)" }}
          transition={{ duration: 0.22 }}
        >
          {onglet === "cours" && (
            <OngletCours chapitre={chapitre} envoyer={() => setEnvoi(true)} />
          )}
          {/* Sélectionner un passage du cours propose « Expliquer » (demande à Claude). */}
          {onglet === "defs" && (
            <ZoneExplicable chapitre={chapitre} matiere={matiere.nom} onglet="defs">
              <OngletDefinitions
                chapitre={chapitre}
                matiere={matiere}
                envoyer={() => setEnvoi(true)}
              />
            </ZoneExplicable>
          )}
          {onglet === "dates" && (
            <ZoneExplicable chapitre={chapitre} matiere={matiere.nom} onglet="dates">
              <OngletDates chapitre={chapitre} matiere={matiere} />
            </ZoneExplicable>
          )}
          {onglet === "flashcards" && (
            <ZoneExplicable chapitre={chapitre} matiere={matiere.nom} onglet="flashcards">
              <OngletFlashcards
                chapitre={chapitre}
                matiere={matiere}
                envoyer={() => setEnvoi(true)}
                versCours={() => setOnglet("cours")}
              />
            </ZoneExplicable>
          )}
          {onglet === "fiche" && (
            <ZoneExplicable chapitre={chapitre} matiere={matiere.nom} onglet="fiche">
              <OngletFiche
                chapitre={chapitre}
                matiere={matiere}
                envoyer={() => setEnvoi(true)}
                versCours={() => setOnglet("cours")}
              />
            </ZoneExplicable>
          )}
          {onglet === "exos" && (
            <ZoneExplicable chapitre={chapitre} matiere={matiere.nom} onglet="exos">
              <OngletExosTypes chapitre={chapitre} matiere={matiere} />
            </ZoneExplicable>
          )}
        </motion.div>
      </AnimatePresence>

      <Fenetre
        ouverte={renommer}
        fermer={() => setRenommer(false)}
        titre="Renommer le chapitre"
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!titre.trim()) return;
            s.renommerChapitre(chapitre.id, titre.trim());
            setRenommer(false);
          }}
        >
          <Champ label="Titre">
            <input
              autoFocus
              required
              className={classeSaisie}
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
            />
          </Champ>
          <Bouton type="submit" className="self-end">
            Enregistrer
          </Bouton>
        </form>
      </Fenetre>

      <EnvoyerAClaude
        ouverte={envoi}
        fermer={() => setEnvoi(false)}
        titre="Envoyer le cours à Claude"
        objet={`Cours : ${matiere.nom} · ${chapitre.titre}`}
        texte={demandeCours(matiere.nom, chapitre.titre, chapitre.cours)}
        resultat="les flashcards, la fiche de révision et les exercices"
        demande={{ type: "cours", meta: { matiere: matiere.nom, chapitre: chapitre.titre } }}
      />
    </div>
  );
}

function Documents({ chapitre, imprimables = false }: { chapitre: Chapitre; imprimables?: boolean }) {
  const liste = chapitre.documents.filter((d) => Boolean(d.imprimable) === imprimables);
  if (liste.length === 0) return null;
  return (
    <Carte className="mb-5">
      <p className="mb-3 text-[17px] font-semibold">{imprimables ? "Fiches à imprimer" : "Documents du prof"}</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {liste.map((d) => (
          <li key={d.fichier}>
            <LienPdf
              href={lienFichier(d.fichier)}
              titre={d.titre}
              className="group flex min-h-14 items-center gap-3 rounded-xl border border-line bg-bg/50 px-3 py-2.5 transition-colors hover:border-ink/30"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                {d.imprimable ? <Printer size={18} /> : <FileDown size={18} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium leading-snug">
                  {d.titre}
                </span>
                <span className="block text-[12.5px] text-muted">
                  {d.detail ?? "PDF"}
                </span>
              </span>
            </LienPdf>
          </li>
        ))}
      </ul>
    </Carte>
  );
}

function OngletCours({
  chapitre,
  envoyer,
}: {
  chapitre: Chapitre;
  envoyer: () => void;
}) {
  const majCours = useLuno((s) => s.majCours);
  const ajouterFlashcards = useLuno((s) => s.ajouterFlashcards);
  const fichier = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const mots = chapitre.cours.trim()
    ? chapitre.cours.trim().split(/\s+/).length
    : 0;
  // Chapitre rédigé par Claude : le contenu existe déjà, les notes sont facultatives.
  const publie = Boolean(chapitre.publieId);
  const [notesOuvertes, setNotesOuvertes] = useState(!publie || mots > 0);

  const reperer = () => {
    const trouvees = repererDefinitions(chapitre.cours);
    const ajoutees = ajouterFlashcards(chapitre.id, trouvees);
    setMessage(
      ajoutees > 0
        ? `${pluriel(ajoutees, "flashcard ajoutée", "flashcards ajoutées")} dans l'onglet Flashcards.`
        : trouvees.length > 0
          ? "Ces définitions sont déjà dans tes flashcards."
          : "Aucune ligne « Terme : définition » trouvée dans ce cours.",
    );
  };

  if (!notesOuvertes)
    return (
      <>
        <Documents chapitre={chapitre} />
        <Carte className="flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-[200px] flex-1 text-[14.5px] text-muted">
            Flashcards, fiche, définitions et exercices sont déjà prêts. Tu peux ajouter tes
            propres notes sur ce chapitre.
          </p>
          <Bouton variante="contour" onClick={() => setNotesOuvertes(true)}>
            <Plus size={16} /> Ajouter mes notes
          </Bouton>
        </Carte>
      </>
    );

  return (
    <>
      <Documents chapitre={chapitre} />
      <Carte>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-[200px] flex-1 text-[14.5px] text-muted">
            {publie
              ? "Tes notes sur ce chapitre, en plus du contenu déjà prêt."
              : "Colle ton cours ici ou importe un fichier texte. Pour un PDF ou une photo, utilise le bouton « Envoyer à Claude » ci-dessous."}
          </p>
          <input
            ref={fichier}
            type="file"
            accept=".txt,.md,text/plain"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) majCours(chapitre.id, await f.text());
              e.target.value = "";
            }}
          />
          <Bouton variante="contour" onClick={() => fichier.current?.click()}>
            <Upload size={16} /> Importer (.txt, .md)
          </Bouton>
        </div>
        <ZoneDictee
          aria-label="Texte du cours"
          className={classeSaisie + " min-h-[320px] resize-y leading-relaxed"}
          placeholder={
            "Exemple :\n\nI. Nombre dérivé\nNombre dérivé : limite du taux de variation quand h tend vers 0.\n…"
          }
          value={chapitre.cours}
          changer={(v) => majCours(chapitre.id, v)}
        />
        <p className="mt-2 text-[13px] text-muted">
          {pluriel(mots, "mot")} · enregistré automatiquement
        </p>

        {!publie && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-accent-soft p-4">
            <p className="text-[15px] font-semibold">
              Flashcards, fiche et exercices
            </p>
            <p className="mt-0.5 text-[13.5px] text-ink/75">
              Claude les rédige à partir de ton cours et les ajoute au site.
            </p>
            <Bouton className="mt-3" onClick={envoyer}>
              <Send size={16} /> Envoyer à Claude
            </Bouton>
          </div>
          <div className="rounded-xl border border-line p-4">
            <p className="text-[15px] font-semibold">Flashcards rapides</p>
            <p className="mt-0.5 text-[13.5px] text-muted">
              Transforme en flashcards les lignes écrites « Terme : définition
              ».
            </p>
            <Bouton
              variante="contour"
              className="mt-3"
              onClick={() => (mots ? reperer() : setMessage("Écris ou colle d'abord ton cours dans le champ ci-dessus."))}
            >
              <Search size={16} /> Repérer les définitions
            </Bouton>
          </div>
        </div>
        )}
        {message && (
          <p role="status" className="mt-3 text-[14px] text-ink">
            {message}
          </p>
        )}
      </Carte>
    </>
  );
}

function prochaineRevue(c: Flashcard): string {
  // Suspendue depuis une révision : réactivable dans les statistiques.
  if (c.suspendue) return "Suspendue";
  if (estDue(c)) return c.niveau === 0 ? "Nouvelle" : "À revoir";
  const j = joursAvant(c.echeance);
  return j === 1 ? "Revue demain" : `Revue dans ${j} j`;
}

function OngletFlashcards({
  chapitre,
  matiere,
  envoyer,
  versCours,
}: {
  chapitre: Chapitre;
  matiere: Matiere;
  envoyer: () => void;
  versCours: () => void;
}) {
  const s = useLuno();
  const router = useRouter();
  const params = useSearchParams();
  // Trier en lisant (lecture active, maquette B du 2026-12-12) : `v=lire`, passage dans `f`.
  const lecture = params.get("v") === "lire" && (chapitre.fiche?.sections.length ?? 0) > 0 && chapitre.flashcards.length > 0;
  // Après « Recharger », la séance de ce chapitre se rouvre (lib/reprise.ts).
  const [seance, setSeance] = useState<CarteARevoir[] | null>(() => seanceAReprendre()?.cartes ?? null);
  const [edition, setEdition] = useState<Flashcard | "nouvelle" | null>(null);
  const [recto, setRecto] = useState("");
  const [verso, setVerso] = useState("");
  // Réviser une partie seulement : les fiches du découpage, à cocher (demandé le 2026-11-30 :
  // « travailler la Frise et Une nouvelle France séparément »). Choix gardé dans ce navigateur.
  const parties = useMemo(() => partiesDuChapitre(chapitre), [chapitre]);
  const cleChoix = `luno-parties-${chapitre.id}`;
  const [choix, setChoix] = useState<string[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(cleChoix) ?? "[]");
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  });
  const choisies = choix.filter((t) => parties.some((p) => p.titre === t));
  const basculer = (titre: string) => {
    const v = choisies.includes(titre) ? choisies.filter((t) => t !== titre) : [...choisies, titre];
    setChoix(v);
    try {
      localStorage.setItem(cleChoix, JSON.stringify(v));
    } catch {}
  };
  const toutes = chapitre.flashcards;
  const cartes = choisies.length
    ? parties.filter((p) => choisies.includes(p.titre)).flatMap((p) => p.cartes)
    : toutes;
  const dues = cartes.filter(estDue);

  const ouvrir = (c: Flashcard | "nouvelle") => {
    setRecto(c === "nouvelle" ? "" : c.recto);
    setVerso(c === "nouvelle" ? "" : c.verso);
    setEdition(c);
  };
  const lancer = (liste: Flashcard[]) =>
    setSeance(liste.map((c) => ({ chapitreId: chapitre.id, carteId: c.id })));

  if (seance)
    return <Revision cartes={seance} terminer={() => setSeance(null)} />;
  if (lecture) return <LectureActive chapitre={chapitre} matiere={matiere} index={Number(params.get("f")) || 0} />;
  const triees = toutes.filter(estJugee).length;

  return (
    <div>
      {parties.length > 1 && (
        <div className="mb-4">
          <p className="mb-2 text-[13.5px] font-semibold text-muted">Réviser seulement :</p>
          <div role="group" aria-label="Fiches à réviser" className="flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={choisies.length === 0}
              onClick={() => {
                setChoix([]);
                try {
                  localStorage.removeItem(cleChoix);
                } catch {}
              }}
              className={`min-h-10 rounded-full border px-3.5 text-[14px] font-semibold transition-colors ${
                choisies.length === 0 ? "border-ink bg-ink text-bg" : "border-line text-muted hover:text-ink"
              }`}
            >
              Tout le chapitre · {toutes.length}
            </button>
            {parties.map((p) => {
              const actif = choisies.includes(p.titre);
              return (
                <button
                  key={p.titre}
                  type="button"
                  aria-pressed={actif}
                  onClick={() => basculer(p.titre)}
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-semibold transition-colors ${
                    actif ? "border-ink bg-ink text-bg" : "border-line text-muted hover:text-ink"
                  }`}
                >
                  {actif && <Check size={14} strokeWidth={3} />}
                  {p.titre} · {p.cartes.length}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {toutes.length === 0 ? (
        <EtatVide
          icone={<Layers size={26} />}
          titre="Pas encore de flashcards"
          texte="Envoie ton cours à Claude pour qu'il les rédige, ou ajoute-les toi-même."
          action={
            <>
              {chapitre.cours.trim() ? (
                <Bouton onClick={envoyer}>
                  <Send size={16} /> Envoyer le cours à Claude
                </Bouton>
              ) : (
                <Bouton onClick={versCours}>Ajouter le cours</Bouton>
              )}
              <Bouton variante="contour" onClick={() => ouvrir("nouvelle")}>
                <Plus size={16} /> Ajouter une carte
              </Bouton>
            </>
          }
        />
      ) : (
        <>
          <Carte className="mb-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[17px] font-semibold">
                  {dues.length > 0
                    ? dues.every((c) => c.niveau === 0)
                      ? `${pluriel(dues.length, "carte nouvelle", "cartes nouvelles")} à découvrir`
                      : `${pluriel(dues.length, "carte")} à revoir`
                    : "Tout est à jour"}
                </p>
                <p className="mt-0.5 text-[14px] text-muted">
                  {pluriel(cartes.length, "flashcard")}{" "}
                  {choisies.length ? `dans ${choisies.length > 1 ? "ces fiches" : "cette fiche"}` : "dans ce chapitre"}. Touche
                  une carte pour la modifier.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Bouton variante="contour" onClick={() => ouvrir("nouvelle")}>
                  <Plus size={16} /> Ajouter
                </Bouton>
                {dues.length > 0 ? (
                  <Bouton onClick={() => lancer(dues)}>
                    <Play size={16} /> Réviser ({dues.length})
                  </Bouton>
                ) : (
                  <Bouton variante="doux" onClick={() => lancer(cartes)}>
                    <Play size={16} /> Tout revoir
                  </Bouton>
                )}
              </div>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-line">
              <motion.div
                className="h-full rounded-full bg-ok"
                animate={{
                  width: `${((cartes.length - dues.length) / cartes.length) * 100}%`,
                }}
                transition={{ type: "spring", stiffness: 120, damping: 20 }}
              />
            </div>
          </Carte>

          {(chapitre.fiche?.sections.length ?? 0) > 0 && (
            <button
              type="button"
              onClick={() => router.push(lienTravail({ m: matiere.id, c: chapitre.id, o: "flashcards", v: "lire" }), { scroll: false })}
              className="mb-5 flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-left shadow-card transition-colors hover:border-ink/30"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Highlighter size={19} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15.5px] font-semibold">Trier en lisant le cours</span>
                <span className="block text-[13.5px] leading-snug text-muted">
                  {triees === 0
                    ? "Relis la fiche : chaque carte y est surlignée, tu dis si elle tombera."
                    : `${triees} sur ${toutes.length} cartes triées. Reprendre la lecture.`}
                </span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-muted" />
            </button>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <AnimatePresence initial={false}>
              {cartes.map((c, i) => (
                <motion.button
                  key={c.id}
                  initial={{ opacity: 0, transform: "translate3d(0, 12px, 0) scale(0.97)" }}
                  animate={{ opacity: 1, transform: "translate3d(0, 0px, 0) scale(1)" }}
                  exit={{ opacity: 0, transform: "translate3d(0, 0px, 0) scale(0.95)" }}
                  transition={{ delay: Math.min(i * 0.03, 0.3) }}
                  onClick={() => ouvrir(c)}
                  className="rounded-2xl border border-line bg-surface p-4 text-left shadow-card transition-colors hover:border-ink/30"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="text-[15.5px] font-semibold">
                      {formule(c.recto)}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${
                        estDue(c)
                          ? "bg-accent-soft text-accent"
                          : "bg-ink/5 text-muted"
                      }`}
                    >
                      {prochaineRevue(c)}
                    </span>
                  </span>
                  <span className="mt-1 block text-[14px] leading-snug text-muted">
                    {formule(c.verso)}
                  </span>
                  {estDefinitionDuCours(chapitre, c) && <MotPourMot className="mt-2" />}
                  {c.schema && (
                    <DessinSchema
                      schema={c.schema}
                      dansBouton
                      hauteurMax={150}
                      className="mt-3 !p-2.5"
                    />
                  )}
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        </>
      )}

      <Fenetre
        ouverte={edition !== null}
        fermer={() => setEdition(null)}
        titre={
          edition === "nouvelle"
            ? "Nouvelle flashcard"
            : "Modifier la flashcard"
        }
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!recto.trim() || !verso.trim() || !edition) return;
            const k = { recto: recto.trim(), verso: verso.trim() };
            if (edition === "nouvelle") s.ajouterFlashcards(chapitre.id, [k]);
            else s.modifierFlashcard(chapitre.id, edition.id, k);
            setEdition(null);
          }}
        >
          <Champ label="Recto (terme ou question)">
            <input
              autoFocus
              required
              className={classeSaisie}
              value={recto}
              onChange={(e) => setRecto(e.target.value)}
            />
          </Champ>
          <Champ label="Verso (définition ou réponse)">
            <textarea
              required
              rows={4}
              className={classeSaisie}
              value={verso}
              onChange={(e) => setVerso(e.target.value)}
            />
          </Champ>
          <div className="flex items-center justify-between">
            {edition !== "nouvelle" && edition ? (
              <Bouton
                type="button"
                variante="fantome"
                className="!text-bad"
                onClick={() => {
                  s.supprimerFlashcard(chapitre.id, edition.id);
                  setEdition(null);
                }}
              >
                <Trash2 size={16} /> Supprimer
              </Bouton>
            ) : (
              <span />
            )}
            <Bouton type="submit">
              {edition === "nouvelle" ? "Ajouter" : "Enregistrer"}
            </Bouton>
          </div>
        </form>
      </Fenetre>
    </div>
  );
}

function OngletFiche({
  chapitre,
  matiere,
  envoyer,
  versCours,
}: {
  chapitre: Chapitre;
  matiere: Matiere;
  envoyer: () => void;
  versCours: () => void;
}) {
  const majTaille = useLuno((s) => s.majTailleFiche);
  const router = useRouter();
  const params = useSearchParams();
  const fiche = chapitre.fiche;
  const taille = chapitre.tailleFiche;
  const foncee = encre(matiere.couleur);
  // Plusieurs fiches dans le chapitre : celle qu'on lit est gardée dans l'adresse (`f`).
  const parties = fiche?.decoupage && fiche.decoupage.length > 1 ? fiche.decoupage : null;
  const iPartie = parties ? Math.min(parties.length - 1, Math.max(0, Number(params.get("f")) || 0)) : 0;
  const partie = parties?.[iPartie];
  // Six fiches ou plus : un sommaire en grille à l'ouverture (maquette A, 2026-11-27), puis la fiche
  // choisie avec « Toutes les fiches » et des flèches précédente / suivante.
  const avecSommaire = (parties?.length ?? 0) >= 6;
  const auSommaire = avecSommaire && params.get("f") === null;
  const lienPartie = (i: number | null) =>
    lienTravail({ m: matiere.id, c: chapitre.id, o: "fiche", f: i === null ? undefined : avecSommaire || i ? String(i) : undefined });
  const choisirPartie = (i: number) => router.replace(lienPartie(i), { scroll: false });
  const ouvrirPartie = (i: number) => {
    router.push(lienPartie(i), { scroll: false });
    window.scrollTo({ top: 0 });
  };
  const versSommaire = () => router.replace(lienPartie(null), { scroll: false });
  const passer = (i: number) => {
    choisirPartie(i);
    document.getElementById("onglet-fiche")?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  if (!fiche) {
    return (
      <EtatVide
        icone={<ScrollText size={26} />}
        titre="Pas encore de fiche"
        texte="Claude rédige la fiche à partir de ton cours. Tu pourras ensuite régler sa longueur avec un curseur, de l'essentiel au cours complet."
        action={
          chapitre.cours.trim() ? (
            <Bouton onClick={envoyer}>
              <Send size={16} /> Envoyer le cours à Claude
            </Bouton>
          ) : (
            <Bouton onClick={versCours}>Ajouter le cours</Bouton>
          )
        }
      />
    );
  }

  if (auSommaire && parties)
    return (
      <>
        <Documents chapitre={chapitre} imprimables />
        <SommaireFiches parties={parties} ouvrir={ouvrirPartie} couleur={foncee} />
      </>
    );

  // Toutes les sections et tous les points restent dans la page : ceux qui dépassent la
  // taille choisie sont repliés en CSS (classe `repli`), ce qui garde le curseur fluide.
  let rang = 0;
  const choisies = partie ? partie.sections.map((i) => fiche.sections[i]).filter(Boolean) : fiche.sections;
  // Tailles qui changent vraiment quelque chose : une taille sans point nouveau (ex. aucun point
  // n = 5) est fondue dans la précédente (demandé le 2026-11-24 : « Détaillée » et « Complète »
  // identiques). La plus grande s'appelle toujours « Complète ».
  const niveaux = [...new Set(choisies.flatMap((sec) => sec.points.map((p) => Math.min(5, Math.max(1, p.n)))))].sort(
    (a, b) => a - b,
  );
  if (niveaux.length === 0) niveaux.push(1);
  const iNiveau = Math.max(0, niveaux.filter((n) => n <= taille).length - 1);
  const tailleVue = niveaux[iNiveau];
  const nomTaille = (i: number) => (i === niveaux.length - 1 ? TAILLES[4] : TAILLES[niveaux[i] - 1]);
  // « Express » en résumé (demandé le 2026-11-30) : quand la fiche a des versions courtes, la
  // première taille montre tout le chapitre, chaque point en une ligne (`court`).
  const aDesCourts = choisies.some((sec) => sec.points.some((p) => p.court));
  const enResume = aDesCourts && iNiveau === 0 && niveaux.length > 1;
  const montre = (p: (typeof choisies)[number]["points"][number]) => (enResume ? !!p.court : p.n <= tailleVue);
  const sections = choisies.map((sec) => {
    const visible = sec.points.some(montre);
    return { ...sec, visible, numero: visible ? ++rang : rang };
  });
  const nbPoints = choisies.reduce((n, sec) => n + sec.points.filter(montre).length, 0);

  return (
    <>
    {!avecSommaire && iPartie === 0 && <Documents chapitre={chapitre} imprimables />}
    <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
      {avecSommaire && parties && (
        <div className="flex min-w-0 items-center justify-between gap-3 lg:col-span-2">
          <button
            onClick={versSommaire}
            className="flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[14px] font-semibold shadow-card"
          >
            <ChevronLeft size={16} /> Toutes les fiches
          </button>
          <span className="text-[13px] text-muted">
            {iPartie + 1} sur {parties.length}
          </span>
        </div>
      )}
      {parties && partie && !avecSommaire && (
        <div className="min-w-0 lg:col-span-2">
          <RegleFiches titres={parties.map((x) => x.titre)} actif={iPartie} choisir={choisirPartie} couleur={foncee} />
          <p className="mt-1.5 text-[13.5px] text-muted">{partie.sujet}</p>
        </div>
      )}
      {/* Une seule taille : pas de réglage à afficher (critique du 2026-11-26). */}
      {niveaux.length > 1 && (
      <Carte className="h-fit lg:sticky lg:top-24">
        <p className="text-[17px] font-semibold">Taille de la fiche</p>
        <div className="mt-4 flex items-baseline justify-between">
          <motion.span
            key={tailleVue}
            initial={{ opacity: 0, transform: "translate3d(0, 6px, 0)" }}
            animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
            className="font-display text-[28px] text-accent"
          >
            {nomTaille(iNiveau)}
          </motion.span>
          <span className="text-[13px] text-muted">
            {pluriel(nbPoints, "point")}
          </span>
        </div>
        <Curseur
          min={0}
          max={niveaux.length - 1}
          value={iNiveau}
          onChange={(i) => majTaille(chapitre.id, niveaux[Math.min(i, niveaux.length - 1)])}
          label="Taille de la fiche"
          valueText={nomTaille(iNiveau)}
          reperes
          className="mt-4"
        />
        <div className="mt-2 flex justify-between text-[12px] text-muted">
          <span>{aDesCourts ? "Tout, en bref" : "L'essentiel"}</span>
          <span>Tout le cours</span>
        </div>
      </Carte>
      )}

      <article className={`overflow-hidden rounded-[18px] border border-line bg-surface shadow-card ${niveaux.length > 1 ? "" : "lg:col-span-2"}`}>
        <div
          className="px-6 py-3.5 sm:px-8 sm:py-5"
          style={{ background: pastel(matiere.couleur, 16) }}
        >
          <p className="surtitre" style={{ color: foncee }}>
            {parties ? `Fiche ${iPartie + 1} sur ${parties.length}` : "Fiche de révision"}
            {niveaux.length > 1 && ` · ${nomTaille(iNiveau)}`}
          </p>
          {/* Le titre du chapitre est déjà en haut de la page : répété seulement sur grand écran.
              Avec plusieurs fiches, c'est le titre de la fiche qui compte, partout. */}
          <h2 className={`mt-1 text-[24px] sm:text-[28px] ${partie ? "" : "hidden sm:block"}`} style={{ color: foncee }}>
            {partie ? partie.titre : chapitre.titre}
          </h2>
        </div>
        <div className="flex flex-col px-6 pb-6 pt-1 sm:px-8">
          {sections.map((sec) => (
            <section key={sec.titre} className="repli" data-ouvert={sec.visible}>
              <div>
              {/* Une fiche faite d'une seule section : son titre est déjà celui de la fiche. */}
              {!(partie && sections.length === 1) && (
              <h3 className="mb-2 mt-5 flex items-center gap-2.5 text-[18px]">
                <span
                  className="flex size-6 items-center justify-center rounded-md font-sans text-[12.5px] font-semibold"
                  style={{
                    background: pastel(matiere.couleur, 30),
                    color: foncee,
                  }}
                >
                  {sec.numero}
                </span>
                {formule(sec.titre)}
              </h3>
              )}
              {sec.poeme && <PoemeReplie poeme={sec.poeme} couleur={foncee} />}
              {sec.imprimable && (
                <LienPdf
                  href={lienFichier(sec.imprimable)}
                  titre={`Fiche à imprimer · ${texteBrut(sec.titre)}`}
                  className="mb-3 flex min-h-11 items-center gap-2.5 rounded-2xl border border-line px-4 py-2 text-[14px] font-medium transition-colors hover:border-ink/30"
                >
                  <Printer size={17} className="shrink-0" style={{ color: foncee }} />
                  <span className="min-w-0 flex-1">Fiche à imprimer · une page A4</span>
                </LienPdf>
              )}
              <ul className="flex flex-col pl-1">
                  {sec.points.map((p) => (
                    <li
                      key={p.t}
                      className="repli"
                      data-ouvert={montre(p)}
                      aria-hidden={!montre(p) || undefined}
                    >
                      <div className="flex gap-2.5 py-[3px] text-[15px] leading-relaxed">
                      <span
                        className="mt-[10px] size-1.5 shrink-0 rounded-full"
                        style={{ background: matiere.couleur }}
                      />
                      <span className="min-w-0 flex-1">
                        {formule(enResume && p.court ? p.court : p.t)}
                        {p.schema && (
                          <DessinSchema
                            schema={p.schema}
                            className="mb-2 mt-3 max-w-[520px]"
                          />
                        )}
                        {p.image && <Illustration image={p.image} className="mb-2 mt-3 max-w-[640px]" />}
                      </span>
                      </div>
                    </li>
                  ))}
              </ul>
              </div>
            </section>
          ))}
          {/* Les mots-clés de cette fiche seulement, pas ceux de tout le chapitre (demandé le 2026-11-30). */}
          {aRetenirDe(fiche, partie).length > 0 && (
            <div className="mt-6 rounded-2xl bg-accent-soft p-4">
              <p className="surtitre mb-2 text-accent">Mots-clés à retenir</p>
              <div className="flex flex-wrap gap-2">
                {aRetenirDe(fiche, partie).map((m) => (
                  <span
                    key={m}
                    className="rounded-full bg-surface px-3 py-1 text-[13.5px] font-semibold"
                  >
                    {formule(m)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </article>
      {avecSommaire && parties && (
        <nav className="grid grid-cols-2 gap-2.5 lg:col-start-2" aria-label="Fiche précédente ou suivante">
          {iPartie > 0 ? (
            <button
              onClick={() => passer(iPartie - 1)}
              className="flex min-h-12 items-center gap-1.5 rounded-2xl border border-line bg-surface px-3 text-left text-[14px] font-semibold shadow-card"
            >
              <ChevronLeft size={16} className="shrink-0 text-muted" />
              <span className="min-w-0 truncate">{parties[iPartie - 1].titre}</span>
            </button>
          ) : (
            <span />
          )}
          {iPartie < parties.length - 1 && (
            <button
              onClick={() => passer(iPartie + 1)}
              className="flex min-h-12 items-center justify-end gap-1.5 rounded-2xl border border-line bg-surface px-3 text-right text-[14px] font-semibold shadow-card"
            >
              <span className="min-w-0 truncate">{parties[iPartie + 1].titre}</span>
              <ChevronRight size={16} className="shrink-0 text-muted" />
            </button>
          )}
        </nav>
      )}
    </div>
    </>
  );
}

/** Sommaire en grille des fiches d'un chapitre qui en a beaucoup, rangées par groupe. */
function SommaireFiches({
  parties,
  ouvrir,
  couleur,
}: {
  parties: NonNullable<NonNullable<Chapitre["fiche"]>["decoupage"]>;
  ouvrir: (i: number) => void;
  couleur: string;
}) {
  const groupes: { nom?: string; items: { p: (typeof parties)[number]; i: number }[] }[] = [];
  parties.forEach((p, i) => {
    const g = groupes.at(-1);
    if (g && g.nom === p.groupe) g.items.push({ p, i });
    else groupes.push({ nom: p.groupe, items: [{ p, i }] });
  });
  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13.5px] text-muted">{parties.length} fiches. Touche une fiche pour l&apos;ouvrir.</p>
      {groupes.map((g, k) => (
        <section key={k}>
          {g.nom && (
            <p className="surtitre mb-2" style={{ color: couleur }}>
              {g.nom} · {g.items.length}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {g.items.map(({ p, i }) => (
              <button
                key={p.titre}
                onClick={() => ouvrir(i)}
                className={`group flex min-h-[76px] flex-col items-start rounded-2xl max-sm:[&:last-child:nth-child(odd)]:col-span-2 border border-line bg-surface p-3 text-left shadow-card transition-colors duration-200 hover:border-ink/25 ${
                  !g.nom && g.items.length === 1 ? "col-span-2 sm:col-span-3 lg:col-span-4" : ""
                }`}
              >
                <span className="font-display text-[16px] leading-snug" style={{ color: couleur }}>
                  {p.titre}
                </span>
                {(p.resume ?? p.sujet) && (
                  <span className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-muted">{p.resume ?? p.sujet}</span>
                )}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/**
 * Choix de la fiche quand un chapitre en a plusieurs (maquette C3 choisie le 2026-11-24) :
 * les titres en ligne, sans emoji, et un trait qui glisse sous la fiche ouverte. Le trait
 * bouge en `transform` seulement (fluide sur téléphone) ; la ligne défile si elle est longue.
 */
function RegleFiches({
  titres,
  actif,
  choisir,
  couleur,
}: {
  titres: string[];
  actif: number;
  choisir: (i: number) => void;
  couleur: string;
}) {
  const ligne = useRef<HTMLDivElement>(null);
  const trait = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ligne.current?.querySelector<HTMLElement>(`[data-i="${actif}"]`);
    const t = trait.current;
    if (!el || !t) return;
    t.style.transform = `translate3d(${el.offsetLeft}px, 0, 0) scaleX(${el.offsetWidth / 100})`;
    el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [actif, titres]);
  // Un fondu sur le bord tant qu'il reste des titres cachés : on voit qu'on peut faire défiler.
  const [bords, setBords] = useState({ gauche: false, droite: false });
  useLayoutEffect(() => {
    const el = ligne.current;
    if (!el) return;
    const maj = () =>
      setBords({ gauche: el.scrollLeft > 4, droite: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    maj();
    el.addEventListener("scroll", maj, { passive: true });
    window.addEventListener("resize", maj);
    return () => {
      el.removeEventListener("scroll", maj);
      window.removeEventListener("resize", maj);
    };
  }, [titres]);
  const masque = `linear-gradient(to right, ${bords.gauche ? "transparent, #000 28px" : "#000, #000"}, ${
    bords.droite ? "#000 calc(100% - 36px), transparent" : "#000"
  })`;
  return (
    <div
      ref={ligne}
      role="tablist"
      aria-label="Fiches du chapitre"
      className="relative flex gap-5 overflow-x-auto pb-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ maskImage: masque, WebkitMaskImage: masque }}
      data-defile
    >
      <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[3px] h-px bg-line" />
      {titres.map((t, i) => (
        <button
          key={t}
          data-i={i}
          role="tab"
          aria-selected={i === actif}
          onClick={() => choisir(i)}
          className={`min-h-10 shrink-0 whitespace-nowrap text-[15px] font-semibold transition-colors duration-200 ${
            i === actif ? "text-ink" : "text-muted hover:text-ink"
          }`}
        >
          {t}
        </button>
      ))}
      <span
        ref={trait}
        aria-hidden
        className="pointer-events-none absolute bottom-[2px] left-0 h-[3px] w-[100px] origin-left rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,0.8,0.24,1)]"
        style={{ background: couleur }}
      />
    </div>
  );
}

/** Le texte intégral d'un poème, replié par défaut en haut de sa fiche. */
function PoemeReplie({ poeme, couleur }: { poeme: TextePoeme; couleur: string }) {
  return (
    <details className="group mb-3 mt-2 rounded-2xl border border-line bg-bg/60">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-[14.5px] font-semibold [&::-webkit-details-marker]:hidden">
        <span style={{ color: couleur }}>{poeme.prose ? "Lire le texte" : "Lire le poème"}</span>
        <span className="text-[12.5px] font-normal text-muted">
          {poeme.prose ? "en entier" : `${poeme.strophes.reduce((n, s) => n + s.length, 0)} vers`}
          <span className="ml-1.5 inline-block transition-transform duration-200 group-open:rotate-180">▾</span>
        </span>
      </summary>
      <div className="px-4 pb-4">
        <p className="mb-3 font-display text-[19px]">{poeme.titre}</p>
        <div className="flex flex-col gap-3.5 font-display text-[15.5px] leading-[1.65]">
          {poeme.strophes.map((s, i) => (
            <p key={i}>
              {s.map((v, j) => (
                <span key={j} className={poeme.prose ? "block" : "block pl-5 -indent-5"}>
                  {v}
                </span>
              ))}
            </p>
          ))}
        </div>
        {poeme.date && <p className="mt-3 text-[13px] italic text-muted">{poeme.date}</p>}
        <p className="mt-3 text-[12px] text-muted">Texte : {poeme.source}.</p>
        {poeme.note && <p className="mt-1 text-[12px] text-muted">{poeme.note}</p>}
      </div>
    </details>
  );
}
