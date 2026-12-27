// Outils de construction du palais mental : matériaux mis en commun, formes de base,
// atlas de textures dessinées par le code, et fusion des maillages (pour rester fluide
// sur téléphone : quelques centaines d'appels de dessin au lieu de plusieurs milliers).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { lienFichier } from "@/lib/liens";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Dimensions de la chambre (mètres). x le long du mur de la fenêtre (0 = mur de la
 * bibliothèque), z vers la porte (0 = mur de la fenêtre), y vers le haut. */
// Profondeur recalée le 2026-12-26 sur la longueur réelle du lit (1,88 m, donnée par l'élève) :
// armoire PAX de 1,50 m + jour + lit = 3,45 m (3,60 m estimés avant).
export const PIECE = { l: 2.434, p: 4.485, h: 2.482 };

export type Bornes = [number, number];
export type Trio = [number, number, number];
/** Murs et plafond : ce qu'on efface quand la caméra passe derrière. */
export type Murs = { objets: THREE.Object3D[]; normale: THREE.Vector3; point: THREE.Vector3 }[];

// ——— Hasard reproductible : la chambre est la même à chaque visite ———
let graine = 11;
export const semer = (n: number) => {
  graine = n;
};
export const alea = () => (graine = (graine * 9301 + 49297) % 233280) / 233280;
export const entre = (a: number, b: number) => a + alea() * (b - a);
export const choix = <T,>(liste: T[]) => liste[Math.floor(alea() * liste.length) % liste.length];

// ——— Matériaux mis en commun (indispensable pour fusionner) ———
const cache = new Map<string, THREE.Material>();
const oublis: (() => void)[] = [];
/**
 * Une mémoire de module (texture ou matériaux gardés d'un appel à l'autre) à vider au début de chaque
 * construction : les toiles des textures sont libérées une fois envoyées à la carte graphique, et une
 * texture gardée d'une construction à l'autre n'aurait plus d'image (changement de détail, retour sur la page).
 */
export function aOublier(vider: () => void) {
  oublis.push(vider);
}
export function viderCache() {
  cache.clear();
  for (const vider of oublis) vider();
}

export function mat(couleur: THREE.ColorRepresentation, options: THREE.MeshStandardMaterialParameters = {}) {
  const avecTexture = Object.values(options).some((v) => v instanceof THREE.Texture);
  const cle = avecTexture ? null : "s" + JSON.stringify([couleur, options]);
  if (cle && cache.has(cle)) return cache.get(cle) as THREE.MeshStandardMaterial;
  const m = new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.75, ...options });
  if (cle) cache.set(cle, m);
  return m;
}

let froisseCache: THREE.CanvasTexture | null = null;
aOublier(() => (froisseCache = null));
/**
 * Carte de normales de tissu froissé, commune à tous les tissus : plis fins dans tous les sens
 * (crêtes en |sin|), plus un grain. Les plis suivent la taille de l'objet (UV de 0 à 1).
 */
/**
 * Métal brossé (anisotropie) sans attribut de tangentes : Three.js déduit les tangentes des dérivées à
 * l'écran, et sur une face vue de biais ou toute petite (cube de 64 px de la cuisson) le repère est nul,
 * le reflet divise par zéro et rend NaN. Ces NaN passaient dans les sondes de lumière et s'étendaient de
 * rebond en rebond (marches nettes sur les murs, tour 6). On remplace alors le repère par un repère
 * perpendiculaire à la normale.
 */
/**
 * Le projecteur « jour » remplace un ciel couvert pour les ombres et la lumière directe : comme source
 * ponctuelle, il dessinait une tache ronde et nette sur les vernis (parquet, plateau du bureau, tour 7),
 * qu'un ciel couvert ne fait jamais. Son reflet direct est retiré sur les vernis (clearcoat) et réduit
 * au quart ailleurs ; le reflet de la fenêtre vient de la lumière rectangulaire de la vitre et des
 * reflets de la pièce. À appeler une fois, avant de compiler le moindre matériau.
 */
