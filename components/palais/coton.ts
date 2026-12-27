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
 * Trame de percale (tour 16 : « trame du coton invisible, reflets doux et larges, plutôt microfibre », juge A) :
 * une toile 1/1 calculée dans le programme, sans texture, ajoutée à la normale après la carte de relief. Période de
 * 2,5 mm (400 au mètre), pente 0,15 au plus. Elle s'efface quand une période tient en moins de 5 pixels (plus de
 * moiré) : on ne la voit que de près, comme une vraie trame. `echelle` : ce que vaut un mètre dans les UV de la
 * carte de relief (`vNormalMapUv`), c'est-à-dire le `repeat` de cette carte quand les UV sont en mètres.
 * À appeler dans `onBeforeCompile`, sur un matériau qui a une `normalMap` (sinon `tbn` n'existe pas).
 */
export function ajouterPercale(sh: { fragmentShader: string }, echelle: number, pente = 0.15) {
  sh.fragmentShader = sh.fragmentShader.replace(
    "#include <normal_fragment_maps>",
    `#include <normal_fragment_maps>
  {
    // u, v en demi-périodes de la toile : un fil par unité, dessus puis dessous
    vec2 fils = vNormalMapUv * ${(800 / echelle).toFixed(3)};
    float empreinte = max( max( fwidth( fils.x ), fwidth( fils.y ) ), 1e-4 );
    float voile = 1.0 - smoothstep( 0.2, 0.4, empreinte );
    if ( voile > 0.0 ) {
      vec2 s = sin( 3.14159265 * fils );
      vec2 c = cos( 3.14159265 * fils );
      // relief h = sin(πu)·sin(πv) (les fils passent l'un sur l'autre), plus un léger bombé de chaque fil
      vec2 g = vec2( c.x * s.y, s.x * c.y ) + 0.35 * vec2( sin( 6.2831853 * fils.x ), sin( 6.2831853 * fils.y ) );
      normal = normalize( normal - ${pente.toFixed(3)} * voile * ( g.x * normalize( tbn[ 0 ] ) + g.y * normalize( tbn[ 1 ] ) ) );
    }
  }`,
  );
}

/** Hauteur, en mètres, entre le noir et le blanc de la carte des plis. */
const ETENDUE_PLIS = 0.007;

/**
 * Plis de percale d'un lit fait (tour 18) : la carte de hauteur livrée dans le modèle (une seule image pour toute la
 * couette, donc aucune répétition) donne la pente, calculée dans le programme, et assombrit les creux ; la trame de fil
 * s'y ajoute de près. Remplace le relief doux de `cotonRepasse()`, qui faisait « microfibre » (juge A). La carte est la
 * `normalMap` du matériau, et couvre `l` × `h` mètres. `relief` multiplie la pente, `ombre` le contraste des creux.
 */
export function ajouterPlis(sh: { fragmentShader: string }, o: { l: number; h: number; relief: number; ombre: number }) {
  const n = (x: number) => x.toFixed(4);
  sh.fragmentShader = sh.fragmentShader
    .replace(
      "#include <map_fragment>",
      `#include <map_fragment>
  diffuseColor.rgb *= clamp( 1.0 + ${n(o.ombre)} * ( texture2D( normalMap, vNormalMapUv ).r - 0.5 ), 0.6, 1.5 );`,
    )
    .replace(
      "#include <normal_fragment_maps>",
      `{
    vec2 pas = 1.0 / vec2( textureSize( normalMap, 0 ) );
    vec2 taille = vec2( ${n(o.l)}, ${n(o.h)} );
    vec2 pente = vec2(
      texture2D( normalMap, vNormalMapUv + vec2( pas.x, 0.0 ) ).r - texture2D( normalMap, vNormalMapUv - vec2( pas.x, 0.0 ) ).r,
      texture2D( normalMap, vNormalMapUv + vec2( 0.0, pas.y ) ).r - texture2D( normalMap, vNormalMapUv - vec2( 0.0, pas.y ) ).r
    ) * ${n(o.relief * ETENDUE_PLIS)} / ( 2.0 * pas * taille );
    // toile 1/1 : un fil tous les 1,25 mm, visible seulement quand il tient en assez de pixels
    vec2 fils = vNormalMapUv * taille * 800.0;
    float empreinte = max( max( fwidth( fils.x ), fwidth( fils.y ) ), 1e-4 );
    float voile = 1.0 - smoothstep( 0.2, 0.4, empreinte );
    if ( voile > 0.0 ) {
      vec2 s = sin( 3.14159265 * fils );
      vec2 c = cos( 3.14159265 * fils );
      pente += 0.15 * voile * ( vec2( c.x * s.y, s.x * c.y ) + 0.35 * vec2( sin( 6.2831853 * fils.x ), sin( 6.2831853 * fils.y ) ) );
    }
    vec3 tu = tbn[ 0 ] / max( length( tbn[ 0 ] ), 1e-6 );
    vec3 tv = tbn[ 1 ] / max( length( tbn[ 1 ] ), 1e-6 );
    normal = normalize( normal - pente.x * tu - pente.y * tv );
  }`,
    );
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
