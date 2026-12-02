/**
 * Reprendre une séance de flashcards après « Recharger » (demandé le 2026-12-02 : la nouvelle version
 * ne doit pas faire perdre la révision en cours). La séance est notée dans `sessionStorage` à chaque
 * réponse ; « Recharger » pose une marque, et après le rechargement la même page rouvre la séance là
 * où elle en était. Sans la marque (nouvelle séance voulue), rien n'est repris.
 */
import type { CarteARevoir } from "@/components/travail/Revision";

const CLE = "luno-seance";
const MARQUE = "luno-reprendre";

export type SeanceGardee = {
  url: string;
  cartes: CarteARevoir[];
  paquet: (CarteARevoir & { retour?: boolean })[];
  index: number;
  sues: number;
  ratees: number;
  total: number;
  t: number;
};

const ici = () => location.pathname + location.search;

export function garderSeance(s: Omit<SeanceGardee, "url" | "t">) {
  try {
    sessionStorage.setItem(CLE, JSON.stringify({ ...s, url: ici(), t: Date.now() }));
  } catch {
    // Navigation privée : tant pis.
  }
}

export function oublierSeance() {
  try {
    sessionStorage.removeItem(CLE);
  } catch {}
}

/** Appelé juste avant le rechargement de la nouvelle version. */
export function marquerReprise() {
  try {
    sessionStorage.setItem(MARQUE, "1");
  } catch {}
}

/** La séance à reprendre sur cette page, s'il y en a une (sans consommer la marque). */
export function seanceAReprendre(): SeanceGardee | null {
  try {
    if (!sessionStorage.getItem(MARQUE)) return null;
    const s = JSON.parse(sessionStorage.getItem(CLE) ?? "null") as SeanceGardee | null;
    if (!s || s.url !== ici() || Date.now() - s.t > 6 * 3600 * 1000 || s.index >= s.paquet.length) return null;
    return s;
  } catch {
    return null;
  }
}

/** La reprise est faite : la marque ne sert qu'une fois. */
export function repriseFaite() {
  try {
    sessionStorage.removeItem(MARQUE);
  } catch {}
}