export function sansRefletDuSpot() {
  let chunk = THREE.ShaderChunk.lights_fragment_begin;
  if (chunk.includes("refletSpot")) return;
  const appel = "RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );";
  // Les lumières ponctuelles (lueur de l'écran, des ventilateurs) ne sont là que pour leur lueur : leur
  // reflet faisait aussi un point blanc brûlé sur le plateau (tour 8). Elles n'en gardent aucun.
  const remplacer = (bloc: string, garde: number) => {
    const debut = chunk.indexOf(bloc);
    const i = debut < 0 ? -1 : chunk.indexOf(appel, debut);
    if (i < 0) return;
    // (accolades : le corps d'une boucle déroulée est recopié une fois par lumière)
    const nouveau = `{
vec3 refletSpot = reflectedLight.directSpecular;
#ifdef USE_CLEARCOAT
vec3 refletSpotVernis = clearcoatSpecularDirect;
#endif
${appel}
reflectedLight.directSpecular = mix( refletSpot, reflectedLight.directSpecular, ${garde.toFixed(2)} );
#ifdef USE_CLEARCOAT
clearcoatSpecularDirect = refletSpotVernis;
#endif
}`;
    chunk = chunk.slice(0, i) + nouveau + chunk.slice(i + appel.length);
  };
  remplacer("#if ( NUM_SPOT_LIGHTS > 0 )", 0.25);
  remplacer("#if ( NUM_POINT_LIGHTS > 0 )", 0);
  THREE.ShaderChunk.lights_fragment_begin = chunk;
}

/**
 * Courbe de tons d'un téléphone (tour 18). Mesurée en comparant, zone par zone, six photos et la 3D rendue depuis la même
 * pose : identiques jusqu'à 190 sur 255, puis la photo serre les blancs (231 chez nous, 218 sur la photo ; 244 et 223).
 * La courbe neutre de three.js (Khronos) ne serre qu'à partir de 0,76 ; ici dès 0,45, avec un plafond à 1,1 pour que la
 * vitre et l'écran restent blancs. Le pied de la courbe est gardé tel quel : sur les photos aussi, les ombres sont plus
 * saturées (essayé avec la teinte conservée : le bleu nuit des rideaux et de la couette devenait noir).
 * À appeler avant de compiler le moindre matériau.
 */
export function courbeDeTelephone() {
  const chunk = THREE.ShaderChunk.tonemapping_pars_fragment;
  const debut = chunk.indexOf("vec3 NeutralToneMapping( vec3 color ) {");
  if (debut < 0 || chunk.includes("DEBUT_BLANCS")) return;
  let fin = debut;
  for (let ouvertes = 0; fin < chunk.length; fin++) {
    if (chunk[fin] === "{") ouvertes++;
    else if (chunk[fin] === "}" && --ouvertes === 0) break;
  }
  THREE.ShaderChunk.tonemapping_pars_fragment = `${chunk.slice(0, debut)}vec3 NeutralToneMapping( vec3 color ) {
	const float DEBUT_BLANCS = 0.45;
	const float PLAFOND = 1.1;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	color -= x < 0.08 ? x - 6.25 * x * x : 0.04;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < DEBUT_BLANCS ) return color;
	float d = PLAFOND - DEBUT_BLANCS;
	float newPeak = PLAFOND - d * d / ( peak + d - DEBUT_BLANCS );
	color *= newPeak / peak;
	float g = 1.0 - 1.0 / ( 0.15 * ( peak - newPeak ) + 1.0 );
	return mix( color, vec3( newPeak ), g );
}${chunk.slice(fin + 1)}`;
}

/**
 * Ombres portées sans grain (tour 18) : three.js prend 5 points tournés au hasard à chaque pixel, et la pénombre du casque
 * et de la trousse sortait en pointillé sur le bureau. 16 points ici (9 sur téléphone, où la pénombre est plus étroite).
 */
export function ombresSansGrain(points: number) {
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  const cinq = /shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5, phi \)[\s\S]*?\) \* 0\.2;/;
  if (!cinq.test(chunk)) return;
  THREE.ShaderChunk.shadowmap_pars_fragment = chunk.replace(
    cinq,
    `shadow = 0.0;
				for ( int i = 0; i < ${points}; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, ${points}, phi ) * radius, shadowCoord.z ) );
				shadow *= ${(1 / points).toFixed(6)};`,
  );
}

/**
 * Règle la lumière reçue par un matériau : `force` la multiplie, `teinte` (0 à 1) garde sa couleur. Pour les endroits où
 * le point de mesure le plus proche (tous les 18 cm) prend la couleur d'une autre surface.
 */
export function lumiereRecue<T extends THREE.Material>(m: T, force: number, teinte: number): T {
  const avant = m.onBeforeCompile;
  const cle = m.customProgramCacheKey.call(m);
  m.onBeforeCompile = (sh, r) => {
    avant.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <lights_fragment_end>",
      `#include <lights_fragment_end>
  reflectedLight.indirectDiffuse = ${force.toFixed(3)} * mix( vec3( dot( reflectedLight.indirectDiffuse, vec3( 0.2126, 0.7152, 0.0722 ) ) ), reflectedLight.indirectDiffuse, ${teinte.toFixed(3)} );`,
    );
  };
  m.customProgramCacheKey = () => `${cle}+recue-${force}-${teinte}`;
  return m;
}

