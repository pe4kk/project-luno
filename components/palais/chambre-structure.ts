// La pièce elle-même : sol, murs, plafond, fenêtre et rideaux, porte, interrupteur,
// prises, suspension.
import * as THREE from "three";
import {
  PIECE,
  alea,
  anneau,
  arrondi,
  boule,
  cylindre,
  extrusion,
  mat,
  maille,
  nappe,
  objet,
  pave,
  rectArrondi,
  scannee,
  texture,
  tissu,
  tube,
  type Bornes,
} from "./outils";
import { avecPhoto } from "./photos";
import { parquet, platre, trame, villeEnFace, vueProche } from "./textures";

// D'après les photos du 2026-12-26 : fenêtre à un seul battant (poignée à droite), avec
// un panneau fixe en bas, juste au-dessus du bureau ; porte dans le coin de la bibliothèque.
export const FENETRE = { x0: 0.42, x1: 0.95, y0: 0.8, y1: 2.32, prof: 0.22 };
export const PORTE = { x0: 0.06, x1: 0.89, h: 2.04 };
/** Hauteur de la traverse entre le panneau fixe du bas et le battant. */
const TRAVERSE = 1.0;

/** Un mur : le maillage, ce qu'on y accroche (caché avec lui) et de quoi cuire ses ombres. */
export type MurInfo = {
  groupe: THREE.Group;
  mesh: THREE.Mesh;
  normale: THREE.Vector3;
  point: THREE.Vector3;
  largeur: number;
  /** Abscisse le long du mur (0 à largeur) d'un point du monde. */
  abscisse: (p: THREE.Vector3) => number;
  avec: THREE.Object3D[];
};

export type Structure = {
  sol: THREE.Mesh;
  plafond: THREE.Mesh;
  murs: MurInfo[];
  /** Vue lointaine (depuis l'intérieur) et vue collée à la vitre (vue d'ensemble). */
  dehorsLoin: THREE.Object3D;
  dehorsPres: THREE.Object3D;
  /** Suspension du plafond : cachée avec lui en vue d'ensemble. */
  suspension: THREE.Object3D;
};

const blancMur = () => mat("#f1efea", { roughness: 0.94, bumpMap: platreTex!, bumpScale: 0.6 });
let platreTex: THREE.Texture | null = null;

