/**
 * Longs calculs coupés en tranches (2026-12-28, capture de l'élève : page à moitié vide pendant qu'il faisait défiler).
 * La chambre se construisait d'une traite : plusieurs secondes pendant lesquelles le téléphone ne dessinait plus rien,
 * ni la page ni le défilement. Les constructions sont des générateurs ; chaque `yield` est un endroit où l'on peut
 * rendre la main sans rien changer au résultat.
 */
export type Etapes<T = void> = Generator<void, T>;

/** Laisse le navigateur dessiner la page (une image cachée, onglet en arrière-plan, n'en donne pas : délai de secours). */
export const prochaineImage = () =>
  new Promise<void>((r) => {
    let fait = false;
    const finir = () => {
      if (fait) return;
      fait = true;
      cancelAnimationFrame(a);
      clearTimeout(t);
      r();
    };
    // (le calcul reprend juste après l'image, pas avant : sinon elle attendrait la fin de la tranche)
    const a = requestAnimationFrame(() => setTimeout(finir, 0));
    const t = setTimeout(finir, 250);
  });

/**
 * Donne une fonction à appeler souvent : elle rend la main quand la tranche est finie. 20 ms par tranche ; sur un
 * appareil lent à dessiner sa page, un peu plus (60 ms au plus), pour que l'attente des images ne double pas le total.
 */
export function rythme(avance?: () => void) {
  let tranche = 20;
  let debut = performance.now();
  return async () => {
    const t = performance.now();
    if (t - debut < tranche) return;
    avance?.();
    await prochaineImage();
    debut = performance.now();
    tranche = Math.min(60, Math.max(20, debut - t));
  };
}

/** Déroule `etapes` par tranches. Rend `null` si `arrete()` devient vrai en route. */
export async function parTranches<T>(etapes: Etapes<T>, arrete: () => boolean, avance?: () => void): Promise<T | null> {
  const souffler = rythme(avance);
  for (;;) {
    if (arrete()) return null;
    const pas = etapes.next();
    if (pas.done) return pas.value;
    await souffler();
  }
}
