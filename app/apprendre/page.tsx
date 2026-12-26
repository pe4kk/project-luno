"use client";

import { LienPdf } from "@/components/LecteurPdf";
import { Suspense, useState } from "react";
import { ZoneDictee } from "@/components/Dictee";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Castle,
  Check,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  Send,
  Sparkles,
  X,
  FileText,
} from "lucide-react";
import { lienFichier } from "@/lib/liens";
import { LECONS } from "@/contenu/lecons";
import { formule } from "@/components/Formule";
import { DessinSchema } from "@/components/Schema";
import type { Lecon } from "@/lib/types";
import { demandeLecon } from "@/lib/contenu";
import {
  leconsPerso,
  prochainPassage,
  supprimerDemande,
  useDemandes,
} from "@/lib/demandes";
import {
  Bouton,
  Carte,
  Champ,
  EnTete,
  EnvoyerAClaude,
  EtatVide,
  PiecesJointes,
  classeSaisie,
  pluriel,
} from "@/components/ui";

const NIVEAUX = ["Seconde", "Première", "Terminale"];

export default function Page() {
  return (
    <Suspense>
      <Apprendre />
    </Suspense>
  );
}

function Apprendre() {
  const params = useSearchParams();
  const demandes = useDemandes((x) => x.liste);
  const perso = leconsPerso(demandes);
  const toutes = [...perso, ...LECONS];
  const lecons = toutes.filter((l) => !l.methode);
  const methodes = toutes.filter((l) => l.methode);
  const lecon = toutes.find((l) => l.id === params.get("l"));
  const enCours = demandes.filter((d) => d.type === "lecon" && !d.meta.explication && !d.meta.decouverte && d.statut !== "prete");
  const [sujet, setSujet] = useState("");
  const [niveau, setNiveau] = useState("Première");
  const [precision, setPrecision] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [pieces, setPieces] = useState<File[]>([]);

  if (lecon) return <Lecteur key={lecon.id} lecon={lecon} />;

  return (
    <div>
      <EnTete
        titre="Leçons"
        sousTitre="Des leçons pas à pas et des méthodes, rédigées pour toi sur le sujet de ton choix."
      />
      <Link
        href="/palais"
        className="mb-6 flex items-center gap-4 rounded-[20px] border border-line bg-surface p-4 shadow-card transition-colors hover:border-accent/40"
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl copper-bg text-on-accent">
          <Castle size={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-semibold">Palais mental</span>
          <span className="block text-[13.5px] leading-snug text-muted">Ta chambre en 3D : touche un objet pour t&apos;en approcher.</span>
        </span>
        <ArrowRight size={18} className="shrink-0 text-muted" />
      </Link>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div>
          <h2 className="mb-3 text-[20px]">Tes leçons</h2>
          {enCours.length > 0 && (
            <ul className="mb-4 flex flex-col gap-2" aria-label="Demandes en cours">
              {enCours.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center gap-3 rounded-2xl border border-dashed border-line bg-surface/60 px-4 py-3"
                >
                  <Clock size={16} className="shrink-0 text-accent" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{d.titre}</span>
                    <span className={`block text-[13px] ${d.statut === "erreur" ? "text-bad" : "text-muted"}`}>
                      {d.statut === "erreur"
                        ? `Claude n'a pas pu la traiter${d.erreur ? ` : ${d.erreur}` : ""}`
                        : `En attente : Claude passe ${prochainPassage()}`}
                    </span>
                  </span>
                  <button
                    onClick={() => void supprimerDemande(d.id)}
                    aria-label={`Annuler la demande : ${d.titre}`}
                    className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-ink/5 hover:text-ink"
                  >
                    <X size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {lecons.length === 0 ? (
            <EtatVide
              icone={<GraduationCap size={26} />}
              titre="Pas encore de leçon"
              texte="Demande un sujet à Claude : la leçon apparaîtra ici une fois rédigée."
            />
          ) : (
            <GrilleLecons liste={lecons} />
          )}
          {methodes.length > 0 && (
            <>
              <h2 className="mb-1 mt-8 text-[20px]">Méthodes</h2>
              <p className="mb-3 text-[14px] text-muted">
                Les méthodes de tes profs, pas à pas : ce qu&apos;ils attendent sur ta copie.
              </p>
              <GrilleLecons liste={methodes} />
            </>
          )}
        </div>

        <Carte className="h-fit">
          <h2 className="text-[20px]">Demander une leçon</h2>
          <p className="mt-1 text-[14px] text-muted">
            Claude la rédige et l&apos;ajoute ici. Pour apprendre en discutant,
            pose-lui directement tes questions dans ta conversation avec Claude.
          </p>
          <form
            className="mt-4 flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (sujet.trim()) setEnvoi(true);
            }}
          >
            <Champ label="Sujet">
              <input
                required
                className={classeSaisie}
                placeholder="Ex. Les suites arithmétiques"
                value={sujet}
                onChange={(e) => setSujet(e.target.value)}
              />
            </Champ>
            <div>
              <span className="mb-1.5 block text-[13px] font-semibold text-muted">
                Niveau
              </span>
              <div
                className="flex flex-wrap gap-2"
                role="radiogroup"
                aria-label="Niveau"
              >
                {NIVEAUX.map((n) => (
                  <button
                    type="button"
                    key={n}
                    role="radio"
                    aria-checked={niveau === n}
                    onClick={() => setNiveau(n)}
                    className={`min-h-11 rounded-full px-4 text-[14px] font-medium transition-colors ${
                      niveau === n
                        ? "bg-ink text-bg"
                        : "bg-ink/5 text-ink hover:bg-ink/10"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <Champ label="Ce qui te bloque (facultatif)">
              <ZoneDictee
                rows={2}
                className={classeSaisie}
                placeholder="Ex. Je confonds raison et premier terme"
                value={precision}
                changer={setPrecision}
              />
            </Champ>
            <div>
              <span className="mb-1.5 block text-[13px] font-semibold text-muted">
                Photos ou PDF (facultatif)
              </span>
              <PiecesJointes fichiers={pieces} setFichiers={setPieces} />
            </div>
            <Bouton type="submit">
              <Send size={16} /> Envoyer à Claude
            </Bouton>
          </form>
        </Carte>
      </div>

      <EnvoyerAClaude
        ouverte={envoi}
        fermer={() => setEnvoi(false)}
        titre="Demander une leçon"
        objet={`Leçon : ${sujet.trim()} (${niveau})`}
        texte={demandeLecon(sujet, niveau, precision)}
        resultat="la leçon"
        demande={{ type: "lecon" }}
        pieces={pieces}
        setPieces={setPieces}
      />
    </div>
  );
}

function Lecteur({ lecon }: { lecon: Lecon }) {
  const [etape, setEtape] = useState(0);
  const [reponseVue, setReponseVue] = useState(false);
  const total = lecon.etapes.length;
  const fini = etape >= total;
  const e = lecon.etapes[etape];
  const aller = (i: number) => {
    setEtape(i);
    setReponseVue(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-[720px]">
      <Link
        href="/apprendre"
        className="-ml-1 mb-2 inline-flex min-h-11 items-center gap-1.5 px-1 text-[14px] font-semibold text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft size={16} /> Toutes les leçons
      </Link>
      <p className="surtitre text-accent">
        {lecon.matiere} · {lecon.niveau}
      </p>
      <h1 className="mt-1 text-[34px] leading-tight sm:text-[44px]">
        {lecon.titre}
      </h1>

      {/* Progression */}
      <ol data-aligne-panneau className="my-6 flex gap-2" aria-label="Étapes de la leçon">
        {lecon.etapes.map((x, i) => (
          <li key={x.titre} className="min-w-0 flex-1">
            <button
              onClick={() => aller(i)}
              aria-current={i === etape ? "step" : undefined}
              aria-label={`Étape ${i + 1} : ${x.titre}`}
              className="flex min-h-11 w-full flex-col justify-center gap-1.5"
            >
              <span
                className={`h-1.5 rounded-full transition-colors ${i < etape || fini ? "bg-ok" : i === etape ? "bg-accent" : "bg-line"}`}
              />
              <span
                className={`hidden truncate text-left text-[12.5px] sm:block ${i === etape ? "font-semibold" : "text-muted"}`}
              >
                {x.titre}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait">
        {fini ? (
          <motion.div
            key="fin"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center rounded-[18px] border border-line bg-surface p-8 text-center shadow-card"
          >
            <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-ok/15 text-ok">
              <Check size={30} />
            </div>
            <h2 className="text-[28px]">{lecon.methode ? "Méthode terminée" : "Leçon terminée"}</h2>
            <p className="mt-1 max-w-[380px] text-[15px] text-muted">
              Si un point reste flou, reprends l&apos;étape concernée ou pose ta
              question à Claude.
            </p>
            {lecon.entrainement && (
              <div className="mt-5 max-w-[440px] rounded-2xl bg-accent-soft p-4 text-left">
                <p className="text-[14.5px] leading-relaxed">{lecon.entrainement.texte}</p>
                <Link
                  href={lecon.entrainement.lien}
                  className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-ink px-4 text-[14.5px] font-medium text-bg"
                >
                  S&apos;entraîner <ArrowRight size={16} />
                </Link>
              </div>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Bouton variante="contour" onClick={() => aller(0)}>
                Relire
              </Bouton>
              <Link
                href="/apprendre"
                className="inline-flex min-h-11 items-center rounded-[10px] bg-ink px-4 text-[14.5px] font-medium text-bg"
              >
                Terminer
              </Link>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={etape}
            initial={{ opacity: 0, transform: "translate3d(30px, 0, 0)" }}
            animate={{ opacity: 1, transform: "translate3d(0px, 0, 0)" }}
            exit={{ opacity: 0, transform: "translate3d(-30px, 0, 0)" }}
            transition={{ duration: 0.25 }}
          >
            {etape === 0 && (
              <p className="mb-5 text-[16px] leading-relaxed text-muted">
                {formule(lecon.intro)}
              </p>
            )}
            {etape === 0 && lecon.documents && lecon.documents.length > 0 && (
              <ul className="mb-5 flex flex-col gap-2" aria-label="Fiches du prof">
                {lecon.documents.map((d) => (
                  <li key={d.fichier}>
                    <LienPdf
                      href={lienFichier(d.fichier)}
                      titre={d.titre}
                      className="flex min-h-14 items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-card transition-colors hover:border-ink/25"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                        <FileText size={18} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[15px] font-semibold leading-snug">{d.titre}</span>
                        {d.detail && <span className="block text-[13px] text-muted">{d.detail}</span>}
                      </span>
                    </LienPdf>
                  </li>
                ))}
              </ul>
            )}
            <Carte>
              <p className="surtitre text-muted">
                Étape {etape + 1} sur {total}
              </p>
              <h2 className="mt-1 text-[26px]">{e.titre}</h2>
              <div className="mt-3 flex flex-col gap-3 text-[16px] leading-relaxed">
                {e.texte.map((t) => (
                  <p key={t}>{formule(t)}</p>
                ))}
              </div>
              {e.schema && (
                <DessinSchema schema={e.schema} className="mt-4 max-w-[520px]" />
              )}
              {e.exemple && (
                <div className="mt-4 rounded-xl bg-accent-soft p-4">
                  <p className="surtitre mb-1 text-accent">Exemple</p>
                  <p className="whitespace-pre-line text-[15px] leading-relaxed">
                    {formule(e.exemple)}
                  </p>
                </div>
              )}
              {e.question && (
                <div className="mt-4 rounded-xl border border-line p-4">
                  <p className="surtitre mb-1 text-muted">Vérifie-toi</p>
                  <p className="text-[15.5px] font-semibold">
                    {formule(e.question.q)}
                  </p>
                  {reponseVue ? (
                    <>
                      <motion.p
                        role="status"
                        initial={{ opacity: 0, transform: "translate3d(0, 6px, 0)" }}
                        animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
                        className="whitespace-pre-line mt-2 text-[15px] leading-relaxed"
                      >
                        {formule(e.question.r)}
                      </motion.p>
                      <button
                        type="button"
                        onClick={() => setReponseVue(false)}
                        className="-ml-2 mt-1 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-muted hover:text-ink"
                      >
                        <EyeOff size={15} /> Cacher la réponse
                      </button>
                    </>
                  ) : (
                    <Bouton
                      variante="contour"
                      className="mt-3"
                      onClick={() => setReponseVue(true)}
                    >
                      <Eye size={16} /> Voir la réponse
                    </Bouton>
                  )}
                </div>
              )}
            </Carte>
            <div className="mt-5 flex justify-between gap-2">
              <Bouton
                variante="fantome"
                disabled={etape === 0}
                onClick={() => aller(etape - 1)}
              >
                <ArrowLeft size={16} /> Précédent
              </Bouton>
              <Bouton onClick={() => aller(etape + 1)}>
                {etape + 1 === total ? "Terminer" : "Suivant"}{" "}
                <ArrowRight size={16} />
              </Bouton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function GrilleLecons({ liste }: { liste: Lecon[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {liste.map((l, i) => (
        <motion.div
          key={l.id}
          initial={{ opacity: 0, transform: "translate3d(0, 12px, 0)" }}
          animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
          transition={{ delay: i * 0.05 }}
          whileHover={{ y: -3 }}
        >
          <Link
            href={`/apprendre?l=${l.id}`}
            className="block h-full rounded-[18px] border border-line bg-surface p-5 shadow-card transition-shadow hover:shadow-pop"
          >
            <p className="surtitre flex items-center gap-1.5 text-accent">
              {l.id.startsWith("dem-") && <Sparkles size={12} aria-label="Rédigée pour toi" />}
              {l.matiere} · {l.methode ? "Méthode" : l.niveau}
            </p>
            <p className="mt-2 font-display text-[22px] leading-tight">{l.titre}</p>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
              <span className="flex items-center gap-1">
                <Clock size={13} /> {l.duree}
              </span>
              <span>{pluriel(l.etapes.length, "étape")}</span>
              {l.documents?.length ? (
                <span className="flex items-center gap-1">
                  <FileText size={13} /> fiche du prof
                </span>
              ) : null}
            </p>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}
