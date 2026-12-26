// Le côté du lit : armoire à miroir (tiroirs, penderie), lit à tiroirs, oreiller, table de
// chevet en bois et gourde. Ce qui ne reste pas (vêtements par terre, chemise sur le lit, sacs)
// n'est pas modélisé : un palais mental a besoin de lieux qui ne bougent pas.
// Les tissus sont des surfaces calculées (couette drapée sur le lit, pulls qui pendent sur leur
// cintre, linge chiffonné) : ce qui fait « vrai », ce sont les plis, pas les textures.
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import {
  PIECE,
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
  type Trio,
} from "./outils";
import { osier, trame } from "./textures";

export const ARMOIRE = { x0: 1.99, x1: 2.65, z0: 0.02, z1: 1.5, h: 2.36 };
/** Lit de 1,88 m de long (mesuré par l'élève), tête contre le mur de la porte. */
export const LIT = { x0: 1.69, x1: 2.65, z0: PIECE.p - 0.01 - 1.88, z1: PIECE.p - 0.01 };
/** Table de chevet en bois, collée au chambranle de la porte. */
export const CHEVET = { x0: 0.95, x1: 1.33, prof: 0.3, h: 0.5 };

// ——— Petits outils de ce coin de la chambre ———

const borne = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const lisse = (a: number, b: number, x: number) => {
  const t = borne((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Crête de pli : 1 sur la crête (pointue), 0 dans le creux (arrondi). */
const crete = (t: number) => 1 - Math.abs(Math.sin(t));

/** Surface fermée autour (u périodique), ouverte aux deux bouts : corps d'un pull, manche, taie. */
function tubeParam(parent: THREE.Object3D, nu: number, nv: number, f: (u: number, v: number) => Trio, m: THREE.Material, uvU = 1, uvV = 1) {
  const n = (nu + 1) * (nv + 1);
  const pos = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const k = j * (nu + 1) + i;
      pos.set(f((i % nu) / nu, j / nv), k * 3);
      uv.set([(i / nu) * uvU, (1 - j / nv) * uvV], k * 2);
    }
  const index: number[] = [];
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      index.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  // Couture : les deux colonnes confondues prennent la même normale (pas de trait d'ombre).
  const nn = geo.attributes.normal as THREE.BufferAttribute;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) {
    const i0 = j * (nu + 1);
    a.fromBufferAttribute(nn, i0).add(b.fromBufferAttribute(nn, i0 + nu)).normalize();
    nn.setXYZ(i0, a.x, a.y, a.z);
    nn.setXYZ(i0 + nu, a.x, a.y, a.z);
  }
  return maille(parent, geo, m, [0, 0, 0]);
}

type Bord = "u0" | "u1" | "v0" | "v1";
/**
 * Tissu épais (couette, plaid) : une grille déformée f(u, v) et, le long des bords choisis, un
 * ourlet arrondi de l'épaisseur `ep` qui suit la normale (la couette n'est pas une feuille).
 */
function nappeEpaisse(parent: THREE.Object3D, nu: number, nv: number, f: (u: number, v: number) => Trio, m: THREE.Material, ep: number, bords: Bord[], uvU = 1, uvV = 1) {
  const pos: number[] = [];
  const uv: number[] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      pos.push(...f(i / nu, j / nv));
      uv.push((i / nu) * uvU, (1 - j / nv) * uvV);
    }
  const index: number[] = [];
  const id = (i: number, j: number) => j * (nu + 1) + i;
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) index.push(id(i, j), id(i, j + 1), id(i + 1, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1));
  const tmp = new THREE.BufferGeometry();
  tmp.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  tmp.setIndex(index.slice());
  tmp.computeVertexNormals();
  const normales = tmp.attributes.normal as THREE.BufferAttribute;
  const P = new THREE.Vector3();
  const Q = new THREE.Vector3();
  const N = new THREE.Vector3();
  const O = new THREE.Vector3();
  for (const bord of bords) {
    const liste: [number, number][] = [];
    if (bord === "u0" || bord === "u1") for (let j = 0; j <= nv; j++) liste.push(bord === "u0" ? [id(0, j), id(1, j)] : [id(nu, j), id(nu - 1, j)]);
    else for (let i = 0; i <= nu; i++) liste.push(bord === "v0" ? [id(i, 0), id(i, 1)] : [id(i, nv), id(i, nv - 1)]);
    let precedent = liste.map(([k]) => k);
    for (let r = 1; r <= 3; r++) {
      const phi = (Math.PI * r) / 3;
      const rangee: number[] = [];
      for (const [k, kin] of liste) {
        P.fromArray(pos, k * 3);
        N.fromBufferAttribute(normales, k);
        O.copy(P).sub(Q.fromArray(pos, kin * 3));
        O.addScaledVector(N, -O.dot(N)).normalize();
        P.addScaledVector(O, (ep / 2) * Math.sin(phi)).addScaledVector(N, (-ep / 2) * (1 - Math.cos(phi)));
        rangee.push(pos.length / 3);
        pos.push(P.x, P.y, P.z);
        uv.push(uv[k * 2], uv[k * 2 + 1] + r * 0.004);
      }
      for (let q = 0; q + 1 < rangee.length; q++) index.push(precedent[q], rangee[q], precedent[q + 1], precedent[q + 1], rangee[q], rangee[q + 1]);
      precedent = rangee;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  tmp.dispose();
  return maille(parent, geo, m, [0, 0, 0]);
}

/** Carte de normales calculée d'après un relief h(x, y) qui se répète (x, y de 0 à 1). */
function carteNormales(N: number, relief: (x: number, y: number) => number, force: number) {
  const h = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = relief(i / N, j / N);
  const t = texture(
    N,
    N,
    (g) => {
      const img = g.createImageData(N, N);
      const H = (i: number, j: number) => h[((j + N) % N) * N + ((i + N) % N)];
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const dx = (H(i + 1, j) - H(i - 1, j)) * force;
          const dy = (H(i, j + 1) - H(i, j - 1)) * force;
          const n = Math.hypot(dx, dy, 1);
          const k = (j * N + i) * 4;
          img.data[k] = (-dx / n) * 127 + 128;
          img.data[k + 1] = (dy / n) * 127 + 128;
          img.data[k + 2] = (1 / n) * 127 + 128;
          img.data[k + 3] = 255;
        }
      g.putImageData(img, 0, 0);
    },
    false,
  );
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/**
 * Manguier huilé : brun miel clair, fil droit serré, quelques veines plus sombres et des zones
 * plus claires (les teintes viennent de la photo de la table de chevet).
 */
function manguier() {
  const t = texture(1024, 256, (g, L, H) => {
    g.fillStyle = "#c79f70";
    g.fillRect(0, 0, L, H);
    let y = 0;
    const tons = ["#cba374", "#bb8f5f", "#d4ae80", "#b48759", "#c4996a", "#d9b78b"];
    while (y < H) {
      const b = entre(5, 24);
      g.globalAlpha = entre(0.45, 0.85);
      g.fillStyle = tons[Math.floor(entre(0, tons.length)) % tons.length];
      g.fillRect(0, y, L, b);
      y += b;
    }
    g.globalAlpha = 1;
    // Fil du bois : traits fins, légèrement ondulés
    for (let k = 0; k < 170; k++) {
      const fy = entre(0, H);
      g.strokeStyle = entre(0, 1) > 0.3 ? `rgba(92,60,32,${entre(0.06, 0.26)})` : `rgba(255,236,200,${entre(0.06, 0.16)})`;
      g.lineWidth = entre(0.5, 1.8);
      const per = entre(120, 400);
      const amp = entre(0.4, 2.5);
      const ph = entre(0, 6);
      g.beginPath();
      g.moveTo(0, fy);
      for (let x = 0; x <= L; x += 16) g.lineTo(x, fy + Math.sin(x / per + ph) * amp);
      g.stroke();
    }
    // Veines brunes allongées du manguier
    for (let k = 0; k < 9; k++) {
      const x0 = entre(0, L);
      const y0 = entre(0, H);
      g.save();
      g.translate(x0, y0);
      g.scale(1, entre(0.04, 0.12));
      const d = g.createRadialGradient(0, 0, 0, 0, 0, entre(80, 220));
      d.addColorStop(0, `rgba(96,60,30,${entre(0.25, 0.5)})`);
      d.addColorStop(1, "rgba(96,60,30,0)");
      g.fillStyle = d;
      g.fillRect(-260, -260, 520, 520);
      g.restore();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Grosse maille en côtes (pull noir) : une colonne de mailles en V en relief, une colonne envers en creux. */
function grosseMaille() {
  const colonnes = 12;
  const rangs = 14;
  return carteNormales(
    256,
    (x, y) => {
      const cx = x * colonnes;
      const c = Math.floor(cx);
      const fx = cx - c - 0.5;
      if (c % 2 === 0) {
        const fy = (y * rangs + Math.abs(fx) * 0.9) % 1;
        const jambe = Math.max(0, 1 - Math.abs(Math.abs(fx) - 0.2) / 0.28);
        return 0.6 + 0.4 * jambe * Math.sin(Math.PI * fy);
      }
      const fy = (y * rangs * 2) % 1;
      return 0.34 + 0.1 * Math.sin(Math.PI * fy) * (1 - Math.abs(fx) * 2);
    },
    6,
  );
}

/** Tricot torsadé (pull crème) : côtes, une torsade à deux brins, et du point de riz. */
function torsades() {
  const maille = (fx: number, y: number) => 0.85 + 0.15 * Math.sin(Math.PI * ((y * 24 + Math.abs(fx) * 1.6) % 1));
  return carteNormales(
    256,
    (x, y) => {
      const X = x * 24;
      if (X < 1 || (X >= 3 && X < 4) || (X >= 12 && X < 13) || (X >= 15 && X < 16)) return 0.15; // envers
      if (X < 3 || (X >= 13 && X < 15)) return 0.65 * maille(((X % 1) - 0.5) * 1, y);
      if (X < 12) {
        // Torsade : deux brins qui se croisent deux fois par tuile
        const f = X - 4; // 0 à 8
        const t = y * 2 * Math.PI * 2;
        const c1 = 4 + 1.9 * Math.cos(t);
        const c2 = 4 - 1.9 * Math.cos(t);
        const h1 = Math.sqrt(Math.max(0, 1 - ((f - c1) / 2.1) ** 2));
        const h2 = Math.sqrt(Math.max(0, 1 - ((f - c2) / 2.1) ** 2));
        const dessus1 = Math.sin(t) > 0;
        return 0.25 + 0.75 * Math.max(h1 * (dessus1 ? 1 : 0.55), h2 * (dessus1 ? 0.55 : 1)) * maille((f % 2) - 1, y);
      }
      // Point de riz
      const a = Math.floor(X * 2) + Math.floor(y * 48);
      return 0.3 + (a % 2 ? 0.18 : 0);
    },
    7,
  );
}

/**
 * Vêtement chiffonné posé à plat (t-shirt en tas) : un morceau de tissu au contour irrégulier,
 * bombé au milieu, couché sur les bords, avec des plis pincés qui partent dans tous les sens.
 */
function linge(parent: THREE.Object3D, cx: number, cz: number, sol: number, l: number, pr: number, rot: number, m: THREE.Material, haut: number, lim: { x?: [number, number]; z?: [number, number] } = {}, res = 21) {
  const bosses = Array.from({ length: 5 }, () => [entre(-0.25, 0.25), entre(-0.25, 0.25), entre(0.4, 1) * haut, entre(0.2, 0.38)]);
  const plis = Array.from({ length: 7 }, () => {
    const a = entre(0, Math.PI);
    return [Math.cos(a), Math.sin(a), entre(-0.35, 0.35), entre(0.05, 0.09), entre(0.15, 0.4) * haut, entre(0.18, 0.45)];
  });
  const f0 = entre(0, 6);
  const f1 = entre(0, 6);
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return nappeEpaisse(
    parent,
    res,
    res,
    (u, v) => {
      // Carré de la grille ramené à un disque : contour arrondi, sans coins
      const A = (u - 0.5) * 2;
      const B = (v - 0.5) * 2;
      const da = A * Math.sqrt(Math.max(0, 1 - (B * B) / 2));
      const db = B * Math.sqrt(Math.max(0, 1 - (A * A) / 2));
      const a = da / 2;
      const b = db / 2;
      const rho = Math.hypot(da, db);
      const ang = Math.atan2(b, a);
      const k = 1 + 0.16 * Math.sin(3 * ang + f0) + 0.08 * Math.sin(5 * ang + f1);
      const sx = a * l * k;
      const sz = b * pr * k;
      let y = 0;
      for (const [bx, bz, h, r] of bosses) y += h * Math.exp(-((a - bx) ** 2 + (b - bz) ** 2) / (r * r));
      for (const [pc, ps, off, w, h, lg] of plis) {
        const pe = a * pc + b * ps - off;
        const le = -a * ps + b * pc;
        if (Math.abs(le) < lg) y += h * Math.exp(-((pe / w) ** 2)) * Math.cos(((le / lg) * Math.PI) / 2);
      }
      // Les bosses se tassent (le tas s'aplatit au lieu de pointer), et les bords retombent
      const plafond = haut * 1.3;
      y = plafond * (1 - Math.exp(-y / plafond));
      y *= 0.15 + 0.85 * lisse(0, 0.6, 1 - rho);
      let x = cx + sx * c - sz * s;
      let z = cz + sx * s + sz * c;
      if (lim.x) x = borne(x, lim.x[0], lim.x[1]);
      if (lim.z) z = borne(z, lim.z[0], lim.z[1]);
      return [x, sol + 0.004 + y, z];
    },
    m,
    0.006,
    ["u0", "u1", "v0", "v1"],
    (l / 0.3) * 1.3,
    (pr / 0.3) * 1.3,
  );
}

/** Vêtement plié : pavé mou aux arêtes arrondies, un peu affaissé, plis dessus. */
function plie(parent: THREE.Object3D, x: number, y0: number, z: number, l: number, ep: number, p: number, m: THREE.Material, rot = 0) {
  const geo = new THREE.SphereGeometry(1, 22, 12);
  const pp = geo.attributes.position as THREE.BufferAttribute;
  const ph = [entre(0, 6), entre(0, 6), entre(0, 6)];
  const v = new THREE.Vector3();
  const e = (t: number, k: number) => Math.sign(t) * Math.pow(Math.abs(t), k);
  for (let i = 0; i < pp.count; i++) {
    v.fromBufferAttribute(pp, i);
    const X = e(v.x, 0.28);
    const Z = e(v.z, 0.28);
    let Y = e(v.y, 0.4);
    // Dessus affaissé au milieu, bourrelet du pli devant (côté −x), petites rides
    const dessus = Math.max(0, Y);
    Y += dessus * (-0.12 * (1 - X * X) * (1 - Z * Z) + 0.1 * Math.sin(3 * Z + ph[0]) * Math.sin(2.4 * X + ph[1]) + 0.08 * crete(6 * X + 4 * Z + ph[2]));
    const bord = X < -0.8 ? (X + 0.8) * -0.15 * Math.sin(9 * v.y + ph[1]) : 0;
    pp.setXYZ(i, (X * l) / 2 + bord * l, ((Y + 1) * ep) / 2, (Z * p) / 2);
  }
  geo.computeVertexNormals();
  const mesh = maille(parent, geo, m, [x, y0, z]);
  mesh.rotation.y = rot;
  return mesh;
}

/** Arc de tore léger (crochets de cintre). */
function arc(parent: THREE.Object3D, r: number, ep: number, m: THREE.Material, pos: Trio, rot: Trio, longueur: number) {
  return maille(parent, new THREE.TorusGeometry(r, ep, 5, 14, longueur), m, pos, rot);
}

/** Tube léger (cintres, câbles) : moins de facettes que `tube`. */
function fil(parent: THREE.Object3D, points: Trio[], r: number, m: THREE.Material, segments = 16, cotes = 5) {
  const courbe = new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q)));
  return maille(parent, new THREE.TubeGeometry(courbe, segments, r, cotes, false), m, [0, 0, 0]);
}

export function construireLit(scene: THREE.Scene, telephone: boolean) {
  const { p } = PIECE;
  const blancMeuble = mat("#f7f6f3", { roughness: 0.42 });
  // Alu brossé des profils (les reflets viennent de l'environnement de la pièce)
  const alu = mat("#c6c9cd", { metalness: 0.7, roughness: 0.36 });
  const aluSombre = mat("#9da1a6", { metalness: 0.7, roughness: 0.42 });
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
  // Rails du haut et du bas, en alu, avec leurs gorges
  pave(armoire, [A.x0, xi], [A.h - 0.045, A.h], [A.z0, A.z1], alu);
  pave(armoire, [A.x0, xi], [0, 0.018], [A.z0, A.z1], alu);
  for (const x of [A.x0 + 0.02, A.x0 + 0.045]) {
    pave(armoire, [x, x + 0.004], [0.018, 0.024], [A.z0, A.z1], alu, false);
    pave(armoire, [x - 0.004, x + 0.008], [A.h - 0.0465, A.h - 0.045], [A.z0, A.z1], mat("#55585c", { roughness: 0.8 }), false);
  }
  // Porte miroir (rail de devant) : profils en alu brossé de 2 cm, trois traverses fines
  const zm0 = A.z0 + 0.01;
  const zm1 = 0.79;
  const xm = A.x0 + 0.012;
  const miroir = new Reflector(new THREE.PlaneGeometry(zm1 - zm0 - 0.04, A.h - 0.1), {
    clipBias: 0.003,
    textureWidth: telephone ? 512 : 1024,
    textureHeight: telephone ? 1536 : 2560,
    color: 0xdcdee0,
  });
  miroir.position.set(xm - 0.005, A.h / 2 + 0.005, (zm0 + zm1) / 2);
  miroir.rotation.y = -Math.PI / 2;
  armoire.add(miroir);
  // Traces légères sur le miroir (doigts près du bord, poussière en bas) : un voile presque invisible
  const traces = texture(
    256,
    768,
    (g, l, h) => {
      g.fillStyle = "#000";
      g.fillRect(0, 0, l, h);
      const tache = (x: number, y: number, r: number, a: number) => {
        const d = g.createRadialGradient(x, y, 0, x, y, r);
        d.addColorStop(0, `rgba(255,255,255,${a})`);
        d.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = d;
        g.fillRect(x - r, y - r, 2 * r, 2 * r);
      };
      for (let k = 0; k < 40; k++) tache(entre(0, l), entre(0, h), entre(10, 60), entre(0.05, 0.22));
      // Empreintes près du bord côté penderie, à hauteur de main (on pousse la porte là)
      for (let k = 0; k < 14; k++) tache(entre(l * 0.78, l * 0.98), entre(h * 0.42, h * 0.62), entre(5, 11), entre(0.35, 0.7));
      // Traînées de chiffon : petits arcs qui se chevauchent par endroits, à peine visibles
      g.lineWidth = 5;
      for (let k = 0; k < 4; k++) {
        const x0 = entre(l * 0.1, l * 0.9);
        const y0 = entre(h * 0.25, h * 0.75);
        for (let j = 0; j < 6; j++) {
          g.strokeStyle = `rgba(255,255,255,${entre(0.04, 0.08)})`;
          g.beginPath();
          g.arc(x0 + entre(-30, 30), y0 + entre(-40, 40), entre(14, 32), entre(0, 6), entre(0, 6) + entre(1.2, 2.2));
          g.stroke();
        }
      }
      const bas = g.createLinearGradient(0, h, 0, h * 0.8);
      bas.addColorStop(0, "rgba(255,255,255,0.35)");
      bas.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = bas;
      g.fillRect(0, h * 0.8, l, h * 0.2);
    },
    false,
  );
  const voile = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, transparent: true, alphaMap: traces, opacity: 0.32, depthWrite: false });
  const vitreTraces = maille(armoire, new THREE.PlaneGeometry(zm1 - zm0 - 0.04, A.h - 0.1), voile, [xm - 0.007, A.h / 2 + 0.005, (zm0 + zm1) / 2], [0, -Math.PI / 2, 0], false);
  vitreTraces.receiveShadow = false;
  vitreTraces.renderOrder = 1;
  const cadre = (x: number, a: number, b: number, y0: number, y1: number) => {
    pave(armoire, [x - 0.014, x + 0.006], [y0, y1], [a, a + 0.02], alu);
    pave(armoire, [x - 0.014, x + 0.006], [y0, y1], [b - 0.02, b], alu);
    pave(armoire, [x - 0.014, x + 0.006], [y0, y0 + 0.03], [a, b], alu);
    pave(armoire, [x - 0.014, x + 0.006], [y1 - 0.03, y1], [a, b], alu);
    // Joint sombre entre le profil et la glace
    for (const z of [a + 0.02, b - 0.021]) pave(armoire, [x - 0.0105, x - 0.0095], [y0 + 0.03, y1 - 0.03], [z, z + 0.001], mat("#2b2c2e"), false);
  };
  cadre(xm, zm0, zm1, 0.025, A.h - 0.05);
  for (const y of [0.6, 1.2, 1.8]) {
    pave(armoire, [xm - 0.011, xm + 0.003], [y - 0.006, y + 0.006], [zm0 + 0.02, zm1 - 0.02], alu);
    pave(armoire, [xm - 0.0115, xm - 0.011], [y - 0.0015, y + 0.0015], [zm0 + 0.02, zm1 - 0.02], aluSombre, false);
  }
  // Roulettes et guide en bas
  for (const z of [zm0 + 0.06, zm1 - 0.06]) cylindre(armoire, 0.012, 0.012, 0.01, mat("#d9d9d6", { roughness: 0.4 }), [xm, 0.03, z], 14, [0, 0, Math.PI / 2]);
  // Seconde porte, rangée derrière le miroir (on voit sa tranche), jour sombre entre les deux
  pave(armoire, [A.x0 + 0.04, A.x0 + 0.058], [0.025, A.h - 0.05], [zm0 + 0.03, 0.81], mat("#f3f2ee", { roughness: 0.4 }));
  pave(armoire, [A.x0 + 0.036, A.x0 + 0.06], [0.025, A.h - 0.05], [0.79, 0.81], alu);
  pave(armoire, [A.x0 + 0.02, A.x0 + 0.036], [0.025, A.h - 0.05], [0.789, 0.792], mat("#1f2022", { roughness: 0.9 }), false);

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

  // ——— Tiroirs à façade vitrée : du linge en vrac, chiffonné, qui touche la vitre ———
  const tiroirs = objet(scene, "tiroirs");
  const facade = mat("#fbfaf7", { roughness: 0.35 });
  const verre = new THREE.MeshPhysicalMaterial({ color: "#dfe6ea", transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, depthWrite: false });
  // Du bas vers le haut (photo de la penderie) : bleus et gris, blancs, noirs, clairs avec du rouge
  const linges = [
    ["#56677d", "#3c4a63", "#d9d6cf", "#8b96a6", "#2a2f3a", "#b9b4aa"],
    ["#e3e0d9", "#c7c4bd", "#9fa4aa", "#efece6", "#d2cfc8", "#5c6470"],
    ["#17181c", "#2b2c31", "#1e2638", "#3a3b40", "#cfcac0", "#101114"],
    ["#d8d5cf", "#b5b3ae", "#6e2430", "#2b3350", "#e6e3dd", "#8c9096"],
  ];
  for (let i = 0; i < 4; i++) {
    const y = 0.08 + i * 0.165;
    const avance = i === 1 ? 0.045 : i === 2 ? 0.012 : 0;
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
    const vitre = pave(t, [xi + 0.01, xi + 0.013], [y + 0.03, y + 0.13], [za + 0.03, zb - 0.03], verre, false);
    vitre.userData.garder = true;
    vitre.renderOrder = 2;
    // Prise de main creusée en haut
    pave(t, [xi + 0.004, xi + 0.006], [y + 0.14, y + 0.15], [(za + zb) / 2 - 0.08, (za + zb) / 2 + 0.08], mat("#cfcdc7"), false);
    // Linge en vrac : des vêtements chiffonnés en couches, d'autres en boule contre la vitre
    const lim = { x: [xi + 0.016, A.x1 - 0.062] as [number, number], z: [za + 0.017, zb - 0.017] as [number, number] };
    const pal = linges[i];
    const drapT = (k: number) => tissu(pal[k % pal.length], { roughness: 0.95, side: THREE.DoubleSide });
    for (let k = 0; k < 3; k++)
      linge(t, xi + entre(0.15, 0.32), za + 0.14 + k * 0.2 + entre(-0.04, 0.04), y + 0.012 + k * 0.006, entre(0.34, 0.46), entre(0.26, 0.36), entre(-0.8, 0.8), drapT(k), entre(0.03, 0.05), lim, 13);
    for (let k = 0; k < 3; k++)
      linge(t, xi + entre(0.08, 0.2), za + 0.1 + k * 0.23 + entre(-0.05, 0.05), y + 0.03 + entre(0, 0.012), entre(0.22, 0.32), entre(0.18, 0.26), entre(-1.2, 1.2), drapT(k + 3), entre(0.035, 0.06), lim, 13);
    tiroirs.add(t);
  }

  // ——— Penderie ———
  const penderie = objet(scene, "penderie");
  // Étagère au-dessus des tiroirs : la boîte à chaussures et un tas de t-shirts noirs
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
  pave(penderie, [xi + 0.03, xi + 0.36], [0.778, 0.895], [0.82, 1.02], [jaune, jaune, rose, jaune, jaune, jaune]);
  // Couvercle qui déborde de 3 mm
  pave(penderie, [xi + 0.027, xi + 0.363], [0.862, 0.9], [0.817, 1.023], jaune);
  maille(penderie, new THREE.PlaneGeometry(0.2, 0.122), boiteMat, [xi + 0.0255, 0.839, 0.92], [0, -Math.PI / 2, 0], false);
  // T-shirts noirs en tas sur l'étagère, l'un qui retombe sur le tiroir du haut
  const noirs = ["#121316", "#1b1c21", "#26272d"].map((c) => tissu(c, { roughness: 0.96, side: THREE.DoubleSide }));
  const limEtagere = { x: [xi - 0.005, A.x1 - 0.02] as [number, number], z: [1.03, A.z1 - 0.022] as [number, number] };
  linge(penderie, xi + 0.2, 1.27, 0.778, 0.46, 0.4, 0.3, noirs[0], 0.05, limEtagere, 17);
  linge(penderie, xi + 0.26, 1.33, 0.79, 0.4, 0.34, -0.5, noirs[1], 0.06, limEtagere, 17);
  linge(penderie, xi + 0.16, 1.18, 0.8, 0.32, 0.3, 1.1, noirs[2], 0.045, limEtagere, 17);
  linge(penderie, xi + 0.33, 1.4, 0.81, 0.3, 0.24, 0.6, noirs[0], 0.04, limEtagere, 17);
  // Le pan qui pend devant l'étagère
  nappe(
    penderie,
    1,
    1,
    10,
    14,
    (u, v) => {
      const z = 1.24 + u * 0.14 + Math.sin(v * 3 + u * 2) * 0.012;
      const s = v * (0.15 + 0.025 * Math.sin(u * 4 + 1)); // longueur depuis le dessus de l'étagère
      let x: number;
      let y: number;
      if (s < 0.08) {
        x = xi + 0.07 - s;
        y = 0.79 + 0.008 * Math.sin(u * 9);
      } else if (s < 0.11) {
        const a = ((s - 0.08) / 0.03) * (Math.PI / 2);
        x = xi - 0.01 - Math.sin(a) * 0.012;
        y = 0.79 - (1 - Math.cos(a)) * 0.02 - Math.sin(a) * 0.006;
      } else {
        x = xi - 0.022 - 0.006 * crete(u * 14 + v * 3) * lisse(0.11, 0.2, s);
        y = 0.77 - (s - 0.11) * 0.95;
      }
      return [x - 0.008 * crete(u * 7 + 2) * lisse(0.11, 0.2, s), y, z + 0.012 * crete(u * 9 + s * 18) * lisse(0.11, 0.2, s)];
    },
    tissu("#16171b", { roughness: 0.96, side: THREE.DoubleSide }),
  );
  // Tablette du haut et tringle chromée coulissante, fixée sous la tablette, de l'avant vers le
  // fond : les vêtements montrent leur face à la chambre (photos prises de la porte et de face).
  pave(penderie, [xi, A.x1 - 0.012], [1.98, 1.998], [0.77, A.z1 - 0.02], blancMeuble);
  const zc = (0.79 + A.z1 - 0.02) / 2;
  const chrome = mat("#cfd2d6", { metalness: 0.85, roughness: 0.22 });
  const xr0 = xi + 0.02;
  const xr1 = A.x1 - 0.03;
  cylindre(penderie, 0.011, 0.011, xr1 - xr0, chrome, [(xr0 + xr1) / 2, 1.93, zc], 16, [0, 0, Math.PI / 2]);
  for (const x of [xr0 + 0.01, xr1 - 0.01]) {
    pave(penderie, [x - 0.006, x + 0.006], [1.93, 1.98], [zc - 0.012, zc + 0.012], chrome);
    pave(penderie, [x - 0.03, x + 0.03], [1.972, 1.98], [zc - 0.02, zc + 0.02], chrome);
  }
  // Linge plié sur la tablette du haut, en piles qui ne sont pas au carré
  let yp = 1.998;
  for (const [c, ep, l, pr, dx, dz, r] of [
    ["#4a5341", 0.05, 0.34, 0.27, 0.0, 0.0, 0.02],
    ["#5b1f2b", 0.034, 0.32, 0.25, 0.015, 0.01, -0.06],
    ["#3d5f80", 0.045, 0.33, 0.26, -0.01, -0.012, 0.05],
    ["#56739a", 0.04, 0.3, 0.24, 0.02, 0.008, -0.03],
  ] as [string, number, number, number, number, number, number][]) {
    plie(penderie, xi + 0.22 + dx, yp, 0.96 + dz, l, ep, pr, tissu(c, { roughness: 0.95 }), r);
    yp += ep * 0.92;
  }
  yp = 1.998;
  for (const [c, ep, l, pr, dx, dz, r] of [
    ["#c4c4c6", 0.05, 0.34, 0.26, 0.0, 0.0, -0.03],
    ["#d9d6d0", 0.042, 0.33, 0.25, -0.015, 0.012, 0.05],
    ["#1d2337", 0.065, 0.35, 0.27, 0.01, -0.01, -0.08],
  ] as [string, number, number, number, number, number, number][]) {
    plie(penderie, xi + 0.22 + dx, yp, 1.33 + dz, l, ep, pr, tissu(c, { roughness: 0.95 }), r);
    yp += ep * 0.92;
  }
  // Vaporisateur (corps translucide, gâchette noire)
  cylindre(penderie, 0.026, 0.028, 0.15, mat("#e9ecee", { roughness: 0.25 }), [xi + 0.08, 2.073, 1.16], 18);
  cylindre(penderie, 0.012, 0.016, 0.03, mat("#1b1b1d", { roughness: 0.5 }), [xi + 0.08, 2.163, 1.16], 14);
  arrondi(penderie, [xi + 0.05, xi + 0.09], [2.165, 2.2], [1.152, 1.168], 0.006, mat("#1b1b1d", { roughness: 0.5 }));

  // Cintres blancs et vêtements : des cintres vides en paquet tout devant, le gros pull noir,
  // le pull crème torsadé juste derrière, puis les vêtements sombres vers le fond.
  const blancCintre = mat("#f4f4f2", { roughness: 0.35 });
  const yBras = (dz: number) => 1.912 - 0.047 * Math.pow(Math.min(1, Math.abs(dz) / 0.2), 1.4);
  const cintre = (x: number, penche = 0, dzc = 0) => {
    const q = (z: number, y: number): Trio => [x + (y - 1.93) * penche, y, z + dzc];
    fil(penderie, [q(zc - 0.2, 1.865), q(zc - 0.1, yBras(0.1)), q(zc, 1.912), q(zc + 0.1, yBras(0.1)), q(zc + 0.2, 1.865)], 0.0055, blancCintre, 16, 5);
    fil(penderie, [q(zc - 0.2, 1.865), q(zc - 0.19, 1.845), q(zc, 1.842), q(zc + 0.19, 1.845), q(zc + 0.2, 1.865)], 0.0035, blancCintre, 12, 4);
    arc(penderie, 0.017, 0.0028, blancCintre, [x, 1.93, zc], [penche, Math.PI / 2, -0.93], Math.PI * 1.4);
    if (dzc) fil(penderie, [[x, 1.912, zc], [x, 1.912, zc + dzc]], 0.004, blancCintre, 2, 4);
  };
  for (let k = 0; k < 5; k++) cintre(xr0 + 0.012 + k * 0.009 + entre(-0.002, 0.002), entre(-0.3, 0.3));

  const tricotNoir = grosseMaille();
  const tricotCreme = torsades();
  const pullNoir = tissu("#18181c", { roughness: 0.97, side: THREE.DoubleSide, normalMap: tricotNoir, normalScale: new THREE.Vector2(0.75, 0.75), sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color("#5c606b") });
  const pullCreme = tissu("#e4dccb", { roughness: 0.96, side: THREE.DoubleSide, normalMap: tricotCreme, normalScale: new THREE.Vector2(1.2, 1.2), sheen: 0.5, sheenColor: new THREE.Color("#fff6e6") });
  type Habit = { x: number; dz?: number; m: THREE.Material; larg: number; long: number; ep: number; manche: number; brasLarg: number; graine: number; tuile: number; revers?: boolean; fin?: boolean };
  const habits: Habit[] = [
    { x: xr0 + 0.08, m: pullNoir, larg: 0.54, long: 0.74, ep: 0.065, manche: 0.72, brasLarg: 0.078, graine: 1.3, tuile: 0.13, fin: true },
    { x: xr0 + 0.15, dz: 0.035, m: pullCreme, larg: 0.5, long: 0.8, ep: 0.05, manche: 0.78, brasLarg: 0.07, graine: 3.1, tuile: 0.12, revers: true, fin: true },
    { x: xr0 + 0.22, m: tissu("#16171b", { roughness: 0.95, side: THREE.DoubleSide }), larg: 0.5, long: 0.66, ep: 0.045, manche: 0.6, brasLarg: 0.07, graine: 4.7, tuile: 0.4 },
    { x: xr0 + 0.29, m: tissu("#1f2230", { roughness: 0.9, side: THREE.DoubleSide }), larg: 0.47, long: 0.73, ep: 0.035, manche: 0.63, brasLarg: 0.06, graine: 6.2, tuile: 0.4 },
    { x: xr0 + 0.36, m: tissu("#111215", { roughness: 0.95, side: THREE.DoubleSide }), larg: 0.46, long: 0.69, ep: 0.018, manche: 0.2, brasLarg: 0.085, graine: 7.9, tuile: 0.4 },
    { x: xr0 + 0.44, m: tissu("#24252b", { roughness: 0.92, side: THREE.DoubleSide }), larg: 0.48, long: 0.7, ep: 0.04, manche: 0.62, brasLarg: 0.065, graine: 9.4, tuile: 0.4 },
  ];
  for (const h of habits) {
    cintre(h.x, 0, h.dz ?? 0);
    const W = h.larg;
    const g = h.graine;
    const haut = (dz: number) => {
      const a = Math.abs(dz);
      return a <= 0.2 ? yBras(dz) + 0.008 : yBras(0.2) + 0.008 - (a - 0.2) * 1.4;
    };
    const ourlet = (dz: number) => 1.9 - h.long + 0.012 * Math.sin(dz * 11 + g) + 0.006 * Math.sin(dz * 27 + 2 * g);
    const nu = h.fin ? 40 : 28;
    const nv = h.fin ? 28 : 18;
    // Corps : tube aplati dont le devant (côté chambre, −x) et le dos se rejoignent à l'épaule
    tubeParam(
      penderie,
      nu,
      nv,
      (u, v) => {
        const th = u * Math.PI * 2;
        const c = Math.cos(th);
        const s = Math.sin(th);
        let a = (W / 2) * (1 - 0.06 * (1 - lisse(0, 0.3, v)));
        if (v > 0.9) a *= 1 - 0.07 * lisse(0.9, 1, v); // bord-côte resserré
        const dz = a * c + 0.008 * Math.sin(v * 3 + g) * v;
        const col = Math.max(0, 1 - (dz / 0.1) ** 2);
        let b = (h.ep / 2) * lisse(0, 0.16, v) * (1 + 0.35 * v) + 0.016 * col * (1 - lisse(0, 0.25, v));
        b *= 1 + 0.25 * crete(dz * 9 + g + v * 2) * v;
        let y = haut(dz) + v * (ourlet(dz) - haut(dz));
        if (s > 0) y -= 0.045 * col * Math.sqrt(s) * (1 - v); // encolure plus basse devant
        // Drapé : plis verticaux qui s'ouvrent vers le bas, léger galbe d'ensemble
        const pli = (0.6 * crete(dz * 17 + g) + 0.4 * crete(dz * 29 + 2 * g)) * 0.012 * (0.4 + v) * lisse(0.04, 0.35, v);
        const x = h.x - b * s - pli + 0.012 * Math.sin(Math.PI * v) * Math.sin(g);
        return [x, y, zc + (h.dz ?? 0) + dz];
      },
      h.m,
      (2.1 * W) / h.tuile,
      h.long / h.tuile,
    );
    // Manches : elles tombent le long des côtés, un peu devant, et se tassent au poignet
    for (const cote of [-1, 1]) {
      const z0 = zc + (h.dz ?? 0) + cote * (W / 2 - 0.02);
      const y0 = haut(W / 2 - 0.02) - 0.02;
      const gm = g + cote * 1.7;
      tubeParam(
        penderie,
        h.fin ? 14 : 10,
        h.fin ? 20 : 12,
        (u, v) => {
          const th = u * Math.PI * 2;
          let rz = h.brasLarg * (1 - 0.3 * v);
          let rx = 0.02 + h.ep * 0.15;
          const tasse = lisse(0.55, 1, v);
          rz *= 1 + 0.14 * crete(v * 34 + gm) * tasse;
          rx *= 1 + 0.25 * crete(v * 27 + 2 * gm) * tasse;
          if (v > 0.88) {
            const k = lisse(0.88, 0.94, v);
            rz *= h.revers ? 1 + 0.18 * k : 1 - 0.12 * k;
            rx *= h.revers ? 1 + 0.4 * k : 1;
          }
          const czm = z0 + cote * (0.02 * Math.sin(Math.PI * v) - 0.02 * v) + 0.006 * Math.sin(v * 9 + gm);
          const cxm = h.x - h.ep * 0.3 - 0.01 * Math.sin(v * 2.5 + gm) * v;
          return [cxm + rx * Math.sin(th), y0 - v * h.manche, czm + rz * Math.cos(th)];
        },
        h.m,
        (2.4 * h.brasLarg) / h.tuile,
        h.manche / h.tuile,
      );
    }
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
    [L.z0 + 0.045, (L.z0 + L.z1) / 2 - 0.006],
    [(L.z0 + L.z1) / 2 + 0.006, L.z1 - 0.05],
  ])
    arrondi(lit, [L.x0 + 0.006, L.x0 + 0.028], [0.022, 0.242], [za, zb], 0.014, laque);
  // Sommier (on aperçoit son bord) et matelas au drap housse blanc
  pave(lit, [L.x0 + 0.03, L.x1 - 0.03], [0.34, 0.36], [L.z0 + 0.03, L.z1 - 0.035], mat("#d9c3a0", { roughness: 0.7 }), false);
  const drap = tissu("#f2f1ec", { roughness: 0.9, bumpMap: trame(4), bumpScale: 0.15 });
  arrondi(lit, [L.x0 + 0.03, L.x1 - 0.035], [0.36, 0.56], [L.z0 + 0.035, L.z1 - 0.04], 0.05, drap, true, 4);
  // Plis du drap housse aux coins
  for (const z of [L.z0 + 0.06, L.z1 - 0.08]) pave(lit, [L.x1 - 0.04, L.x1 - 0.036], [0.37, 0.55], [z - 0.002, z + 0.002], mat("#e2e0da"), false);

  // Plaid gris foncé plié au pied du lit, sous la couette (on le voit côté mur)
  nappeEpaisse(
    lit,
    24,
    14,
    (u, v) => {
      const x = L.x1 - 0.04 - u * (L.x1 - L.x0 - 0.06);
      const z = L.z0 + 0.04 + v * 0.42;
      const y = 0.57 + 0.006 * crete(x * 23 + z * 7) + 0.004 * Math.sin(z * 31 + x * 3) - 0.01 * (1 - Math.min(1, u * 8));
      return [x, y, z];
    },
    tissu("#3b3c42", { roughness: 0.97, side: THREE.DoubleSide, sheen: 0.4, sheenColor: new THREE.Color("#6a6c75") }),
    0.012,
    ["v0", "u0"],
    2.5,
    1.2,
  );

  // Couette bleu nuit en coton froissé, posée de travers : elle retombe côté chambre jusqu'aux
  // tiroirs et, au coin du pied, par-dessus le pied de lit.
  {
    const Xa = L.x0 + 0.004; // bord du cadre côté chambre
    const Xb = L.x1 - 0.03; // bord côté mur
    const Za = L.z0; // face extérieure du pied de lit
    const Zb = L.z1 - 0.04;
    const Y0 = 0.588; // dessus du matelas + épaisseur de la couette
    const largeur = (v: number) => Xb + 0.045 - Xa + 0.29 + 0.045 * Math.sin(v * 2.6 + 0.4) + 0.035 * v;
    const zTete = (u: number) => Zb - 0.53 - 0.05 * u + 0.025 * Math.sin(u * 7 + 1);
    const zPied = (u: number) => Za + 0.1 - 0.27 * u + 0.015 * Math.sin(u * 11);
    // Relief du dessus : grosses bosses molles du garnissage, rides fines du coton
    const bosses = Array.from({ length: 16 }, () => [entre(Xa + 0.03, Xb - 0.03), entre(Za + 0.1, Zb - 0.55), entre(0.012, 0.038), entre(0.1, 0.24)]);
    // Rides fines du coton (courtes, un peu courbes) et quelques grands plis en S qui traversent
    const rides = Array.from({ length: 28 }, () => {
      const ang = entre(0, Math.PI);
      return { x: entre(Xa - 0.02, Xb), z: entre(Za + 0.03, Zb - 0.5), c: Math.cos(ang), s: Math.sin(ang), l: entre(0.06, 0.2), w: entre(0.007, 0.013), a: entre(0.004, 0.011) * (entre(0, 1) > 0.25 ? 1 : -0.6), k: entre(-3, 3), s2: false };
    });
    for (let k = 0; k < 17; k++) {
      const ang = entre(0, Math.PI);
      rides.push({ x: entre(Xa + 0.05, Xb - 0.05), z: entre(Za + 0.12, Zb - 0.6), c: Math.cos(ang), s: Math.sin(ang), l: entre(0.22, 0.6), w: entre(0.03, 0.06), a: entre(0.02, 0.045), k: entre(-2, 2), s2: true });
    }
    const relief = (x: number, z: number) => {
      let y = 0;
      for (const [bx, bz, ha, rb] of bosses) y += ha * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / (rb * rb));
      for (const r of rides) {
        const dx = x - r.x;
        const dz = z - r.z;
        const le = dx * r.c + dz * r.s;
        if (Math.abs(le) > r.l) continue;
        const pe = -dx * r.s + dz * r.c - r.k * le * le;
        if (Math.abs(pe) > r.w * 3.5) continue;
        const env = Math.cos(((le / r.l) * Math.PI) / 2) ** 2;
        const q = pe / r.w;
        // Pli en S : une crête et son creux à côté ; ride : une crête pincée
        y += r.s2 ? r.a * env * 1.6 * q * Math.exp(-q * q) + r.a * 0.5 * env * Math.exp(-q * q) : r.a * env * Math.exp(-(q * q));
      }
      return y;
    };
    const plisChute = Array.from({ length: 5 }, () => ({ w: entre(9, 28), ph: entre(0, 6), a: entre(0.4, 1), g: entre(-6, 6) }));
    const r = 0.045;
    const longueur = 1.45;
    nappeEpaisse(
      lit,
      84,
      114,
      (u, v) => {
        const X = Xb + 0.045 - u * largeur(v);
        const zt = zTete(u);
        const Z = zt + v * (zPied(u) - zt);
        const depuisTete = v * (zt - zPied(u));
        let x: number;
        let y: number;
        let z: number;
        if (X > Xb) {
          // Contre le mur : le surplus remonte et se tasse en bourrelet
          const o = X - Xb;
          x = Xb + o * 0.3;
          y = Y0 + relief(Xb, Z) + o * 0.9 + 0.012 * crete(Z * 21);
          z = Z;
        } else {
          const cx = Math.max(X, Xa);
          const cz = Math.max(Z, Za);
          const ox = Math.min(0, X - Xa);
          const oz = Math.min(0, Z - Za);
          const d = Math.hypot(ox, oz);
          const h0 = Y0 + relief(cx, cz) + 0.012 * lisse(Xb - 0.12, Xb, cx) * crete(cz * 19 + 1);
          if (d < 1e-6) {
            x = X;
            y = h0;
            z = Z;
          } else {
            // Retombée : elle s'enroule sur le bord (rayon r), puis tombe, avec des plis verticaux
            const ux = ox / d;
            const uz = oz / d;
            const quart = (r * Math.PI) / 2;
            let hor: number;
            let chute: number;
            if (d < quart) {
              const t = d / r;
              hor = r * Math.sin(t);
              chute = r * (1 - Math.cos(t));
            } else {
              chute = r + (d - quart);
              hor = r + 0.012 * lisse(0, 0.12, d - quart);
            }
            const long = Z * Math.abs(ux) + X * Math.abs(uz);
            let pli = 0;
            for (const q of plisChute) pli += q.a * (0.5 + 0.5 * Math.sin(long * q.w + q.ph + q.g * chute)) ** 1.5;
            hor += pli * 0.02 * lisse(0, 0.18, chute);
            x = cx + ux * hor;
            z = cz + uz * hor;
            y = h0 - chute;
          }
        }
        // Bord du côté de l'oreiller replié en un gros bourrelet irrégulier
        y += 0.048 * Math.exp(-(((depuisTete - 0.065) / 0.055) ** 2)) * (0.7 + 0.3 * Math.sin(u * 8 + 1));
        return [x, y, z];
      },
      tissu("#23252f", { roughness: 0.88, sheen: 0.45, sheenRoughness: 0.45, sheenColor: new THREE.Color("#4d5163"), side: THREE.DoubleSide, normalScale: new THREE.Vector2(0.5, 0.5) }),
      0.022,
      ["u1", "v0", "v1"],
      1.25 / 0.55,
      longueur / 0.55,
    );
  }

  // ——— Oreiller crème dans une taie bleu nuit enfilée aux deux tiers, appuyé contre la tête de lit ———
  const oreiller = objet(scene, "oreiller");
  {
    const LO = 0.62;
    const WO = 0.44;
    const TO = 0.21;
    const g = new THREE.Group();
    // Repère de l'oreiller : X le long (son bout +X, côté chambre, sort de la taie), Y vers sa
    // face avant (vers le pied du lit), Z en travers (+Z vers le bas). Il tient debout sur sa
    // tranche contre la tête de lit, renversé en arrière, le bout côté chambre un peu plus bas.
    const recul = 0.3;
    const ex = new THREE.Vector3(-1, 0, 0);
    const ey = new THREE.Vector3(0, Math.sin(recul), -Math.cos(recul));
    const ez = new THREE.Vector3().crossVectors(ex, ey);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, ey, ez));
    g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(ey, 0.02));
    g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -0.13));
    g.position.set(2.27, 0.758, L.z1 - 0.2);
    oreiller.add(g);
    const demi = (s: number, t: number) => (TO / 2) * Math.pow(Math.max(0, 1 - Math.abs(s) ** 2), 0.9) * Math.pow(Math.max(0, 1 - Math.abs(t) ** 2), 0.9);
    // Le coin du haut, côté chambre, s'affaisse (Z positif vers le bas)
    const plan = (s: number, t: number): [number, number] => [(s * LO) / 2 * (1 - 0.05 * (1 - t * t)), (t * WO) / 2 * (1 - 0.08 * (1 - s * s)) + 0.05 * Math.max(0, s) ** 2 * ((1 - t) / 2) ** 1.5];
    // Affaissé : le bas (t = 1), posé sur le matelas, avance ; le haut s'appuie sur la tête de lit
    const galbe = (s: number, t: number) => 0.034 * ((t + 1) / 2) ** 2 + 0.012 * s * t - 0.01 * (1 - s * s);
    const bosse = (s: number, t: number) => 0.09 * Math.sin(5 * s + 1) * Math.sin(4 * t + 2) + 0.05 * Math.sin(3 * s - 2 * t + 1);
    const creme = tissu("#e8e3d4", { roughness: 0.95, side: THREE.DoubleSide, sheen: 0.4, sheenColor: new THREE.Color("#fffaf0"), bumpMap: trame(5), bumpScale: 0.06 });
    for (const face of [1, -1]) {
      nappe(
        g,
        1,
        1,
        34,
        24,
        (a, b) => {
          const s = a * 2 - 1;
          const t = b * 2 - 1;
          const [X, Z] = plan(s, t);
          const h = demi(s, t);
          // Plis en éventail qui partent des quatre coins, là où le tissu est pincé
          let pince = 0;
          for (const [cs, ct] of [
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
          ]) {
            const ds = cs - s;
            const dt = ct - t;
            const d = Math.hypot(ds, dt);
            if (d > 0.75) continue;
            const ang = Math.atan2(dt, ds);
            pince += 0.011 * (1 - d / 0.75) ** 1.5 * Math.min(1, d / 0.12) * Math.max(0, Math.sin(ang * 7 + cs * 2 + ct)) ** 2;
          }
          pince += (1 - h / (TO / 2)) * 0.003 * crete(s * 40 + t * 9);
          return [X, galbe(s, t) + face * (h * (1 + (face > 0 ? bosse(s, t) : 0.03)) + pince), Z];
        },
        creme,
      );
    }
    // Taie : un sac un peu plus grand que l'oreiller, enfilé aux deux tiers depuis le côté mur.
    // Coins du fond qui pointent, tissu lâche plissé en travers, bout ouvert qui s'évase, retombe
    // et passe plus loin sur le dessus de l'oreiller.
    const X0 = -0.318;
    const X1 = 0.1;
    const navy = tissu("#252a38", { roughness: 0.88, side: THREE.DoubleSide, sheen: 0.6, sheenRoughness: 0.45, sheenColor: new THREE.Color("#5a6380"), normalScale: new THREE.Vector2(1, 1) });
    const plisTaie = Array.from({ length: 13 }, () => ({ a: entre(0.007, 0.02), x: entre(X0 + 0.03, X1 + 0.03), sl: entre(-0.7, 0.7), w: entre(0.01, 0.026), th: entre(0, Math.PI * 2) }));
    tubeParam(
      g,
      52,
      34,
      (u, v) => {
        const th = u * Math.PI * 2;
        const c = Math.cos(th);
        const sn = Math.sin(th);
        let X = X0 + v * (X1 - X0);
        const s = borne((2 * X) / LO, -1, 1);
        const hc = demi(s, 0);
        const ouvert = lisse(0.72, 1, v);
        const fond = 1 - lisse(0, 0.12, v);
        let rz = (WO / 2) * (1 - 0.06 * (1 - s * s)) + 0.02 + 0.04 * ouvert;
        let ry = (hc + 0.014 + 0.03 * ouvert) * lisse(0, 0.06, v);
        // Plis de tissu lâche : en travers, un peu obliques, plus marqués vers l'ouverture
        let pli = 0;
        for (const q of plisTaie) pli += q.a * Math.exp(-(((X - q.x - q.sl * rz * c) / q.w) ** 2)) * (0.5 + 0.5 * Math.cos(th - q.th));
        pli *= 0.6 + 0.8 * v;
        rz += pli * 0.6 * Math.abs(c);
        ry += pli * Math.abs(sn);
        const Z0 = rz * c;
        let Y = ry * Math.sign(sn) * Math.pow(Math.abs(sn), 0.75);
        // L'ouverture : le haut passe plus loin sur l'oreiller, le bas retombe vers le matelas
        X += ouvert * (0.05 * Math.max(0, -c) + 0.022 * Math.sin(2 * th + 1) + 0.012 * Math.sin(5 * th + 2));
        let Z = Z0 + ouvert * 0.025 * (1 + c);
        if (sn > 0) Y += ouvert * 0.012 * Math.sin(3 * th);
        // Coins du fond qui pointent
        X -= 0.028 * fond * Math.pow(Math.abs(c), 8);
        Z += 0.01 * fond * Math.pow(Math.abs(c), 8) * Math.sign(c);
        const t = borne((2 * Z0) / WO, -1, 1);
        return [X, Y + galbe(s, t), Z];
      },
      navy,
      2.4,
      1.6,
    );
    // Le bas de l'oreiller et de la taie s'écrase sur le matelas au lieu de le traverser
    {
      const SOL = 0.566;
      g.updateMatrixWorld(true);
      const q = new THREE.Vector3();
      for (const o of [...g.children]) {
        if (!(o instanceof THREE.Mesh)) continue;
        const M = o.matrixWorld;
        const Mi = M.clone().invert();
        const pos = o.geometry.attributes.position as THREE.BufferAttribute;
        let change = false;
        for (let i = 0; i < pos.count; i++) {
          q.fromBufferAttribute(pos, i).applyMatrix4(M);
          if (q.y >= SOL + 0.012) continue;
          // Transition douce sur 12 mm, puis aplati au ras du drap
          const e = SOL + 0.012 - q.y;
          q.y = SOL + 0.012 * Math.exp(-e / 0.012) + (o.material === navy ? 0.004 : 0.001);
          q.applyMatrix4(Mi);
          pos.setXYZ(i, q.x, q.y, q.z);
          change = true;
        }
        if (change) {
          pos.needsUpdate = true;
          o.geometry.computeVertexNormals();
        }
      }
    }
    // Étiquette cousue (rouge et bleue) sur la partie crème, près de la couture du haut
    const etiquette = texture(64, 96, (c, l, h) => {
      c.fillStyle = "#f4f1ea";
      c.fillRect(0, 0, l, h);
      c.fillStyle = "#c8202b";
      c.fillRect(0, 0, l, h * 0.42);
      c.fillStyle = "#24408e";
      c.fillRect(0, h * 0.42, l, h * 0.2);
      c.fillStyle = "#6a6a6a";
      for (let k = 0; k < 4; k++) c.fillRect(8, h * 0.7 + k * 6, l - 16 - k * 6, 2);
    });
    const sE = 0.56;
    const tE = -0.62;
    const [XE, ZE] = plan(sE, tE);
    const yE = galbe(sE, tE) + demi(sE, tE) * (1 + bosse(sE, tE));
    const yEs = galbe(sE + 0.02, tE) + demi(sE + 0.02, tE) * (1 + bosse(sE + 0.02, tE));
    const yEt = galbe(sE, tE + 0.02) + demi(sE, tE + 0.02) * (1 + bosse(sE, tE + 0.02));
    const n = new THREE.Vector3(-(yEs - yE) / (0.02 * (LO / 2)), 1, -(yEt - yE) / (0.02 * (WO / 2))).normalize();
    const lab = maille(g, new THREE.PlaneGeometry(0.026, 0.038), new THREE.MeshStandardMaterial({ map: etiquette, roughness: 0.8 }), [XE, yE + 0.003, ZE], undefined, false);
    lab.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    lab.rotateZ(0.35);
  }

  // ——— Table de chevet en manguier huilé : caisson aux coins arrondis, ouvert devant, deux
  // tiroirs tressés en bas ; une pile de livres dessus, la tablette et le magazine dedans ———
  const chevet = objet(scene, "chevet");
  const C = CHEVET;
  const bois = manguier();
  bois.repeat.set(1.6, 1.6);
  const boisHuile = new THREE.MeshStandardMaterial({ map: bois, color: "#ffffff", roughness: 0.68 });
  const fondBois = new THREE.MeshStandardMaterial({ map: bois, color: "#6a5242", roughness: 0.8 });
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
    extrusion(chevet, forme, C.prof, boisHuile, [C.x0, 0, zc0], undefined, 0.003);
    // L'intérieur de la niche fonce vers le fond (le bois y reçoit moins de jour) : une
    // doublure qui suit le contour intérieur, du bord clair vers le fond brun.
    const chemin = new THREE.Path();
    const xa = C.x0 + ep;
    const xb = C.x1 - ep;
    const yh = C.h - ep;
    chemin.moveTo(xa, 0.214);
    chemin.lineTo(xa, yh - 0.045);
    chemin.quadraticCurveTo(xa, yh, xa + 0.045, yh);
    chemin.lineTo(xb - 0.045, yh);
    chemin.quadraticCurveTo(xb, yh, xb, yh - 0.045);
    chemin.lineTo(xb, 0.214);
    const pts = chemin.getSpacedPoints(40);
    const za = zc0 + 0.004;
    const zb = zc1 - 0.012;
    const clair = new THREE.Color("#f2e8de");
    const sombre = new THREE.Color("#5c4636");
    const sommets: number[] = [];
    const couleurs: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    let longueurChemin = 0;
    pts.forEach((pt, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const tx = b.x - a.x;
      const ty = b.y - a.y;
      const l = Math.hypot(tx, ty) || 1;
      const nx = ty / l;
      const ny = -tx / l;
      if (i > 0) longueurChemin += pt.distanceTo(pts[i - 1]);
      for (const [z, k] of [
        [za, 0],
        [zb, 1],
      ]) {
        sommets.push(pt.x + nx * 0.0008, pt.y + ny * 0.0008, z);
        const c = clair.clone().lerp(sombre, Math.pow(k, 0.8));
        couleurs.push(c.r, c.g, c.b);
        uvs.push(longueurChemin / 0.38, ((z - za) / 0.3) * 1.6);
      }
      if (i > 0) {
        const o = (i - 1) * 2;
        indices.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(sommets, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(couleurs, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    // Gardée à part à la fusion, qui ne garde pas les couleurs de sommets (un appel de dessin)
    maille(chevet, geo, new THREE.MeshStandardMaterial({ map: bois, vertexColors: true, roughness: 0.72, side: THREE.DoubleSide }), [0, 0, 0], undefined, false).userData.garder = true;
  }
  // Fond plus sombre, tablette au-dessus des tiroirs, traverse entre eux
  pave(chevet, [C.x0 + 0.02, C.x1 - 0.02], [0.02, C.h - 0.02], [zc1 - 0.012, zc1], fondBois, false);
  pave(chevet, [C.x0 + 0.024, C.x1 - 0.024], [0.2, 0.214], [zc0 + 0.005, zc1 - 0.012], boisHuile);
  pave(chevet, [C.x0 + 0.024, C.x1 - 0.024], [0.121, 0.131], [zc0 + 0.005, zc0 + 0.02], boisHuile);
  const vannerie = osier();
  vannerie.repeat.set(1.6, 0.5);
  const osierM = new THREE.MeshStandardMaterial({ map: vannerie, roughness: 0.95, color: "#ead2a6" });
  arrondi(chevet, [C.x0 + 0.03, C.x1 - 0.03], [0.135, 0.197], [zc0 + 0.002, zc0 + 0.02], 0.006, osierM);
  arrondi(chevet, [C.x0 + 0.03, C.x1 - 0.03], [0.028, 0.118], [zc0 + 0.002, zc0 + 0.02], 0.006, osierM);
  // Prise de main en demi-lune creusée en haut du tiroir du bas
  const encoche = maille(chevet, new THREE.CircleGeometry(0.03, 20, Math.PI, Math.PI), mat("#2b1d12", { roughness: 1 }), [(C.x0 + C.x1) / 2, 0.118, zc0 + 0.0015], [0, Math.PI, 0], false);
  encoche.rotation.z = Math.PI;

  // Dans la niche : magazine Panini, housse d'ordinateur, cahier, tablette écran en l'air,
  // enceinte noire et orange, câble de charge qui pend jusqu'au parquet
  const yn = 0.214;
  const posePlat = (l: number, ep: number, pr: number, m: THREE.Material | THREE.Material[], x: number, y0: number, z: number, rot: number, parent: THREE.Object3D = chevet) => {
    const b = pave(parent, [-l / 2, l / 2], [0, ep], [-pr / 2, pr / 2], m);
    b.position.set(x, y0, z);
    b.rotation.y = rot;
    return y0 + ep;
  };
  const magazine = texture(256, 340, (g, l, h) => {
    g.fillStyle = "#2f8fc4";
    g.fillRect(0, 0, l, h);
    g.fillStyle = "#8cc63f";
    g.fillRect(0, h * 0.55, l, h * 0.45);
    g.fillStyle = "#ffd21f";
    g.fillRect(l * 0.08, h * 0.08, l * 0.5, h * 0.16);
    ecrire(g, "20 PELUCHES", l * 0.1, h * 0.13, l * 0.46, "900 %px Arial", 30, "#1d3f8a");
    ecrire(g, "À GAGNER !", l * 0.1, h * 0.2, l * 0.4, "900 %px Arial", 24, "#1d3f8a");
    g.fillStyle = "#f08a24";
    g.beginPath();
    g.arc(l * 0.72, h * 0.4, l * 0.17, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#fff";
    g.fillRect(l * 0.6, h * 0.84, l * 0.34, h * 0.11);
    g.fillStyle = "#111";
    for (let x = l * 0.62; x < l * 0.92; x += 3 + (x % 7 > 3 ? 1 : 0)) g.fillRect(x, h * 0.855, x % 5 > 2 ? 2 : 1, h * 0.06);
    ecrire(g, "panini.fr", l * 0.1, h * 0.92, l * 0.3, "700 %px Arial", 16, "#fff");
  });
  const papierBlanc = mat("#f3f1ea", { roughness: 0.85 });
  const magM = new THREE.MeshStandardMaterial({ map: magazine, roughness: 0.45 });
  let yp2 = posePlat(0.285, 0.004, 0.212, [papierBlanc, papierBlanc, magM, papierBlanc, papierBlanc, papierBlanc], C.x0 + 0.17, yn, zc0 + 0.11, Math.PI / 2 + 0.04);
  // Housse d'ordinateur bleu marine, molle, avec sa fermeture éclair et son curseur
  const housse = arrondi(chevet, [-0.15, 0.15], [0, 0.026], [-0.11, 0.11], 0.012, tissu("#1e2a4a", { roughness: 0.85 }), true, 3);
  housse.position.set(C.x0 + 0.18, yp2, zc0 + 0.13);
  housse.rotation.y = -0.05;
  pave(chevet, [C.x0 + 0.04, C.x1 - 0.05], [yp2 + 0.012, yp2 + 0.016], [zc0 + 0.02, zc0 + 0.024], mat("#2a2b30", { roughness: 0.6 }), false);
  pave(chevet, [C.x1 - 0.1, C.x1 - 0.088], [yp2 + 0.004, yp2 + 0.016], [zc0 + 0.012, zc0 + 0.02], mat("#c9ccd0", { metalness: 0.7, roughness: 0.3 }), false);
  yp2 += 0.026;
  // Cahier « Guide de jeu » turquoise, puis la tablette, écran noir brillant vers le haut
  yp2 = posePlat(0.24, 0.004, 0.17, [papierBlanc, papierBlanc, mat("#2f8f98", { roughness: 0.5 }), papierBlanc, papierBlanc, papierBlanc], C.x0 + 0.19, yp2, zc0 + 0.12, -0.06);
  const aluT = mat("#c9ccd0", { metalness: 0.6, roughness: 0.3 });
  const ecranT = new THREE.MeshPhysicalMaterial({ color: "#0b0c0f", roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03 });
  posePlat(0.25, 0.0064, 0.178, [aluT, aluT, ecranT, aluT, aluT, aluT], C.x0 + 0.185, yp2, zc0 + 0.12, 0.04);
  // Bordure noire de l'écran (le verre déborde sur l'alu)
  posePlat(0.244, 0.0006, 0.172, mat("#050506", { roughness: 0.2 }), C.x0 + 0.185, yp2 + 0.0062, zc0 + 0.12, 0.04);
  posePlat(0.226, 0.0004, 0.155, ecranT, C.x0 + 0.185, yp2 + 0.0067, zc0 + 0.12, 0.04);
  // Enceinte : cylindre de tissu noir couché au fond à gauche, sangle orange
  cylindre(chevet, 0.032, 0.032, 0.16, tissu("#1a1a1d", { roughness: 0.9 }), [C.x0 + 0.13, yn + 0.034 + 0.03, zc1 - 0.06], 22, [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) cylindre(chevet, 0.03, 0.03, 0.01, mat("#2a2a2e", { roughness: 0.5 }), [C.x0 + 0.13 + s * 0.083, yn + 0.064, zc1 - 0.06], 22, [0, 0, Math.PI / 2]);
  arrondi(chevet, [C.x0 + 0.03, C.x0 + 0.05], [yn + 0.05, yn + 0.078], [zc1 - 0.07, zc1 - 0.05], 0.004, mat("#e8642a", { roughness: 0.6 }));
  // Câble de charge : de la tablette, par-dessus le bord, le long des tiroirs, en boucle sur le parquet
  fil(
    chevet,
    [
      [C.x0 + 0.075, yp2 + 0.003, zc0 + 0.04],
      [C.x0 + 0.07, yp2 - 0.004, zc0 + 0.005],
      [C.x0 + 0.075, yn - 0.01, zc0 - 0.008],
      [C.x0 + 0.08, 0.12, zc0 - 0.012],
      [C.x0 + 0.06, 0.03, zc0 - 0.03],
      [C.x0 + 0.02, 0.004, zc0 - 0.09],
      [C.x0 - 0.03, 0.004, zc0 - 0.05],
      [C.x0 - 0.02, 0.004, zc0 + 0.06],
      [C.x0 - 0.045, 0.004, p - 0.04],
    ],
    0.0028,
    mat("#121214", { roughness: 0.55 }),
    64,
    5,
  );

  // Pile de livres sur le dessus, qui déborde vers la porte : papiers, « Du cosmos à la vie »,
  // livres de poche aux pages jaunies, gros livre blanc au-dessus
  const tranches = (jaune: boolean) =>
    new THREE.MeshStandardMaterial({
      roughness: 0.9,
      map: texture(32, 256, (g, l, h) => {
        g.fillStyle = jaune ? "#e8d9b8" : "#f0ede5";
        g.fillRect(0, 0, l, h);
        for (let y = 0; y < h; y += entre(1.2, 3.2)) {
          g.fillStyle = `rgba(95,80,55,${entre(0.05, 0.2)})`;
          g.fillRect(0, y, l, 1);
        }
        if (jaune) {
          const d = g.createLinearGradient(0, 0, l, 0);
          d.addColorStop(0, "rgba(170,130,60,0.25)");
          d.addColorStop(0.3, "rgba(170,130,60,0)");
          g.fillStyle = d;
          g.fillRect(0, 0, l, h);
        }
      }),
    });
  const pagesBlanches = tranches(false);
  const pagesJaunes = tranches(true);
  const dosTitre = (fond: string, encre: string, titre: string, bande?: string) =>
    new THREE.MeshStandardMaterial({
      roughness: 0.6,
      map: texture(512, 64, (g, l, h) => {
        g.fillStyle = fond;
        g.fillRect(0, 0, l, h);
        if (bande) {
          g.fillStyle = bande;
          g.fillRect(0, 0, l * 0.16, h);
        }
        ecrire(g, titre, l * 0.2, h * 0.52, l * 0.7, "600 %px Georgia, serif", 34, encre);
      }),
    });
  const livre = (w: number, d: number, ep: number, couv: THREE.Material, pages: THREE.Material, dos: THREE.Material, x: number, y0: number, z: number, rot: number, bombe = 0) => {
    const b = new THREE.Group();
    b.position.set(x, y0, z);
    b.rotation.y = rot;
    chevet.add(b);
    const c = 0.0012;
    pave(b, [-w / 2, w / 2], [0, c], [-d / 2, d / 2], couv);
    pave(b, [-w / 2, w / 2], [ep - c, ep], [-d / 2, d / 2], couv);
    // Dos côté chambre (−z local), bloc de pages en retrait de 2 mm sur les trois autres côtés
    pave(b, [-w / 2, w / 2], [0, ep], [-d / 2, -d / 2 + 0.0018], dos);
    const geo = new THREE.BoxGeometry(w - 0.004, ep - 2 * c, d - 0.004, 6, 1, 4);
    if (bombe) {
      // Pages gondolées d'un livre lu (plus épais du côté de la tranche)
      const pp = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pp.count; i++) {
        const fz = pp.getZ(i) / (d / 2);
        const fx = pp.getX(i) / (w / 2);
        pp.setY(i, pp.getY(i) * (1 + bombe * (0.5 + 0.5 * fz)) + bombe * 0.004 * Math.sin(fx * 5) * (0.5 + 0.5 * fz));
      }
      geo.computeVertexNormals();
    }
    maille(b, geo, pages, [0, ep / 2, 0.0015]);
    return y0 + ep;
  };
  const xP = (C.x0 + C.x1) / 2;
  const zP = p - 0.155;
  // Feuilles volantes et cahier vert sous la pile
  posePlat(0.297, 0.0012, 0.21, papierBlanc, xP - 0.035, C.h + 0.003, zP - 0.005, 0.1);
  posePlat(0.21, 0.004, 0.148, [papierBlanc, papierBlanc, mat("#7fc16e", { roughness: 0.6 }), papierBlanc, papierBlanc, papierBlanc], xP + 0.02, C.h + 0.0042, zP - 0.04, -0.03);
  let yl = C.h + 0.0082;
  yl = livre(0.24, 0.165, 0.032, mat("#ece6d4", { roughness: 0.65 }), pagesBlanches, dosTitre("#ece6d4", "#1d1d1f", "Du cosmos à la vie", "#3c3d42"), xP + 0.0, yl, zP - 0.02, 0.03);
  yl = livre(0.205, 0.135, 0.021, mat("#202125", { roughness: 0.55 }), pagesBlanches, dosTitre("#202125", "#e9e6dc", "Ombres"), xP - 0.01, yl, zP + 0.0, -0.05);
  yl = livre(0.198, 0.126, 0.035, mat("#e7dcc2", { roughness: 0.7 }), pagesJaunes, dosTitre("#e7dcc2", "#5a4630", "Folio"), xP - 0.025, yl, zP - 0.005, Math.PI + 0.07, 0.15);
  yl = livre(0.24, 0.168, 0.022, mat("#c9c8d3", { roughness: 0.6 }), pagesBlanches, dosTitre("#c9c8d3", "#3a3a48", "Manuel"), xP - 0.04, yl, zP + 0.005, Math.PI - 0.03, 0.06);
  livre(0.285, 0.195, 0.038, mat("#e5e4e1", { roughness: 0.6 }), pagesBlanches, dosTitre("#e5e4e1", "#555", ""), xP - 0.055, yl, zP - 0.01, Math.PI + 0.06, 0.14);

  // ——— Gourde isotherme rouge mat poudré (bouchon noir à anse), entre la table de chevet et le lit ———
  const gourde = objet(scene, "gourde");
  const gx = 1.405;
  const gz = p - 0.11;
  const rougeMat = mat("#8a2430", { metalness: 0.2, roughness: 0.6 });
  const profil = [
    [0, 0],
    [0.03, 0],
    [0.0362, 0.0035],
    [0.0372, 0.012],
    [0.0372, 0.2],
    [0.0352, 0.213],
    [0.0305, 0.223],
    [0.0272, 0.229],
    [0.0272, 0.236],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  maille(gourde, new THREE.LatheGeometry(profil, 40), rougeMat, [gx, 0, gz]);
  const noirB = mat("#19191b", { roughness: 0.55 });
  cylindre(gourde, 0.0295, 0.0295, 0.03, noirB, [gx, 0.252, gz], 32);
  // Stries du bouchon
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    const strie = pave(gourde, [-0.0012, 0.0012], [0.24, 0.264], [-0.001, 0.001], noirB, false);
    strie.position.set(gx + Math.sin(a) * 0.0298, 0.252, gz + Math.cos(a) * 0.0298);
    strie.rotation.y = a;
  }
  cylindre(gourde, 0.019, 0.022, 0.012, noirB, [gx, 0.273, gz], 24);
  cylindre(gourde, 0.009, 0.011, 0.008, noirB, [gx + 0.006, 0.283, gz], 16);
  // Anse plate rabattue sur le côté (vers la porte), un peu tombante
  const anse = rectArrondi(0.078, 0.032, 0.012);
  anse.holes.push(new THREE.Path(rectArrondi(0.058, 0.016, 0.006).getPoints(8).map((pt) => pt.add(new THREE.Vector2(0.01, 0.008)))));
  extrusion(gourde, anse, 0.007, noirB, [gx + 0.012, 0.257, gz + 0.0035], [0, Math.PI, -0.22], 0.0015);
  // « 720°DGREE » écrit en blanc à la verticale, de bas en haut, côté chambre
  const marque = texture(128, 512, (g, l, h) => {
    g.clearRect(0, 0, l, h);
    g.save();
    g.translate(l * 0.55, h * 0.97);
    g.rotate(-Math.PI / 2);
    g.fillStyle = "#f4f2ee";
    g.font = "300 60px 'Arial Narrow', Arial, sans-serif";
    g.textBaseline = "middle";
    g.fillText("720°DGREE", 0, 0);
    g.restore();
  });
  const marqueM = new THREE.MeshStandardMaterial({ map: marque, transparent: true, alphaTest: 0.35, roughness: 0.6, depthWrite: false });
  maille(gourde, new THREE.CylinderGeometry(0.0376, 0.0376, 0.16, 10, 1, true, Math.PI - 0.32, 0.64), marqueM, [gx, 0.092, gz], [0, -0.35, 0], false);
}
