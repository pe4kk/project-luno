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
  froisse,
  mat,
  maille,
  nappe,
  objet,
  pave,
  rectArrondi,
  imageScannee,
  semer,
  texture,
  tissu,
  type Trio,
} from "./outils";
import { osier, trame } from "./textures";
import { enPlace } from "./modeles";

export const ARMOIRE = { x0: 1.99, x1: 2.65, z0: 0.02, z1: 1.5, h: 2.36 };
/** Lit de 1,88 m de long (mesuré par l'élève), tête contre le mur de la porte. */
export const LIT = { x0: 1.69, x1: 2.65, z0: PIECE.p - 0.01 - 1.88, z1: PIECE.p - 0.01 };
/** Table de chevet en bois, collée au chambranle de la porte. */
export const CHEVET = { x0: 0.95, x1: 1.33, prof: 0.3, h: 0.5 };
/** Haut de la tête de lit : elle ne dépasse le matelas que de 16 cm (photos du lit). */
const HAUT_TETE = 0.72;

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
 * Manguier huilé : miel doré à flammes claires ondulées, moirure fine en travers du fil, marbrure
 * et quelques traînées brunes (photo de la table de chevet). D'après un placage de chêne scanné,
 * teinté ; la toile couvre 0,9 m de bois (texel d'un millimètre), le fil dans le sens u (le long des
 * panneaux). Repli dessiné si le scan n'a pas pu être chargé.
 */