/**
 * Bruit d'un capteur (tour 17, juge A : « aplats parfaits ») : sur ses photos, un mur libre a un grain d'écart type
 * 1,1 à 1,6 niveau sur 255, le même partout à l'écran quelle que soit la distance. Ajouté à la toute fin, après la
 * courbe de tons, sur ce qui se dessine à l'écran (jamais dans les reflets ni la cuisson) ; il cache aussi les marches
 * des dégradés. L'écran et la fenêtre, brûlés, n'en ont pas. À appeler avant de compiler le moindre matériau.
 */
export function bruitDeCapteur() {
  const chunk = THREE.ShaderChunk.colorspace_fragment;
  if (chunk.includes("bruitCapteur")) return;
  THREE.ShaderChunk.colorspace_fragment = `${chunk}
#if defined( TONE_MAPPING )
{
  // deux tirages par pixel (hachage sans sinus, le même sur tous les téléphones), somme presque gaussienne
  highp vec3 bruitCapteur = fract( vec3( gl_FragCoord.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) );
  bruitCapteur += dot( bruitCapteur, bruitCapteur.yzx + 33.33 );
  gl_FragColor.rgb += ( fract( ( bruitCapteur.x + bruitCapteur.y ) * bruitCapteur.z ) + fract( ( bruitCapteur.x + bruitCapteur.z ) * bruitCapteur.y ) - 1.0 ) * 0.02;
}
#endif
`;
}

export function anisotropeSur<T extends THREE.MeshPhysicalMaterial>(m: T): T {
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_physical_fragment>",
      `#include <lights_physical_fragment>
#ifdef USE_ANISOTROPY
  if ( dot( material.anisotropyT, material.anisotropyT ) < 1e-10 || dot( material.anisotropyB, material.anisotropyB ) < 1e-10 ) {
    vec3 secoursT = normalize( cross( abs( normal.y ) < 0.99 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ), normal ) );
    material.anisotropyT = secoursT;
    material.anisotropyB = cross( normal, secoursT );
  }
#endif`,
    );
  };
  m.customProgramCacheKey = () => "anisotrope-sur";
  return m;
}

