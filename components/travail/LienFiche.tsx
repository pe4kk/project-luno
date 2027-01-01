"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { LienPdf, ouvrirPdf } from "@/components/LecteurPdf";
import { FEMME_NOIRE, TEXTES_BAC } from "@/contenu/bac-francais";
import { fichePrivee } from "@/lib/fiche-privee";
import { lienFichier } from "@/lib/liens";
import { useLuno } from "@/lib/store";

/** Textes protégés dont la fiche peut contenir le poème complet collé par l'élève. */
const A_COMPLETER = [FEMME_NOIRE];

/**
 * Lien vers une fiche à imprimer. Pour un texte protégé dont l'élève a collé le poème, la fiche
 * s'ouvre avec ce poème en entier, écrit dedans sur son appareil.
 */
export function LienFiche({ fichier, titre, className, couleur }: { fichier: string; titre: string; className: string; couleur?: string }) {
  const texte = A_COMPLETER.find((t) => t.gabarit && t.imprimable === fichier);
  const colle = useLuno((s) => (texte ? s.notes.find((n) => n.id === `bac-${texte.id}`)?.texte.trim() : ""));
  const [etat, setEtat] = useState<"" | "attente" | "souci">("");
  // Les textes de l'oral ont une fiche de dix minutes, à lire à l'écran autant qu'à imprimer.
  const nom = TEXTES_BAC.some((t) => t.imprimable === fichier) ? "Fiche d’oral · 10 minutes" : "Fiche à imprimer · A4";
  const icone = <Printer size={17} className={couleur ? "shrink-0" : "shrink-0 text-accent"} style={{ color: couleur }} />;

  if (!texte || !colle || etat === "souci")
    return (
      <LienPdf href={lienFichier(fichier)} titre={titre} className={className}>
        {icone}
        <span className="min-w-0 flex-1">
          {nom}
          {etat === "souci" && (
            <span className="block text-[12.5px] font-normal text-muted" role="alert">
              Ton poème n&apos;a pas pu être ajouté : ici, la fiche avec les passages commentés seulement.
            </span>
          )}
          {texte && !colle && (
            <span className="block text-[12.5px] font-normal text-muted">
              Pour avoir le poème en entier dedans, colle-le dans Bac › Texte annoté.
            </span>
          )}
        </span>
      </LienPdf>
    );

  const ouvrir = async () => {
    setEtat("attente");
    try {
      const pdf = await fichePrivee(texte, colle);
      if (!pdf) return setEtat("souci");
      ouvrirPdf(URL.createObjectURL(pdf), `${texte.titre}, fiche avec le poème complet`);
      setEtat("");
    } catch {
      setEtat("souci");
    }
  };
  return (
    <button onClick={() => void ouvrir()} disabled={etat === "attente"} className={className}>
      {icone}
      <span className="min-w-0 flex-1" aria-live="polite">
        {etat === "attente" ? "Préparation de ta fiche…" : nom}
        <span className="block text-[12.5px] font-normal text-muted">Avec ton poème complet, visible par toi seul</span>
      </span>
    </button>
  );
}
