// Le côté du lit : armoire à miroir (tiroirs, penderie), lit, oreillers, meuble en osier
// et ce qui traîne par terre (gourde, vêtements, tote bag, feuille quadrillée).
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import {
  PIECE,
  alea,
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
  rectArrondi,
  texture,
  tissu,
  tube,
  type Trio,
} from "./outils";
import { osier, trame } from "./textures";

export const ARMOIRE = { x0: 2.36, x1: 3.0, z0: 0.02, z1: 1.5, h: 2.36 };
export const LIT = { x0: 2.02, x1: 2.98, z0: 1.56, z1: 3.58 };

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
  // Vêtements suspendus : cintres et tissus qui tombent
  const sombres = ["#17181c", "#22252e", "#1d1e22", "#2b2f3a", "#121316", "#3a3d45", "#1a1b20", "#262830", "#4a4f5a"];
  const cx = (xi + A.x1) / 2;
  for (let i = 0; i < 9; i++) {
    const z = 0.84 + i * 0.072 + entre(-0.008, 0.008);
    const long = entre(0.62, 0.92);
    const larg = entre(0.36, 0.42);
    const c = sombres[i];
    // Cintre
    tube(penderie, [[cx - larg / 2 + 0.02, 1.88, z], [cx, 1.915, z], [cx + larg / 2 - 0.02, 1.88, z]], 0.004, mat("#202022", { roughness: 0.4 }), 16, false);
    anneau(penderie, 0.012, 0.0022, mat("#a9adb2", { metalness: 0.9, roughness: 0.3 }), [cx, 1.93, z], [0, Math.PI / 2, 0], Math.PI * 1.4);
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
      tissu(c, { roughness: 0.95, side: THREE.DoubleSide }),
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
  // Cintre en fil de fer par terre, au pied du lit
  const cintre = new THREE.Shape();
  cintre.moveTo(-0.2, 0);
  cintre.lineTo(0.2, 0);
  cintre.lineTo(0, 0.13);
  cintre.closePath();
  const fil = mat("#c9ccd0", { metalness: 0.85, roughness: 0.3 });
  const pts = cintre.getPoints(4).map((q) => new THREE.Vector3(q.x, 0, -q.y));
  pts.push(pts[0].clone());
  const ligne = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.02);
  const cintreSol = maille(penderie, new THREE.TubeGeometry(ligne, 60, 0.0022, 5, false), fil, [1.85, 0.003, 1.78]);
  cintreSol.rotation.y = 0.5;
  tube(penderie, [[1.85, 0.003, 1.65], [1.84, 0.005, 1.62], [1.87, 0.006, 1.6], [1.89, 0.004, 1.62]], 0.0022, fil, 16);

  // ——— Lit ———
  const lit = objet(scene, "lit");
  const L = LIT;
  const laque = mat("#f6f5f2", { roughness: 0.38 });
  // Tête de lit : panneau aux coins du haut arrondis, contre le mur de la porte
  extrusion(lit, rectArrondi(L.x1 - L.x0, 0.86, 0.13, 0.13, 0.01), 0.035, laque, [L.x0, 0.0, L.z1 - 0.035], undefined, 0.004);
  // Pied de lit plus bas
  extrusion(lit, rectArrondi(L.x1 - L.x0, 0.5, 0.1, 0.1, 0.01), 0.03, laque, [L.x0, 0.0, L.z0], undefined, 0.004);
  // Longerons
  for (const x of [L.x0 + 0.005, L.x1 - 0.03]) arrondi(lit, [x, x + 0.025], [0.14, 0.32], [L.z0 + 0.03, L.z1 - 0.035], 0.006, laque);
  // Sommier à lattes (sous le matelas, on aperçoit le bord)
  pave(lit, [L.x0 + 0.03, L.x1 - 0.03], [0.28, 0.3], [L.z0 + 0.03, L.z1 - 0.035], mat("#d9c3a0", { roughness: 0.7 }), false);
  // Matelas et drap housse blanc
  const drap = tissu("#f4f3ef", { roughness: 0.9, bumpMap: trame(4), bumpScale: 0.15 });
  arrondi(lit, [L.x0 + 0.035, L.x1 - 0.035], [0.3, 0.48], [L.z0 + 0.035, L.z1 - 0.04], 0.05, drap, true, 4);
  // Plis du drap aux coins
  for (const z of [L.z0 + 0.06, L.z1 - 0.08]) pave(lit, [L.x1 - 0.04, L.x1 - 0.036], [0.31, 0.47], [z - 0.002, z + 0.002], mat("#e2e0da"), false);

  // Couette bleu nuit froissée, qui pend côté chambre
  const couette = tissu("#1a2036", { roughness: 0.93, bumpMap: trame(3), bumpScale: 0.25, side: THREE.DoubleSide, sheen: 0.6, sheenColor: new THREE.Color("#4a5a8a") });
  const chute = 0.27;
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
        y = 0.5 - (chute - coude - s);
      } else if (s < chute + coude) {
        const t = (s - (chute - coude)) / (2 * coude);
        const a = (t * Math.PI) / 2;
        x = L.x0 - 0.02 + Math.sin(a) * coude * 1.3;
        y = 0.5 + Math.sin(a) * 0.045;
      } else {
        x = L.x0 - 0.02 + coude * 1.3 + (s - chute - coude);
        y = 0.545;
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
  coussin(0.15, 0.05, 0.27, tissu("#f1ede4", { roughness: 0.95 }), [L.x0 + 0.62, 0.55, L.z1 - 0.2], [0.35, 0.25, 0.12]);
  coussin(0.32, 0.075, 0.21, tissu("#1f2640", { roughness: 0.95, sheen: 0.5, sheenColor: new THREE.Color("#55658f") }), [L.x0 + 0.42, 0.56, L.z1 - 0.27], [0.06, 0.08, 0]);
  pave(oreiller, [L.x0 + 0.735, L.x0 + 0.775], [0.585, 0.615], [L.z1 - 0.07, L.z1 - 0.066], mat("#d3202a"), false);

  // ——— Meuble en osier ———
  const panier = objet(scene, "panier");
  const pin = mat("#e2c79a", { roughness: 0.65 });
  const ox0 = 1.05;
  const ox1 = 1.5;
  const oz0 = p - 0.36;
  const oz1 = p - 0.01;
  const oh = 0.66;
  for (const x of [ox0, ox1 - 0.03]) for (const z of [oz0, oz1 - 0.03]) pave(panier, [x, x + 0.03], [0, oh], [z, z + 0.03], pin);
  pave(panier, [ox0 - 0.01, ox1 + 0.01], [oh, oh + 0.02], [oz0 - 0.01, oz1], pin);
  for (const y of [0.04, 0.34]) {
    pave(panier, [ox0, ox1], [y, y + 0.02], [oz0, oz1], pin);
    pave(panier, [ox0 + 0.03, ox1 - 0.03], [y + 0.28, y + 0.3], [oz0, oz0 + 0.02], pin);
  }
  const vannerie = osier();
  vannerie.repeat.set(2, 1.2);
  const osierM = new THREE.MeshStandardMaterial({ map: vannerie, roughness: 0.95 });
  for (let i = 0; i < 2; i++) {
    const y = 0.065 + i * 0.3;
    arrondi(panier, [ox0 + 0.035, ox1 - 0.035], [y, y + 0.25], [oz0 - 0.012, oz1 - 0.04], 0.015, osierM);
    // Poignée découpée
    pave(panier, [(ox0 + ox1) / 2 - 0.045, (ox0 + ox1) / 2 + 0.045], [y + 0.19, y + 0.22], [oz0 - 0.0135, oz0 - 0.012], mat("#3a2a1a"), false);
  }
  // Livres posés dessus
  const livreBleu = mat("#2f5688", { roughness: 0.6 });
  const pages = mat("#efe7d4", { roughness: 0.85 });
  const l1 = pave(panier, [-0.11, 0.11], [0, 0.03], [-0.15, 0.15], [livreBleu, livreBleu, livreBleu, livreBleu, pages, livreBleu]);
  l1.position.set(1.24, oh + 0.02, p - 0.18);
  l1.rotation.y = 0.12;
  const l2 = pave(panier, [-0.09, 0.09], [0, 0.022], [-0.13, 0.13], [pages, pages, mat("#ece6da", { roughness: 0.7 }), pages, mat("#c9302c"), pages]);
  l2.position.set(1.25, oh + 0.05, p - 0.19);
  l2.rotation.y = -0.1;

  // Feuille quadrillée au bord orange, par terre
  const feuille = objet(scene, "feuille");
  const quadrille = texture(256, 360, (g, l, h) => {
    g.fillStyle = "#fbfaf6";
    g.fillRect(0, 0, l, h);
    g.strokeStyle = "rgba(120,150,200,0.45)";
    g.lineWidth = 1;
    for (let x = 0; x < l; x += 9) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (let y = 0; y < h; y += 9) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(l, y);
      g.stroke();
    }
    g.strokeStyle = "#f0892e";
    g.lineWidth = 10;
    g.strokeRect(5, 5, l - 10, h - 10);
    g.strokeStyle = "#2a3a6a";
    g.lineWidth = 1.5;
    for (let k = 0; k < 9; k++) {
      g.beginPath();
      g.moveTo(30, 60 + k * 27);
      for (let x = 30; x < l - 40 - (k % 3) * 30; x += 8) g.lineTo(x, 60 + k * 27 + Math.sin(x * 0.7 + k) * 2);
      g.stroke();
    }
  });
  const f = maille(feuille, new THREE.PlaneGeometry(0.21, 0.297, 6, 6), new THREE.MeshStandardMaterial({ map: quadrille, roughness: 0.85, side: THREE.DoubleSide }), [1.0, 0.004, p - 0.62], [-Math.PI / 2, 0, 0.35], false);
  {
    const pp = f.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.max(0, pp.getY(i) - 0.1) * 0.08);
    f.geometry.computeVertexNormals();
  }
  f.receiveShadow = true;

  // ——— Gourde isotherme rouge (paille, anse) ———
  const gourde = objet(scene, "gourde");
  const gx = 1.68;
  const gz = p - 0.22;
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
  cylindre(gourde, 0.006, 0.007, 0.03, mat("#1b1b1d", { roughness: 0.4 }), [gx + 0.012, 0.27, gz + 0.005], 12, [0.2, 0, -0.15]);
  maille(gourde, new THREE.CylinderGeometry(0.0371, 0.0371, 0.05, 40, 1, true), mat("#1d1d20", { roughness: 0.7 }), [gx, 0.09, gz], undefined, false);
  // Mouchoir froissé à côté
  {
    const geo = new THREE.IcosahedronGeometry(0.03, 2);
    const pp = geo.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < pp.count; i++) {
      v.fromBufferAttribute(pp, i);
      v.multiplyScalar(1 + Math.sin(v.x * 190 + v.y * 70) * Math.cos(v.z * 160 - v.x * 40) * 0.35);
      pp.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    maille(gourde, geo, mat("#fbfbf9", { roughness: 0.85 }), [gx - 0.1, 0.02, gz - 0.12]).scale.set(1.3, 0.75, 1.1);
  }

  // ——— Vêtements par terre (tas noir) et sac en papier blanc ———
  const vetements = objet(scene, "vetements");
  // Tissus jetés en tas : des nappes posées sur quelques bosses, plis et bords au sol.
  const jete = (cx: number, cz: number, lx: number, lz: number, rot: number, m: THREE.Material, graine: number, hauteur: number) => {
    const bosses = Array.from({ length: 5 }, () => [entre(0.2, 0.8), entre(0.2, 0.8), entre(0.4, 1) * hauteur, entre(0.12, 0.25)]);
    const pan = nappe(
      vetements,
      1,
      1,
      28,
      28,
      (u, v) => {
        let y = 0;
        for (const [bu, bv, hb, rb] of bosses) y += hb * Math.exp(-((u - bu) ** 2 + (v - bv) ** 2) / (rb * rb));
        y += Math.sin(u * 17 + graine) * Math.cos(v * 13 - graine) * 0.006;
        const bord = Math.min(u, 1 - u, v, 1 - v);
        y *= Math.min(1, bord * 6);
        const x = (u - 0.5) * lx + Math.sin(v * 6 + graine) * 0.02;
        const z = (v - 0.5) * lz + Math.sin(u * 5 - graine) * 0.02;
        return [x, 0.004 + y, z];
      },
      m,
    );
    pan.position.set(cx, 0, cz);
    pan.rotation.y = rot;
  };
  const noirDouble = tissu("#16171a", { roughness: 0.95, side: THREE.DoubleSide });
  jete(1.8, 2.92, 0.46, 0.38, 0.4, noirDouble, 1, 0.09);
  jete(1.86, 2.78, 0.34, 0.3, -0.5, tissu("#22242b", { roughness: 0.95, side: THREE.DoubleSide }), 2, 0.07);
  jete(1.68, 2.84, 0.4, 0.14, 1.1, noirDouble, 3, 0.03);
  // Sac en papier blanc, ouvert, posé debout
  const papier = mat("#f3f1ec", { roughness: 0.85, side: THREE.DoubleSide });
  const sacP = new THREE.Group();
  sacP.position.set(1.72, 0, 3.22);
  sacP.rotation.y = 0.3;
  maille(sacP, new THREE.BoxGeometry(0.22, 0.003, 0.11), papier, [0, 0.0015, 0]);
  for (const [w, x, z, r] of [
    [0.22, 0, 0.055, 0],
    [0.22, 0, -0.055, 0],
    [0.11, 0.11, 0, Math.PI / 2],
    [0.11, -0.11, 0, Math.PI / 2],
  ] as const) {
    const pan = nappe(sacP, w, 0.26, 4, 6, (u, v) => [(u - 0.5) * w, 0.26 * (1 - v), Math.sin(u * Math.PI) * 0.006 * (1 - v)], papier);
    pan.position.set(x, 0, z);
    pan.rotation.y = r;
  }
  for (const s of [-1, 1]) tube(sacP, [[-0.05, 0.25, s * 0.055], [0, 0.31, s * 0.056], [0.05, 0.25, s * 0.055]], 0.003, mat("#ecebe6"), 12);
  vetements.add(sacP);

  // ——— Tote bag blanc au dessin rouge, par terre ———
  const toteBag = objet(scene, "tote-bag");
  const imprime = texture(360, 400, (g, l, h) => {
    g.fillStyle = "#f4f2ee";
    g.fillRect(0, 0, l, h);
    for (let k = 0; k < 900; k++) {
      g.fillStyle = `rgba(200,195,185,${alea() * 0.25})`;
      g.fillRect(alea() * l, alea() * h, 2, 2);
    }
    g.strokeStyle = "#d63a4a";
    g.lineWidth = 8;
    g.lineCap = "round";
    g.beginPath();
    for (let x = 40; x < l - 40; x += 6) g.lineTo(x, 170 + Math.sin(x / 11) * 26);
    g.stroke();
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(130, 280, 44, 24, 0.2, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(220, 250);
    g.quadraticCurveTo(260, 300, 230, 330);
    g.stroke();
    g.beginPath();
    g.arc(250, 90, 18, 0, Math.PI * 2);
    g.stroke();
  });
  const toteMat = new THREE.MeshStandardMaterial({ map: imprime, roughness: 0.9, side: THREE.DoubleSide });
  const tote = nappe(
    toteBag,
    0.36,
    0.4,
    14,
    14,
    (u, v) => {
      const x = (u - 0.5) * 0.36;
      const z = (v - 0.5) * 0.4;
      return [x, 0.006 + Math.max(0, Math.sin(u * 3.1) * Math.sin(v * 3.1)) * 0.025 + Math.sin(u * 9 + v * 5) * 0.004, z];
    },
    toteMat,
  );
  tote.position.set(1.8, 0, 2.12);
  tote.rotation.y = -0.35;
  for (const s of [-1, 1]) {
    const anse = tube(toteBag, [[-0.08, 0.008, s * 0.2], [-0.02, 0.01, s * 0.32], [0.08, 0.008, s * 0.2]], 0.008, toteMat, 16);
    anse.position.set(1.8, 0, 2.12);
    anse.rotation.y = -0.35;
  }

}