export function froisse() {
  if (froisseCache) return froisseCache;
  const N = 512;
  // Hasard local : ne décale pas le tirage des autres objets.
  let germe = 4242;
  const hasard = () => (germe = (germe * 9301 + 49297) % 233280) / 233280;
  const dans = (a: number, b: number) => a + hasard() * (b - a);
  const haut = new Float32Array(N * N);
  const plis = Array.from({ length: 26 }, () => {
    const a = hasard() * Math.PI;
    return { cx: Math.cos(a), cy: Math.sin(a), f: dans(3, 11), ph: hasard() * 6.28, amp: dans(0.3, 1), x0: hasard(), y0: hasard(), r: dans(0.18, 0.6) };
  });
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const u = i / N;
      const v = j / N;
      let z = 0;
      for (const q of plis) {
        // Distance torique au centre du pli (la texture se répète sans couture).
        const du = Math.min(Math.abs(u - q.x0), 1 - Math.abs(u - q.x0));
        const dv = Math.min(Math.abs(v - q.y0), 1 - Math.abs(v - q.y0));
        const poids = Math.max(0, 1 - Math.hypot(du, dv) / q.r);
        if (poids <= 0) continue;
        const t = (u * q.cx + v * q.cy) * q.f * 6.283 + q.ph;
        z += q.amp * poids * poids * (1 - Math.abs(Math.sin(t)));
      }
      haut[j * N + i] = z;
    }
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  const img = g.createImageData(N, N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const h = (a: number, b: number) => haut[((b + N) % N) * N + ((a + N) % N)];
      const dx = (h(i + 1, j) - h(i - 1, j)) * 1.6 + (hasard() - 0.5) * 0.08;
      const dy = (h(i, j + 1) - h(i, j - 1)) * 1.6 + (hasard() - 0.5) * 0.08;
      const n = Math.hypot(dx, dy, 1);
      const k = (j * N + i) * 4;
      img.data[k] = (-dx / n) * 127 + 128;
      img.data[k + 1] = (dy / n) * 127 + 128;
      img.data[k + 2] = (1 / n) * 127 + 128;
      img.data[k + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  froisseCache = new THREE.CanvasTexture(c);
  froisseCache.colorSpace = THREE.NoColorSpace;
  froisseCache.wrapS = froisseCache.wrapT = THREE.RepeatWrapping;
  froisseCache.anisotropy = 4;
  return froisseCache;
}

/** Tissu : reflet velouté sur les bords, plis fins communs (`froisse`) sauf si `normalMap: null`. */
export function tissu(couleur: THREE.ColorRepresentation, options: THREE.MeshPhysicalMaterialParameters = {}) {
  const avecTexture = Object.values(options).some((v) => v instanceof THREE.Texture);
  const cle = avecTexture ? null : "t" + JSON.stringify([couleur, options]);
  if (cle && cache.has(cle)) return cache.get(cle) as THREE.MeshPhysicalMaterial;
  const m = new THREE.MeshPhysicalMaterial({
    color: couleur,
    roughness: 0.92,
    sheen: 0.6,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(couleur).lerp(new THREE.Color("#ffffff"), 0.25),
    normalMap: options.bumpMap ? null : froisse(),
    normalScale: new THREE.Vector2(0.55, 0.55),
    ...options,
  });
  if (cle) cache.set(cle, m);
  return m;
}

// ——— Textures dessinées ———
export function toile(l: number, h: number, dessin: (g: CanvasRenderingContext2D, l: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = l;
  c.height = h;
  dessin(c.getContext("2d")!, l, h);
  return c;
}

export function texture(
  l: number,
  h: number,
  dessin: (g: CanvasRenderingContext2D, l: number, h: number) => void,
  couleur = true,
) {
  const t = new THREE.CanvasTexture(toile(l, h, dessin));
  if (couleur) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Bruit fin (plâtre, carton, tissu), en niveaux de gris autour de `base`. */
export function grain(g: CanvasRenderingContext2D, l: number, h: number, base: number, ampleur: number, taille = 1) {
  const img = g.getImageData(0, 0, l, h);
  for (let y = 0; y < h; y += taille)
    for (let x = 0; x < l; x += taille) {
      const v = base + (alea() - 0.5) * ampleur;
      for (let dy = 0; dy < taille && y + dy < h; dy++)
        for (let dx = 0; dx < taille && x + dx < l; dx++) {
          const i = ((y + dy) * l + x + dx) * 4;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
          img.data[i + 3] = 255;
        }
    }
  g.putImageData(img, 0, 0);
}

/** Texte qui tient dans une largeur donnée. */
export function ecrire(
  g: CanvasRenderingContext2D,
  texte: string,
  x: number,
  y: number,
  largeur: number,
  police: string,
  taille: number,
  couleur: string,
  centre = false,
) {
  let t = taille;
  g.font = `${police.replace("%", String(t))}`;
  while (g.measureText(texte).width > largeur && t > 6) {
    t -= 1;
    g.font = `${police.replace("%", String(t))}`;
  }
  g.fillStyle = couleur;
  g.textBaseline = "middle";
  const w = g.measureText(texte).width;
  g.fillText(texte, centre ? x + (largeur - w) / 2 : x, y);
}

// ——— Atlas : beaucoup de petites images dans une seule texture (un seul matériau) ———
export type Rect = { u0: number; v0: number; u1: number; v1: number };

export class Atlas {
  readonly canvas: HTMLCanvasElement;
  readonly g: CanvasRenderingContext2D;
  readonly texture: THREE.CanvasTexture;
  private x = 0;
  private y = 0;
  private ligne = 0;
  constructor(
    readonly l: number,
    readonly h: number,
    /** Points de la toile par unité de l'atlas : 2 = deux fois plus fin, mêmes cases. */
    readonly echelle = 1,
  ) {
    this.canvas = document.createElement("canvas");
    this.canvas.width = l * echelle;
    this.canvas.height = h * echelle;
    this.g = this.canvas.getContext("2d")!;
    this.g.scale(echelle, echelle);
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
  }
  /** Réserve une case de w × h pixels et la dessine. */
  case(w: number, h: number, dessin: (g: CanvasRenderingContext2D, w: number, h: number) => void): Rect {
    const marge = 4;
    w = Math.max(2, Math.round(w));
    h = Math.max(2, Math.round(h));
    if (this.x + w + marge > this.l) {
      this.x = 0;
      this.y += this.ligne + marge;
      this.ligne = 0;
    }
    const x = this.x;
    const y = this.y;
    const g = this.g;
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    dessin(g, w, h);
    g.restore();
    this.x += w + marge;
    this.ligne = Math.max(this.ligne, h);
    return { u0: (x + 0.5) / this.l, u1: (x + w - 0.5) / this.l, v0: 1 - (y + h - 0.5) / this.h, v1: 1 - (y + 0.5) / this.h };
  }
  couleur(c: string) {
    return this.case(8, 8, (g, w, h) => {
      g.fillStyle = c;
      g.fillRect(0, 0, w, h);
    });
  }
}

// ——— Formes ———
export function maille(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], pos: Trio, rot?: Trio, ombre = true) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(...pos);
  if (rot) mesh.rotation.set(...rot);
  mesh.castShadow = ombre;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Pavé donné par ses bornes en x, y et z. */
export function pave(parent: THREE.Object3D, x: Bornes, y: Bornes, z: Bornes, m: THREE.Material | THREE.Material[], ombre = true) {
  const [l, h, p] = [x[1] - x[0], y[1] - y[0], z[1] - z[0]];
  const petit = Math.min(l, h, p);
  // Rien n'a d'arête vive dans la vraie vie : un pavé assez grand reçoit un biseau de 1 à 2,5 mm,
  // qui accroche la lumière. Les plaques très fines (feuilles, filets) restent nettes.
  const geo =
    petit >= 0.008 && Math.max(l, h, p) >= 0.05
      ? new RoundedBoxGeometry(l, h, p, 1, Math.min(0.0025, petit / 4))
      : new THREE.BoxGeometry(l, h, p);
  return maille(parent, geo, m, [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2], undefined, ombre);
}

/** Pavé aux arêtes arrondies. */
export function arrondi(parent: THREE.Object3D, x: Bornes, y: Bornes, z: Bornes, rayon: number, m: THREE.Material, ombre = true, segments = 2) {
  const r = Math.min(rayon, (x[1] - x[0]) / 2.01, (y[1] - y[0]) / 2.01, (z[1] - z[0]) / 2.01);
  return maille(parent, new RoundedBoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0], segments, r), m, [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2], undefined, ombre);
}

