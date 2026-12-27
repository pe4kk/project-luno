"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CloudDownload, Check, WifiOff } from "lucide-react";
import { Bouton } from "./ui";
import { marquerReprise } from "@/lib/reprise";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const CACHE_DOCS = "luno-documents";

/** Le service worker (écrit par scripts/hors-ligne.mjs) n'existe que dans le site construit. */
export const horsLignePossible = () =>
  process.env.NODE_ENV === "production" && typeof navigator !== "undefined" && "serviceWorker" in navigator;

export function enregistrerServiceWorker() {
  if (!horsLignePossible()) return;
  navigator.serviceWorker.register(`${BASE}/sw.js`, { scope: `${BASE}/` }).catch(() => {});
}

/**
 * Passer à la nouvelle version (bouton « Recharger » de MiseAJour.tsx) : on attend que le service
 * worker ait copié la nouvelle version, on l'active, puis on recharge. Sans lui, on recharge.
 */
export async function passerALaNouvelleVersion() {
  marquerReprise();
  try {
    const reg = horsLignePossible() ? await navigator.serviceWorker.getRegistration() : undefined;
    if (reg) {
      await reg.update().catch(() => {});
      const sw = reg.installing ?? reg.waiting;
      if (sw && sw.state !== "installed") {
        await new Promise<void>((fin) => {
          const t = setTimeout(fin, 20000);
          sw.addEventListener("statechange", () => {
            if (sw.state === "installed" || sw.state === "redundant") {
              clearTimeout(t);
              fin();
            }
          });
        });
      }
      if (reg.waiting) {
        const change = new Promise<void>((fin) => {
          navigator.serviceWorker.addEventListener("controllerchange", () => fin(), { once: true });
          setTimeout(fin, 3000);
        });
        reg.waiting.postMessage("activer");
        await change;
      }
    }
  } catch {
    // On recharge quand même.
  }
  location.reload();
}

const abonner = (f: () => void) => {
  window.addEventListener("online", f);
  window.addEventListener("offline", f);
  return () => {
    window.removeEventListener("online", f);
    window.removeEventListener("offline", f);
  };
};

/** Vrai quand le téléphone n'a pas de réseau. */
export function useHorsLigne() {
  return useSyncExternalStore(
    abonner,
    () => !navigator.onLine,
    () => false,
  );
}

/** Le message à montrer quand une action qui demande Internet échoue. */
export const messageReseau = () =>
  typeof navigator !== "undefined" && !navigator.onLine
    ? "Tu es hors ligne : rien n'est parti. Ton texte reste ici, renvoie-le quand tu auras du réseau."
    : "L'envoi a échoué. Vérifie ta connexion et réessaie.";

/** Petite pastille sous la barre du haut, tant qu'il n'y a pas de réseau. */
export function PastilleHorsLigne() {
  const hors = useHorsLigne();
  if (!hors) return null;
  return (
    <div className="flex justify-center pb-1.5" role="status">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-[12.5px] font-semibold text-muted ">
        <WifiOff size={13} /> Hors ligne · tes révisions marchent
      </span>
    </div>
  );
}

const mo = (n: number) => `${(n / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;

/** Section « Hors ligne » de Mes données : état de la copie, et tout télécharger. */
export function SectionHorsLigne() {
  const [pret, setPret] = useState<boolean | null>(null);
  const [docs, setDocs] = useState<{ total: number; gardes: number; taille: number; liste: string[] } | null>(null);
  const [avance, setAvance] = useState<number | null>(null);
  const [erreur, setErreur] = useState("");
  const hors = useHorsLigne();

  const lire = async () => {
    if (!horsLignePossible()) return setPret(false);
    const reg = await navigator.serviceWorker.getRegistration();
    setPret(Boolean(reg?.active));
    try {
      const r = await fetch(`${BASE}/hors-ligne.json`, { cache: "no-store" });
      const m = (await r.json()) as { documents: string[]; tailleDocuments: number };
      const cache = await caches.open(CACHE_DOCS);
      const presents = new Set((await cache.keys()).map((k) => new URL(k.url).pathname));
      setDocs({
        total: m.documents.length,
        gardes: m.documents.filter((d) => presents.has(d)).length,
        taille: m.tailleDocuments,
        liste: m.documents,
      });
    } catch {
      setDocs(null);
    }
  };

  useEffect(() => {
    // Lecture de l'état au montage (asynchrone, rien n'est écrit pendant le rendu).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void lire();
  }, [hors]);

  const toutTelecharger = async () => {
    if (!docs) return;
    setErreur("");
    setAvance(0);
    // Demander au navigateur de ne pas effacer la copie quand il manque de place.
    await navigator.storage?.persist?.().catch(() => false);
    const cache = await caches.open(CACHE_DOCS);
    let fait = 0;
    let rate = 0;
    for (const d of docs.liste) {
      try {
        if (!(await cache.match(d))) {
          const r = await fetch(d);
          if (r.ok) await cache.put(d, r);
          else rate++;
        }
      } catch {
        rate++;
      }
      fait++;
      setAvance(fait / docs.liste.length);
    }
    setAvance(null);
    if (rate) setErreur(`${rate} document${rate > 1 ? "s" : ""} n'${rate > 1 ? "ont" : "a"} pas pu être téléchargé${rate > 1 ? "s" : ""}. Réessaie avec du réseau.`);
    await lire();
  };

  if (pret === false) return null;
  const complet = docs && docs.gardes === docs.total;

  return (
    <div className="mt-5 border-t border-line pt-4">
      <p className="surtitre mb-1.5">Hors ligne</p>
      <p className="text-[14.5px] leading-relaxed text-muted">
        {pret
          ? "Luno s'ouvre sans réseau sur cet appareil : révisions, fiches, exercices, calendrier. Seules les demandes à Claude et la synchro attendent le retour du réseau."
          : "La copie hors ligne se prépare… Reviens dans un instant."}
      </p>
      {docs && docs.total > 0 && (
        <div className="mt-3 grid grid-cols-1 gap-2">
          <p className="text-[13.5px] text-muted">
            PDF des profs et images des cours : {docs.gardes} sur {docs.total} gardés
            {complet ? "." : ` (ceux que tu as déjà ouverts). Tout : ${mo(docs.taille)}.`}
          </p>
          {complet ? (
            <p className="flex items-center gap-1.5 text-[14px] font-semibold text-ok">
              <Check size={16} /> Tout est disponible hors ligne
            </p>
          ) : (
            <Bouton variante="contour" disabled={avance !== null || hors} onClick={() => void toutTelecharger()}>
              <CloudDownload size={16} />
              {avance !== null ? `Téléchargement… ${Math.round(avance * 100)} %` : "Tout télécharger pour le hors-ligne"}
            </Bouton>
          )}
          {hors && !complet && <p className="text-[13px] text-muted">Il faut du réseau pour les télécharger.</p>}
          {erreur && <p className="text-[13.5px] text-bad">{erreur}</p>}
        </div>
      )}
    </div>
  );
}