export function construireStructure(scene: THREE.Scene): Structure {
  const { l, p, h } = PIECE;
  platreTex = platre();
  platreTex.repeat.set(4, 4);
  const blanc = blancMur();
  const laque = mat("#f6f5f2", { roughness: 0.35 });
  const metal = mat("#b8bbbf", { metalness: 0.9, roughness: 0.28 });

  // ——— Sol ———
  // Chêne verni satiné : reflet doux de la fenêtre. Matière scannée (vrai chêne, lames de
  // 17 cm, carreau de 1,2 m tourné pour que les lames aillent vers la fenêtre), sinon le
  // parquet dessiné par le code.
  const rep: [number, number] = [p / 1.2, l / 1.2];
  const chene = scannee("parquet-chene-couleur", rep, true, Math.PI / 2);
  let solMat: THREE.MeshPhysicalMaterial;
  if (chene) {
    solMat = new THREE.MeshPhysicalMaterial({
      map: chene,
      normalMap: scannee("parquet-chene-normale", rep, false, Math.PI / 2),
      roughnessMap: scannee("parquet-chene-rugosite", rep, false, Math.PI / 2),
      roughness: 0.85,
      clearcoat: 0.25,
      clearcoatRoughness: 0.32,
      // Un peu moins orangé que le scan : le parquet des photos tire sur le brun miel.
      color: new THREE.Color(0.86, 0.9, 0.96),
    });
  } else {
    const { map, bump } = parquet();
    solMat = new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 0.9, roughness: 0.4, clearcoat: 0.2, clearcoatRoughness: 0.3, color: "#ffffff" });
  }
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(l, p), solMat);
  sol.rotation.x = -Math.PI / 2;
  sol.position.set(l / 2, 0, p / 2);
  sol.receiveShadow = true;
  scene.add(sol);

  // ——— Plafond ———
  const plafond = new THREE.Mesh(new THREE.PlaneGeometry(l, p), new THREE.MeshStandardMaterial({ color: "#f4f2ee", roughness: 0.95 }));
  plafond.rotation.x = Math.PI / 2;
  plafond.position.set(l / 2, h, p / 2);
  plafond.receiveShadow = true;
  scene.add(plafond);

  // ——— Murs (formes plates ; les coordonnées de texture sont en mètres) ———
  const murs: MurInfo[] = [];
  const faireMur = (
    largeur: number,
    pos: THREE.Vector3,
    rotY: number,
    normale: THREE.Vector3,
    abscisse: (p: THREE.Vector3) => number,
    trou?: { a0: number; a1: number; y0: number; y1: number },
  ) => {
    const forme = new THREE.Shape();
    forme.moveTo(-largeur / 2, 0);
    forme.lineTo(largeur / 2, 0);
    forme.lineTo(largeur / 2, h);
    forme.lineTo(-largeur / 2, h);
    forme.closePath();
    if (trou) {
      const t = new THREE.Path();
      t.moveTo(trou.a0 - largeur / 2, trou.y0);
      t.lineTo(trou.a0 - largeur / 2, trou.y1);
      t.lineTo(trou.a1 - largeur / 2, trou.y1);
      t.lineTo(trou.a1 - largeur / 2, trou.y0);
      t.closePath();
      forme.holes.push(t);
    }
    const groupe = new THREE.Group();
    groupe.position.copy(pos);
    groupe.rotation.y = rotY;
    const m = new THREE.Mesh(new THREE.ShapeGeometry(forme), blanc.clone());
    m.receiveShadow = true;
    m.userData.garder = true;
    groupe.add(m);
    // Plinthe
    const plinthe = new THREE.Mesh(new THREE.BoxGeometry(largeur, 0.07, 0.012), laque);
    plinthe.position.set(0, 0.035, 0.006);
    plinthe.receiveShadow = true;
    groupe.add(plinthe);
    scene.add(groupe);
    const info: MurInfo = { groupe, mesh: m, normale, point: pos.clone(), largeur, abscisse, avec: [] };
    murs.push(info);
    return info;
  };
  const murFenetre = faireMur(l, new THREE.Vector3(l / 2, 0, 0), 0, new THREE.Vector3(0, 0, 1), (q) => q.x, {
    a0: FENETRE.x0,
    a1: FENETRE.x1,
    y0: FENETRE.y0,
    y1: FENETRE.y1,
  });
  const murPorte = faireMur(l, new THREE.Vector3(l / 2, 0, p), Math.PI, new THREE.Vector3(0, 0, -1), (q) => l - q.x);
  const murBiblio = faireMur(p, new THREE.Vector3(0, 0, p / 2), Math.PI / 2, new THREE.Vector3(1, 0, 0), (q) => p - q.z);
  const murLit = faireMur(p, new THREE.Vector3(l, 0, p / 2), -Math.PI / 2, new THREE.Vector3(-1, 0, 0), (q) => q.z);
  void murBiblio;
  void murLit;

  // ——— Embrasure de la fenêtre (épaisseur du mur) ———
  const embrasure = new THREE.Group();
  const e = FENETRE;
  // Les joues de l'embrasure voient le ciel du dehors : elles sont claires même loin de la
  // lumière de la pièce (elles sont hors de la grille de lumière indirecte).
  const blancDehors = mat("#f1efea", { roughness: 0.94, emissive: "#d9dee5", emissiveIntensity: 0.42 });
  const plan = (largeur: number, hauteur: number, pos: [number, number, number], rot: [number, number, number]) => {
    const m = maille(embrasure, new THREE.PlaneGeometry(largeur, hauteur), blancDehors, pos, rot, false);
    m.receiveShadow = true;
  };
  plan(e.prof, e.y1 - e.y0, [e.x0, (e.y0 + e.y1) / 2, -e.prof / 2], [0, Math.PI / 2, 0]);
  plan(e.prof, e.y1 - e.y0, [e.x1, (e.y0 + e.y1) / 2, -e.prof / 2], [0, -Math.PI / 2, 0]);
  plan(e.x1 - e.x0, e.prof, [(e.x0 + e.x1) / 2, e.y1, -e.prof / 2], [Math.PI / 2, 0, 0]);
  // Appui intérieur
  pave(embrasure, [e.x0 - 0.03, e.x1 + 0.03], [e.y0 - 0.03, e.y0], [-e.prof, 0.025], laque);
  scene.add(embrasure);
  murFenetre.avec.push(embrasure);

  // ——— Fenêtre : un battant ouvrant (paumelles à gauche, poignée à droite) au-dessus
  // d'un panneau fixe ———
  const fenetre = objet(scene, "fenetre");
  // PVC blanc, à contre-jour : un peu de lumière du dehors le traverse et l'entoure.
  const cadre = mat("#f2f1ee", { roughness: 0.32, emissive: "#cfd4da", emissiveIntensity: 0.22 });
  const zf: Bornes = [-0.16, -0.1];
  // Dormant
  pave(fenetre, [e.x0, e.x1], [e.y0, e.y0 + 0.05], [zf[0], zf[1] + 0.01], cadre);
  pave(fenetre, [e.x0, e.x1], [e.y1 - 0.05, e.y1], zf, cadre);
  pave(fenetre, [e.x0, e.x0 + 0.05], [e.y0, e.y1], zf, cadre);
  pave(fenetre, [e.x1 - 0.05, e.x1], [e.y0, e.y1], zf, cadre);
  // Traverse du dormant entre le panneau fixe et le battant
  pave(fenetre, [e.x0 + 0.05, e.x1 - 0.05], [TRAVERSE - 0.03, TRAVERSE + 0.03], [-0.16, -0.095], cadre);
  const vitreMat = new THREE.MeshStandardMaterial({ color: "#dfe9ef", transparent: true, opacity: 0.12, roughness: 0.04, metalness: 0.1, depthWrite: false });
  const vitre = (a: number, b: number, y0: number, y1: number, z: number) => {
    const v = maille(fenetre, new THREE.PlaneGeometry(b - a, y1 - y0), vitreMat, [(a + b) / 2, (y0 + y1) / 2, z], undefined, false);
    v.userData.garder = true;
    v.renderOrder = 2;
  };
  // Panneau fixe du bas : parcloses et vitre
  {
    const a = e.x0 + 0.05;
    const b = e.x1 - 0.05;
    const y0 = e.y0 + 0.05;
    const y1 = TRAVERSE - 0.03;
    for (const [x0, x1, ya, yb] of [
      [a, b, y0, y0 + 0.02],
      [a, b, y1 - 0.02, y1],
      [a, a + 0.02, y0, y1],
      [b - 0.02, b, y0, y1],
    ])
      pave(fenetre, [x0, x1], [ya, yb], [-0.135, -0.11], cadre, false);
    vitre(a + 0.02, b - 0.02, y0 + 0.02, y1 - 0.02, -0.13);
  }
  // Battant ouvrant
  const a = e.x0 + 0.05;
  const b = e.x1 - 0.05;
  const y0 = TRAVERSE + 0.03;
  const y1 = e.y1 - 0.05;
  pave(fenetre, [a, b], [y0, y0 + 0.075], [-0.15, -0.085], cadre);
  pave(fenetre, [a, b], [y1 - 0.06, y1], [-0.15, -0.09], cadre);
  pave(fenetre, [a, a + 0.06], [y0, y1], [-0.15, -0.09], cadre);
  pave(fenetre, [b - 0.075, b], [y0, y1], [-0.15, -0.085], cadre);
  // Parclose et joint gris
  pave(fenetre, [a + 0.06, b - 0.075], [y0 + 0.075, y0 + 0.083], [-0.128, -0.1], mat("#9aa0a6"), false);
  vitre(a + 0.06, b - 0.075, y0 + 0.075, y1 - 0.06, -0.125);
  // Crémone : tringle le long du montant de droite, poignée à mi-hauteur, gâches
  const xc = b - 0.038;
  pave(fenetre, [xc - 0.009, xc + 0.009], [y0 + 0.08, y1 - 0.07], [-0.087, -0.081], cadre);
  pave(fenetre, [xc - 0.017, xc + 0.017], [1.46, 1.66], [-0.083, -0.07], cadre);
  const poignee = arrondi(fenetre, [-0.012, 0.012], [-0.085, 0.0], [-0.012, 0.012], 0.008, mat("#f7f7f5", { roughness: 0.25 }));
  poignee.position.set(xc, 1.6, -0.058);
  cylindre(fenetre, 0.017, 0.017, 0.02, cadre, [xc, 1.6, -0.068], 16, [Math.PI / 2, 0, 0]);
  for (const y of [y0 + 0.12, y1 - 0.12]) pave(fenetre, [b - 0.01, b + 0.018], [y - 0.035, y + 0.035], [-0.1, -0.085], cadre);
  // Paumelles à gauche
  for (const y of [y0 + 0.15, y1 - 0.2]) cylindre(fenetre, 0.008, 0.008, 0.08, mat("#d9d9d6", { metalness: 0.6, roughness: 0.3 }), [a - 0.002, y, -0.087], 10);
  murFenetre.avec.push(fenetre);

  // La ville vue par la fenêtre
  const dehorsLoin = new THREE.Group();
  // Surexposée comme sur une photo prise de l'intérieur : couleurs multipliées (au-delà de 1, le
  // blanc sature), voile blanc devant la vitre.
  const surexpose = new THREE.Color(1.45, 1.45, 1.45);
  const ville = villeEnFace();
  const facade = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), new THREE.MeshBasicMaterial({ map: ville, toneMapped: false, color: surexpose }));
  facade.position.set(0.7, 2.0, -4);
  // Devant la façade dessinée, la vraie vue (tirée de ses photos s'il est connecté ; sinon le
  // même morceau de la façade dessinée).
  {
    const [L, H] = [4.2, 6.4];
    const [cx, cy, cz] = [0.62, 1.55, -3.98];
    const source = ville.image as HTMLCanvasElement;
    const u0 = (cx - L / 2 - (0.7 - 6)) / 12;
    const v0 = (2.0 + 4.5 - (cy + H / 2)) / 9;
    const repli = texture(256, 512, (g, l, h) =>
      g.drawImage(source, u0 * source.width, v0 * source.height, (L / 12) * source.width, (H / 9) * source.height, 0, 0, l, h),
    );
    const vue = new THREE.Mesh(new THREE.PlaneGeometry(L, H), new THREE.MeshBasicMaterial({ map: avecPhoto(repli, "fenetre"), toneMapped: false, color: surexpose }));
    vue.position.set(cx, cy, cz);
    dehorsLoin.add(vue);
  }
  const ciel = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 24),
    new THREE.MeshBasicMaterial({
      toneMapped: false,
      map: texture(16, 256, (g, l, h) => {
        const d = g.createLinearGradient(0, 0, 0, h);
        d.addColorStop(0, "#8fb0d0");
        d.addColorStop(0.6, "#cddbe8");
        d.addColorStop(1, "#e4ebf0");
        g.fillStyle = d;
        g.fillRect(0, 0, l, h);
      }),
    }),
  );
  ciel.position.set(0.7, 8, -8);
  dehorsLoin.add(facade, ciel);
  scene.add(dehorsLoin);
  // Voile de surexposition, juste derrière la vitre
  const voile = maille(
    fenetre,
    new THREE.PlaneGeometry(e.x1 - e.x0, e.y1 - e.y0),
    new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.38, toneMapped: false, depthWrite: false }),
    [(e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2, -0.175],
    undefined,
    false,
  );
  voile.userData.garder = true;
  voile.renderOrder = 1;
  const dehorsPres = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: vueProche(), toneMapped: false, color: surexpose }));
  dehorsPres.position.set((FENETRE.x0 + FENETRE.x1) / 2, 1.56, -0.55);
  scene.add(dehorsPres);

  // ——— Rideaux bleu nuit (à œillets, du plafond au sol) ———
  const rideaux = objet(scene, "rideaux");
  const veloursNormale = scannee("velours-normale", [6, 8]);
  const velours = tissu("#11141d", {
    ...(veloursNormale
      ? { normalMap: veloursNormale, normalScale: new THREE.Vector2(0.6, 0.6), roughnessMap: scannee("velours-rugosite", [6, 8]) }
      : { bumpMap: trame(3), bumpScale: 0.35 }),
    roughness: 0.85,
    sheen: 0.25,
    sheenColor: new THREE.Color("#283246"),
    sheenRoughness: 0.7,
    side: THREE.DoubleSide,
  });
  const tringleY = 2.47;
  /**
   * Un pan de rideau : des plis de largeur et de profondeur inégales, qui s'ouvrent vers le
   * bas, une ondulation lente sur la hauteur, et un ourlet qui touche le sol et casse.
   */
  const rideau = (x0: number, x1: number, plis: number, ampleur: number, graineRideau: number) => {
    const largeur = x1 - x0;
    const haut = tringleY - 0.03;
    let germe = Math.floor(graineRideau * 1000) + 7;
    const hasard = () => (germe = (germe * 9301 + 49297) % 233280) / 233280;
    const n = plis * 2;
    const bords = [0];
    for (let k = 1; k < n; k++) bords.push((k + (hasard() - 0.5) * 0.55) / n);
    bords.push(1);
    const profondeurs = Array.from({ length: n }, () => 0.6 + hasard() * 0.8);
    const pli = (u: number) => {
      let k = 0;
      while (k < n - 1 && u > bords[k + 1]) k++;
      const t = (u - bords[k]) / (bords[k + 1] - bords[k]);
      return Math.sin(t * Math.PI) * (k % 2 ? -1 : 1) * profondeurs[k];
    };
    nappe(
      rideaux,
      largeur,
      haut,
      Math.max(48, plis * 20),
      34,
      (u, v) => {
        const y = haut - v * (haut - 0.004);
        // Les plis glissent un peu sur la hauteur, et s'ouvrent vers le bas.
        const uu = THREE.MathUtils.clamp(u + Math.sin(v * 3.1 + graineRideau * 2) * 0.012 + Math.sin(v * 7.3 + graineRideau) * 0.004, 0, 1);
        const amp = ampleur * (0.7 + v * 0.6);
        const ondule = Math.sin(v * 4.2 + u * 6 + graineRideau) * 0.005;
        const casse = v > 0.975 ? (v - 0.975) ** 2 * 45 : 0;
        return [x0 + u * largeur + Math.sin(v * 2.4 + graineRideau) * 0.004, y, 0.125 + pli(uu) * amp + ondule + casse];
      },
      velours,
    );
    // Œillets métalliques, un par pli vers l'avant
    for (let k = 0; k <= n; k += 2) {
      const x = x0 + bords[k] * largeur;
      anneau(rideaux, 0.018, 0.004, metal, [x, tringleY, 0.125], [0, 0, 0]);
    }
  };
  // Un pan repoussé à gauche de la fenêtre ; à droite, le grand rideau fermé en deux pans
  // jusqu'à l'armoire.
  rideau(0.04, 0.42, 3, 0.04, 0.3);
  rideau(0.95, 1.47, 5, 0.03, 1.1);
  rideau(1.47, 1.96, 5, 0.03, 2.4);
  // Tringle blanche, supports et embouts
  cylindre(rideaux, 0.011, 0.011, 1.93, laque, [1.0, tringleY, 0.125], 12, [0, 0, Math.PI / 2]);
  for (const x of [0.08, 1.0, 1.92]) {
    pave(rideaux, [x - 0.012, x + 0.012], [tringleY - 0.005, tringleY + 0.05], [0.0, 0.02], laque);
    cylindre(rideaux, 0.006, 0.006, 0.12, laque, [x, tringleY + 0.03, 0.07], 8, [Math.PI / 2, 0, 0]);
  }
  for (const x of [0.035, 1.965]) arrondi(rideaux, [x - 0.02, x + 0.02], [tringleY - 0.02, tringleY + 0.02], [0.105, 0.145], 0.018, laque);
  murFenetre.avec.push(rideaux);

  // ——— Porte ———
  const porte = objet(scene, "porte");
  // Laque satinée, plus claire que le mur (comme sur la photo prise vers la porte).
  const laqueSatin = new THREE.MeshPhysicalMaterial({ color: "#f8f7f4", roughness: 0.22, clearcoat: 0.3, clearcoatRoughness: 0.25 });
  pave(porte, [PORTE.x0 + 0.003, PORTE.x1 - 0.003], [0.008, PORTE.h - 0.003], [p - 0.032, p - 0.002], laqueSatin);
  // Jour sombre de 3 mm entre le vantail et le chambranle
  const jourPorte = mat("#3b3a38", { roughness: 0.9 });
  pave(porte, [PORTE.x0, PORTE.x0 + 0.003], [0.008, PORTE.h], [p - 0.027, p - 0.002], jourPorte, false);
  pave(porte, [PORTE.x1 - 0.003, PORTE.x1], [0.008, PORTE.h], [p - 0.027, p - 0.002], jourPorte, false);
  pave(porte, [PORTE.x0, PORTE.x1], [PORTE.h - 0.003, PORTE.h], [p - 0.027, p - 0.002], jourPorte, false);
  // Chambranle
  const chambranle = mat("#f6f5f2", { roughness: 0.32 });
  pave(porte, [PORTE.x0 - 0.045, PORTE.x0], [0, PORTE.h + 0.065], [p - 0.04, p], chambranle);
  pave(porte, [PORTE.x1, PORTE.x1 + 0.045], [0, PORTE.h + 0.065], [p - 0.04, p], chambranle);
  pave(porte, [PORTE.x0 - 0.045, PORTE.x1 + 0.045], [PORTE.h, PORTE.h + 0.065], [p - 0.04, p], chambranle);
  // Rainure du chambranle
  pave(porte, [PORTE.x0 - 0.028, PORTE.x0 - 0.023], [0, PORTE.h + 0.035], [p - 0.0415, p - 0.04], mat("#dcdad5"), false);
  pave(porte, [PORTE.x1 + 0.023, PORTE.x1 + 0.028], [0, PORTE.h + 0.035], [p - 0.0415, p - 0.04], mat("#dcdad5"), false);
  pave(porte, [PORTE.x0 - 0.028, PORTE.x1 + 0.028], [PORTE.h + 0.03, PORTE.h + 0.035], [p - 0.0415, p - 0.04], mat("#dcdad5"), false);
  // Paumelles côté bibliothèque
  const inox = mat("#d9dbde", { metalness: 0.6, roughness: 0.3 });
  for (const y of [0.22, 1.02, 1.82]) {
    cylindre(porte, 0.0085, 0.0085, 0.11, inox, [PORTE.x0 + 0.002, y, p - 0.034], 14);
    cylindre(porte, 0.0095, 0.0095, 0.004, inox, [PORTE.x0 + 0.002, y + 0.057, p - 0.034], 14);
  }
  // Poignée en bec-de-cane, rosace et entrée de clé
  const hx = PORTE.x1 - 0.07;
  cylindre(porte, 0.026, 0.026, 0.01, inox, [hx, 1.02, p - 0.037], 28, [Math.PI / 2, 0, 0]);
  cylindre(porte, 0.009, 0.009, 0.05, inox, [hx, 1.02, p - 0.062], 16, [Math.PI / 2, 0, 0]);
  const levier = arrondi(porte, [hx - 0.13, hx + 0.005], [1.011, 1.029], [p - 0.095, p - 0.078], 0.008, inox);
  levier.rotation.y = 0.04;
  cylindre(porte, 0.019, 0.019, 0.008, inox, [hx, 0.93, p - 0.036], 24, [Math.PI / 2, 0, 0]);
  pave(porte, [hx - 0.003, hx + 0.003], [0.92, 0.94], [p - 0.0405, p - 0.04], mat("#2a2a2d"), false);
  // Butée de porte au sol
  cylindre(porte, 0.02, 0.024, 0.028, mat("#ece6dc", { roughness: 0.5 }), [0.28, 0.014, p - 0.42], 20);
  cylindre(porte, 0.016, 0.016, 0.006, mat("#5a4a3c", { roughness: 0.9 }), [0.28, 0.031, p - 0.42], 20);
  murPorte.avec.push(porte);

  // ——— Interrupteur rond, entre la porte et la table de chevet ———
  const interrupteur = objet(scene, "interrupteur");
  {
    const ix = PORTE.x1 + 0.1;
    const blancFranc = mat("#f8f8f6", { roughness: 0.3 });
    // Plaque ronde, puis la touche carrée légèrement basculée (position « éteint »)
    cylindre(interrupteur, 0.042, 0.044, 0.01, blancFranc, [ix, 1.05, p - 0.005], 40, [Math.PI / 2, 0, 0]);
    cylindre(interrupteur, 0.031, 0.031, 0.004, mat("#e9e9e5", { roughness: 0.4 }), [ix, 1.05, p - 0.011], 40, [Math.PI / 2, 0, 0]);
    const touche = arrondi(interrupteur, [-0.0175, 0.0175], [-0.0175, 0.0175], [-0.004, 0.004], 0.003, blancFranc);
    touche.position.set(ix, 1.05, p - 0.0145);
    touche.rotation.x = 0.07;
  }
  murPorte.avec.push(interrupteur);

  // ——— Prises (entre la table de chevet et le lit) ———
  const prises = objet(scene, "prises");
  const plastique = mat("#fbfbf9", { roughness: 0.28 });
  const px0 = 1.43;
  extrusion(prises, rectArrondi(0.158, 0.082, 0.01), 0.009, plastique, [px0, 0.26, p - 0.009], undefined, 0.001);
  for (const dx of [0.04, 0.118]) {
    // Puits de la prise : fond gris un peu en avant de la plaque, bordé d'une lèvre, alvéoles de
    // 8 mm au fond, broche de terre en haut.
    anneau(prises, 0.0235, 0.0028, plastique, [px0 + dx, 0.301, p - 0.0095], [0, 0, 0]);
    cylindre(prises, 0.0225, 0.0225, 0.0006, mat("#cfcfca", { roughness: 0.5 }), [px0 + dx, 0.301, p - 0.0094], 32, [Math.PI / 2, 0, 0]);
    for (const ex of [-0.0098, 0.0098]) {
      cylindre(prises, 0.0042, 0.0042, 0.0004, mat("#141415", { roughness: 1 }), [px0 + dx + ex, 0.301, p - 0.0099], 14, [Math.PI / 2, 0, 0]);
      anneau(prises, 0.0045, 0.0007, mat("#b9b9b4"), [px0 + dx + ex, 0.301, p - 0.01], [0, 0, 0]);
    }
    cylindre(prises, 0.0024, 0.0024, 0.009, inox, [px0 + dx, 0.316, p - 0.0142], 10, [Math.PI / 2, 0, 0]);
  }
  murPorte.avec.push(prises);

  // Câble de la multiprise du bureau qui longe la plinthe jusqu'à une prise près de l'armoire.
  const priseBureau = new THREE.Group();
  extrusion(priseBureau, rectArrondi(0.082, 0.082, 0.01), 0.009, plastique, [0.3, 0.25, 0.003]);
  cylindre(priseBureau, 0.022, 0.022, 0.005, mat("#e2e2de"), [0.341, 0.291, 0.014], 28, [Math.PI / 2, 0, 0]);
  scene.add(priseBureau);
  murFenetre.avec.push(priseBureau);

  // ——— Suspension : grosse boule en papier au milieu du plafond ———
  const suspension = objet(scene, "suspension");
  {
    const sx = l / 2;
    const sz = 1.75;
    const r = 0.23;
    const sy = h - 0.3 - r;
    const papier = texture(512, 256, (g, L, H) => {
      g.fillStyle = "#f7f3eb";
      g.fillRect(0, 0, L, H);
      // Ombre légère de l'armature au droit de chaque nervure (le relief fait le reste)
      for (let k = 1; k < 14; k++) {
        const y = (k / 14) * H;
        g.fillStyle = "rgba(150,140,120,0.16)";
        g.fillRect(0, y - 1, L, 2);
      }
      // Fibres du papier de riz
      for (let k = 0; k < 1400; k++) {
        g.fillStyle = `rgba(190,180,160,${alea() * 0.16})`;
        g.fillRect(alea() * L, alea() * H, 2 + alea() * 6, 1);
      }
    });
    // Profil tourné : le papier se creuse un peu entre les nervures, ouverture en haut (douille)
    // et en bas (15 cm, on voit l'ampoule éteinte).
    const nervures = 14;
    const t0 = Math.asin(0.05 / r);
    const t1 = Math.PI - Math.asin(0.075 / r);
    const profil: THREE.Vector2[] = [];
    const pas = nervures * 6;
    for (let i = 0; i <= pas; i++) {
      const t = t1 - (i / pas) * (t1 - t0);
      const entreNervures = Math.sin(((i % 6) / 6) * Math.PI) ** 2;
      const rr = r * Math.sin(t) * (1 - 0.018 * entreNervures);
      profil.push(new THREE.Vector2(rr, r * 0.9 * Math.cos(t)));
    }
    const geo = new THREE.LatheGeometry(profil, 40);
    // Deux ou trois plis verticaux du papier
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const plis = [0.7, 2.9, 4.6];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const phi = Math.atan2(z, x);
      let k = 1;
      for (const p0 of plis) {
        const d = Math.atan2(Math.sin(phi - p0), Math.cos(phi - p0));
        k -= 0.014 * Math.exp(-((d / 0.06) ** 2));
      }
      pos.setX(i, x * k);
      pos.setZ(i, z * k);
    }
    geo.computeVertexNormals();
    const lanterne = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ map: papier, roughness: 0.95, emissive: "#fff4e0", emissiveIntensity: 0.04, side: THREE.DoubleSide }),
    );
    lanterne.position.set(sx, sy, sz);
    lanterne.castShadow = true;
    suspension.add(lanterne);
    // Anneau de fil blanc de l'ouverture du bas, ampoule éteinte, douille, cordon souple, cache-piton
    anneau(suspension, 0.075, 0.0015, mat("#eeeeea", { roughness: 0.4 }), [sx, sy - r * 0.9 * Math.cos(Math.asin(0.075 / r)), sz]);
    const yHaut = sy + r * 0.9 * Math.cos(t0);
    cylindre(suspension, 0.05, 0.05, 0.01, mat("#e9e6df", { roughness: 0.6 }), [sx, yHaut - 0.003, sz], 24);
    cylindre(suspension, 0.016, 0.016, 0.05, mat("#f0efe9", { roughness: 0.5 }), [sx, sy + 0.05, sz], 16);
    boule(suspension, 0.03, mat("#f4f2ec", { roughness: 0.2, transparent: true, opacity: 0.9 }), [sx, sy - 0.01, sz]);
    tube(
      suspension,
      [
        [sx, h - 0.02, sz],
        [sx + 0.006, h - 0.09, sz + 0.003],
        [sx + 0.004, (h + yHaut) / 2, sz - 0.002],
        [sx - 0.003, yHaut + 0.04, sz + 0.001],
        [sx, yHaut, sz],
      ],
      0.0035,
      mat("#f3f2ee", { roughness: 0.5 }),
      20,
    );
    cylindre(suspension, 0.035, 0.04, 0.025, laque, [sx, h - 0.0125, sz], 24);
  }

  return { sol, plafond, murs, dehorsLoin, dehorsPres, suspension };
}
