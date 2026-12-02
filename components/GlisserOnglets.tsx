"use client";

import { useEffect } from "react";

/**
 * Glisser le doigt sur une rangée d'onglets (demandé le 2026-12-02, « ambiance Apple ») : on garde le
 * doigt posé, on glisse, la pastille suit le doigt et grossit un peu, l'onglet survolé s'éclaire ; au
 * lâcher, l'onglet sous le doigt s'ouvre (comme la barre d'onglets d'iOS 26). Un simple toucher marche
 * comme avant.
 *
 * Partout à la fois : toute rangée `role="tablist"` et les barres de navigation `data-glisse`. Une
 * rangée qui défile de côté (`data-defile`, ex. les fiches d'un chapitre) demande d'abord un appui
 * long, pour que le glissement rapide continue de la faire défiler. Les autres ont `touch-action:
 * pan-y` (globals.css) : un geste vertical fait toujours défiler la page.
 */
const RANGEES = '[role="tablist"], [data-glisse]';
const APPUI_LONG = 280;
const SEUIL = 6;

type Geste = {
  rangee: HTMLElement;
  options: HTMLElement[];
  depart: HTMLElement;
  x0: number;
  y0: number;
  actif: boolean;
  survol: HTMLElement | null;
  minuteur?: ReturnType<typeof setTimeout>;
};

function optionsDe(rangee: HTMLElement): HTMLElement[] {
  const appartient = (e: Element) => e.closest(RANGEES) === rangee;
  const onglets = [...rangee.querySelectorAll<HTMLElement>('[role="tab"], [role="radio"]')].filter(appartient);
  if (onglets.length) return onglets;
  return [...rangee.querySelectorAll<HTMLElement>("a, button")].filter(appartient);
}

/** La partie de l'option que la pastille recouvre (la barre du bas : l'icône seulement). */
const cibleDe = (o: HTMLElement) => (o.hasAttribute("data-actif") ? o : (o.querySelector<HTMLElement>("[data-actif]") ?? o));
const pastilleDe = (r: HTMLElement) => r.querySelector<HTMLElement>(":scope > [data-pastille]");
const estActive = (o: HTMLElement) =>
  o.getAttribute("aria-selected") === "true" || o.getAttribute("aria-checked") === "true" || o.getAttribute("aria-current") === "page" || cibleDe(o).getAttribute("data-actif") === "true";

function sousLeDoigt(g: Geste, x: number, y: number) {
  let meilleure: HTMLElement | null = null;
  let distance = Infinity;
  for (const o of g.options) {
    const r = o.getBoundingClientRect();
    const dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
    const dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
    // Les rangées sur plusieurs lignes : la ligne compte plus que la colonne.
    const d = dx + dy * 3;
    if (d < distance) {
      distance = d;
      meilleure = o;
    }
  }
  return meilleure;
}

function suivre(g: Geste, x: number, y: number) {
  const o = sousLeDoigt(g, x, y);
  if (o !== g.survol) {
    g.survol?.removeAttribute("data-survol");
    if (o && !estActive(o)) o.setAttribute("data-survol", "");
    g.survol = o;
  }
  const p = pastilleDe(g.rangee);
  if (!p || !o) return;
  g.rangee.setAttribute("data-glisse-en-cours", "");
  const b = g.rangee.getBoundingClientRect();
  const c = cibleDe(o).getBoundingClientRect();
  // La pastille prend la taille de l'onglet survolé et suit le doigt, sans sortir de la rangée.
  const min = g.options.map((k) => cibleDe(k).getBoundingClientRect().left).reduce((a, v) => Math.min(a, v), Infinity) - b.left;
  const max = g.options.map((k) => cibleDe(k).getBoundingClientRect().right).reduce((a, v) => Math.max(a, v), -Infinity) - b.left - c.width;
  const gauche = Math.min(max, Math.max(min, x - b.left - c.width / 2));
  for (const a of p.getAnimations()) a.cancel();
  p.style.width = `${c.width}px`;
  p.style.height = `${c.height}px`;
  p.style.transform = `translate3d(${gauche}px, ${c.top - b.top}px, 0) scale(1.06)`;
  p.dataset.depuis = JSON.stringify({ x: gauche, y: c.top - b.top, w: c.width, h: c.height });
}

/** Le geste n'a rien changé : la pastille revient sur l'onglet actif. */
function revenir(g: Geste) {
  const p = pastilleDe(g.rangee);
  const actif = g.options.find(estActive);
  if (!p) return;
  const depuis = p.dataset.depuis;
  delete p.dataset.depuis;
  if (!actif || !depuis) return;
  const b = g.rangee.getBoundingClientRect();
  const c = cibleDe(actif).getBoundingClientRect();
  const fin = `translate3d(${c.left - b.left}px, ${c.top - b.top}px, 0)`;
  const debut = p.style.transform;
  p.style.width = `${c.width}px`;
  p.style.height = `${c.height}px`;
  p.style.transform = fin;
  const a = JSON.parse(depuis) as { w: number; h: number };
  p.animate(
    [{ transform: debut.replace(/scale\([^)]*\)/, `scale(${(a.w / c.width) * 1.06}, ${(a.h / c.height) * 1.06})`) }, { transform: fin }],
    { duration: 380, easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
  );
}

