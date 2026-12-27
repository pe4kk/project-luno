// Lumière des murs et du plafond, calculée d'avance par lancer de rayons (Blender Cycles) et livrée dans
// `public/documents/palais/murs.png` (tour 17). La pièce entière (tous les objets, à leurs vraies places) y est
// éclairée par la seule fenêtre ; la couleur du ciel, bande par bande de hauteur, a été ajustée pour que les murs
// calculés ressemblent à ses photos : lumière froide du ciel vers le bas des murs, lumière chaude de la façade d'en
// face vers le haut, grande tache claire au pied du mur de la bibliothèque, ombres des planches. Aucune lampe de
// three.js ne donne cela. L'image contient la couleur que le mur blanc doit avoir à l'écran (÷ 1,25).
//
// Un matériau suit cette lumière si `userData.lumiereMur` nomme un mur : le mur, mais aussi ce qui est collé contre
// lui (porte, plinthe). La place dans l'image se calcule d'après la position dans la pièce, sans coordonnées de texture.
//
// À refaire quand un meuble change (voir CLAUDE.md, « Lumière des murs »).

import * as THREE from "three";
import { lienFichier } from "@/lib/liens";
import { ep, N, P as PROFONDEUR, PLANCHE } from "./etageres";
import { PIECE } from "./outils";

export type NomMur = "biblio" | "lit" | "porte" | "fenetre" | "plafond" | "sol";
/**
 * « plateau » : le dessus du bureau et des planches de la bibliothèque (tour 17). Seule la face du dessus, à la bonne
 * hauteur, suit la lumière calculée ; le reste du matériau garde les points de mesure, trop espacés (18 cm) pour elle.
 */
export type SurfaceEclairee = NomMur | "plateau";

const MARGE = 0.06;
const { l, h, p } = PIECE;
/** Taille de l'image, en mètres. */
const LARGEUR = 2 * p + 3 * MARGE;
const HAUTEUR = 2 * h + l + 4 * MARGE;
/** Coin bas gauche de chaque mur dans l'image (mètres), et axes : u et v croissent avec ces coordonnées de la pièce. */
const CASES: Record<NomMur, { x: number; y: number; u: [number, number, number]; v: [number, number, number] }> = {
  biblio: { x: MARGE, y: MARGE, u: [0, 0, 1], v: [0, 1, 0] },
  lit: { x: 2 * MARGE + p, y: MARGE, u: [0, 0, 1], v: [0, 1, 0] },
  plafond: { x: MARGE, y: 2 * MARGE + h, u: [0, 0, 1], v: [1, 0, 0] },
  sol: { x: 2 * MARGE + p, y: 2 * MARGE + h, u: [0, 0, 1], v: [1, 0, 0] },
  fenetre: { x: MARGE, y: 3 * MARGE + h + l, u: [1, 0, 0], v: [0, 1, 0] },
  porte: { x: 2 * MARGE + p, y: 3 * MARGE + h + l, u: [1, 0, 0], v: [0, 1, 0] },
};
/** Plateaux : hauteur, étendue en x et en z, coin dans l'image ; `long` = l'axe de la pièce qui y court en largeur. */
export const PLATEAUX: { y: number; x0: number; x1: number; z0: number; z1: number; X: number; Y: number; long: "x" | "z" }[] = [
  { y: 0.78, x0: 0.286, x1: 2.146, z0: 0.037, z1: 0.672, X: 2 * MARGE + l, Y: 3 * MARGE + h + l, long: "x" },
  ...[N.bas, N.b2, N.b3, N.haut].map((y, i) => ({
    y: y + ep,
    x0: 0,
    x1: PROFONDEUR,
    z0: PLANCHE.z0,
    z1: PLANCHE.haut,
    X: 3 * MARGE + p + l,
    Y: 3 * MARGE + h + l + i * (PROFONDEUR + MARGE),
    long: "z" as const,
  })),
];
/** Blanc du mur (couleur du matériau) pour lequel l'image donne la couleur à l'écran. */
export const BLANC_MUR = "#f2eee8";

/** Charge l'image, ou rend `null` (hors ligne sans copie, vieux navigateur) : les lampes ordinaires la remplacent. */
export async function chargerLumiereMurs(): Promise<THREE.Texture | null> {
  try {
    const t = await new THREE.TextureLoader().loadAsync(lienFichier("documents/palais/murs.png"));
    t.colorSpace = THREE.SRGBColorSpace;
    t.generateMipmaps = false;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    return t;
  } catch {
    return null;
  }
}

