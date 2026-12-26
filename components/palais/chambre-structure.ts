// La pièce elle-même : sol, murs, plafond, fenêtre et rideaux, porte, interrupteur,
// prises, suspension.
import * as THREE from "three";
import {
  PIECE,
  alea,
  anneau,
  arrondi,
  cylindre,
  extrusion,
  mat,
  maille,
  nappe,
  objet,
  pave,
  rectArrondi,
  texture,
  tissu,
  type Bornes,
} from "./outils";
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

const blancMur = () => mat("#f1eee9", { roughness: 0.94, bumpMap: platreTex!, bumpScale: 0.6 });
let platreTex: THREE.Texture | null = null;

export function construireStructure(scene: THREE.Scene): Structure {
  const { l, p, h } = PIECE;
  platreTex = platre();
  platreTex.repeat.set(4, 4);
  const blanc = blancMur();
  const laque = mat("#f6f5f2", { roughness: 0.35 });
  const metal = mat("#b8bbbf", { metalness: 0.9, roughness: 0.28 });

  // ——— Sol ———
  const { map, bump } = parquet();
  const solMat = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 0.9, roughness: 0.48, color: "#ffffff" });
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

  // Ombres portées par les murs et le plafond même quand on les efface (calque 1 :
  // invisible à l'écran, présent pour les lumières).
  const fantome = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  const ombreSeule = (geo: THREE.BufferGeometry, pos: THREE.Vector3, rot: THREE.Euler) => {
    const m = new THREE.Mesh(geo, fantome);
    m.position.copy(pos);
    m.rotation.copy(rot);
    m.castShadow = true;
    m.layers.set(1);
    scene.add(m);
  };
  {
    const forme = new THREE.Shape();
    forme.moveTo(-3, -0.2);
    forme.lineTo(6, -0.2);
    forme.lineTo(6, h + 0.6);
    forme.lineTo(-3, h + 0.6);
    forme.closePath();
    const t = new THREE.Path();
    t.moveTo(FENETRE.x0, FENETRE.y0);
    t.lineTo(FENETRE.x0, FENETRE.y1);
    t.lineTo(FENETRE.x1, FENETRE.y1);
    t.lineTo(FENETRE.x1, FENETRE.y0);
    t.closePath();
    forme.holes.push(t);
    ombreSeule(new THREE.ShapeGeometry(forme), new THREE.Vector3(0, 0, -0.01), new THREE.Euler());
    ombreSeule(new THREE.PlaneGeometry(9, 9), new THREE.Vector3(l / 2, h + 0.01, p / 2), new THREE.Euler(Math.PI / 2, 0, 0));
    ombreSeule(new THREE.PlaneGeometry(9, h + 0.8), new THREE.Vector3(-0.01, h / 2, p / 2), new THREE.Euler(0, Math.PI / 2, 0));
    ombreSeule(new THREE.PlaneGeometry(9, h + 0.8), new THREE.Vector3(l + 0.01, h / 2, p / 2), new THREE.Euler(0, Math.PI / 2, 0));
    ombreSeule(new THREE.PlaneGeometry(9, h + 0.8), new THREE.Vector3(l / 2, h / 2, p + 0.01), new THREE.Euler());
  }

  // ——— Embrasure de la fenêtre (épaisseur du mur) ———
  const embrasure = new THREE.Group();
  const e = FENETRE;
  const plan = (largeur: number, hauteur: number, pos: [number, number, number], rot: [number, number, number]) => {
    const m = maille(embrasure, new THREE.PlaneGeometry(largeur, hauteur), blanc, pos, rot, false);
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
  const cadre = mat("#f2f1ee", { roughness: 0.32 });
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
  const facade = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), new THREE.MeshBasicMaterial({ map: villeEnFace(), toneMapped: false, color: "#e9e9e9" }));
  facade.position.set(0.7, 2.0, -4);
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
  const dehorsPres = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: vueProche(), toneMapped: false, color: "#e9e9e9" }));
  dehorsPres.position.set((FENETRE.x0 + FENETRE.x1) / 2, 1.56, -0.55);
  scene.add(dehorsPres);

  // ——— Rideaux bleu nuit (à œillets, du plafond au sol) ———
  const rideaux = objet(scene, "rideaux");
  const velours = tissu("#1b2238", { bumpMap: trame(3), bumpScale: 0.4, side: THREE.DoubleSide });
  const tringleY = 2.47;
  const rideau = (x0: number, x1: number, plis: number, ampleur: number, graineRideau: number) => {
    const largeur = x1 - x0;
    const haut = tringleY - 0.03;
    nappe(
      rideaux,
      largeur,
      haut,
      Math.max(40, plis * 14),
      26,
      (u, v) => {
        const y = haut - v * (haut - 0.005);
        const pli = Math.sin(u * plis * Math.PI * 2 + graineRideau);
        const ondule = Math.sin(v * 5 + u * 9 + graineRideau) * 0.006;
        const bas = v > 0.94 ? (v - 0.94) * 0.4 : 0;
        const amp = ampleur * (0.85 + v * 0.35);
        return [x0 + u * largeur + Math.sin(v * 3 + graineRideau) * 0.004, y, 0.125 + pli * amp + ondule + bas];
      },
      velours,
    );
    // Œillets métalliques
    for (let k = 0; k <= plis * 2; k++) {
      const x = x0 + (k / (plis * 2)) * largeur;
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
  const laqueSatin = mat("#f5f4f1", { roughness: 0.3 });
  pave(porte, [PORTE.x0, PORTE.x1], [0.008, PORTE.h], [p - 0.032, p - 0.002], laqueSatin);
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
  const inox = mat("#c9ccd0", { metalness: 0.9, roughness: 0.22 });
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
    cylindre(interrupteur, 0.042, 0.044, 0.012, laque, [ix, 1.05, p - 0.006], 40, [Math.PI / 2, 0, 0]);
    cylindre(interrupteur, 0.03, 0.032, 0.008, mat("#f9f9f7", { roughness: 0.25 }), [ix, 1.05, p - 0.014], 40, [Math.PI / 2, 0, 0]);
    pave(interrupteur, [ix - 0.012, ix + 0.012], [1.032, 1.068], [p - 0.0185, p - 0.017], mat("#ecebe7", { roughness: 0.3 }), false);
  }
  murPorte.avec.push(interrupteur);

  // ——— Prises (entre la table de chevet et le lit) ———
  const prises = objet(scene, "prises");
  const plastique = mat("#f7f7f5", { roughness: 0.28 });
  const px0 = 1.43;
  extrusion(prises, rectArrondi(0.158, 0.082, 0.01), 0.009, plastique, [px0, 0.26, p - 0.009], undefined, 0.001);
  for (const dx of [0.04, 0.118]) {
    cylindre(prises, 0.026, 0.026, 0.006, mat("#ededea", { roughness: 0.35 }), [px0 + dx, 0.301, p - 0.006], 32, [Math.PI / 2, 0, 0]);
    cylindre(prises, 0.022, 0.022, 0.004, mat("#e2e2de", { roughness: 0.4 }), [px0 + dx, 0.301, p - 0.004], 32, [Math.PI / 2, 0, 0]);
    for (const ex of [-0.0095, 0.0095]) cylindre(prises, 0.0028, 0.0028, 0.004, mat("#202022"), [px0 + dx + ex, 0.301, p - 0.0035], 10, [Math.PI / 2, 0, 0]);
    cylindre(prises, 0.0024, 0.0024, 0.012, inox, [px0 + dx, 0.312, p - 0.0055], 10, [Math.PI / 2, 0, 0]);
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
      // Nervures horizontales de l'armature, vues à travers le papier
      for (let k = 1; k < 14; k++) {
        const y = (k / 14) * H;
        g.fillStyle = "rgba(150,140,120,0.32)";
        g.fillRect(0, y - 1, L, 2.5);
      }
      for (let k = 0; k < 900; k++) {
        g.fillStyle = `rgba(190,180,160,${alea() * 0.18})`;
        g.fillRect(alea() * L, alea() * H, 3, 1);
      }
    });
    const boule = new THREE.Mesh(
      new THREE.SphereGeometry(r, 48, 28),
      new THREE.MeshStandardMaterial({ map: papier, roughness: 0.95, emissive: "#fff4e0", emissiveIntensity: 0.05, side: THREE.DoubleSide }),
    );
    boule.position.set(sx, sy, sz);
    boule.scale.set(1, 0.9, 1);
    boule.castShadow = true;
    suspension.add(boule);
    // Ouverture du haut, douille, cordon et cache-piton
    cylindre(suspension, 0.05, 0.05, 0.012, mat("#e9e6df", { roughness: 0.6 }), [sx, sy + r * 0.9 - 0.004, sz], 24);
    cylindre(suspension, 0.004, 0.004, h - (sy + r * 0.9), mat("#f3f2ee", { roughness: 0.5 }), [sx, (h + sy + r * 0.9) / 2, sz], 8);
    cylindre(suspension, 0.035, 0.04, 0.025, laque, [sx, h - 0.0125, sz], 24);
  }

  return { sol, plafond, murs, dehorsLoin, dehorsPres, suspension };
}
