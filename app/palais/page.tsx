"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EnTete } from "@/components/ui";
import { Visite3D } from "@/components/palais/Visite3D";
import { CREDITS } from "@/components/palais/modeles";

/** Palais mental : la chambre de l'élève en 3D (2026-12-26, d'après sa vidéo). */
export default function PagePalais() {
  return (
    <div className="mx-auto max-w-[1100px]">
      <Link
        href="/apprendre"
        className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-[14px] font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft size={16} /> Leçons
      </Link>
      <EnTete
        titre="Palais mental"
        sousTitre="Ta chambre en 3D, pour la méthode des lieux : tu la parcours objet par objet, toujours dans le même ordre."
      />
      <Visite3D />
      {/* Crédits exigés par les licences des modèles et matières téléchargés */}
      <p className="mt-4 text-[12px] leading-relaxed text-muted">
        Modèles 3D :{" "}
        {CREDITS.map((c, i) => (
          <span key={c.modele}>
            {i > 0 && " · "}
            <a href={c.lien} target="_blank" rel="noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-ink">
              « {c.titre} » par {c.auteur}
            </a>{" "}
            ({c.modifie})
          </span>
        ))}
        , licence{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/deed.fr" target="_blank" rel="noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-ink">
          CC BY 4.0
        </a>
        . Parquet, velours et bois du bureau : Poly Haven (CC0).
      </p>
    </div>
  );
}