/** Pavé dont chaque face prend une case d'atlas (ordre : +x, −x, +y, −y, +z, −z). */
export function paveAtlas(parent: THREE.Object3D, x: Bornes, y: Bornes, z: Bornes, m: THREE.Material, faces: (Rect | undefined)[], defaut: Rect, ombre = true) {
  const geo = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let f = 0; f < 6; f++) {
    const r = faces[f] ?? defaut;
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, r.u0 + uv.getX(i) * (r.u1 - r.u0), r.v0 + uv.getY(i) * (r.v1 - r.v0));
    }
  }
  return maille(parent, geo, m, [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2], undefined, ombre);
}

export function cylindre(parent: THREE.Object3D, r1: number, r2: number, h: number, m: THREE.Material, pos: Trio, segments = 24, rot?: Trio, ombre = true) {
  return maille(parent, new THREE.CylinderGeometry(r1, r2, h, segments), m, pos, rot, ombre);
}

export function boule(parent: THREE.Object3D, r: number, m: THREE.Material, pos: Trio, echelle?: Trio, segments = 24) {
  const mesh = maille(parent, new THREE.SphereGeometry(r, segments, Math.max(8, Math.round(segments * 0.6))), m, pos);
  if (echelle) mesh.scale.set(...echelle);
  return mesh;
}

/** Tube qui passe par des points (câbles, anses, bretelles). */
export function tube(parent: THREE.Object3D, points: Trio[], r: number, m: THREE.Material, segments = 48, ombre = true) {
  const courbe = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return maille(parent, new THREE.TubeGeometry(courbe, segments, r, 6, false), m, [0, 0, 0], undefined, ombre);
}

/** Anneau (tore), axe vertical par défaut. */
export function anneau(parent: THREE.Object3D, r: number, epaisseur: number, m: THREE.Material, pos: Trio, rot: Trio = [Math.PI / 2, 0, 0], arc = Math.PI * 2) {
  return maille(parent, new THREE.TorusGeometry(r, epaisseur, 8, 40, arc), m, pos, rot);
}

/** Forme plate extrudée (profil dessiné dans le plan x-y, épaisseur selon z). */
export function extrusion(parent: THREE.Object3D, forme: THREE.Shape, epaisseur: number, m: THREE.Material, pos: Trio, rot?: Trio, biseau = 0) {
  const geo = new THREE.ExtrudeGeometry(forme, {
    depth: epaisseur,
    bevelEnabled: biseau > 0,
    bevelSize: biseau,
    bevelThickness: biseau,
    bevelSegments: 2,
    curveSegments: 16,
  });
  return maille(parent, geo, m, pos, rot);
}

