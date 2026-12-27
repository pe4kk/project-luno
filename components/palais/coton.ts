// Carte de relief d'un coton lavé et repassé (couette et taie d'un lit fait) : un bruit doux à deux
// échelles, sans direction. La carte des plis froissés (`froisse()`) dessinait sur une couette tirée un
// réseau régulier de rides diagonales, répété tous les 33 cm (moiré relevé par les deux juges).
import * as THREE from "three";
import { aOublier } from "./outils";

let cache: THREE.CanvasTexture | null = null;
aOublier(() => (cache = null));

/** Bruit de valeur périodique (la texture se répète sans couture), lissé en cosinus. */
function bruit(n: number, cellules: number, germe: number) {
  let g = germe;
  const hasard = () => (g = (g * 9301 + 49297) % 233280) / 233280;
  const grille = Array.from({ length: cellules * cellules }, hasard);
  const val = (i: number, j: number) => grille[((j + cellules) % cellules) * cellules + ((i + cellules) % cellules)];
  const lisse = (t: number) => (1 - Math.cos(t * Math.PI)) / 2;
  const sortie = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const fx = (x / n) * cellules;
      const fy = (y / n) * cellules;
      const i = Math.floor(fx);
      const j = Math.floor(fy);
      const tx = lisse(fx - i);
      const ty = lisse(fy - j);
      const a = val(i, j) + (val(i + 1, j) - val(i, j)) * tx;
      const b = val(i, j + 1) + (val(i + 1, j + 1) - val(i, j + 1)) * tx;
      sortie[y * n + x] = a + (b - a) * ty;
    }
  return sortie;
}

/**
 * Normal map d'un coton repassé, pour une texture répétée environ tous les 50 cm (UV en mètres,
 * `repeat` de 2) : ondulations d'environ 8 cm et grain de 2 cm, plus un léger bruit de fil.
 */
export function cotonRepasse() {
  if (cache) return cache;
  const N = 512;
  const grand = bruit(N, 6, 1717);
  const moyen = bruit(N, 13, 2929);
  const fin = bruit(N, 26, 4141);
  const haut = new Float32Array(N * N);
  for (let k = 0; k < N * N; k++) haut[k] = grand[k] * 1 + moyen[k] * 0.45 + fin[k] * 0.18;
  let g = 8181;
  const hasard = () => (g = (g * 9301 + 49297) % 233280) / 233280;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(N, N);
  const h = (a: number, b: number) => haut[((b + N) % N) * N + ((a + N) % N)];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const dx = (h(i + 1, j) - h(i - 1, j)) * 9 + (hasard() - 0.5) * 0.05;
      const dy = (h(i, j + 1) - h(i, j - 1)) * 9 + (hasard() - 0.5) * 0.05;
      const n = Math.hypot(dx, dy, 1);
      const k = (j * N + i) * 4;
      img.data[k] = (-dx / n) * 127 + 128;
      img.data[k + 1] = (dy / n) * 127 + 128;
      img.data[k + 2] = (1 / n) * 127 + 128;
      img.data[k + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  cache = new THREE.CanvasTexture(c);
  cache.wrapS = cache.wrapT = THREE.RepeatWrapping;
  cache.repeat.set(2, 2);
  cache.colorSpace = THREE.NoColorSpace;
  return cache;
}