const LIGNES_PLATEAUX = PLATEAUX.map((q) => {
  const n = (v: number) => v.toFixed(4);
  const [a, b] = q.long === "x" ? ["x", "z"] : ["z", "x"];
  const [a0, b0] = q.long === "x" ? [q.x0, q.z0] : [q.z0, q.x0];
  return `    if ( abs( pMur.y - ${n(q.y)} ) < 0.003 && pMur.x < ${n(q.x1 + 0.01)} && pMur.z > ${n(q.z0 - 0.01)} && pMur.z < ${n(q.z1 + 0.01)} ) { surMur = true; ouMur = vec2( pMur.${a} - ${n(a0)} + ${n(q.X)}, pMur.${b} - ${n(b0)} + ${n(q.Y)} ); }`;
}).join("\n");

/**
 * Reflet de la vitre dans le parquet : là où le rayon renvoyé passe sous le bureau, il ne trouve que le rideau sombre
 * (pc_caisse : une tache laiteuse au pied du tréteau, absente de la photo).
 */
const SOUS_LE_BUREAU = (() => {
  const { y, x0, x1, z1 } = PLATEAUX[0];
  return `
    vec3 renvoi = reflect( normalize( pMur - cameraPosition ), vec3( 0.0, 1.0, 0.0 ) );
    if ( renvoi.z < - 0.01 ) {
      float jusquauBureau = max( 0.0, ( ${z1.toFixed(4)} - pMur.z ) / renvoi.z );
      vec2 auBord = pMur.xy + renvoi.xy * jusquauBureau;
      jourSol *= 1.0 - 0.92 * ( 1.0 - smoothstep( ${(y - 0.1).toFixed(3)}, ${(y + 0.14).toFixed(3)}, auBord.y ) ) * smoothstep( ${(x0 - 0.1).toFixed(3)}, ${(x0 + 0.05).toFixed(3)}, auBord.x ) * ( 1.0 - smoothstep( ${(x1 - 0.05).toFixed(3)}, ${(x1 + 0.1).toFixed(3)}, auBord.x ) );
    }`;
})();

/** Le satiné et le reflet de la vitre s'éteignent à l'ombre du bureau et des meubles. */
const ombreDesReflets = (sol: boolean) => `
    float jourSol = smoothstep( 0.12, 0.62, eMur.g );${sol ? SOUS_LE_BUREAU : ""}
    reflectedLight.indirectSpecular *= jourSol;
    reflectedLight.directSpecular *= jourSol;
    #ifdef USE_CLEARCOAT
      clearcoatSpecularDirect *= jourSol;
    #endif`;