/** Rectangle aux coins arrondis, pour `extrusion`. */
export function rectArrondi(l: number, h: number, r: number, rHaut = r, rBas = r) {
  const s = new THREE.Shape();
  s.moveTo(rBas, 0);
  s.lineTo(l - rBas, 0);
  s.quadraticCurveTo(l, 0, l, rBas);
  s.lineTo(l, h - rHaut);
  s.quadraticCurveTo(l, h, l - rHaut, h);
  s.lineTo(rHaut, h);
  s.quadraticCurveTo(0, h, 0, h - rHaut);
  s.lineTo(0, rBas);
  s.quadraticCurveTo(0, 0, rBas, 0);
  return s;
}

/** Surface déformée : grille l × p, hauteur donnée par f(u, v) (u, v de 0 à 1). */
export function nappe(parent: THREE.Object3D, l: number, p: number, nu: number, nv: number, f: (u: number, v: number) => Trio, m: THREE.Material) {
  const geo = new THREE.PlaneGeometry(l, p, nu, nv);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = f(uv.getX(i), 1 - uv.getY(i));
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return maille(parent, geo, m, [0, 0, 0]);
}

/** Groupe d'un objet du parcours (on le touche pour zoomer dessus). */
export function objet(scene: THREE.Object3D, id: string) {
  const g = new THREE.Group();
  g.userData.id = id;
  g.name = id;
  scene.add(g);
  return g;
}

// ——— Fusion ———
const ATTRIBUTS = ["position", "normal", "uv"] as const;

function tranche(g: THREE.BufferGeometry, debut: number, nombre: number) {
  const r = new THREE.BufferGeometry();
  for (const nom of ATTRIBUTS) {
    const a = g.attributes[nom] as THREE.BufferAttribute;
    r.setAttribute(nom, new THREE.BufferAttribute((a.array as Float32Array).slice(debut * a.itemSize, (debut + nombre) * a.itemSize), a.itemSize));
  }
  return r;
}

// ——— Niveau de détail (mode test de fluidité, demandé le 2026-12-26 : « on peut tester plus de triangles ») ———
let detail = 1;
export function reglerDetail(k: number) {
  detail = k;
}
export const niveauDeDetail = () => detail;

type Params = Record<string, unknown>;
/** Refait une forme de Three.js avec `k` fois plus de segments : rend ses arguments de construction. */
const PLUS_FIN: Record<string, (p: Params, k: number) => unknown[]> = {
  CylinderGeometry: (p, k) => [p.radiusTop, p.radiusBottom, p.height, Math.round((p.radialSegments as number) * k), p.heightSegments, p.openEnded, p.thetaStart, p.thetaLength],
  ConeGeometry: (p, k) => [p.radius, p.height, Math.round((p.radialSegments as number) * k), p.heightSegments, p.openEnded, p.thetaStart, p.thetaLength],
  SphereGeometry: (p, k) => [p.radius, Math.round((p.widthSegments as number) * k), Math.round((p.heightSegments as number) * k), p.phiStart, p.phiLength, p.thetaStart, p.thetaLength],
  TubeGeometry: (p, k) => [p.path, Math.round((p.tubularSegments as number) * k), p.radius, Math.round((p.radialSegments as number) * k), p.closed],
  TorusGeometry: (p, k) => [p.radius, p.tube, Math.round((p.radialSegments as number) * k), Math.round((p.tubularSegments as number) * k), p.arc],
  LatheGeometry: (p, k) => [p.points, Math.round((p.segments as number) * k), p.phiStart, p.phiLength],
  CapsuleGeometry: (p, k) => [p.radius, p.height, Math.round((p.capSegments as number) * k), Math.round((p.radialSegments as number) * k), p.heightSegments],
  CircleGeometry: (p, k) => [p.radius, Math.round((p.segments as number) * k), p.thetaStart, p.thetaLength],
  RingGeometry: (p, k) => [p.innerRadius, p.outerRadius, Math.round((p.thetaSegments as number) * k), p.phiSegments, p.thetaStart, p.thetaLength],
  RoundedBoxGeometry: (p, k) => [p.width, p.height, p.depth, Math.round((p.segments as number) * k), p.radius],
  ExtrudeGeometry: (p, k) => {
    const o = (p.options ?? {}) as { curveSegments?: number; bevelSegments?: number };
    return [p.shapes, { ...o, curveSegments: Math.round((o.curveSegments ?? 12) * k), bevelSegments: Math.round((o.bevelSegments ?? 3) * k) }];
  },
};
const memes = (a: THREE.BufferAttribute | undefined, b: THREE.BufferAttribute | undefined) => {
  if (!a || !b) return a === b;
  if (a.array.length !== b.array.length) return false;
  for (let i = 0; i < a.array.length; i++) if (Math.abs((a.array[i] as number) - (b.array[i] as number)) > 1e-6) return false;
  return true;
};
/** Remplace la géométrie d'un maillage par une version plus fine, si elle n'a pas été retouchée après sa création. */
function affiner(mesh: THREE.Mesh) {
  const g = mesh.geometry as THREE.BufferGeometry & { parameters?: Params };
  const plusFin = PLUS_FIN[g.type];
  if (!plusFin || !g.parameters) return;
  const Classe = g.constructor as new (...args: unknown[]) => THREE.BufferGeometry;
  try {
    const temoin = new Classe(...plusFin(g.parameters, 1));
    const intacte = memes(temoin.attributes.position as THREE.BufferAttribute, g.attributes.position as THREE.BufferAttribute) && memes(temoin.attributes.uv as THREE.BufferAttribute, g.attributes.uv as THREE.BufferAttribute);
    temoin.dispose();
    if (!intacte) return;
    const fine = new Classe(...plusFin(g.parameters, 2));
    if (g.groups.length && !fine.groups.length) return fine.dispose();
    mesh.geometry = fine;
    g.dispose();
  } catch {
    // forme inconnue ou paramètres incomplets : on garde l'original
  }
}

