"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EnTete } from "@/components/ui";
import { Visite3D } from "@/components/palais/Visite3D";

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
        sousTitre="Ta chambre, objet par objet. Touche un objet pour t'en approcher."
      />
      <Visite3D />
    </div>
  );
}