export function GlisserOnglets() {
  useEffect(() => {
    let g: Geste | null = null;
    let bloquerJusqua = 0;
    let clicVoulu = false;

    const commencer = (cible: EventTarget | null, x: number, y: number, long: boolean) => {
      if (!(cible instanceof Element)) return;
      const rangee = cible.closest<HTMLElement>(RANGEES);
      if (!rangee) return;
      const options = optionsDe(rangee);
      const depart = options.find((o) => o.contains(cible));
      if (!depart || options.length < 2) return;
      g = { rangee, options, depart, x0: x, y0: y, actif: false, survol: null };
      if (long) {
        const geste = g;
        g.minuteur = setTimeout(() => {
          if (g !== geste) return;
          geste.actif = true;
          document.documentElement.classList.add("glisse-onglets");
          suivre(geste, x, y);
        }, APPUI_LONG);
      }
    };

    /** Vrai si le geste est (ou devient) un glissement sur les onglets. */
    const bouger = (x: number, y: number, long: boolean) => {
      if (!g) return false;
      const dx = Math.abs(x - g.x0);
      const dy = Math.abs(y - g.y0);
      if (!g.actif) {
        if (long) {
          // Bouger avant l'appui long : c'est un défilement normal.
          if (dx > SEUIL || dy > SEUIL) annuler();
          return false;
        }
        if (dy > SEUIL && dy > dx) return annuler(), false;
        if (dx <= SEUIL) return false;
        g.actif = true;
        document.documentElement.classList.add("glisse-onglets");
      }
      suivre(g, x, y);
      return true;
    };

    const annuler = () => {
      if (!g) return;
      clearTimeout(g.minuteur);
      g.survol?.removeAttribute("data-survol");
      g.rangee.removeAttribute("data-glisse-en-cours");
      if (g.actif) revenir(g);
      document.documentElement.classList.remove("glisse-onglets");
      g = null;
    };

    const finir = () => {
      if (!g) return;
      const geste = g;
      clearTimeout(geste.minuteur);
      if (!geste.actif) {
        g = null;
        return;
      }
      geste.survol?.removeAttribute("data-survol");
      geste.rangee.removeAttribute("data-glisse-en-cours");
      document.documentElement.classList.remove("glisse-onglets");
      bloquerJusqua = performance.now() + 450;
      const choix = geste.survol;
      g = null;
      if (choix && !estActive(choix)) {
        clicVoulu = true;
        choix.click();
        clicVoulu = false;
      } else revenir(geste);
    };

    // Doigt
    const touchDebut = (e: TouchEvent) => {
      if (e.touches.length !== 1) return annuler();
      const t = e.touches[0];
      const rangee = e.target instanceof Element ? e.target.closest<HTMLElement>(RANGEES) : null;
      const defile = !!rangee && (rangee.hasAttribute("data-defile") || rangee.scrollWidth > rangee.clientWidth + 2);
      commencer(e.target, t.clientX, t.clientY, defile);
    };
    const touchBouge = (e: TouchEvent) => {
      if (!g) return;
      const t = e.touches[0];
      const long = !!g.minuteur && !g.actif;
      if (bouger(t.clientX, t.clientY, long) && e.cancelable) e.preventDefault();
    };
    // Souris
    const pointeurDebut = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      commencer(e.target, e.clientX, e.clientY, false);
    };
    const pointeurBouge = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !g) return;
      if (!(e.buttons & 1)) return annuler();
      bouger(e.clientX, e.clientY, false);
    };
    const pointeurFin = (e: PointerEvent) => {
      if (e.pointerType !== "touch") finir();
    };
    // Après un glissement, le clic que le navigateur envoie tout seul ne doit rien ouvrir.
    const clic = (e: MouseEvent) => {
      if (!clicVoulu && performance.now() < bloquerJusqua) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const glisserLien = (e: DragEvent) => {
      if (g) e.preventDefault();
    };

    const o = { passive: false } as const;
    document.addEventListener("touchstart", touchDebut, { passive: true });
    document.addEventListener("touchmove", touchBouge, o);
    document.addEventListener("touchend", finir);
    document.addEventListener("touchcancel", annuler);
    document.addEventListener("pointerdown", pointeurDebut);
    document.addEventListener("pointermove", pointeurBouge);
    document.addEventListener("pointerup", pointeurFin);
    document.addEventListener("click", clic, true);
    document.addEventListener("dragstart", glisserLien);
    return () => {
      document.removeEventListener("touchstart", touchDebut);
      document.removeEventListener("touchmove", touchBouge);
      document.removeEventListener("touchend", finir);
      document.removeEventListener("touchcancel", annuler);
      document.removeEventListener("pointerdown", pointeurDebut);
      document.removeEventListener("pointermove", pointeurBouge);
      document.removeEventListener("pointerup", pointeurFin);
      document.removeEventListener("click", clic, true);
      document.removeEventListener("dragstart", glisserLien);
    };
  }, []);
  return null;
}
