"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, FileText, ImagePlus, Lock, Pencil } from "lucide-react";
import { ouvrirPdf } from "@/components/LecteurPdf";
import { Bouton, classeSaisie } from "@/components/ui";
import type { TexteBac } from "@/lib/bac";
import { envoyerDocumentNote, lienDocumentNote } from "@/lib/demandes";
import { lienTravail } from "@/lib/liens";
import { useLuno } from "@/lib/store";
import { useSynchro } from "@/lib/synchro";
import type { DocumentNote, Matiere } from "@/lib/types";
import Link from "next/link";

/**
 * Le texte complet d'une œuvre encore protégée (`extraits`) : jamais publié avec le site,
 * il est ajouté par l'élève (texte collé, photo ou PDF de son polycopié) et rangé dans une
 * de ses notes, `bac-<texte>`, donc dans ses données privées et sur ses seuls appareils.
 */
export function PoemePrive({ matiere, texte }: { matiere: Matiere; texte: TexteBac }) {
  const id = `bac-${texte.id}`;
  const s = useLuno();
  const note = s.notes.find((n) => n.id === id);
  const connecte = useSynchro((x) => x.session !== null);
  const [saisie, setSaisie] = useState(false);
  const [envoi, setEnvoi] = useState("");
  const [souci, setSouci] = useState(false);
  const [liens, setLiens] = useState<Record<string, string>>({});
  const fichier = useRef<HTMLInputElement>(null);
  const documents = note?.documents;
  const rempli = Boolean(note?.texte.trim() || documents?.length);

  useEffect(() => {
    if (!connecte || !documents) return;
    let annule = false;
    for (const d of documents) {
      if (liens[d.chemin]) continue;
      void lienDocumentNote(d.chemin).then((u) => {
        if (u && !annule) setLiens((l) => ({ ...l, [d.chemin]: u }));
      });
    }
    return () => {
      annule = true;
    };
  }, [connecte, documents, liens]);

  /** Enregistre dans la note du poème, créée au premier ajout. */
  const garder = (n: { texte?: string; documents?: DocumentNote[] }) => {
    const x = useLuno.getState();
    if (x.notes.some((y) => y.id === id)) x.modifierNote(id, n);
    else x.ajouterNote(matiere.id, { id, titre: `${texte.titre}, ${texte.auteur} (texte complet)`, ...n });
  };

  const ajouter = async (liste: FileList | null) => {
    const ok = [...(liste ?? [])].filter((f) => f.type.startsWith("image/") || f.type === "application/pdf");
    if (!ok.length) return;
    setSouci(false);
    const nouveaux: DocumentNote[] = [];
    try {
      for (const [i, f] of ok.entries()) {
        setEnvoi(`Envoi ${i + 1}/${ok.length}…`);
        nouveaux.push(await envoyerDocumentNote(id, f));
      }
    } catch {
      setSouci(true);
    }
    if (nouveaux.length) {
      const avant = useLuno.getState().notes.find((n) => n.id === id)?.documents ?? [];
      garder({ documents: [...avant, ...nouveaux] });
    }
    setEnvoi("");
  };

  if (rempli && note && !saisie)
    return (
      <details className="group mb-3 rounded-[18px] border border-line bg-surface shadow-card">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 px-4 py-2.5 [&::-webkit-details-marker]:hidden">
          <Lock size={16} className="shrink-0 text-accent" />
          <span className="min-w-0 flex-1 text-[15px] font-semibold leading-snug">
            Lire le poème en entier
            <span className="block text-[12.5px] font-normal text-muted">Ton texte, visible par toi seul</span>
          </span>
          <ChevronDown size={18} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-line px-4 pb-4 pt-3.5 sm:px-6">
          {note.texte.trim() && (
            <div className="font-display text-[16.5px] leading-[1.75] sm:text-[18px]">
              {note.texte.trim().split("\n").map((l, i) => (
                <p key={i} className="min-h-[1em] pl-6 -indent-6">
                  {l}
                </p>
              ))}
            </div>
          )}
          {note.documents.map((d) =>
            d.type === "image" && liens[d.chemin] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={d.chemin} src={liens[d.chemin]} alt={`${texte.titre}, ta page`} className="mt-3 w-full rounded-xl border border-line first:mt-0" />
            ) : d.type === "pdf" && liens[d.chemin] ? (
              <Bouton key={d.chemin} variante="contour" className="mt-3 max-w-full" onClick={() => ouvrirPdf(liens[d.chemin], d.nom)}>
                <FileText size={16} className="shrink-0" /> <span className="truncate">{d.nom}</span>
              </Bouton>
            ) : (
              <p key={d.chemin} className="mt-3 text-[13.5px] text-muted">
                {connecte ? "Chargement de ta page…" : "Connecte-toi dans « Mes données » pour voir ta page."}
              </p>
            ),
          )}
          <div className="mt-3 flex flex-wrap gap-x-5 text-[14px] font-semibold text-accent">
            <button onClick={() => setSaisie(true)} className="inline-flex min-h-11 items-center gap-1.5 underline-offset-2 hover:underline">
              <Pencil size={14} /> Modifier le texte
            </button>
            <Link
              href={lienTravail({ m: matiere.id, o: "notes", n: id })}
              className="inline-flex min-h-11 items-center underline-offset-2 hover:underline"
            >
              Ouvrir dans mes notes
            </Link>
          </div>
        </div>
      </details>
    );

  return (
    <div className="mb-3 rounded-[18px] border border-dashed border-line px-4 py-3.5">
      <p className="flex items-center gap-2 text-[15px] font-semibold">
        <Lock size={16} className="shrink-0 text-accent" /> Ajoute ton poème en entier
      </p>
      <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
        Plus bas, seulement les passages commentés : le poème est encore protégé par le droit d&apos;auteur.
        Le texte complet que tu ajoutes ici reste dans tes données, personne d&apos;autre ne le voit.
      </p>
      {saisie ? (
        <>
          <textarea
            aria-label={`${texte.titre}, texte complet`}
            rows={10}
            autoFocus
            className={classeSaisie + " mt-3 text-[16px] leading-relaxed"}
            placeholder="Colle le poème ici, un vers par ligne."
            value={note?.texte ?? ""}
            onChange={(e) => garder({ texte: e.target.value })}
          />
          <Bouton className="mt-2.5" onClick={() => setSaisie(false)}>
            Terminé
          </Bouton>
        </>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {connecte && (
            <>
              <input
                ref={fichier}
                type="file"
                accept="image/*,application/pdf"
                multiple
                hidden
                onChange={(e) => {
                  void ajouter(e.target.files);
                  e.target.value = "";
                }}
              />
              <Bouton disabled={Boolean(envoi)} onClick={() => fichier.current?.click()}>
                <ImagePlus size={16} /> {envoi || "Photo ou PDF"}
              </Bouton>
            </>
          )}
          <Bouton variante="contour" onClick={() => setSaisie(true)}>
            <Pencil size={15} /> Coller le texte
          </Bouton>
        </div>
      )}
      {!connecte && !saisie && (
        <p className="mt-2 text-[13px] text-muted">Pour une photo ou un PDF, connecte-toi d&apos;abord dans « Mes données ».</p>
      )}
      {souci && (
        <p className="mt-2 text-[13.5px] text-bad" role="alert">
          L&apos;envoi a échoué. Vérifie ta connexion et réessaie.
        </p>
      )}
    </div>
  );
}