/** Réunit tous les maillages d'un groupe qui partagent un matériau en un seul maillage. */
export function fusionner(groupe: THREE.Object3D) {
  groupe.updateMatrixWorld(true);
  const inverse = groupe.matrixWorld.clone().invert();
  const lots = new Map<string, { m: THREE.Material; geos: THREE.BufferGeometry[]; ombre: boolean; recoit: boolean }>();
  const retirer: THREE.Mesh[] = [];
  groupe.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || mesh.userData.garder || (mesh as unknown as { isReflector?: boolean }).isReflector) return;
    if (mesh.layers.mask !== 1) return;
    if (detail > 1) affiner(mesh);
    const base = mesh.geometry;
    const g = base.index ? base.toNonIndexed() : base.clone();
    for (const nom of Object.keys(g.attributes)) if (!(ATTRIBUTS as readonly string[]).includes(nom)) g.deleteAttribute(nom);
    g.morphAttributes = {};
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const matrice = new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld);
    g.applyMatrix4(matrice);
    // Une échelle négative retourne les triangles : on remet leur sens.
    if (matrice.determinant() < 0)
      for (const nom of ATTRIBUTS) {
        const a = g.attributes[nom] as THREE.BufferAttribute;
        const t = a.itemSize;
        const arr = a.array as Float32Array;
        for (let i = 0; i + 2 < a.count; i += 3)
          for (let c = 0; c < t; c++) {
            const x = arr[(i + 1) * t + c];
            arr[(i + 1) * t + c] = arr[(i + 2) * t + c];
            arr[(i + 2) * t + c] = x;
          }
      }
    const ajouter = (m: THREE.Material, geo: THREE.BufferGeometry) => {
      const cle = `${m.uuid}|${mesh.castShadow}|${mesh.receiveShadow}`;
      const lot = lots.get(cle) ?? { m, geos: [], ombre: mesh.castShadow, recoit: mesh.receiveShadow };
      lot.geos.push(geo);
      lots.set(cle, lot);
    };
    if (Array.isArray(mesh.material)) {
      const groupes = base.groups.length ? base.groups : [{ start: 0, count: g.attributes.position.count, materialIndex: 0 }];
      for (const gr of groupes) {
        const m = mesh.material[gr.materialIndex ?? 0];
        if (m) ajouter(m, tranche(g, gr.start, Math.min(gr.count, g.attributes.position.count - gr.start)));
      }
      g.dispose();
    } else ajouter(mesh.material, g);
    retirer.push(mesh);
  });
  for (const mesh of retirer) {
    mesh.parent?.remove(mesh);
    mesh.geometry.dispose();
  }
  // Les sous-groupes vides disparaissent.
  const vides: THREE.Object3D[] = [];
  groupe.traverse((o) => {
    if (o !== groupe && o.type === "Group" && o.children.length === 0) vides.push(o);
  });
  for (const v of vides) v.parent?.remove(v);
  for (const lot of lots.values()) {
    let geo = lot.geos.length === 1 ? lot.geos[0] : mergeGeometries(lot.geos, false);
    if (!geo) continue;
    // Une normale nulle (triangle dégénéré) donne NaN dans le shader, et un seul pixel NaN abîme la
    // lumière indirecte de toute la pièce : on la remplace.
    const nrm = geo.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < nrm.count; i++) {
      const x = nrm.getX(i), y = nrm.getY(i), z = nrm.getZ(i);
      if (!(x * x + y * y + z * z > 1e-12)) nrm.setXYZ(i, 0, 1, 0);
    }
    if (lot.geos.length > 1) lot.geos.forEach((x) => x.dispose());
    // Sommets partagés (un sommet par coin identique, position, normale et UV égales à un millionième
    // près) : même image, mémoire de la géométrie environ divisée par deux et moins de sommets à calculer.
    const partagee = mergeVertices(geo, 1e-6);
    if (partagee.attributes.position.count < geo.attributes.position.count * 0.9) {
      geo.dispose();
      geo = partagee;
    } else partagee.dispose();
    const mesh = new THREE.Mesh(geo, lot.m);
    mesh.castShadow = lot.ombre;
    mesh.receiveShadow = lot.recoit;
    groupe.add(mesh);
  }
}

