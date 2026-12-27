"use client";

// Commandes pour se balader dans la chambre : joystick au pouce (écrans tactiles) et raccourcis vers les coins.
import { useRef } from "react";

const RAYON = 38;

/** Joystick : `marcher(cote, devant)`, chacun de −1 à 1 ; (0, 0) quand on lâche. L'autre pouce tourne la tête. */
export function Manette({ marcher }: { marcher: (cote: number, devant: number) => void }) {
  const base = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLDivElement>(null);
  const doigt = useRef<number | null>(null);
  const poser = (x: number, y: number) => {
    if (bouton.current) bouton.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };
  const suivre = (e: React.PointerEvent) => {
    if (doigt.current !== e.pointerId || !base.current) return;
    const r = base.current.getBoundingClientRect();
    let x = e.clientX - r.left - r.width / 2;
    let y = e.clientY - r.top - r.height / 2;
    const d = Math.hypot(x, y);
    if (d > RAYON) {
      x *= RAYON / d;
      y *= RAYON / d;
    }
    poser(x, y);
    // Petite zone morte au centre, puis de plus en plus vite
    const f = Math.max(0, Math.min(1, d / RAYON) - 0.12) / 0.88;
    const k = d > 0 ? f / Math.min(d, RAYON) : 0;
    marcher(x * k, -y * k);
  };
  const lacher = (e: React.PointerEvent) => {
    if (doigt.current !== e.pointerId) return;
    doigt.current = null;
    poser(0, 0);
    marcher(0, 0);
  };
  return (
    <div
      ref={base}
      role="group"
      aria-label="Joystick pour marcher"
      onPointerDown={(e) => {
        if (doigt.current !== null) return;
        doigt.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        suivre(e);
      }}
      onPointerMove={suivre}
      onPointerUp={lacher}
      onPointerCancel={lacher}
      onLostPointerCapture={lacher}
      onContextMenu={(e) => e.preventDefault()}
      className="hidden size-[112px] shrink-0 touch-none select-none place-items-center rounded-full border border-line bg-surface/70 shadow-card pointer-coarse:grid"
      style={{ WebkitTouchCallout: "none" }}
    >
      <div ref={bouton} className="copper-bg pointer-events-none size-12 rounded-full shadow-card" />
    </div>
  );
}