function manguier() {
  const scan = imageScannee("bois-bureau-couleur");
  if (scan) {
    const t = texture(1024, 1024, (g, L, H) => {
      // Le fil du scan est vertical : on le couche pour qu'il suive u ; la toile couvre 0,9 m de bois
      const cote = (scan.naturalWidth * 0.9) / 1.83;
      g.save();
      g.translate(L, 0);
      g.rotate(Math.PI / 2);
      g.drawImage(scan, 300, 500, cote, cote, 0, 0, H, L);
      g.restore();
      // Teinte : du chêne clair au manguier miel, un peu moins saturé que la photo (la lumière chaude
      // de la pièce le resature)
      g.globalCompositeOperation = "multiply";
      g.fillStyle = "rgb(255,236,214)";
      g.fillRect(0, 0, L, H);
      // Larges zones plus brunes, floues, dans le sens du fil
      for (let k = 0; k < 7; k++) {
        g.save();
        g.translate(entre(0, L), entre(0, H));
        g.scale(1, entre(0.05, 0.12));
        const d = g.createRadialGradient(0, 0, 0, 0, 0, entre(200, 500));
        d.addColorStop(0, `rgba(170,120,80,${entre(0.25, 0.45)})`);
        d.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = d;
        for (const dx of [-L, 0, L]) g.fillRect(dx - 520, -520, 1040, 1040);
        g.restore();
      }
      g.globalCompositeOperation = "source-over";
      // Flammes claires : traînées ondulées le long du fil, plus larges au milieu, floues
      // Marbrure : petites taches allongées, claires et brunes, serrées le long du fil
      for (let k = 0; k < 220; k++) {
        const clair = entre(0, 1) > 0.45;
        g.save();
        g.translate(entre(0, L), entre(0, H));
        g.scale(1, entre(0.2, 0.45));
        const r = entre(10, 42);
        const d = g.createRadialGradient(0, 0, 0, 0, 0, r);
        d.addColorStop(0, clair ? `rgba(240,206,152,${entre(0.1, 0.2)})` : `rgba(118,80,50,${entre(0.07, 0.15)})`);
        d.addColorStop(1, "rgba(128,128,128,0)");
        g.fillStyle = d;
        g.fillRect(-r, -r, 2 * r, 2 * r);
        g.restore();
      }
      g.filter = "blur(4px)";
      g.lineCap = "round";
      for (let k = 0; k < 30; k++) {
        const y0 = entre(0, H);
        const x0 = entre(-200, L);
        const long = entre(120, 420);
        const amp = entre(3, 14);
        const per = entre(40, 110);
        const ph = entre(0, 6.3);
        const larg = entre(6, 22);
        const a = entre(0.1, 0.22);
        for (let x = 0; x < long; x += 6) {
          const t = x / long;
          g.strokeStyle = `rgba(238,200,145,${a * Math.sin(Math.PI * t)})`;
          g.lineWidth = larg * (0.4 + Math.sin(Math.PI * t));
          g.beginPath();
          const ya = y0 + amp * Math.sin((x0 + x) / per + ph);
          const yb = y0 + amp * Math.sin((x0 + x + 6) / per + ph);
          for (const dy of [-H, 0, H]) {
            g.moveTo(((x0 + x) % L + L) % L, ya + dy);
            g.lineTo(((x0 + x) % L + L) % L + 6, yb + dy);
          }
          g.stroke();
        }
      }
      // Moirure du manguier : par endroits, de fines rides claires en travers du fil
      g.filter = "blur(1px)";
      for (let k = 0; k < 14; k++) {
        const cx = entre(0, L);
        const cy = entre(0, H);
        const lz = entre(60, 200);
        const hz = entre(20, 60);
        for (let x = -lz; x < lz; x += entre(5, 9)) {
          const f = 1 - (x / lz) ** 2;
          g.strokeStyle = `rgba(250,226,180,${0.16 * f})`;
          g.lineWidth = entre(1.5, 3);
          g.beginPath();
          g.moveTo(cx + x, cy - hz * f);
          g.quadraticCurveTo(cx + x + entre(-6, 6), cy, cx + x + entre(-4, 4), cy + hz * f);
          g.stroke();
        }
      }
      g.filter = "none";
      // Quelques traînées brunes plus marquées
      for (let k = 0; k < 8; k++) {
        g.save();
        g.translate(entre(0, L), entre(0, H));
        g.scale(1, entre(0.02, 0.05));
        const d = g.createRadialGradient(0, 0, 0, 0, 0, entre(100, 300));
        d.addColorStop(0, `rgba(110,74,48,${entre(0.15, 0.32)})`);
        d.addColorStop(1, "rgba(110,74,48,0)");
        g.fillStyle = d;
        g.fillRect(-320, -320, 640, 640);
        g.restore();
      }
      // Le rendu chaud de la pièce resature le bois : on le désature un peu, et on l'éclaircit
      g.globalCompositeOperation = "saturation";
      g.fillStyle = "rgba(128,128,128,0.13)";
      g.fillRect(0, 0, L, H);
      g.globalCompositeOperation = "screen";
      g.fillStyle = "rgba(255,244,232,0.12)";
      g.fillRect(0, 0, L, H);
      g.globalCompositeOperation = "source-over";
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / 0.9, 1 / 0.9);
    return t;
  }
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

/** UV en mètres, projetées sur la face la plus proche : le bois d'un pavé garde l'échelle du reste du meuble. */
function uvMetres(mesh: THREE.Mesh) {
  const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
  const nor = mesh.geometry.attributes.normal as THREE.BufferAttribute;
  const uv = mesh.geometry.attributes.uv as THREE.BufferAttribute;
  const o = mesh.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + o.x;
    const y = pos.getY(i) + o.y;
    const z = pos.getZ(i) + o.z;
    const ax = Math.abs(nor.getX(i));
    const ay = Math.abs(nor.getY(i));
    const az = Math.abs(nor.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, x, z);
    else if (ax >= az) uv.setXY(i, z, y);
    else uv.setXY(i, x, y);
  }
  uv.needsUpdate = true;
  return mesh;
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
function linge(parent: THREE.Object3D, cx: number, cz: number, sol: number | ((x: number, z: number) => number), l: number, pr: number, rot: number, m: THREE.Material, haut: number, lim: { x?: [number, number]; z?: [number, number] } = {}, res = 21) {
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
      return [x, (typeof sol === "number" ? sol : sol(x, z)) + 0.004 + y, z];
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
  const geo = new THREE.SphereGeometry(1, 24, 14);
  const pp = geo.attributes.position as THREE.BufferAttribute;
  const ph = [entre(0, 6), entre(0, 6), entre(0, 6)];
  const v = new THREE.Vector3();
  const e = (t: number, k: number) => Math.sign(t) * Math.pow(Math.abs(t), k);
  for (let i = 0; i < pp.count; i++) {
    v.fromBufferAttribute(pp, i);
    // Presque un pavé : faces plates, arêtes arrondies comme un tissu plié
    const X = e(v.x, 0.17);
    const Z = e(v.z, 0.2);
    let Y = e(v.y, 0.3);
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

/**
 * Couette bleu nuit, épaisse et gonflée, froissée, posée de travers : elle monte jusqu'à
 * l'oreiller (un coin de drap reste visible côté chambre), retombe côté chambre jusqu'aux tiroirs
 * en plis irréguliers et, au coin du pied, pend par-dessus le pied de lit.
 *
 * À REMPLACER PAR UN MODÈLE : elle est seule dans le groupe Three.js `couette`, enfant du groupe
 * « lit » (on la touche avec le lit). Pour mettre à la place une couette simulée (glb), ne plus
 * appeler cette fonction et ajouter le modèle à un groupe `couette` du lit, ou vider ce groupe et
 * y mettre le modèle. Son maillage porte `garder` : la fusion du lit ne le touche pas (sinon elle
 * viderait le groupe, puis le supprimerait).
 */
function couetteBleue(lit: THREE.Object3D) {
  // Même tirage au sort qu'avant, quoi qu'on change plus haut dans ce fichier
  semer(23263);
  const L = LIT;
  const groupe = new THREE.Group();
  groupe.name = "couette";
  lit.add(groupe);
  const MAT = 0.56; // dessus du matelas
  const Xb = L.x1 - 0.03; // côté mur
  const Xe = L.x0 + 0.08; // début de l'arrondi du matelas côté chambre
  const Ze = L.z0 + 0.02; // arête du pied de lit
  const Zb = L.z1 - 0.04;
  // Sous la couette : le matelas, et le plaid plié au pied (1,5 cm de plus)
  const dessous = (x: number, z: number) => MAT + 0.024 * lisse(L.z0 + 0.03, L.z0 + 0.07, z) * lisse(L.z0 + 0.5, L.z0 + 0.44, z) * lisse(L.x0 + 0.01, L.x0 + 0.05, x);
  // Garnissage : grosses bosses molles ; plis en S moyens ; rides fines du coton par-dessus
  const bosses = Array.from({ length: 22 }, () => [entre(Xe - 0.05, Xb), entre(L.z0, Zb - 0.2), entre(0.008, 0.028), entre(0.09, 0.22)]);
  type Ride = { x: number; z: number; c: number; s: number; l: number; w: number; a: number; k: number; s2: boolean };
  const rides: Ride[] = [];
  const ajouterRides = (n: number, l: [number, number], w: [number, number], a: [number, number], s2: boolean) => {
    for (let k = 0; k < n; k++) {
      const ang = entre(0, Math.PI);
      rides.push({ x: entre(Xe - 0.08, Xb), z: entre(L.z0 - 0.05, Zb - 0.15), c: Math.cos(ang), s: Math.sin(ang), l: entre(...l), w: entre(...w), a: entre(...a) * (s2 || entre(0, 1) > 0.25 ? 1 : -0.6), k: entre(-3, 3), s2 });
    }
  };
  ajouterRides(30, [0.18, 0.5], [0.025, 0.05], [0.012, 0.03], true);
  ajouterRides(70, [0.06, 0.2], [0.012, 0.024], [0.006, 0.014], false);
  ajouterRides(90, [0.04, 0.1], [0.007, 0.012], [0.002, 0.006], false);
  const epaisseur = (x: number, z: number) => {
    let y = 0.03;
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
      y += r.s2 ? r.a * env * (1.6 * q * Math.exp(-q * q) + 0.6 * Math.exp(-q * q)) : r.a * env * Math.exp(-(q * q));
    }
    // Jamais plus mince que 1,5 cm (elle ne traverse pas le matelas)
    return 0.015 + Math.log(1 + Math.exp((y - 0.015) / 0.006)) * 0.006;
  };
  // Plis de la retombée : verticaux, à des places et des largeurs irrégulières ; ils mangent un
  // peu de longueur (l'ourlet remonte là où le tissu fait un pli)
  const plisCote = Array.from({ length: 15 }, (_, k) => ({ p: L.z0 - 0.2 + ((k + entre(0.1, 0.9)) / 15) * (Zb - L.z0 + 0.2), w: entre(0.025, 0.075), a: entre(0.006, 0.03), sk: entre(-0.35, 0.35) }));
  const plisPied = Array.from({ length: 6 }, (_, k) => ({ p: L.x0 - 0.2 + ((k + entre(0.1, 0.9)) / 6) * 0.75, w: entre(0.03, 0.07), a: entre(0.006, 0.022), sk: entre(-0.3, 0.3) }));
  const pliChute = (plis: typeof plisCote, long: number, c: number) => {
    let r = 0;
    for (const q of plis) {
      const e = (long - q.p - q.sk * c) / q.w;
      if (Math.abs(e) < 3) r += q.a * Math.exp(-e * e) * (1 + 0.35 * Math.sin(e * 2.2));
    }
    return r * lisse(0, 0.14, c);
  };
  const ourletBruit = (v: number) => 0.03 * Math.sin(v * 5.1 + 0.4) + 0.018 * Math.sin(v * 11.3 + 2) + 0.01 * Math.sin(v * 23.7 + 1) + 0.006 * Math.sin(v * 41 + 3);
  const largeur = (v: number) => Xb + 0.04 - Xe + 0.37 + ourletBruit(v);
  const zTete = (u: number) => Zb - 0.27 - 0.15 * lisse(0.25, 0.85, u) + 0.022 * Math.sin(u * 7 + 1) + 0.01 * Math.sin(u * 17);
  // Au pied, elle s'arrête avant le pied de lit (on voit le plaid), sauf le coin côté chambre
  // qui pend en queue devant l'arête
  const zPied = (u: number) => Ze + 0.07 - 0.03 * u + 0.012 * Math.sin(u * 11) - 0.2 * lisse(0.68, 1, u);
  const bourrelet = (u: number) => (0.04 + 0.016 * Math.sin(u * 9 + 1) + 0.01 * Math.sin(u * 19 + 2)) * (1 - 0.5 * lisse(0.6, 0.9, u));
  const maillage = nappeEpaisse(
    groupe,
    96,
    124,
    (u, v) => {
      const X = Xb + 0.04 - u * largeur(v);
      const zt = zTete(u);
      const Z = zt + v * (zPied(u) - zt);
      const depuisTete = zt - Z;
      let x: number;
      let y: number;
      let z: number;
      if (X > Xb) {
        // Contre le mur : le surplus remonte et se tasse en bourrelet
        const o = X - Xb;
        x = Xb + o * 0.3;
        y = dessous(Xb, Z) + epaisseur(Xb, Z) + o * 0.9 + 0.012 * crete(Z * 21);
        z = Z;
      } else {
        const cx = Math.max(X, Xe);
        const cz = Math.max(Z, Ze);
        const ox = Math.min(0, X - Xe);
        const oz = Math.min(0, Z - Ze);
        const d = Math.hypot(ox, oz);
        const sup = dessous(cx, cz);
        const th = epaisseur(cx, cz) + 0.01 * lisse(Xb - 0.12, Xb, cx) * crete(cz * 19 + 1);
        if (d < 1e-6) {
          x = X;
          y = sup + th;
          z = Z;
        } else {
          // Retombée : elle s'enroule sur l'arête (matelas arrondi côté chambre, arête du pied de
          // lit au pied), puis pend contre le cadre, plis verticaux par-dessus
          const ux = ox / d;
          const uz = oz / d;
          const wS = ux * ux;
          const wF = uz * uz;
          const profil = (r0: number, yc: number, pont: number) => {
            const R = r0 + th;
            const quart = (R * Math.PI) / 2;
            if (d < quart) return [R * Math.sin(d / R), yc + R * Math.cos(d / R) - MAT, 0];
            const c = d - quart;
            return [R + Math.max(0, pont - R) * lisse(0, 0.09, c), yc - c - MAT, c];
          };
          const [hS, yS, cS] = profil(0.05, 0.51, Xe - L.x0 + 0.022);
          const [hF, yF, cF] = profil(0.02, 0.54, 0);
          const c = wS * cS + wF * cF;
          const pli = wS * pliChute(plisCote, Z, c) + wF * pliChute(plisPied, X, c);
          const hor = wS * hS + wF * hF + pli + 0.012 * lisse(0.12, 0.3, c);
          x = cx + ux * hor;
          z = cz + uz * hor;
          y = sup + wS * yS + wF * yF + pli * 0.6 * lisse(0.05, 0.2, c);
        }
      }
      // Bord du côté de l'oreiller replié en un gros bourrelet irrégulier
      y += bourrelet(u) * Math.exp(-(((depuisTete - 0.08) / 0.065) ** 2)) + 0.018 * Math.exp(-(((depuisTete - 0.2) / 0.05) ** 2)) * crete(u * 23 + 1);
      return [x, y, z];
    },
    // Bleu nuit d'après la photo du lit (33 à 38 en moyenne) : plus clair qu'il n'y paraît, sinon
    // on ne voit plus ses plis
    tissu("#383a41", { roughness: 0.9, sheen: 0.45, sheenRoughness: 0.5, sheenColor: new THREE.Color("#5a5c66"), side: THREE.DoubleSide, normalScale: new THREE.Vector2(0.6, 0.6) }),
    0.022,
    ["u1", "v0", "v1"],
    1.3 / 0.5,
    1.6 / 0.5,
  );
  maillage.userData.garder = true;
  return groupe;
}

/** Froissé fin du coton : la carte de plis, répétée tous les 33 cm (coordonnées en mètres). */
function froisseCoton() {
  const t = froisse().clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.needsUpdate = true;
  return t;
}

/** Applique nos matières à un modèle simulé, d'après le nom de ses matériaux. */
function habiller(o: THREE.Object3D, matieres: Record<string, THREE.Material>) {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    if (!m.isMesh) return;
    const nom = (m.material as THREE.Material).name;
    if (matieres[nom]) m.material = matieres[nom];
    m.castShadow = m.receiveShadow = true;
    m.userData.garder = true;
  });
}

/** Couette simulée dans Blender (une nappe lâchée sur le lit, retenue puis relâchée). */
function couetteSimulee(lit: THREE.Object3D) {
  const modele = enPlace("couette");
  if (!modele) return false;
  const groupe = new THREE.Group();
  groupe.name = "couette";
  habiller(modele, {
    couette: tissu("#383a41", { roughness: 0.9, sheen: 0.45, sheenRoughness: 0.5, sheenColor: new THREE.Color("#5a5c66"), side: THREE.DoubleSide, normalMap: froisseCoton(), normalScale: new THREE.Vector2(0.7, 0.7) }),
  });
  groupe.add(modele);
  lit.add(groupe);
  return true;
}

/** Oreiller simulé (enveloppe gonflée par pression) dans sa taie à moitié retirée. */
function oreillerSimule(scene: THREE.Scene) {
  const modele = enPlace("oreiller");
  if (!modele) return false;
  habiller(modele, {
    taie: tissu("#3b3d46", { roughness: 0.9, side: THREE.DoubleSide, sheen: 0.55, sheenRoughness: 0.5, sheenColor: new THREE.Color("#5f616b"), normalMap: froisseCoton(), normalScale: new THREE.Vector2(0.5, 0.5) }),
    creme: tissu("#ebe5d3", { roughness: 0.95, side: THREE.DoubleSide, sheen: 0.4, sheenColor: new THREE.Color("#fffaf0"), bumpMap: trame(5), bumpScale: 0.05 }),
  });
  objet(scene, "oreiller").add(modele);
  return true;
}

/**
 * Oreiller crème dans sa taie bleu nuit, debout sur sa tranche contre la tête de lit.
 * Un seul paquet : la taie couvre tout l'oreiller sauf un triangle en haut côté chambre, où son
 * ouverture a glissé en biais (on voit le haut crème, 15 cm au bout, rien côté mur). Le coin du
 * fond de la taie, vide, pointe au-dessus de l'oreiller contre le mur.
 *
 * À REMPLACER PAR UN MODÈLE : tout est dans le groupe Three.js `oreiller` (l'objet du parcours,
 * enfant direct de la scène, qu'on touche). Pour mettre à la place un oreiller simulé (glb), ne plus
 * appeler cette fonction et ajouter le modèle à `objet(scene, "oreiller")`.
 */
function oreillerDansSaTaie(scene: THREE.Scene) {
  // Même tirage au sort qu'avant, quoi qu'on change plus haut dans ce fichier
  semer(122737);
  const L = LIT;
  const oreiller = objet(scene, "oreiller");
  const LO = 0.6; // longueur (en travers du lit)
  const HO = 0.42; // hauteur : il tient sur sa grande tranche
  const EP = 0.085; // demi-épaisseur au milieu (un gros oreiller bien garni)
  const SOL = 0.566; // dessus du drap
  const zTeteLit = L.z1 - 0.035; // face avant de la tête de lit
  const zMur = PIECE.p - 0.003;
  const psi = 0.09; // le bout côté chambre avance un peu
  const ex = new THREE.Vector3(-Math.cos(psi), 0, -Math.sin(psi)); // le long, vers la chambre
  const ef = new THREE.Vector3(Math.sin(psi), 0, -Math.cos(psi)); // vers le pied du lit
  const base = new THREE.Vector3(2.29, SOL + 0.014, L.z1 - 0.225); // milieu de la couture du bas
  // Colonne : le bas penche de 40° (posé sur le matelas, il glisse), le haut se redresse contre le
  // mur ; le bout côté chambre, moins tenu, s'affaisse un peu plus.
  const colonne = (s: number, t: number): Trio => {
    const l = ((t + 1) / 2) * HO;
    const affaisse = 0.2 * Math.max(0, s) ** 2;
    const angle = (x: number) => 0.7 + affaisse * lisse(0.12, 0.42, x) - 0.42 * lisse(0.1, 0.38, x);
    let f = 0;
    let y = 0;
    const n = 14;
    const dl = l / n;
    for (let k = 0; k < n; k++) {
      const a = angle((k + 0.5) * dl);
      f -= Math.sin(a) * dl;
      y += Math.cos(a) * dl;
    }
    return [f, y, angle(l)];
  };
  const epais = (s: number, t: number) => {
    const as = Math.min(1, Math.abs(s));
    const at = Math.min(1, Math.abs(t));
    // Bien bombé, coins pincés ; garnissage un peu inégal ; tassé sous son poids en bas
    return EP * Math.pow(1 - as ** 3.5, 0.38) * Math.pow(1 - at ** 3, 0.42) * (1 + 0.07 * Math.sin(4.2 * s + 1) * Math.sin(3.4 * t + 2) + 0.04 * Math.sin(7 * s - 5 * t) + 0.06 * (1 - t) * 0.5);
  };
  const sMin = (a: number, b: number, k: number) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - (h * h * k) / 4;
  };
  const P = new THREE.Vector3();
  /** Point du repère de l'oreiller (s le long, t de bas en haut, n vers l'avant) posé dans la chambre. */
  const point = (s0: number, t0: number, n: number, marge: number): Trio => {
    // Contour d'oreiller : les côtés se creusent au milieu, les coins pointent (« oreilles »)
    const s = s0 * (1 - 0.035 * (1 - Math.min(1, t0 * t0)));
    const t = t0 * (1 - 0.06 * (1 - Math.min(1, s0 * s0)));
    const [f, y, a] = colonne(s, t);
    P.copy(base)
      .addScaledVector(ex, (s * LO) / 2)
      .addScaledVector(ef, f + n * Math.cos(a));
    P.y += y + n * Math.sin(a);
    // Il s'appuie sur l'arête de la tête de lit, puis sur le mur ; il s'écrase sur le matelas
    const zMax = zTeteLit + (zMur - zTeteLit) * lisse(HAUT_TETE - 0.01, HAUT_TETE + 0.035, P.y);
    P.z = sMin(P.z, zMax - marge, 0.02);
    P.x = sMin(P.x, PIECE.l - 0.003 - marge, 0.01);
    const lim = SOL + marge;
    if (P.y < lim + 0.012) P.y = lim + 0.012 * Math.exp(-(lim + 0.012 - P.y) / 0.012);
    return [P.x, P.y, P.z];
  };
  // Oreiller crème : deux faces bombées qui se rejoignent à la couture, rides fines aux coins
  const creme = tissu("#ebe5d3", { roughness: 0.95, side: THREE.DoubleSide, sheen: 0.4, sheenColor: new THREE.Color("#fffaf0"), bumpMap: trame(5), bumpScale: 0.05 });
  for (const face of [1, -1]) {
    nappe(
      oreiller,
      1,
      1,
      36,
      24,
      (a, b) => {
        const s = a * 2 - 1;
        const t = 1 - b * 2;
        const h = epais(s, t);
        let pince = 0;
        // Plis en éventail au coin du haut côté chambre, le seul qui sort de la taie
        const d = Math.hypot(1 - s, 1 - t);
        if (d < 0.7) pince = 0.008 * (1 - d / 0.7) ** 1.5 * Math.min(1, d / 0.1) * Math.max(0, Math.sin(Math.atan2(1 - t, 1 - s) * 7 + 3)) ** 2;
        return point(s, t, face * (h + pince), 0.004);
      },
      creme,
    );
  }
  // Passepoil de la couture (on le voit au bord du haut et au bout côté chambre)
  {
    const tour: Trio[] = [];
    const R = 0.1;
    const coin = (cs: number, ct: number, a0: number) => {
      for (let k = 0; k <= 6; k++) {
        const a = a0 + (k / 6) * (Math.PI / 2);
        tour.push(point(cs * (1 - R) + R * Math.cos(a) * 1.02, ct * (1 - R * 1.5) + R * 1.5 * Math.sin(a) * 1.02, 0, 0.004));
      }
    };
    coin(1, -1, -Math.PI / 2);
    coin(1, 1, 0);
    coin(-1, 1, Math.PI / 2);
    coin(-1, -1, Math.PI);
    tour.push(tour[0]);
    fil(oreiller, tour, 0.0032, creme, 140, 5);
  }
  // Taie : sac plus grand que l'oreiller, fermé côté mur. Son ouverture coupe la face avant en
  // biais, du haut (au quart côté mur) jusqu'au bout côté chambre ; derrière, elle couvre presque tout.
  const navy = tissu("#3b3d46", { roughness: 0.9, side: THREE.DoubleSide, sheen: 0.55, sheenRoughness: 0.5, sheenColor: new THREE.Color("#5f616b"), normalScale: new THREE.Vector2(0.8, 0.8) });
  const T_HAUT = 1.07;
  const T_BAS = 1.05;
  const S_FOND = -1.09;
  const S_BOUT = 1.08;
  const ourletAvant = (t: number) => Math.min(S_BOUT, -0.5 + ((T_HAUT - t) / (T_HAUT - 0.28)) * 1.58);
  const ourletDos = (t: number) => Math.min(S_BOUT, -0.5 + ((T_HAUT - t) / (T_HAUT - 0.8)) * 1.6);
  const rides = Array.from({ length: 20 }, () => {
    const a = entre(0, Math.PI);
    return { x: entre(-0.33, 0.33), y: entre(-0.2, 0.24), c: Math.cos(a), s: Math.sin(a), l: entre(0.05, 0.18), w: entre(0.006, 0.016), h: entre(0.003, 0.009) };
  });
  const pliTaie = (s: number, t: number) => {
    const X = (s * LO) / 2;
    const Y = (t * HO) / 2;
    let r = 0;
    for (const q of rides) {
      const dx = X - q.x;
      const dy = Y - q.y;
      const le = dx * q.c + dy * q.s;
      if (Math.abs(le) > q.l) continue;
      const pe = -dx * q.s + dy * q.c;
      r += q.h * Math.cos(((le / q.l) * Math.PI) / 2) ** 2 * Math.exp(-((pe / q.w) ** 2));
    }
    return r;
  };
  const taie = (u: number, v: number, decal = 0): Trio => {
    const th = u * Math.PI * 2;
    const c = Math.cos(th);
    const sn = Math.sin(th);
    const avant = sn >= 0;
    const sO = avant ? ourletAvant(-c * T_HAUT) : ourletDos(-c * T_HAUT);
    // Fond de la taie : les coins pointent plus loin que le milieu, tiré par l'oreiller bombé
    const sF = S_FOND + 0.05 - 0.08 * c * c;
    const s = sF + v * (sO - sF);
    // Le coin du fond, en haut, est vide et pointe au-dessus de l'oreiller
    const Tt = (c < 0 ? T_HAUT + 0.18 * lisse(-0.72, S_FOND, s) : T_BAS) + 0.04 * Math.min(1, s * s) - 0.02;
    const t = -c * Tt;
    const h = epais(s, t);
    // Tissu lâche : plus d'ampleur là où l'oreiller est mince, et le long de l'ourlet qui se soulève
    const lache = 0.009 + 0.008 * (1 - h / EP) + pliTaie(s, t) * (0.6 + 0.6 * Math.max(0, s)) + (avant ? 0.007 * Math.exp(-(((sO - s) / 0.06) ** 2)) : 0);
    // Au bout côté chambre, sous l'ouverture, la taie dépasse l'oreiller et ses deux épaisseurs
    // se rejoignent : le bout de l'oreiller n'est visible qu'en haut
    const pince = 1 - 0.92 * lisse(1.0, S_BOUT, s) * lisse(0.3, -0.1, t);
    const amp = Math.sign(sn) * Math.pow(Math.abs(sn), 0.2) * pince;
    return point(s, t, amp * (h + (lache + decal) * lisse(sF, -1.0, s)), 0);
  };
  tubeParam(oreiller, 64, 40, taie, navy, 2.6, 1.8);
  // Ourlet de l'ouverture : un petit bourrelet cousu le long du bord
  const bord: Trio[] = [];
  for (let k = 0; k < 30; k++) bord.push(taie(0.2 + (k / 30) * 0.3, 1, 0.0025));
  fil(oreiller, bord, 0.0028, navy, 60, 5);
  // Étiquette cousue (rouge et bleue) qui sort de la couture du haut, dans la partie crème
  const etiquette = texture(64, 96, (c, l, h) => {
    c.fillStyle = "#f4f1ea";
    c.fillRect(0, 0, l, h);
    c.fillStyle = "#b52a32";
    c.fillRect(0, 0, l, h * 0.42);
    c.fillStyle = "#2c4585";
    c.fillRect(0, h * 0.42, l, h * 0.2);
    c.fillStyle = "#6a6a6a";
    for (let k = 0; k < 4; k++) c.fillRect(8, h * 0.7 + k * 6, l - 16 - k * 6, 2);
  });
  const sE = 0.05;
  const tE = 0.9;
  const pE = new THREE.Vector3(...point(sE, tE, epais(sE, tE) + 0.003, 0.004));
  const pS = new THREE.Vector3(...point(sE + 0.03, tE, epais(sE + 0.03, tE) + 0.003, 0.004));
  const pT = new THREE.Vector3(...point(sE, tE + 0.03, epais(sE, tE + 0.03) + 0.003, 0.004));
  const nE = new THREE.Vector3().crossVectors(pS.clone().sub(pE), pT.clone().sub(pE)).normalize();
  if (nE.z > 0) nE.negate();
  const lab = maille(oreiller, new THREE.PlaneGeometry(0.024, 0.036), new THREE.MeshStandardMaterial({ map: etiquette, roughness: 0.8 }), [pE.x, pE.y, pE.z], undefined, false);
  lab.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nE);
  lab.rotateZ(0.3);
  return oreiller;
}