// ——— Matières scannées (Poly Haven, licence CC0) ———
// Fichiers dans public/documents/palais/matieres/ (gardés pour le hors-ligne quand on les ouvre).
const MATIERES = [
  "parquet-chene-couleur",
  "parquet-chene-normale",
  "parquet-chene-rugosite",
  "velours-normale",
  "velours-rugosite",
  // Placage de chêne à fil droit (carreau de 1,83 m) : plateau du bureau, à teinter en miel foncé.
  "bois-bureau-couleur",
  "bois-bureau-normale",
  "bois-bureau-rugosite",
] as const;
export type Matiere = (typeof MATIERES)[number];
const sources = new Map<Matiere, THREE.TextureSource<HTMLImageElement>>();

/** Charge les matières scannées une fois pour toutes (jamais en erreur : une matière absente garde son repli). */
export async function prechargerMatieres() {
  if (sources.size) return;
  const chargeur = new THREE.ImageLoader();
  await Promise.all(
    MATIERES.map((nom) =>
      chargeur
        .loadAsync(lienFichier(`documents/palais/matieres/${nom}.jpg`))
        .then((img) => sources.set(nom, new THREE.TextureSource(img)))
        .catch(() => undefined),
    ),
  );
}

/** L'image d'une matière scannée, pour la recomposer dans une toile (lames d'un plateau…). */
export function imageScannee(nom: Matiere): HTMLImageElement | undefined {
  return sources.get(nom)?.data;
}

/**
 * Texture d'une matière scannée, répétée `repetition` fois ; `null` si elle n'a pas pu être chargée.
 * Toutes les textures d'une même matière partagent l'image (un seul envoi à la carte graphique).
 */
export function scannee(nom: Matiere, repetition: [number, number], couleur = false, rotation = 0) {
  const source = sources.get(nom);
  if (!source) return null;
  const t = new THREE.Texture();
  t.source = source;
  t.colorSpace = couleur ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repetition);
  t.rotation = rotation;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/**
 * Reflet local corrigé de la parallaxe (« box projection ») : la vue de la caméra cube (`refletLocal`)
 * est prise pour celle des parois d'une boîte (la pièce) ; chaque point du plateau vise le point de paroi
 * qu'il voit vraiment au lieu de la direction brute. Le pied des boîtes et la fenêtre se reflètent alors
 * à leur place sur tout le dessus, et pas seulement près du point de prise de vue. Un seul rendu du cube
 * au chargement : rien de plus par image qu'un petit calcul dans le shader.
 */
export function refletEnBoite(m: THREE.MeshPhysicalMaterial, centre: Trio, min: Trio, max: Trio) {
  const avant = "reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );";
  if (!THREE.ShaderChunk.envmap_physical_pars_fragment.includes(avant)) return;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.bpMin = { value: new THREE.Vector3(...min) };
    shader.uniforms.bpMax = { value: new THREE.Vector3(...max) };
    shader.uniforms.bpCentre = { value: new THREE.Vector3(...centre) };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBPMonde;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvBPMonde = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;");
    const morceau = THREE.ShaderChunk.envmap_physical_pars_fragment.replace(avant, avant + "\nreflectVec = enBoite( reflectVec );");
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <envmap_physical_pars_fragment>",
      `varying vec3 vBPMonde;
uniform vec3 bpMin;
uniform vec3 bpMax;
uniform vec3 bpCentre;
vec3 enBoite( vec3 v ) {
  vec3 r = max( ( bpMax - vBPMonde ) / v, ( bpMin - vBPMonde ) / v );
  float t = min( min( r.x, r.y ), r.z );
  return normalize( vBPMonde + v * t - bpCentre );
}
${morceau}`,
    );
  };
  m.customProgramCacheKey = () => "reflet-en-boite";
}