/** Fait suivre la lumière calculée à tous les matériaux marqués `userData.lumiereMur`. */
export function eclairerMurs(scene: THREE.Scene, carte: THREE.Texture) {
  const faits = new Set<THREE.Material>();
  const blanc = new THREE.Color(BLANC_MUR);
  scene.traverse((o) => {
    const x = (o as THREE.Mesh).material;
    for (const m of Array.isArray(x) ? x : x ? [x] : []) {
      const nom = m.userData.lumiereMur as SurfaceEclairee | undefined;
      if (!nom || faits.has(m) || !(m instanceof THREE.MeshStandardMaterial)) continue;
      faits.add(m);
      const plateau = nom === "plateau";
      const c = CASES[plateau ? "sol" : nom];
      // Mat (un mur, le plafond) : rien d'autre que cette lumière. Laqué ou verni (porte, plinthe, parquet) : son reflet en plus.
      const mat = m.roughness > 0.6 && nom !== "sol" && !plateau;
      const avant = m.onBeforeCompile;
      const cleAvant = m.customProgramCacheKey.call(m);
      m.emissiveIntensity = 0;
      m.onBeforeCompile = (sh, r) => {
        avant.call(m, sh, r);
        sh.uniforms.carteMurs = { value: carte };
        sh.uniforms.murU = { value: new THREE.Vector4(...c.u, c.x) };
        sh.uniforms.murV = { value: new THREE.Vector4(...c.v, c.y) };
        sh.uniforms.blancMur = { value: blanc };
        sh.fragmentShader = sh.fragmentShader
          .replace("void main() {", "uniform sampler2D carteMurs;\nuniform vec4 murU;\nuniform vec4 murV;\nuniform vec3 blancMur;\nvoid main() {")
          .replace(
            "#include <aomap_fragment>",
            `#include <aomap_fragment>
  {
    vec3 pMur = cameraPosition - vViewPosition * mat3( viewMatrix );
    vec2 ouMur = vec2( dot( murU.xyz, pMur ) + murU.w, dot( murV.xyz, pMur ) + murV.w );
    ${plateau ? `bool surMur = false;\n${LIGNES_PLATEAUX}\n    if ( surMur ) {` : "{"}
    vec3 eMur = 1.25 * texture2D( carteMurs, ouMur / vec2( ${LARGEUR.toFixed(4)}, ${HAUTEUR.toFixed(4)} ) ).rgb;
    vec3 vuMur = eMur * diffuseColor.rgb / blancMur;
    #ifdef USE_AOMAP
      vuMur *= ambientOcclusion;
    #endif
    // (la courbe de tons retire jusqu'à 0,04 aux couleurs sombres : rendu d'avance, l'écran montre la valeur calculée.
    // Rendu sur la couleur finale et non sur la lumière seule : le parquet y perdait son bleu dans l'ombre)
    #ifdef TONE_MAPPING
      float pose = max( toneMappingExposure, 0.2 );
    #else
      float pose = 1.0;
    #endif
    float bas = pose * min( vuMur.r, min( vuMur.g, vuMur.b ) );
    vuMur += ( bas < 0.04 ? 0.4 * sqrt( max( bas, 0.0 ) ) - bas : 0.04 ) / pose;
    reflectedLight.directDiffuse = vec3( 0.0 );
    reflectedLight.indirectDiffuse = vuMur;
${nom === "sol" || plateau ? ombreDesReflets(nom === "sol") : ""}
    ${mat ? "reflectedLight.directSpecular = vec3( 0.0 ); reflectedLight.indirectSpecular = vec3( 0.0 );" : ""}
    }
  }`,
          );
      };
      m.customProgramCacheKey = () => `${cleAvant}+murs-${plateau ? "plateau" : nom === "sol" ? "sol" : mat ? "mat" : "laque"}`;
      m.needsUpdate = true;
    }
  });
  return faits.size;
}

/** Lumière dans la pièce, pour les objets : un point de mesure tous les 18 cm, dans 20 directions, par le même calcul. */
export type SondesCuites = { res: [number, number, number]; profondeur: number; donnees: Uint16Array };

export async function chargerSondes(): Promise<SondesCuites | null> {
  try {
    const r = await fetch(lienFichier("documents/palais/sondes.bin"));
    if (!r.ok) return null;
    const tout = new Uint16Array(await r.arrayBuffer());
    const [nx, ny, nz, version] = tout;
    const profondeur = 7 * (nz + 2);
    if (version !== 1 || tout.length !== 4 + nx * ny * profondeur * 4) return null;
    return { res: [nx, ny, nz], profondeur, donnees: tout.slice(4) };
  } catch {
    return null;
  }
}

/**
 * Le posemètre du téléphone : la lumière qui arrive à l'appareil depuis ce qu'il vise, lue dans les points de mesure.
 * Un téléphone s'assombrit quand on vise le coin de la fenêtre et s'éclaircit vers le fond de la pièce.
 */
export function posemetre(s: SondesCuites) {
  const { l, p, h } = PIECE;
  const [nx, ny, nz] = s.res;
  const d = Float32Array.from(s.donnees, (v) => THREE.DataUtils.fromHalfFloat(v));
  const M = 0.02;
  const axe = (v: number, n: number, t: number): [number, number] => {
    const q = THREE.MathUtils.clamp(((v + M) / (t + 2 * M)) * n - 0.5, 0, n - 1);
    const i = Math.min(n - 2, Math.floor(q));
    return [i, q - i];
  };
  return (pos: THREE.Vector3, { x, y, z }: THREE.Vector3) => {
    const base = [0.886227, 1.023328 * y, 1.023328 * z, 1.023328 * x, 0.858086 * x * y, 0.858086 * y * z, 0.743125 * z * z - 0.247708, 0.858086 * x * z, 0.429043 * (x * x - y * y)];
    const [ix, fx] = axe(pos.x, nx, l);
    const [iy, fy] = axe(pos.y, ny, h);
    const [iz, fz] = axe(pos.z, nz, p);
    let total = 0;
    for (let k = 0; k < 27; k++) {
      const tranche = Math.floor(k / 4) * (nz + 2) + 1;
      let v = 0;
      for (let c = 0; c < 8; c++) {
        const [a, b, e] = [c & 1, (c >> 1) & 1, c >> 2];
        v += (a ? fx : 1 - fx) * (b ? fy : 1 - fy) * (e ? fz : 1 - fz) * d[(((tranche + iz + e) * ny + iy + b) * nx + ix + a) * 4 + (k % 4)];
      }
      total += v * base[Math.floor(k / 3)];
    }
    return Math.max(0, total / 3);
  };
}

/**
 * Avec les points de mesure, la lumière des objets est complète (ciel, façade, rebonds, meubles qui la cachent). Les
 * deux lampes de three.js ne l'ajoutent donc pas une seconde fois : la vitre ne garde que son reflet sur ce qui
 * brille, et le projecteur « jour » que ses ombres portées, trop fines pour des points à 18 cm les uns des autres :
 * il retire de la lumière là où il est caché, dans la mesure où il aurait éclairé. À appeler après
 * `sansRefletDuSpot()`, avant de compiler le moindre matériau.
 */
export function lampesSansDiffus() {
  let c = THREE.ShaderChunk.lights_fragment_begin;
  if (c.includes("ombreJour")) return;
  const remplacer = (a: string, b: string) => {
    if (!c.includes(a)) throw new Error(`lampesSansDiffus : « ${a.slice(0, 60)} » introuvable`);
    c = c.replace(a, b);
  };
  const ombreSpot = /directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( spotShadowMap[^;]*);/;
  const trouve = c.match(ombreSpot);
  if (!trouve) throw new Error("lampesSansDiffus : ombre du projecteur introuvable");
  remplacer("IncidentLight directLight;", "IncidentLight directLight;\nfloat ombreJour = 0.0;\nfloat voitFenetre = 1.0;");
  remplacer(
    trouve[0],
    `{
      float ombreI = ${trouve[1]};
      ombreJour += ( 1.0 - ombreI ) * saturate( dot( geometryNormal, directLight.direction ) ) * directLight.color.g;
      directLight.color *= ombreI;
      voitFenetre = min( voitFenetre, ombreI );
    }`,
  );
  // lumière diffuse des lampes : remise à ce qu'elle était avant elles
  remplacer("#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )", "vec3 diffusAvant = reflectedLight.directDiffuse;\n#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )");
  remplacer("#if defined( RE_IndirectDiffuse )", "reflectedLight.directDiffuse = diffusAvant;\n#if defined( RE_IndirectDiffuse )");
  // Reflet de la vitre : caché là où le projecteur « jour » (dehors, dans l'axe de la fenêtre) est caché. three.js ne
  // sait pas ombrer une lumière rectangulaire, et le dessous du bureau brillait autant que son dessus.
  remplacer(
    "RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );",
    `{
      vec3 refletAvant = reflectedLight.directSpecular;
      #ifdef USE_CLEARCOAT
        vec3 vernisAvant = clearcoatSpecularDirect;
      #endif
      RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
      float vue = smoothstep( 0.25, 1.0, voitFenetre );
      reflectedLight.directSpecular = mix( refletAvant, reflectedLight.directSpecular, vue );
      #ifdef USE_CLEARCOAT
        clearcoatSpecularDirect = mix( vernisAvant, clearcoatSpecularDirect, vue );
      #endif
    }`,
  );
  const fin = c.lastIndexOf("#if defined( RE_IndirectSpecular )");
  const avant = c.lastIndexOf("#endif", fin);
  c = `${c.slice(0, avant)}  irradiance *= 1.0 - ${FORCE_OMBRE.toFixed(2)} * min( 1.0, ombreJour / max( irradiance.g, 1e-3 ) );
${c.slice(avant)}`;
  THREE.ShaderChunk.lights_fragment_begin = c;
  // Les photos à 360° de la pièce (reflets) éclairaient aussi la couleur des objets : comptée deux fois. Elles ne
  // servent plus qu'aux reflets. (Mesuré au tour 17 : les blancs sortaient 1,6 fois trop clairs à côté des murs.)
  THREE.ShaderChunk.lights_fragment_maps = THREE.ShaderChunk.lights_fragment_maps.replace("irradiance += getIBLIrradiance( geometryNormal );", "");
}

/** Objets qui avaient une lueur propre pour rattraper des lampes trop faibles : inutile avec la lumière calculée. */
const LUEURS_AJOUTEES = new Set(["suspension", "chaise", "prises", "interrupteur"]);
export function oterLueurs(scene: THREE.Scene) {
  for (const groupe of scene.children)
    if (LUEURS_AJOUTEES.has(groupe.userData.id as string))
      groupe.traverse((o) => {
        const x = (o as THREE.Mesh).material;
        for (const m of Array.isArray(x) ? x : x ? [x] : []) if (m instanceof THREE.MeshStandardMaterial) m.emissiveIntensity = 0;
      });
}
/** Part de la lumière qu'une ombre portée peut retirer. */
const FORCE_OMBRE = 0.55;
