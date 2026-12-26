// Le côté du lit : armoire à miroir (tiroirs, penderie), lit à tiroirs, oreillers, table de
// chevet en bois et gourde. Ce qui ne reste pas (vêtements par terre, sacs) n'est pas
// modélisé : un palais mental a besoin de lieux qui ne bougent pas.
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import {
  PIECE,
  anneau,
  arrondi,
  cylindre,
  ecrire,
  entre,
  extrusion,
  mat,
  maille,
  nappe,
  objet,
  pave,
  texture,
  tissu,
  tube,
  type Trio,
} from "./outils";
import { boisMiel, osier, trame } from "./textures";

export const ARMOIRE = { x0: 1.99, x1: 2.65, z0: 0.02, z1: 1.5, h: 2.36 };
export const LIT = { x0: 1.69, x1: 2.65, z0: 1.55, z1: 3.59 };
/** Table de chevet en bois, collée au chambranle de la porte. */
export const CHEVET = { x0: 0.95, x1: 1.33, prof: 0.3, h: 0.5 };

export function construireLit(scene: THREE.Scene, telephone: boolean) {
  const { p } = PIECE;
  const blancMeuble = mat("#f7f6f3", { roughness: 0.42 });
  const alu = mat("#b9bcc0", { metalness: 0.9, roughness: 0.28 });
  const A = ARMOIRE;

  // ——— Armoire : caisson, porte miroir coulissante ———
  const armoire = objet(scene, "armoire");
  const xi = A.x0 + 0.07; // façade du caisson (derrière les rails)
  pave(armoire, [xi, A.x1], [0, A.h], [A.z0, A.z0 + 0.02], blancMeuble);
  pave(armoire, [xi, A.x1], [0, A.h], [A.z1 - 0.02, A.z1], blancMeuble);
  pave(armoire, [xi, A.x1], [A.h - 0.02, A.h], [A.z0, A.z1], blancMeuble);
  pave(armoire, [A.x1 - 0.012, A.x1], [0, A.h], [A.z0, A.z1], mat("#efeee9", { roughness: 0.6 }));
  pave(armoire, [xi, A.x1], [0, 0.06], [A.z0 + 0.02, A.z1 - 0.02], blancMeuble);
  pave(armoire, [xi, A.x1 - 0.012], [0.06, A.h - 0.02], [0.75, 0.77], blancMeuble);
  // Rails du haut et du bas, en alu
  pave(armoire, [A.x0, xi], [A.h - 0.045, A.h], [A.z0, A.z1], alu);
  pave(armoire, [A.x0, xi], [0, 0.018], [A.z0, A.z1], alu);
  for (const x of [A.x0 + 0.02, A.x0 + 0.045]) pave(armoire, [x, x + 0.004], [0.018, 0.024], [A.z0, A.z1], alu, false);
  // Porte miroir (rail de devant) : cadre alu et trois traverses
  const zm0 = A.z0 + 0.01;
  const zm1 = 0.79;
  const xm = A.x0 + 0.012;
  const miroir = new Reflector(new THREE.PlaneGeometry(zm1 - zm0 - 0.04, A.h - 0.1), {
    clipBias: 0.003,
    textureWidth: telephone ? 512 : 1024,
    textureHeight: telephone ? 1536 : 2560,
    color: 0xa9aeb3,
  });
  miroir.position.set(xm - 0.005, A.h / 2 + 0.005, (zm0 + zm1) / 2);
  miroir.rotation.y = -Math.PI / 2;
  armoire.add(miroir);
  const cadre = (x: number, a: number, b: number, y0: number, y1: number) => {
    pave(armoire, [x - 0.012, x + 0.006], [y0, y1], [a, a + 0.022], alu);
    pave(armoire, [x - 0.012, x + 0.006], [y0, y1], [b - 0.022, b], alu);
    pave(armoire, [x - 0.012, x + 0.006], [y0, y0 + 0.03], [a, b], alu);
    pave(armoire, [x - 0.012, x + 0.006], [y1 - 0.03, y1], [a, b], alu);
  };
  cadre(xm, zm0, zm1, 0.025, A.h - 0.05);
  for (const y of [0.6, 1.2, 1.8]) {
    pave(armoire, [xm - 0.011, xm + 0.003], [y - 0.009, y + 0.009], [zm0 + 0.02, zm1 - 0.02], alu);
    pave(armoire, [xm - 0.0115, xm - 0.011], [y - 0.002, y + 0.002], [zm0 + 0.02, zm1 - 0.02], mat("#8d9196", { metalness: 0.9, roughness: 0.4 }), false);
  }
  // Roulettes et guide en bas
  for (const z of [zm0 + 0.06, zm1 - 0.06]) cylindre(armoire, 0.012, 0.012, 0.01, mat("#d9d9d6", { roughness: 0.4 }), [xm, 0.03, z], 14, [0, 0, Math.PI / 2]);
  // Seconde porte, rangée derrière le miroir (on voit sa tranche)
  pave(armoire, [A.x0 + 0.04, A.x0 + 0.058], [0.025, A.h - 0.05], [zm0 + 0.03, 0.81], mat("#f3f2ee", { roughness: 0.4 }));
  pave(armoire, [A.x0 + 0.036, A.x0 + 0.06], [0.025, A.h - 0.05], [0.79, 0.812], alu);

  // ——— Intérieur ouvert : flancs percés, tiroirs vitrés, étagère, penderie ———
  const percage = texture(256, 1024, (g, L, H) => {
    g.fillStyle = "#f5f4f0";
    g.fillRect(0, 0, L, H);
    for (const x of [L * 0.12, L * 0.88])
      for (let y = 20; y < H - 20; y += 13) {
        g.fillStyle = "#a9a7a1";
        g.beginPath();
        g.arc(x, y, 2.6, 0, Math.PI * 2);
        g.fill();
      }
  });
  const flancPerce = new THREE.MeshStandardMaterial({ map: percage, roughness: 0.6 });
  maille(armoire, new THREE.PlaneGeometry(A.x1 - xi - 0.02, A.h - 0.08), flancPerce, [(xi + A.x1) / 2, A.h / 2, 0.7705], undefined, false).receiveShadow = true;
  const flanc2 = maille(armoire, new THREE.PlaneGeometry(A.x1 - xi - 0.02, A.h - 0.08), flancPerce, [(xi + A.x1) / 2, A.h / 2, A.z1 - 0.0205], [0, Math.PI, 0], false);
  flanc2.receiveShadow = true;
  // Fond un peu plus sombre (ombre portée de la profondeur)
  maille(armoire, new THREE.PlaneGeometry(A.z1 - 0.79, A.h - 0.08), mat("#e7e5df", { roughness: 0.8 }), [A.x1 - 0.013, A.h / 2, (0.77 + A.z1 - 0.02) / 2], [0, -Math.PI / 2, 0], false).receiveShadow = true;

  const tiroirs = objet(scene, "tiroirs");
  const facade = mat("#fbfaf7", { roughness: 0.35 });
  const verre = new THREE.MeshStandardMaterial({ color: "#c9d3da", transparent: true, opacity: 0.35, roughness: 0.08, metalness: 0.1, depthWrite: false });
  const linge = ["#1c1d21", "#d9d4ca", "#7a2c2c", "#3d4a6a", "#2a2b30", "#e9e4da", "#5a6b5a", "#14151a"];
  for (let i = 0; i < 4; i++) {
    const y = 0.08 + i * 0.165;
    const avance = i === 1 ? 0.16 : 0;
    const t = new THREE.Group();
    t.position.x = -avance;
    const za = 0.79;
    const zb = A.z1 - 0.025;
    // Caisson du tiroir et façade à cadre
    pave(t, [xi + 0.02, A.x1 - 0.05], [y, y + 0.012], [za + 0.01, zb - 0.01], facade);
    pave(t, [xi + 0.02, A.x1 - 0.05], [y, y + 0.12], [za + 0.005, za + 0.015], facade);
    pave(t, [xi + 0.02, A.x1 - 0.05], [y, y + 0.12], [zb - 0.015, zb - 0.005], facade);
    pave(t, [A.x1 - 0.06, A.x1 - 0.05], [y, y + 0.12], [za + 0.01, zb - 0.01], facade);
    pave(t, [xi + 0.005, xi + 0.022], [y, y + 0.03], [za, zb], facade);
    pave(t, [xi + 0.005, xi + 0.022], [y + 0.13, y + 0.155], [za, zb], facade);
    pave(t, [xi + 0.005, xi + 0.022], [y, y + 0.155], [za, za + 0.03], facade);
    pave(t, [xi + 0.005, xi + 0.022], [y, y + 0.155], [zb - 0.03, zb], facade);
    const vitre = pave(t, [xi + 0.01, xi + 0.014], [y + 0.03, y + 0.13], [za + 0.03, zb - 0.03], verre, false);
    vitre.userData.garder = true;
    vitre.renderOrder = 2;
    // Prise de main creusée en haut
    pave(t, [xi + 0.004, xi + 0.006], [y + 0.14, y + 0.15], [(za + zb) / 2 - 0.08, (za + zb) / 2 + 0.08], mat("#cfcdc7"), false);
    // Linge plié à l'intérieur
    for (let k = 0; k < 4; k++) {
      const c = linge[(i * 3 + k) % linge.length];
      arrondi(t, [xi + 0.04, xi + 0.3], [y + 0.012, y + 0.05 + (k % 2) * 0.02], [za + 0.03 + k * 0.165, za + 0.18 + k * 0.165], 0.012, tissu(c, { roughness: 0.95 }));
    }
    tiroirs.add(t);
  }

  const penderie = objet(scene, "penderie");
  // Étagère au-dessus des tiroirs avec la boîte à chaussures et le linge noir
  pave(penderie, [xi, A.x1 - 0.012], [0.76, 0.778], [0.77, A.z1 - 0.02], blancMeuble);
  const boiteTex = texture(400, 140, (g, L, H) => {
    g.fillStyle = "#f6d23c";
    g.fillRect(0, 0, L, H);
    g.fillStyle = "#f2a0b8";
    g.fillRect(0, H * 0.62, L, H * 0.38);
    ecrire(g, "Les Tropéziennes", 20, H * 0.32, L - 40, "italic 600 %px Georgia, serif", 46, "#2a2a2d");
    g.fillStyle = "#2a2a2d";
    g.font = "15px Arial";
    g.fillText("par M Belarbi · 38", 22, H * 0.85);
  });
  const boiteMat = new THREE.MeshStandardMaterial({ map: boiteTex, roughness: 0.7 });
  const jaune = mat("#f6d23c", { roughness: 0.7 });
  const rose = mat("#f2a0b8", { roughness: 0.7 });
  pave(penderie, [xi + 0.03, xi + 0.36], [0.778, 0.9], [0.82, 1.02], [jaune, jaune, rose, jaune, jaune, jaune]);
  maille(penderie, new THREE.PlaneGeometry(0.2, 0.122), boiteMat, [xi + 0.024, 0.839, 0.92], [0, -Math.PI / 2, 0], false);
  for (let k = 0; k < 4; k++) arrondi(penderie, [xi + 0.04, xi + 0.4], [0.778 + k * 0.045, 0.82 + k * 0.045], [1.08 + (k % 2) * 0.02, 1.44 - (k % 2) * 0.02], 0.018, tissu(k === 2 ? "#2a2c33" : "#141518", { roughness: 0.95 }));
  // Tablette du haut et tringle chromée
  pave(penderie, [xi, A.x1 - 0.012], [1.98, 1.998], [0.77, A.z1 - 0.02], blancMeuble);
  cylindre(penderie, 0.012, 0.012, A.z1 - 0.81, mat("#cfd2d6", { metalness: 0.95, roughness: 0.2 }), [(xi + A.x1) / 2, 1.93, (0.79 + A.z1 - 0.02) / 2], 16, [Math.PI / 2, 0, 0]);
  // Linge plié sur la tablette du haut (pulls bleu marine et gris) et un vaporisateur
  for (let k = 0; k < 3; k++) arrondi(penderie, [xi + 0.05, xi + 0.4], [1.998 + k * 0.05, 2.04 + k * 0.05], [0.83 + (k % 2) * 0.015, 1.12], 0.016, tissu(k === 1 ? "#2a3552" : "#1c2540", { roughness: 0.95 }));
  for (let k = 0; k < 2; k++) arrondi(penderie, [xi + 0.06, xi + 0.4], [1.998 + k * 0.055, 2.045 + k * 0.055], [1.17, 1.45 - k * 0.02], 0.018, tissu(k ? "#9a9da3" : "#7f8288", { roughness: 0.95 }));
  cylindre(penderie, 0.026, 0.028, 0.17, mat("#f2f2ef", { roughness: 0.3 }), [xi + 0.06, 2.083, 1.14], 20);
  arrondi(penderie, [xi + 0.035, xi + 0.085], [2.168, 2.205], [1.13, 1.15], 0.006, mat("#3a8ad0", { roughness: 0.4 }));
  // Vêtements suspendus sur des cintres blancs : trois cintres vides, des pulls noirs,
  // un pull crème au bout.
  const couleurs = [null, null, null, "#17181c", "#1d1e22", "#121316", "#22252e", "#1a1b20", "#e8e1d3"];
  const cx = (xi + A.x1) / 2;
  const blancCintre = mat("#f4f4f2", { roughness: 0.4 });
  for (let i = 0; i < couleurs.length; i++) {
    const z = (i < 3 ? 0.82 + i * 0.03 : 0.84 + i * 0.07) + entre(-0.006, 0.006);
    const long = entre(0.6, 0.72);
    const larg = entre(0.4, 0.44);
    // Cintre
    tube(penderie, [[cx - 0.2, 1.875, z], [cx, 1.912, z], [cx + 0.2, 1.875, z]], 0.006, blancCintre, 16, false);
    anneau(penderie, 0.012, 0.0022, mat("#a9adb2", { metalness: 0.9, roughness: 0.3 }), [cx, 1.93, z], [0, Math.PI / 2, 0], Math.PI * 1.4);
    const c = couleurs[i];
    if (!c) continue;
    // Vêtement : nappe qui pend avec des plis
    const graine = i * 1.7;
    nappe(
      penderie,
      larg,
      long,
      10,
      12,
      (u, v) => {
        const evase = 1 + v * 0.1;
        const x = cx + (u - 0.5) * larg * evase;
        const y = 1.885 - v * long - Math.abs(u - 0.5) * 0.04 * (1 - v);
        const pli = Math.sin(u * 7 + graine) * 0.012 * v + Math.sin(u * 13 + graine * 2) * 0.006;
        return [x, y, z + pli + (v > 0.2 ? Math.sin(v * 4 + graine) * 0.01 : 0)];
      },
      tissu(c, { roughness: 0.97, side: THREE.DoubleSide, bumpMap: trame(5), bumpScale: 0.35 }),
    );
    // Épaisseur : un second pan derrière
    nappe(
      penderie,
      larg,
      long,
      6,
      6,
      (u, v) => [cx + (u - 0.5) * larg * (1 + v * 0.08), 1.885 - v * long * 0.97, z + 0.02 + Math.sin(u * 5 + graine) * 0.008],
      tissu(c, { roughness: 0.95, side: THREE.DoubleSide }),
    );
  }
  // ——— Lit : cadre blanc, tête et pied arrondis côté chambre, deux tiroirs dessous ———
  const lit = objet(scene, "lit");
  const L = LIT;
  const laque = mat("#f6f5f2", { roughness: 0.38 });
  /** Panneau dont seul le coin du haut côté chambre (x local = 0) est arrondi. */
  const panneau = (larg: number, haut: number, r: number) => {
    const f = new THREE.Shape();
    f.moveTo(0, 0);
    f.lineTo(larg, 0);
    f.lineTo(larg, haut);
    f.lineTo(r, haut);
    f.quadraticCurveTo(0, haut, 0, haut - r);
    f.closePath();
    return f;
  };
  // Tête de lit haute contre le mur de la porte, pied de lit à hauteur du matelas
  extrusion(lit, panneau(L.x1 - L.x0, 0.82, 0.15), 0.035, laque, [L.x0, 0.0, L.z1 - 0.035], undefined, 0.004);
  extrusion(lit, panneau(L.x1 - L.x0, 0.56, 0.1), 0.03, laque, [L.x0, 0.0, L.z0], undefined, 0.004);
  // Deux têtes de vis sur le pied de lit
  for (const y of [0.31, 0.43]) cylindre(lit, 0.007, 0.007, 0.004, mat("#d9d8d3", { roughness: 0.4 }), [L.x0 + 0.035, y, L.z0 - 0.002], 16, [Math.PI / 2, 0, 0]);
  // Longerons
  arrondi(lit, [L.x0, L.x0 + 0.025], [0.25, 0.43], [L.z0 + 0.03, L.z1 - 0.035], 0.006, laque);
  arrondi(lit, [L.x1 - 0.03, L.x1 - 0.005], [0.25, 0.43], [L.z0 + 0.03, L.z1 - 0.035], 0.006, laque);
  // Tiroirs sous le lit, côté chambre (sur roulettes, un jour entre eux)
  pave(lit, [L.x0 + 0.03, L.x1 - 0.04], [0.012, 0.25], [L.z0 + 0.04, L.z1 - 0.05], mat("#3a3936", { roughness: 0.9 }), false);
  for (const [za, zb] of [
    [L.z0 + 0.045, L.z0 + 1.0],
    [L.z0 + 1.012, L.z1 - 0.05],
  ])
    arrondi(lit, [L.x0 + 0.006, L.x0 + 0.028], [0.022, 0.242], [za, zb], 0.014, laque);
  // Sommier (on aperçoit son bord) et matelas au drap housse blanc
  pave(lit, [L.x0 + 0.03, L.x1 - 0.03], [0.34, 0.36], [L.z0 + 0.03, L.z1 - 0.035], mat("#d9c3a0", { roughness: 0.7 }), false);
  const drap = tissu("#f4f3ef", { roughness: 0.9, bumpMap: trame(4), bumpScale: 0.15 });
  arrondi(lit, [L.x0 + 0.03, L.x1 - 0.035], [0.36, 0.56], [L.z0 + 0.035, L.z1 - 0.04], 0.05, drap, true, 4);
  // Plis du drap aux coins
  for (const z of [L.z0 + 0.06, L.z1 - 0.08]) pave(lit, [L.x1 - 0.04, L.x1 - 0.036], [0.37, 0.55], [z - 0.002, z + 0.002], mat("#e2e0da"), false);

  // Couette bleu nuit froissée, qui pend côté chambre
  const couette = tissu("#1a2036", { roughness: 0.93, bumpMap: trame(3), bumpScale: 0.25, side: THREE.DoubleSide, sheen: 0.6, sheenColor: new THREE.Color("#4a5a8a") });
  const chute = 0.33;
  const dessus = L.x1 - 0.06 - L.x0;
  const total = chute + dessus;
  const bosses = Array.from({ length: 9 }, () => [entre(0.1, 0.95), entre(0.05, 0.95), entre(0.03, 0.07), entre(0.08, 0.2)]);
  nappe(
    lit,
    1,
    1,
    70,
    90,
    (u, v) => {
      const s = u * total;
      const z = L.z0 + 0.05 + v * (L.z1 - 0.36 - L.z0) + Math.sin(u * 9 + v * 3) * 0.008;
      let x: number;
      let y: number;
      const coude = 0.06;
      if (s < chute - coude) {
        // Pan qui tombe le long du lit, un peu vers la chambre en bas
        const t = (chute - coude - s) / (chute - coude);
        x = L.x0 - 0.02 - t * t * 0.05 + Math.sin(v * 22 + t * 3) * 0.012 * t;
        y = 0.58 - (chute - coude - s);
      } else if (s < chute + coude) {
        const t = (s - (chute - coude)) / (2 * coude);
        const a = (t * Math.PI) / 2;
        x = L.x0 - 0.02 + Math.sin(a) * coude * 1.3;
        y = 0.58 + Math.sin(a) * 0.045;
      } else {
        x = L.x0 - 0.02 + coude * 1.3 + (s - chute - coude);
        y = 0.625;
        // Froissé : vagues et bosses
        y += Math.sin(x * 11 + v * 7) * 0.012 + Math.sin(v * 23 + x * 5) * 0.008;
        for (const [bu, bv, hb, rb] of bosses) {
          const d2 = ((x - (L.x0 + bu * dessus)) ** 2 + ((v - bv) * 1.9) ** 2) / (rb * rb);
          y += hb * Math.exp(-d2);
        }
        if (x > L.x1 - 0.12) y -= ((x - (L.x1 - 0.12)) / 0.07) * 0.03;
      }
      // Bord vers la tête de lit replié
      if (v > 0.93) y += (v - 0.93) * 0.6;
      return [x, y, z];
    },
    couette,
  );

  const oreiller = objet(scene, "oreiller");
  const coussin = (larg: number, ep: number, prof: number, m: THREE.Material, pos: Trio, rot: Trio) => {
    const geo = new THREE.SphereGeometry(1, 32, 16);
    const pp = geo.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < pp.count; i++) {
      v.fromBufferAttribute(pp, i);
      // Forme de coussin : coins pincés, faces bombées
      const k = Math.pow(Math.abs(v.x), 6) + Math.pow(Math.abs(v.z), 6);
      const ecrase = 1 - Math.min(1, k) * 0.75;
      pp.setXYZ(i, Math.sign(v.x) * Math.pow(Math.abs(v.x), 0.45) * larg, v.y * ep * ecrase + Math.sin(v.x * 9 + v.z * 7) * 0.006, Math.sign(v.z) * Math.pow(Math.abs(v.z), 0.45) * prof);
    }
    geo.computeVertexNormals();
    return maille(oreiller, geo, m, pos, rot);
  };
  coussin(0.15, 0.05, 0.27, tissu("#f1ede4", { roughness: 0.95 }), [L.x0 + 0.62, 0.63, L.z1 - 0.2], [0.35, 0.25, 0.12]);
  coussin(0.32, 0.075, 0.21, tissu("#1f2640", { roughness: 0.95, sheen: 0.5, sheenColor: new THREE.Color("#55658f") }), [L.x0 + 0.42, 0.64, L.z1 - 0.27], [0.06, 0.08, 0]);
  pave(oreiller, [L.x0 + 0.735, L.x0 + 0.775], [0.665, 0.695], [L.z1 - 0.07, L.z1 - 0.066], mat("#d3202a"), false);

  // ——— Table de chevet : caisson en bois aux coins arrondis, ouvert devant, deux tiroirs
  // tressés en bas ; une pile de livres dessus, la tablette et le magazine dedans ———
  const chevet = objet(scene, "chevet");
  const C = CHEVET;
  const bois = boisMiel();
  bois.repeat.set(1.4, 1.4);
  const manguier = new THREE.MeshStandardMaterial({ map: bois, color: "#d39d66", roughness: 0.55 });
  const fondBois = mat("#6e4a2c", { roughness: 0.7 });
  const zc0 = p - C.prof - 0.008;
  const zc1 = p - 0.008;
  const largC = C.x1 - C.x0;
  {
    const ep = 0.024;
    const contour = (x: number, y: number, w: number, hh: number, rh: number, rb: number) => {
      const f = new THREE.Path();
      f.moveTo(x + rb, y);
      f.lineTo(x + w - rb, y);
      f.quadraticCurveTo(x + w, y, x + w, y + rb);
      f.lineTo(x + w, y + hh - rh);
      f.quadraticCurveTo(x + w, y + hh, x + w - rh, y + hh);
      f.lineTo(x + rh, y + hh);
      f.quadraticCurveTo(x, y + hh, x, y + hh - rh);
      f.lineTo(x, y + rb);
      f.quadraticCurveTo(x, y, x + rb, y);
      return f;
    };
    const forme = new THREE.Shape(contour(0, 0, largC, C.h, 0.065, 0.02).getPoints(12));
    forme.holes.push(contour(ep, ep, largC - 2 * ep, C.h - 2 * ep, 0.045, 0.008));
    extrusion(chevet, forme, C.prof, manguier, [C.x0, 0, zc0], undefined, 0.003);
  }
  // Fond plus sombre, tablette au-dessus des tiroirs, traverse entre eux
  pave(chevet, [C.x0 + 0.02, C.x1 - 0.02], [0.02, C.h - 0.02], [zc1 - 0.012, zc1], fondBois, false);
  pave(chevet, [C.x0 + 0.024, C.x1 - 0.024], [0.2, 0.214], [zc0 + 0.005, zc1 - 0.012], manguier);
  pave(chevet, [C.x0 + 0.024, C.x1 - 0.024], [0.121, 0.131], [zc0 + 0.005, zc0 + 0.02], manguier);
  const vannerie = osier();
  vannerie.repeat.set(1.6, 0.5);
  const osierM = new THREE.MeshStandardMaterial({ map: vannerie, roughness: 0.95, color: "#f0d7aa" });
  arrondi(chevet, [C.x0 + 0.03, C.x1 - 0.03], [0.135, 0.197], [zc0 + 0.002, zc0 + 0.02], 0.006, osierM);
  arrondi(chevet, [C.x0 + 0.03, C.x1 - 0.03], [0.028, 0.118], [zc0 + 0.002, zc0 + 0.02], 0.006, osierM);
  // Prise de main en demi-lune creusée en haut du tiroir du bas
  const encoche = maille(chevet, new THREE.CircleGeometry(0.03, 20, Math.PI, Math.PI), mat("#2b1d12", { roughness: 1 }), [(C.x0 + C.x1) / 2, 0.118, zc0 + 0.0015], [0, Math.PI, 0], false);
  encoche.rotation.z = Math.PI;
  // Dans la niche : magazine Panini, housse d'ordinateur bleu marine, cahiers, tablette,
  // enceinte noire et orange, câble de charge
  const yn = 0.214;
  const plat = (x: [number, number], y0: number, ep: number, z: [number, number], m: THREE.Material | THREE.Material[], rot = 0) => {
    const b = pave(chevet, [-(x[1] - x[0]) / 2, (x[1] - x[0]) / 2], [0, ep], [-(z[1] - z[0]) / 2, (z[1] - z[0]) / 2], m);
    b.position.set((x[0] + x[1]) / 2, y0, (z[0] + z[1]) / 2);
    b.rotation.y = rot;
    return y0 + ep;
  };
  let yp = plat([C.x0 + 0.06, C.x1 - 0.03], yn, 0.004, [zc0 - 0.03, zc1 - 0.06], mat("#3f9a62", { roughness: 0.6 }), 0.06);
  arrondi(chevet, [C.x0 + 0.065, C.x1 - 0.04], [yp, yp + 0.028], [zc0 + 0.03, zc1 - 0.05], 0.012, tissu("#1e2a4a", { roughness: 0.85 }));
  yp += 0.028;
  yp = plat([C.x0 + 0.07, C.x1 - 0.04], yp, 0.01, [zc0 + 0.035, zc1 - 0.05], mat("#f3f1ea", { roughness: 0.85 }), -0.04);
  plat([C.x0 + 0.075, C.x1 - 0.05], yp, 0.007, [zc0 + 0.05, zc1 - 0.07], [mat("#c4c6ca", { metalness: 0.7, roughness: 0.3 }), mat("#c4c6ca", { metalness: 0.7, roughness: 0.3 }), mat("#141518", { roughness: 0.15 }), mat("#c4c6ca"), mat("#c4c6ca", { metalness: 0.7, roughness: 0.3 }), mat("#c4c6ca", { metalness: 0.7, roughness: 0.3 })], 0.05);
  cylindre(chevet, 0.03, 0.03, 0.1, mat("#16171a", { roughness: 0.6 }), [C.x0 + 0.06, yn + 0.05, zc1 - 0.06], 24);
  cylindre(chevet, 0.031, 0.031, 0.012, mat("#e8642a", { roughness: 0.5 }), [C.x0 + 0.06, yn + 0.106, zc1 - 0.06], 24);
  tube(chevet, [[C.x0 + 0.08, yn + 0.01, zc0 + 0.04], [C.x0 + 0.05, yn - 0.02, zc0 - 0.01], [C.x0 + 0.02, 0.15, zc0 - 0.02], [C.x0 - 0.02, 0.01, zc0 - 0.05], [C.x0 - 0.06, 0.008, zc0 + 0.12], [C.x0 - 0.04, 0.008, p - 0.05]], 0.003, mat("#141416", { roughness: 0.6 }));
  // Pile de livres et de feuilles sur le dessus, qui déborde
  const pagesP = mat("#efe9dc", { roughness: 0.85 });
  const livre = (w: number, d: number, ep: number, couv: string, y0: number, dx: number, dz: number, rot: number, tranche = couv) => {
    const cm = mat(couv, { roughness: 0.6 });
    const b = pave(chevet, [-w / 2, w / 2], [0, ep], [-d / 2, d / 2], [pagesP, mat(tranche, { roughness: 0.6 }), cm, cm, pagesP, pagesP]);
    b.position.set((C.x0 + C.x1) / 2 + dx, y0, p - 0.16 + dz);
    b.rotation.y = rot;
    return y0 + ep;
  };
  let yl = C.h;
  yl = livre(0.297, 0.21, 0.005, "#fbfbf8", yl, -0.03, 0.0, 0.12);
  yl = livre(0.3, 0.22, 0.028, "#f1f0ec", yl, 0.04, -0.01, -0.04, "#3a3b40");
  yl = livre(0.24, 0.17, 0.034, "#e4d9bd", yl, 0.05, -0.02, 0.05);
  yl = livre(0.26, 0.19, 0.026, "#24262b", yl, 0.04, 0.0, -0.02, "#e9e6dc");
  yl = livre(0.28, 0.2, 0.03, "#dfe3e6", yl, 0.06, -0.01, 0.03);
  livre(0.29, 0.21, 0.024, "#d8dadc", yl, 0.05, 0.005, -0.06);

  // ——— Gourde isotherme rouge (bouchon noir à anse), entre la table de chevet et le lit ———
  const gourde = objet(scene, "gourde");
  const gx = 1.4;
  const gz = p - 0.11;
  const rougeMat = mat("#b3202b", { metalness: 0.35, roughness: 0.32 });
  const profil = [
    [0, 0],
    [0.034, 0],
    [0.037, 0.006],
    [0.037, 0.19],
    [0.033, 0.205],
    [0.03, 0.215],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  maille(gourde, new THREE.LatheGeometry(profil, 40), rougeMat, [gx, 0, gz]);
  cylindre(gourde, 0.031, 0.031, 0.03, mat("#1b1b1d", { roughness: 0.5 }), [gx, 0.23, gz], 28);
  cylindre(gourde, 0.024, 0.027, 0.012, mat("#1b1b1d", { roughness: 0.5 }), [gx, 0.25, gz], 28);
  anneau(gourde, 0.022, 0.005, mat("#1b1b1d", { roughness: 0.5 }), [gx, 0.258, gz], [0, 0.4, 0], Math.PI);
  maille(gourde, new THREE.CylinderGeometry(0.0371, 0.0371, 0.05, 40, 1, true), mat("#1d1d20", { roughness: 0.7 }), [gx, 0.09, gz], undefined, false);
}
