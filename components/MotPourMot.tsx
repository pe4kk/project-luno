import { Quote } from "lucide-react";

/**
 * Petit signe discret : cette carte reprend mot pour mot une définition du cours (onglet Déf).
 * Demandé le 2026-11-30, « un mini truc » qui ne change presque rien à l'affichage.
 */
export function MotPourMot({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 text-[11.5px] font-semibold text-accent ${className}`}
      title="Définition de ton cours, recopiée mot pour mot"
    >
      <Quote size={11} aria-hidden /> Mot pour mot du cours
    </span>
  );
}