export function construireLit(scene: THREE.Scene, telephone: boolean) {
  const { p } = PIECE;
  const blancMeuble = mat("#f7f6f3", { roughness: 0.42 });
  // Alu brossé des profils (les reflets viennent de l'environnement de la pièce)
  const alu = mat("#c6c9cd", { metalness: 0.7, roughness: 0.35 });
  const aluSombre = mat("#9da1a6", { metalness: 0.7, roughness: 0.42 });
  const A = ARMOIRE;

  // ——— Armoire : caisson, porte miroir coulissante ———
  const armoire = objet(scene, "armoire");
  const xi = A.x0 + 0.07; // façade du caisson (derrière les rails)
  pave(armoire, [xi, A.x1], [0, A.h], [A.z0, A.z0 + 0.02], blancMeuble);
  // Flanc côté lit : il tourne le dos à la fenêtre, le projecteur ne l'éclaire jamais ; sans
  // ombre reçue, pas d'acné d'ombre possible
  pave(armoire, [xi, A.x1], [0, A.h], [A.z1 - 0.02, A.z1], blancMeuble).receiveShadow = false;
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
  // Traces légères sur le miroir : voiles flous irréguliers, traînées de chiffon en diagonale,
  // bouts de doigts ovales près du bord où l'on pousse la porte, poussière en bas
  const traces = texture(
    512,
    1536,
    (g, L2, H2) => {
      g.fillStyle = "#000";
      g.fillRect(0, 0, L2, H2);
      // Les traces d'ensemble sont dessinées à demi-échelle (toile de 256 × 768)
      g.save();
      g.scale(2, 2);
      const l = L2 / 2;
      const h = H2 / 2;
      // Une tache = un amas de petits ovales flous tournés au hasard (jamais un disque net)
      const ovale = (x: number, y: number, rx: number, ry: number, rot: number, a: number) => {
        g.save();
        g.translate(x, y);
        g.rotate(rot);
        g.scale(1, ry / rx);
        const d = g.createRadialGradient(0, 0, 0, 0, 0, rx);
        d.addColorStop(0, `rgba(255,255,255,${a})`);
        d.addColorStop(0.6, `rgba(255,255,255,${a * 0.45})`);
        d.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = d;
        g.fillRect(-rx, -rx, 2 * rx, 2 * rx);
        g.restore();
      };
      const tache = (x: number, y: number, r: number, a: number) => {
        const n = 3 + Math.floor(entre(0, 4));
        for (let k = 0; k < n; k++) ovale(x + entre(-r, r) * 0.6, y + entre(-r, r) * 0.6, r * entre(0.4, 0.9), r * entre(0.15, 0.5), entre(0, Math.PI), a * entre(0.4, 1));
      };
      for (let k = 0; k < 22; k++) tache(entre(0, l), entre(0, h), entre(14, 50), entre(0.05, 0.14));
      // Bouts de doigts : petits ovales serrés, par groupes de 3 ou 4, à hauteur de main
      for (let k = 0; k < 4; k++) {
        const x0 = entre(l * 0.8, l * 0.95);
        const y0 = entre(h * 0.4, h * 0.62);
        const rot = entre(-0.5, 0.5);
        for (let d = 0; d < 4; d++) ovale(x0 + Math.sin(rot) * d * 9 + entre(-2, 2), y0 + Math.cos(rot) * d * 9 + entre(-2, 2), entre(4, 6), entre(2.6, 3.6), rot + entre(-0.3, 0.3), entre(0.3, 0.55));
      }
      // Traînées de chiffon : bandes droites floues, en diagonale, de longueurs inégales
      g.filter = "blur(4px)";
      for (let k = 0; k < 5; k++) {
        const x0 = entre(l * 0.05, l * 0.8);
        const y0 = entre(h * 0.2, h * 0.8);
        const ang = entre(-0.9, -0.4);
        const long = entre(60, 160);
        for (let j = 0; j < 5; j++) {
          g.strokeStyle = `rgba(255,255,255,${entre(0.03, 0.07)})`;
          g.lineWidth = entre(2, 7);
          g.beginPath();
          const ox = x0 + j * entre(3, 7);
          const oy = y0 + j * entre(1, 4);
          g.moveTo(ox, oy);
          g.lineTo(ox + Math.cos(ang) * long * entre(0.6, 1), oy + Math.sin(ang) * long * entre(0.6, 1));
          g.stroke();
        }
      }
      g.filter = "none";
      const bas = g.createLinearGradient(0, h, 0, h * 0.8);
      bas.addColorStop(0, "rgba(255,255,255,0.3)");
      bas.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = bas;
      g.fillRect(0, h * 0.8, l, h * 0.2);
      g.restore();
      // Panneaux du haut, côté fenêtre (photo des miroirs) : éclaboussures blanches séchées et
      // taches floues, surtout entre 1,2 et 1,8 m. 680 px par mètre ; y = 0 en haut de la glace.
      const yDe = (m: number) => (2.315 - m) * (H2 / 2.26);
      // Taches floues (environ 5 % une fois la glace posée)
      for (let k = 0; k < 9; k++) {
        const cx = entre(10, L2 * 0.62);
        const cy = entre(yDe(2.2), yDe(1.22));
        const r = entre(20, 64);
        for (let j = 0; j < 3; j++) ovale(cx + entre(-r, r) * 0.5, cy + entre(-r, r) * 0.4, r * entre(0.5, 1), r * entre(0.25, 0.6), entre(0, Math.PI), entre(0.12, 0.22));
      }
      // Gouttes séchées : un point plus blanc sur le bord (le calcaire se dépose en anneau), par
      // grappes, quelques-unes avec une coulure vers le bas
      const goutte = (x: number, y: number, r: number, a: number) => {
        const d = g.createRadialGradient(x, y, 0, x, y, r);
        d.addColorStop(0, `rgba(255,255,255,${a * 0.55})`);
        d.addColorStop(0.7, `rgba(255,255,255,${a})`);
        d.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = d;
        g.beginPath();
        g.ellipse(x, y, r, r * entre(0.75, 1), entre(0, Math.PI), 0, Math.PI * 2);
        g.fill();
        if (entre(0, 1) > 0.78) {
          const lg = entre(6, 24);
          const cou = g.createLinearGradient(x, y, x, y + lg);
          cou.addColorStop(0, `rgba(255,255,255,${a * 0.7})`);
          cou.addColorStop(1, "rgba(255,255,255,0)");
          g.fillStyle = cou;
          g.fillRect(x - r * 0.35, y, r * 0.7, lg);
        }
      };
      for (let k = 0; k < 10; k++) {
        const cx = entre(20, L2 * 0.6);
        const cy = entre(yDe(1.78), yDe(1.25));
        const etendue = entre(25, 90);
        const n = 8 + Math.floor(entre(0, 18));
        for (let j = 0; j < n; j++) {
          const r = entre(0, 1) ** 2;
          goutte(cx + entre(-1, 1) * etendue, cy + entre(-1, 1) * etendue * 0.7, 1.2 + r * 4.5, entre(0.35, 0.75));
        }
      }
      for (let k = 0; k < 40; k++) goutte(entre(5, L2 * 0.7), entre(yDe(2.25), yDe(1.15)), entre(1, 3), entre(0.25, 0.6));
      // Traînée blanche le long de la traverse du haut (1,8 m), comme sur la photo
      g.filter = "blur(3px)";
      g.strokeStyle = "rgba(255,255,255,0.35)";
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(L2 * 0.04, yDe(1.8) + 9);
      g.bezierCurveTo(L2 * 0.2, yDe(1.8) + 14, L2 * 0.35, yDe(1.8) + 6, L2 * 0.55, yDe(1.8) + 11);
      g.stroke();
      g.filter = "none";
    },
    false,
  );
  const voile = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, transparent: true, alphaMap: traces, opacity: 0.26, depthWrite: false });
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
  // Verre légèrement dépoli : il voile le linge et prend un reflet laiteux de la pièce
  const verre = new THREE.MeshPhysicalMaterial({ color: "#f1f4f5", transparent: true, opacity: 0.45, roughness: 0.5, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.08, depthWrite: false });
  // Du bas vers le haut (photos de la penderie et des étagères) : du vrac, jamais rangé en magasin.
  // Chaque tiroir : 6 à 8 choses de 2 à 8 cm de haut, des vêtements pliés de travers ou chiffonnés,
  // des pochettes, des chaussettes roulées, une petite boîte, un câble… Couleurs vives désaturées.
  type Chose =
    | { t: "plie"; c: string; l: number; p: number; ep: number; dessus?: { c: string; ep: number } }
    | { t: "pochette"; c: string; l: number; p: number; h: number; zip: string }
    | { t: "chaussettes"; c: string; r: number }
    | { t: "boite"; c: string; bande: string; l: number; p: number; h: number }
    | { t: "flacon"; c: string; bouchon: string; r: number; h: number }
    | { t: "cable"; c: string; r: number };
  const contenus: { choses: Chose[]; froisses: string[]; carte?: string }[] = [
    {
      choses: [
        { t: "plie", c: "#e4e1da", l: 0.26, p: 0.19, ep: 0.032, dessus: { c: "#b8bcc2", ep: 0.026 } },
        { t: "plie", c: "#4b5a70", l: 0.24, p: 0.18, ep: 0.028 },
        { t: "chaussettes", c: "#e9e7e2", r: 0.034 },
        { t: "chaussettes", c: "#2b2c31", r: 0.031 },
        { t: "pochette", c: "#8f3a41", l: 0.2, p: 0.12, h: 0.042, zip: "#1d1d20" },
        { t: "boite", c: "#f1efe9", bande: "#3f6fa6", l: 0.12, p: 0.08, h: 0.05 },
        { t: "plie", c: "#c9c3b6", l: 0.3, p: 0.22, ep: 0.028 },
      ],
      froisses: ["#d6d2c9", "#56677d"],
    },
    {
      choses: [
        { t: "plie", c: "#e8e5df", l: 0.27, p: 0.2, ep: 0.03, dessus: { c: "#a23d44", ep: 0.024 } },
        { t: "plie", c: "#2a3140", l: 0.25, p: 0.19, ep: 0.034 },
        { t: "flacon", c: "#2f5583", bouchon: "#c9ccd0", r: 0.024, h: 0.14 },
        { t: "chaussettes", c: "#c9c5bd", r: 0.033 },
        { t: "cable", c: "#1b1b1e", r: 0.05 },
        { t: "plie", c: "#6f7f63", l: 0.22, p: 0.16, ep: 0.025 },
        { t: "plie", c: "#d8d4cc", l: 0.3, p: 0.22, ep: 0.03 },
      ],
      froisses: ["#222327", "#8b96a6"],
    },
    {
      choses: [
        { t: "plie", c: "#202125", l: 0.27, p: 0.2, ep: 0.035, dessus: { c: "#2c3345", ep: 0.03 } },
        { t: "pochette", c: "#1f1f22", l: 0.22, p: 0.13, h: 0.045, zip: "#c9ccd0" },
        { t: "boite", c: "#c9a64e", bande: "#2a2a2d", l: 0.1, p: 0.07, h: 0.04 },
        { t: "chaussettes", c: "#3d4a63", r: 0.032 },
        { t: "chaussettes", c: "#e2dfd8", r: 0.03 },
        { t: "plie", c: "#6b7a8c", l: 0.25, p: 0.18, ep: 0.03 },
        { t: "plie", c: "#1d2232", l: 0.3, p: 0.22, ep: 0.034 },
      ],
      froisses: ["#e6e3dd", "#2a2b30"],
    },
    {
      choses: [
        { t: "plie", c: "#7c8a9c", l: 0.27, p: 0.2, ep: 0.035, dessus: { c: "#c4c8cd", ep: 0.03 } },
        { t: "plie", c: "#2a3350", l: 0.25, p: 0.18, ep: 0.03 },
        { t: "pochette", c: "#3a5f8a", l: 0.19, p: 0.11, h: 0.04, zip: "#e8e6e0" },
        { t: "boite", c: "#f3f1ec", bande: "#4f9a6a", l: 0.11, p: 0.075, h: 0.035 },
        { t: "cable", c: "#efeee9", r: 0.045 },
        { t: "chaussettes", c: "#e9e7e2", r: 0.032 },
        { t: "plie", c: "#d9d6d0", l: 0.28, p: 0.21, ep: 0.03 },
      ],
      froisses: ["#a5444a", "#e8e6e0"],
      carte: "#e0be3c",
    },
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
    // Le contenu, en vrac : chaque chose posée au hasard (surtout devant, contre la vitre, là où
    // on la voit), sans se chevaucher ; puis un vêtement chiffonné jeté par-dessus, qui épouse ce
    // qu'il recouvre (aucun point au-dessus du vide)
    const lim = { x: [xi + 0.016, A.x1 - 0.062] as [number, number], z: [za + 0.017, zb - 0.017] as [number, number] };
    const fond = y + 0.012;
    type Empreinte = { x: number; z: number; hl: number; hp: number; rot: number; haut: number };
    const empreintes: Empreinte[] = [];
    const placer = (l: number, pr: number, devant: number): [number, number, number] | null => {
      for (let essai = 0; essai < 50; essai++) {
        const rot = entre(-0.45, 0.45) + (entre(0, 1) > 0.75 ? Math.PI / 2 : 0);
        const hx = Math.abs(Math.cos(rot) * l) / 2 + Math.abs(Math.sin(rot) * pr) / 2 + 0.003;
        const hz = Math.abs(Math.sin(rot) * l) / 2 + Math.abs(Math.cos(rot) * pr) / 2 + 0.003;
        const x0 = lim.x[0] + hx;
        const x1 = Math.min(lim.x[1] - hx, lim.x[0] + devant + hx);
        const z0 = lim.z[0] + hz;
        const z1 = lim.z[1] - hz;
        if (x1 < x0 || z1 < z0) continue;
        // Plutôt contre la vitre
        const x = x0 + (x1 - x0) * entre(0, 1) ** 1.6;
        const z = entre(z0, z1);
        const r = Math.hypot(l, pr) / 2;
        if (empreintes.every((e) => Math.hypot(e.x - x, e.z - z) > (Math.hypot(e.hl, e.hp) + r) * 0.72)) return [x, z, rot];
      }
      return null;
    };
    const support = (x: number, z: number) => {
      let h = 0;
      for (const e of empreintes) {
        const dx = x - e.x;
        const dz = z - e.z;
        const c = Math.cos(e.rot);
        const s = Math.sin(e.rot);
        const d = Math.min(e.hl - Math.abs(dx * c - dz * s), e.hp - Math.abs(dx * s + dz * c));
        h = Math.max(h, (e.haut + 0.003) * lisse(-0.028, 0.002, d));
      }
      return fond + h;
    };
    const { choses, froisses, carte } = contenus[i];
    for (const ch of choses) {
      if (ch.t === "plie") {
        const q = placer(ch.l, ch.p, 0.3);
        if (!q) continue;
        const [x, z, rot] = q;
        plie(t, x, fond, z, ch.l, ch.ep, ch.p, tissu(ch.c, { roughness: 0.95, side: THREE.DoubleSide }), rot);
        let haut = ch.ep;
        if (ch.dessus) {
          // Le second, plus petit, posé de travers sur le premier
          const r2 = rot + entre(-0.3, 0.3);
          plie(t, x + entre(-0.015, 0.015), fond + ch.ep * 0.9, z + entre(-0.015, 0.015), ch.l * 0.92, ch.dessus.ep, ch.p * 0.92, tissu(ch.dessus.c, { roughness: 0.95, side: THREE.DoubleSide }), r2);
          haut += ch.dessus.ep * 0.9;
        }
        empreintes.push({ x, z, hl: ch.l / 2, hp: ch.p / 2, rot, haut: haut * 1.04 });
      } else if (ch.t === "pochette") {
        const q = placer(ch.l, ch.p, 0.32);
        if (!q) continue;
        const [x, z, rot] = q;
        // Pochette souple en nylon : un coussin plat, sa fermeture éclair sur le dessus, le curseur
        const geo = new THREE.SphereGeometry(1, 22, 12);
        const pp = geo.attributes.position as THREE.BufferAttribute;
        const v3 = new THREE.Vector3();
        const e = (u: number, k: number) => Math.sign(u) * Math.pow(Math.abs(u), k);
        for (let k = 0; k < pp.count; k++) {
          v3.fromBufferAttribute(pp, k);
          const X = e(v3.x, 0.28);
          const Z = e(v3.z, 0.32);
          const Y = e(v3.y, 0.55) * (1 - 0.35 * X * X * Z * Z);
          pp.setXYZ(k, (X * ch.l) / 2, ((Y + 1) * ch.h) / 2, (Z * ch.p) / 2);
        }
        geo.computeVertexNormals();
        const g = new THREE.Group();
        g.position.set(x, fond, z);
        g.rotation.y = rot;
        t.add(g);
        maille(g, geo, tissu(ch.c, { roughness: 0.62, sheen: 0.3 }), [0, 0, 0]);
        pave(g, [-ch.l / 2 + 0.012, ch.l / 2 - 0.012], [ch.h * 0.985, ch.h * 0.985 + 0.0018], [-0.0035, 0.0035], mat(ch.zip, { roughness: 0.5 }), false);
        pave(g, [ch.l / 2 - 0.04, ch.l / 2 - 0.028], [ch.h * 0.99, ch.h * 0.99 + 0.003], [-0.005, 0.005], mat("#b9bcc0", { metalness: 0.8, roughness: 0.35 }), false);
        empreintes.push({ x, z, hl: ch.l / 2, hp: ch.p / 2, rot, haut: ch.h });
      } else if (ch.t === "chaussettes") {
        const q = placer(ch.r * 2.2, ch.r * 1.8, 0.28);
        if (!q) continue;
        const [x, z, rot] = q;
        // Une paire roulée en boule : aplatie, le revers retourné fait un bourrelet
        const geo = new THREE.SphereGeometry(1, 16, 10);
        const pp = geo.attributes.position as THREE.BufferAttribute;
        const v3 = new THREE.Vector3();
        for (let k = 0; k < pp.count; k++) {
          v3.fromBufferAttribute(pp, k);
          const bour = 1 + 0.12 * Math.exp(-(((v3.x - 0.35) / 0.18) ** 2));
          pp.setXYZ(k, v3.x * ch.r * 1.15 * bour, (v3.y * 0.72 + 0.72) * ch.r * bour, v3.z * ch.r * 0.92 * bour);
        }
        geo.computeVertexNormals();
        maille(t, geo, tissu(ch.c, { roughness: 0.96 }), [x, fond, z], [0, rot, 0]);
        empreintes.push({ x, z, hl: ch.r * 1.15, hp: ch.r * 0.92, rot, haut: ch.r * 1.44 });
      } else if (ch.t === "boite") {
        const q = placer(ch.l, ch.p, 0.3);
        if (!q) continue;
        const [x, z, rot] = q;
        // Petite boîte en carton imprimée (bande de couleur et quelques lignes de texte)
        const impr = texture(128, 96, (gg, l, h) => {
          gg.fillStyle = ch.c;
          gg.fillRect(0, 0, l, h);
          gg.fillStyle = ch.bande;
          gg.fillRect(0, h * 0.62, l, h * 0.22);
          gg.fillRect(l * 0.1, h * 0.12, l * 0.36, h * 0.2);
          gg.fillStyle = "rgba(40,40,45,0.55)";
          for (let k = 0; k < 3; k++) gg.fillRect(l * 0.1, h * (0.38 + k * 0.07), l * (0.6 - k * 0.12), 2);
        });
        const carton = mat(ch.c, { roughness: 0.7 });
        const dessus = new THREE.MeshStandardMaterial({ map: impr, roughness: 0.6 });
        const bx = arrondi(t, [-ch.l / 2, ch.l / 2], [0, ch.h], [-ch.p / 2, ch.p / 2], 0.0015, carton);
        bx.position.set(x, fond, z);
        bx.rotation.y = rot;
        const face = maille(t, new THREE.PlaneGeometry(ch.l - 0.004, ch.p - 0.004), dessus, [x, fond + ch.h + 0.0004, z], undefined, false);
        face.rotation.order = "YXZ";
        face.rotation.set(-Math.PI / 2, rot, 0);
        empreintes.push({ x, z, hl: ch.l / 2, hp: ch.p / 2, rot, haut: ch.h });
      } else if (ch.t === "flacon") {
        const q = placer(ch.h, ch.r * 2, 0.3);
        if (!q) continue;
        const [x, z, rot] = q;
        // Déodorant couché : corps, épaulement, capuchon
        const g = new THREE.Group();
        g.position.set(x, fond + ch.r, z);
        g.rotation.y = rot;
        t.add(g);
        cylindre(g, ch.r, ch.r, ch.h * 0.78, mat(ch.c, { metalness: 0.5, roughness: 0.35 }), [-ch.h * 0.11, 0, 0], 20, [0, 0, Math.PI / 2]);
        cylindre(g, ch.r * 0.92, ch.r * 0.92, ch.h * 0.22, mat(ch.bouchon, { roughness: 0.4 }), [ch.h * 0.39, 0, 0], 20, [0, 0, Math.PI / 2]);
        empreintes.push({ x, z, hl: ch.h / 2, hp: ch.r, rot, haut: ch.r * 2 });
      } else {
        const q = placer(ch.r * 2.2, ch.r * 2, 0.3);
        if (!q) continue;
        const [x, z] = q;
        // Câble enroulé en boucles lâches, posé sur ce qu'il y a dessous
        const pts: Trio[] = [];
        const tours = 2.4;
        for (let k = 0; k <= 46; k++) {
          const a = (k / 46) * tours * Math.PI * 2;
          const r = ch.r * (1 + 0.18 * Math.sin(a * 1.7 + i) + 0.08 * Math.sin(a * 4.3));
          const px = x + r * Math.cos(a) + 0.004 * Math.sin(k);
          const pz = z + r * 0.85 * Math.sin(a);
          pts.push([px, support(px, pz) + 0.0028 + 0.002 * (k / 46), pz]);
        }
        fil(t, pts, 0.0022, mat(ch.c, { roughness: 0.5 }), 90, 5);
        empreintes.push({ x, z, hl: ch.r * 1.2, hp: ch.r, rot: 0, haut: 0.007 });
      }
    }
    // Le vêtement chiffonné jeté par-dessus (il épouse les choses qu'il recouvre)
    froisses.forEach((c, k) => linge(t, xi + entre(0.13, 0.22), za + (k ? entre(0.42, 0.52) : entre(0.12, 0.3)), support, entre(0.3, 0.38), entre(0.22, 0.28), entre(-1.2, 1.2), tissu(c, { roughness: 0.95, side: THREE.DoubleSide }), entre(0.018, 0.03), lim, 21));
    // La carte jaune, posée de travers sur ce qui dépasse le plus
    if (carte) {
      const cx = xi + 0.09;
      const cz = za + entre(0.35, 0.5);
      const b = pave(t, [-0.0428, 0.0428], [0, 0.0008], [-0.027, 0.027], mat(carte, { roughness: 0.4 }), false);
      b.position.set(cx, support(cx, cz) + 0.012, cz);
      b.rotation.set(0.12, 0.6, -0.08);
    }
    tiroirs.add(t);
  }

  semer(79286);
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
  // Vêtements sombres sur l'étagère : une pile pliée de travers, un t-shirt froissé jeté dessus,
  // et un pan qui retombe sur le tiroir du haut (jamais de noir pur : on perdrait les plis)
  const noirs = ["#1d1d20", "#25262b", "#1f2431"].map((c) => tissu(c, { roughness: 0.96, side: THREE.DoubleSide }));
  let yPile = 0.778;
  for (const [k, dx, dz, l, ep, pr, r] of [
    [0, 0.0, 0.0, 0.38, 0.036, 0.31, 0.05],
    [2, -0.02, 0.02, 0.35, 0.03, 0.28, -0.12],
    [1, 0.015, -0.015, 0.34, 0.04, 0.3, 0.16],
  ]) {
    plie(penderie, xi + 0.25 + dx, yPile, 1.26 + dz, l, ep, pr, noirs[k], r);
    yPile += ep * 0.9;
  }
  linge(penderie, xi + 0.22, 1.27, yPile - 0.004, 0.36, 0.3, 0.7, noirs[1], 0.03, { x: [xi - 0.005, A.x1 - 0.02], z: [1.03, A.z1 - 0.022] }, 23);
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
    plie(penderie, xi + 0.22 + dx, yp, 1.31 + dz, l, ep, pr, tissu(c, { roughness: 0.95 }), r);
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
  const pullCreme = tissu("#e4dccb", { roughness: 0.96, side: THREE.DoubleSide, normalMap: tricotCreme, normalScale: new THREE.Vector2(1.2, 1.2), sheen: 0.5, sheenColor: new THREE.Color("#fff6e6") });
  // rentre : les manches tombent un peu devant le corps au lieu de pendre au bord
  type Habit = { x: number; dz?: number; m: THREE.Material; larg: number; long: number; ep: number; manche: number; brasLarg: number; graine: number; tuile: number; revers?: boolean; fin?: boolean; rentre?: number };
  const habits: Habit[] = [
    // Le pull crème (derrière le gros pull noir, fait à part plus bas), plus long : il dépasse en bas
    // et à droite
    { x: xr0 + 0.15, dz: 0.06, m: pullCreme, larg: 0.45, long: 0.9, ep: 0.05, manche: 0.76, brasLarg: 0.068, graine: 3.1, tuile: 0.12, revers: true, fin: true },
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
      const z0 = zc + (h.dz ?? 0) + cote * (W / 2 - 0.02 - (h.rentre ?? 0));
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

  // ——— Le gros pull noir sur son cintre (photo de la penderie) ———
  // Large et court, épaules tombantes : corps de 52 × 60 cm dont un bord-côte de 6 cm resserré,
  // deux manches de 60 cm qui pendent devant les côtés du corps (la gauche un peu écartée), poignets
  // et col rond roulé en côtes. Les épaules suivent les bras du cintre (−12°), puis tombent au-delà.
  // Grosse maille : gris très foncé (#1d1d20, jamais du noir, on perdrait le relief), reflet gris.
  {
    const pull = tissu("#1d1d20", { roughness: 0.95, side: THREE.DoubleSide, normalMap: tricotNoir, normalScale: new THREE.Vector2(1.2, 1.2), sheen: 1, sheenRoughness: 0.42, sheenColor: new THREE.Color("#70747f") });
    const px = xr0 + 0.08;
    const pz = zc - 0.015;
    cintre(px, 0, pz - zc);
    const D = 0.26; // demi-largeur du corps
    const LONG = 0.6;
    const BORD = 0.06; // bord-côte du bas
    const EP = 0.03; // demi-épaisseur du corps : deux couches de grosse maille
    const g = 1.3;
    const yBas = yBras(0) + 0.009 - LONG;
    /** Haut du pull : posé sur les bras du cintre, puis l'épaule tombe au-delà de leur bout. */
    const epaule = (dz: number) => {
      const a = Math.abs(dz);
      if (a <= 0.2) return yBras(dz) + 0.009;
      const t = a - 0.2;
      return yBras(0.2) + 0.009 - 0.9 * t - 6 * t * t;
    };
    const onde = (dz: number) => 0.007 * Math.sin(dz * 11 + g) + 0.004 * Math.sin(dz * 27 + 2 * g);
    const col = (dz: number) => Math.max(0, 1 - (dz / 0.1) ** 2);
    const largeur = (v: number) => D * (1 - 0.03 * v);
    /** Demi-épaisseur du corps à la largeur dz, à la hauteur relative v (0 en haut, 1 au bord-côte). */
    const epais = (dz: number, v: number) => {
      let b = EP * lisse(0, 0.14, v) * (1 + 0.2 * v) + 0.028 * col(dz) * (1 - lisse(0, 0.3, v));
      b *= 1 + 0.25 * lisse(0.78, 1, v); // la maille blouse au-dessus du bord-côte
      return b * (1 + 0.18 * crete(dz * 9 + g + v * 2) * v);
    };
    /** Plis verticaux qui s'ouvrent vers le bas, et deux plis en biais partis des bouts du cintre. */
    const pli = (dz: number, v: number) => {
      let r = (0.6 * crete(dz * 17 + g) + 0.4 * crete(dz * 29 + 2 * g)) * 0.01 * (0.4 + v) * lisse(0.04, 0.35, v);
      for (const k of [-1, 1]) {
        const d = dz - k * (0.19 - 0.24 * v);
        r += 0.007 * Math.exp(-((d / 0.022) ** 2)) * lisse(0, 0.06, v) * (1 - lisse(0.3, 0.55, v));
      }
      return r;
    };
    /** Avancée du devant du corps (vers la chambre) : deux couches presque plates, bords arrondis. */
    const devant = (dz: number, v: number) => epais(dz, v) * Math.pow(Math.max(0, 1 - (dz / largeur(v)) ** 2), 0.15) + pli(dz, v);
    // Corps : tube aplati, le devant (−x, côté chambre) et le dos se rejoignent sur l'épaule ;
    // l'encolure descend devant ; en bas, la maille se resserre sur le bord-côte
    tubeParam(
      penderie,
      44,
      30,
      (u, v) => {
        const th = u * Math.PI * 2;
        const c = Math.cos(th);
        const sn = Math.sin(th);
        const serre = lisse(0.93, 1, v);
        const dz = largeur(v) * (1 - 0.1 * serre) * c + 0.006 * Math.sin(v * 3 + g) * v;
        const yh = epaule(dz);
        let y = yh + v * (yBas + BORD + onde(dz) - yh);
        if (sn > 0) y -= 0.04 * col(dz) * Math.sqrt(sn) * (1 - v);
        const b = epais(dz, v) * (1 - 0.22 * serre);
        const x = px - b * Math.sign(sn) * Math.pow(Math.abs(sn), 0.3) - pli(dz, v) + 0.008 * Math.sin(Math.PI * v) * Math.sin(g);
        return [x, y, pz + dz];
      },
      pull,
      (4.2 * D) / 0.13,
      LONG / 0.13,
    );
    // Bord-côte : plus étroit, côtes plus serrées, bord du bas un peu roulé
    tubeParam(
      penderie,
      44,
      5,
      (u, v) => {
        const th = u * Math.PI * 2;
        const c = Math.cos(th);
        const sn = Math.sin(th);
        const dz = largeur(1) * 0.9 * (1 - 0.012 * v) * c + 0.006 * Math.sin(3 + g);
        const y = yBas + onde(dz) + (1 - v) * BORD;
        const b = EP * 0.95 * (1 + 0.25 * lisse(0.7, 1, v)) * (1 + 0.1 * crete(dz * 9 + g));
        return [px - b * Math.sign(sn) * Math.pow(Math.abs(sn), 0.3) - pli(dz, 1) * 0.8, y, pz + dz];
      },
      pull,
      (3.8 * D) / 0.075,
      BORD / 0.075,
    );
    // Manches : la couture du haut suit l'épaule, du bout du cintre jusqu'au-delà du corps ; elles
    // pendent devant les côtés du corps, posées contre lui, se tassent au-dessus du poignet
    const vCorps = (dz: number, y: number) => borne((epaule(dz) - y) / (epaule(dz) - (yBas + BORD + onde(dz))), 0, 1);
    const appui = (cz: number, r: number, y: number) => {
      let m = 0;
      for (const k of [-0.85, -0.45, 0, 0.45, 0.85]) {
        const dz = cz + k * r;
        if (Math.abs(dz) >= D) continue;
        m = Math.max(m, devant(dz, vCorps(dz, y)));
      }
      return m;
    };
    for (const cote of [-1, 1]) {
      const ecartee = cote < 0; // côté miroir : elle pend un peu de côté
      const gm = g + cote * 1.7;
      const zi = cote * (D - 0.13);
      const zo = cote * (D + 0.02);
      const zH = (zi + zo) / 2;
      const rH = Math.abs(zo - zi) / 2;
      const zP = cote * (D - 0.055) + (ecartee ? cote * 0.025 : 0);
      const LM = 0.6;
      const yH = epaule(zH);
      const yB = yH - LM;
      const centreZ = (v: number) => zH + (zP - zH) * lisse(0, 0.3, v) + cote * (ecartee ? 0.05 : 0.012) * v * v;
      const largeurM = (v: number) => {
        let r = rH + (0.072 - rH) * lisse(0, 0.22, v);
        r *= (1 - 0.2 * lisse(0.3, 1, v)) * (1 - 0.18 * lisse(0.93, 1, v));
        return r * (1 + 0.1 * crete(v * 26 + gm) * lisse(0.65, 0.93, v));
      };
      const epaisM = (v: number) => (0.0015 + 0.019 * lisse(0, 0.16, v)) * (1 + 0.35 * lisse(0.7, 0.93, v) * (0.6 + 0.4 * crete(v * 21 + 2 * gm))) * (1 - 0.15 * lisse(0.93, 1, v));
      const centreX = (v: number, cz: number, r: number, e: number) => px - appui(cz, r, yH + v * (yB - yH)) - e - 0.003 - 0.006 * Math.sin(v * 2.5 + gm) * v;
      tubeParam(
        penderie,
        16,
        30,
        (u, v) => {
          const th = u * Math.PI * 2;
          const c = Math.cos(th);
          const sn = Math.sin(th);
          const cz = centreZ(v);
          const r = largeurM(v);
          const e = epaisM(v);
          const z = cz + r * c;
          // En haut, la couture suit la pente de l'épaule ; plus bas, la manche pend d'aplomb
          const y = yH + v * (yB - yH) + (epaule(z) + 0.004 - yH) * (1 - lisse(0, 0.35, v));
          const x = centreX(v, cz, r, e) - e * Math.sign(sn) * Math.pow(Math.abs(sn), 0.5);
          return [x, y, pz + z];
        },
        pull,
        (2.2 * 0.072) / 0.13,
        LM / 0.13,
      );
      // Poignet en côtes serrées, 6 cm
      const czB = centreZ(1);
      const cxB = centreX(1, czB, largeurM(1), epaisM(1));
      tubeParam(
        penderie,
        16,
        5,
        (u, v) => {
          const th = u * Math.PI * 2;
          const sn = Math.sin(th);
          const r = 0.047 * (1 - 0.03 * v);
          const e = 0.016 * (1 + 0.25 * lisse(0.7, 1, v));
          const z = czB + cote * (ecartee ? 0.006 : 0.0015) * v + r * Math.cos(th);
          return [cxB - e * Math.sign(sn) * Math.pow(Math.abs(sn), 0.5), yB - v * 0.06, pz + z];
        },
        pull,
        (2.2 * 0.047) / 0.07,
        0.06 / 0.07,
      );
    }
    // Col rond roulé : un ruban de côtes qui suit l'encolure (plus basse devant), son bord bas
    // rentré dans le corps
    const tour = (ph: number): Trio => {
      const dz = 0.1 * Math.cos(ph);
      const sn = Math.sin(ph);
      const prof = 0.028 * col(dz * 0.97) + 0.007;
      const y = epaule(dz) + 0.004 - (sn > 0 ? 0.04 * col(dz) * Math.sqrt(sn) : 0);
      return [px - prof * Math.sign(sn) * Math.pow(Math.abs(sn), 0.6), y, pz + dz];
    };
    tubeParam(
      penderie,
      48,
      6,
      (u, v) => {
        const ph = u * Math.PI * 2;
        const [x, y, z] = tour(ph);
        const a = tour(ph - 0.01);
        const b = tour(ph + 0.01);
        let nx = b[2] - a[2];
        let nz = -(b[0] - a[0]);
        const n = Math.hypot(nx, nz) || 1;
        nx /= n;
        nz /= n;
        if (nx * (x - px) + nz * (z - pz) < 0) {
          nx = -nx;
          nz = -nz;
        }
        const al = -Math.PI / 2 + v * Math.PI;
        const r = 0.0065 * Math.cos(al) - (al < 0 ? 0.004 * -Math.sin(al) : 0);
        return [x + nx * r, y + 0.012 * Math.sin(al), z + nz * r];
      },
      pull,
      0.42 / 0.07,
      0.03 / 0.07,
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
  extrusion(lit, panneau(L.x1 - L.x0, HAUT_TETE, 0.12), 0.035, laque, [L.x0, 0.0, L.z1 - 0.035], undefined, 0.004);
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

  // Couette (groupe `couette` du lit) et oreiller (objet `oreiller`) : fonctions à part, plus haut,
  // pour pouvoir les remplacer par des modèles simulés.
  // Versions simulées dans Blender (tissu qui tombe sous son poids) si elles sont chargées, sinon
  // les nappes calculées ici.
  if (!couetteSimulee(lit)) couetteBleue(lit);
  if (!oreillerSimule(scene)) oreillerDansSaTaie(scene);

  semer(10901);
  // ——— Table de chevet en manguier huilé : caisson aux coins arrondis, ouvert devant, deux
  // tiroirs tressés en bas ; une pile de livres dessus, la tablette et le magazine dedans ———
  const chevet = objet(scene, "chevet");
  const C = CHEVET;
  const bois = manguier();
  // UV en mètres (extrusion) : le scan couvre 1,83 m ; le repli dessiné se répète tous les 62 cm
  if (!imageScannee("bois-bureau-couleur")) bois.repeat.set(1.6, 1.6);
  const boisHuile = new THREE.MeshStandardMaterial({ map: bois, color: "#ffffff", roughness: 0.6 });
  const fondBois = new THREE.MeshStandardMaterial({ map: bois, color: "#7a5c48", roughness: 0.7 });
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
        uvs.push(longueurChemin, z - za);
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
  uvMetres(pave(chevet, [C.x0 + 0.02, C.x1 - 0.02], [0.02, C.h - 0.02], [zc1 - 0.012, zc1], fondBois, false));
  uvMetres(pave(chevet, [C.x0 + 0.024, C.x1 - 0.024], [0.2, 0.214], [zc0 + 0.005, zc1 - 0.012], boisHuile));
  uvMetres(pave(chevet, [C.x0 + 0.024, C.x1 - 0.024], [0.121, 0.131], [zc0 + 0.005, zc0 + 0.02], boisHuile));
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
      // Tranche de pages : feuillets visibles (un trait tous les 0,5 à 1,5 mm), cahiers plus
      // marqués, bord un peu sali
      map: texture(64, 96, (g, l, h) => {
        g.fillStyle = jaune ? "#e2d2ae" : "#ebe8e0";
        g.fillRect(0, 0, l, h);
        for (let y = 0; y < h; y += entre(1.5, 4)) {
          g.fillStyle = `rgba(95,80,55,${entre(0.08, 0.28)})`;
          g.fillRect(0, y, l, entre(0.6, 1.4));
          if (entre(0, 1) > 0.88) {
            g.fillStyle = "rgba(70,58,40,0.35)";
            g.fillRect(0, y + 1, l, 1);
          }
        }
        const sale = g.createLinearGradient(0, 0, 0, h);
        sale.addColorStop(0, "rgba(120,100,70,0.18)");
        sale.addColorStop(0.15, "rgba(120,100,70,0)");
        sale.addColorStop(0.85, "rgba(120,100,70,0)");
        sale.addColorStop(1, "rgba(120,100,70,0.18)");
        g.fillStyle = sale;
        g.fillRect(0, 0, l, h);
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
    // Un livre lu gonfle côté tranche : la couverture du dessus s'ouvre un peu depuis le dos
    // et le bloc de pages suit, en bombant légèrement vers l'extérieur
    const levee = bombe * ep * 0.6;
    const ouverture = Math.atan2(levee, d);
    pave(b, [-w / 2, w / 2], [0, c], [-d / 2, d / 2], couv);
    const dessus = new THREE.Group();
    dessus.position.set(0, ep - c, -d / 2);
    dessus.rotation.x = -ouverture;
    b.add(dessus);
    pave(dessus, [-w / 2, w / 2], [0, c], [0, d], couv);
    // Dos côté chambre (−z local), bloc de pages en retrait de 2 mm sur les trois autres côtés
    pave(b, [-w / 2, w / 2], [0, ep], [-d / 2, -d / 2 + 0.0018], dos);
    const hp = ep - 2 * c;
    const geo = new THREE.BoxGeometry(w - 0.004, hp, d - 0.004, 6, 3, 4);
    if (bombe) {
      const pp = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pp.count; i++) {
        const y = pp.getY(i);
        const z = pp.getZ(i);
        const fz = (z + d / 2) / d; // 0 au dos, 1 à la tranche
        const fy = y / (hp / 2); // −1 en bas, 1 en haut
        // Le haut des pages suit la couverture ouverte (sous elle de 0,3 mm)
        const ny = y + (0.5 + 0.5 * fy) * (fz * levee * 0.97);
        // Ventre des pages sur la tranche
        const ventre = (1 - fy * fy) * fz ** 4 * bombe * 0.012;
        pp.setY(i, ny);
        pp.setZ(i, z + ventre);
        pp.setX(i, pp.getX(i) * (1 + (1 - fy * fy) * bombe * 0.02));
      }
      geo.computeVertexNormals();
    }
    maille(b, geo, pages, [0, ep / 2, 0.0015]);
    return y0 + ep + levee * 0.5;
  };
  const xP = (C.x0 + C.x1) / 2;
  const zP = p - 0.155;
  // Feuilles volantes et cahier vert sous la pile
  posePlat(0.297, 0.0012, 0.21, papierBlanc, xP - 0.035, C.h + 0.003, zP - 0.005, 0.1);
  posePlat(0.21, 0.004, 0.148, [papierBlanc, papierBlanc, mat("#7fc16e", { roughness: 0.6 }), papierBlanc, papierBlanc, papierBlanc], xP + 0.02, C.h + 0.0042, zP - 0.04, -0.03);
  // Pile de travers (photo) : chaque livre décalé de 2 à 5 cm et tourné de quelques degrés, les
  // livres de poche gonflés d'avoir été lus, les deux gros livres gris du haut qui débordent
  let yl = C.h + 0.0082;
  yl = livre(0.24, 0.165, 0.032, mat("#e9dcc0", { roughness: 0.65 }), pagesBlanches, dosTitre("#e9dcc0", "#1d1d1f", "Du cosmos à la vie", "#3c3d42"), xP + 0.012, yl, zP - 0.025, 0.04, 0.05);
  yl = livre(0.205, 0.135, 0.021, mat("#202125", { roughness: 0.55 }), pagesBlanches, dosTitre("#202125", "#e9e6dc", "Ombres"), xP - 0.022, yl, zP + 0.012, -0.09, 0.08);
  yl = livre(0.198, 0.126, 0.035, mat("#e7dcc2", { roughness: 0.7 }), pagesJaunes, dosTitre("#e7dcc2", "#5a4630", "Folio"), xP - 0.04, yl, zP - 0.018, Math.PI + 0.1, 0.22);
  yl = livre(0.235, 0.165, 0.028, mat("#c7c9cf", { roughness: 0.6 }), pagesBlanches, dosTitre("#c7c9cf", "#3a3a48", "Manuel"), xP - 0.015, yl, zP + 0.02, Math.PI - 0.06, 0.12);
  livre(0.29, 0.2, 0.036, mat("#d3d5da", { roughness: 0.6 }), pagesBlanches, dosTitre("#d3d5da", "#555", ""), xP + 0.03, yl, zP - 0.03, Math.PI + 0.13, 0.16);

  // ——— Gourde isotherme rouge mat poudré (bouchon noir à anse), entre la table de chevet et le lit ———
  const gourde = objet(scene, "gourde");
  const gx = 1.405;
  const gz = p - 0.11;
  // Trapue (photo : 8,5 cm de diamètre pour 26 cm de haut, bouchon compris), rouge bordeaux mat
  // un peu désaturé, poudré, avec quelques éraflures plus claires
  const R = 0.0425;
  const brut = [
    [0, 0],
    [R - 0.007, 0],
    [R - 0.001, 0.0035],
    [R, 0.012],
    [R, 0.184],
    [R - 0.0025, 0.197],
    [R - 0.0085, 0.207],
    [0.031, 0.213],
    [0.031, 0.219],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  // Profil repris à pas égal le long de la ligne : la texture (v) n'est pas étirée sur le corps
  const longueurs = [0];
  for (let k = 1; k < brut.length; k++) longueurs.push(longueurs[k - 1] + brut[k].distanceTo(brut[k - 1]));
  const total = longueurs[longueurs.length - 1];
  const profil: THREE.Vector2[] = [];
  for (let k = 0; k <= 40; k++) {
    const d = (k / 40) * total;
    let j = 1;
    while (j < brut.length - 1 && longueurs[j] < d) j++;
    const f = (d - longueurs[j - 1]) / (longueurs[j] - longueurs[j - 1] || 1);
    profil.push(brut[j - 1].clone().lerp(brut[j], f));
  }
  // Peinture poudrée satinée, rouge bordeaux un peu désaturé : deux ou trois éclats qui montrent
  // l'acier (surtout près du fond, là où elle se cogne), éraflures plus claires, usure au bord du fond
  const vDe = (y: number) => {
    let j = 1;
    while (j < brut.length - 1 && brut[j].y < y) j++;
    return (longueurs[j - 1] + ((y - brut[j - 1].y) / (brut[j].y - brut[j - 1].y || 1)) * (longueurs[j] - longueurs[j - 1])) / total;
  };
  const peinture = texture(512, 512, (g, l, h) => {
    g.fillStyle = "#7b242d";
    g.fillRect(0, 0, l, h);
    // Poudrage : grain fin à peine plus clair ou plus sombre
    for (let k = 0; k < 2500; k++) {
      g.fillStyle = entre(0, 1) > 0.5 ? "rgba(255,230,230,0.035)" : "rgba(30,0,5,0.05)";
      g.fillRect(entre(0, l), entre(0, h), entre(1, 3), entre(1, 3));
    }
    const yPx = (y: number) => h * (1 - vDe(y));
    // Usure du bord du fond : la peinture s'éclaircit sur l'arrondi
    const usure = g.createLinearGradient(0, yPx(0.0), 0, yPx(0.016));
    usure.addColorStop(0, "rgba(160,150,150,0.35)");
    usure.addColorStop(1, "rgba(160,150,150,0)");
    g.fillStyle = usure;
    g.fillRect(0, yPx(0.016), l, yPx(0) - yPx(0.016));
    // Éraflures : traits fins plus clairs, un peu courbes
    for (let k = 0; k < 9; k++) {
      const x = entre(0, l);
      const y = yPx(entre(0.02, 0.17));
      g.strokeStyle = `rgba(205,150,150,${entre(0.12, 0.3)})`;
      g.lineWidth = entre(0.6, 1.4);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + entre(-10, 10), y + entre(-6, 6), x + entre(-30, 30), y + entre(-12, 12));
      g.stroke();
    }
    // Éclats : contour irrégulier, acier gris au centre, liseré sombre de peinture soulevée
    const eclat = (cx: number, cy: number, r: number) => {
      const pts: [number, number][] = [];
      const n = 11;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const rr = r * entre(0.55, 1.15);
        pts.push([cx + Math.cos(a) * rr * 1.3, cy + Math.sin(a) * rr]);
      }
      g.beginPath();
      pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fillStyle = "#4a1016";
      g.fill();
      g.save();
      g.translate(cx, cy);
      g.scale(0.78, 0.78);
      g.translate(-cx, -cy);
      g.fillStyle = "#9c9da0";
      g.fill();
      g.restore();
      g.fillStyle = "rgba(255,255,255,0.25)";
      g.fillRect(cx - r * 0.3, cy - r * 0.25, r * 0.4, r * 0.15);
    };
    eclat(l * 0.2, yPx(0.03), 8);
    eclat(l * 0.47, yPx(0.075), 4.5);
    eclat(l * 0.76, yPx(0.022), 3.5);
  });
  const rougeMat = new THREE.MeshPhysicalMaterial({ map: peinture, metalness: 0.15, roughness: 0.45, clearcoat: 0.2, clearcoatRoughness: 0.45 });
  const corps = maille(gourde, new THREE.LatheGeometry(profil, 40), rougeMat, [gx, 0, gz]);
  // Les éclats côté chambre (u = 0 au dos de la gourde, vers le mur)
  corps.rotation.y = 0.4;
  // Liseré d'acier au col, sous le bouchon
  cylindre(gourde, 0.0318, 0.0318, 0.004, mat("#b9bcc0", { metalness: 0.9, roughness: 0.35 }), [gx, 0.2205, gz], 32);
  const noirB = mat("#1d1d20", { roughness: 0.55 });
  const RB = 0.0335;
  cylindre(gourde, RB, RB, 0.028, noirB, [gx, 0.2365, gz], 36);
  // Stries du bouchon
  for (let k = 0; k < 28; k++) {
    const a = (k / 28) * Math.PI * 2;
    const strie = pave(gourde, [-0.0012, 0.0012], [-0.011, 0.011], [-0.001, 0.001], noirB, false);
    strie.position.set(gx + Math.sin(a) * (RB + 0.0003), 0.2365, gz + Math.cos(a) * (RB + 0.0003));
    strie.rotation.y = a;
  }
  cylindre(gourde, 0.021, 0.025, 0.012, noirB, [gx, 0.2565, gz], 28);
  cylindre(gourde, 0.009, 0.011, 0.007, noirB, [gx + 0.007, 0.266, gz], 16);
  // Anse plate rabattue sur le côté (vers la porte), un peu tombante
  const anse = rectArrondi(0.084, 0.034, 0.012);
  anse.holes.push(new THREE.Path(rectArrondi(0.062, 0.017, 0.006).getPoints(8).map((pt) => pt.add(new THREE.Vector2(0.011, 0.0085)))));
  extrusion(gourde, anse, 0.007, noirB, [gx + 0.014, 0.241, gz + 0.0035], [0, Math.PI, -0.22], 0.0015);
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
  maille(gourde, new THREE.CylinderGeometry(R + 0.0004, R + 0.0004, 0.15, 10, 1, true, Math.PI - 0.3, 0.6), marqueM, [gx, 0.088, gz], [0, -0.35, 0], false);
}
