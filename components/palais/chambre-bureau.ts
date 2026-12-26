// Le coin bureau : plateau sur tréteaux, écran, clavier, souris, affaires de cours,
// chaise, multiprises et câbles, poubelle, sac à dos, tour de l'ordinateur.
// Ce qui est mou ou moulé (sac, trousse, manette, casque, chaise, souris) est fait de surfaces
// lisses, paramétrées ou implicites (« marching cubes »), jamais d'un assemblage de boîtes.
import * as THREE from "three";
import { edgeTable, triTable } from "three/examples/jsm/objects/MarchingCubes.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  alea,
  anneau,
  arrondi,
  cylindre,
  entre,
  extrusion,
  froisse as plisCommuns,
  mat,
  maille,
  objet,
  pave,
  rectArrondi,
  texture,
  tissu,
  tube,
  type Bornes,
  type Trio,
} from "./outils";
import { boisMiel, ecranJeu } from "./textures";
import { avecPhoto } from "./photos";

export const BUREAU = { x0: 0.3, x1: 1.97, z0: 0.06, z1: 0.68, y: 0.752 };
const Y = BUREAU.y;

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const borne = THREE.MathUtils.clamp;
const lisse = (a: number, b: number, t: number) => {
  const x = borne((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};

// ——— Surfaces lisses ———

/** Normales moyennées par position : les coutures (UV, pôles, raccords) ne font plus d'arête. */
function lisser(geo: THREE.BufferGeometry) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const n = pos.count;
  const cles = new Array<string>(n);
  for (let i = 0; i < n; i++) cles[i] = `${Math.round(pos.getX(i) * 2e4)},${Math.round(pos.getY(i) * 2e4)},${Math.round(pos.getZ(i) * 2e4)}`;
  const somme = new Map<string, THREE.Vector3>();
  const a = V();
  const b = V();
  const c = V();
  const ind = geo.index;
  const nt = (ind ? ind.count : n) / 3;
  for (let t = 0; t < nt; t++) {
    const i0 = ind ? ind.getX(3 * t) : 3 * t;
    const i1 = ind ? ind.getX(3 * t + 1) : 3 * t + 1;
    const i2 = ind ? ind.getX(3 * t + 2) : 3 * t + 2;
    a.fromBufferAttribute(pos, i0);
    b.fromBufferAttribute(pos, i1);
    c.fromBufferAttribute(pos, i2);
    const f = b.sub(a).cross(c.sub(a));
    for (const i of [i0, i1, i2]) {
      const s = somme.get(cles[i]);
      if (s) s.add(f);
      else somme.set(cles[i], f.clone());
    }
  }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const s = somme.get(cles[i]) ?? V(0, 1, 0);
    const l = s.length() || 1;
    out[3 * i] = s.x / l;
    out[3 * i + 1] = s.y / l;
    out[3 * i + 2] = s.z / l;
  }
  geo.setAttribute("normal", new THREE.BufferAttribute(out, 3));
  return geo;
}

/**
 * Surface paramétrée (u, v de 0 à 1). Le devant est du côté de ∂u × ∂v (`inverse` le retourne).
 * `groupes` : bandes de v [v de fin, matériau], dans l'ordre.
 */
function surface(nu: number, nv: number, f: (u: number, v: number) => Trio, uvs: [number, number] = [1, 1], inverse = false, groupes?: [number, number][]) {
  const l = nu + 1;
  const pos = new Float32Array(l * (nv + 1) * 3);
  const uv = new Float32Array(l * (nv + 1) * 2);
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const k = j * l + i;
      const p = f(i / nu, j / nv);
      pos[3 * k] = p[0];
      pos[3 * k + 1] = p[1];
      pos[3 * k + 2] = p[2];
      uv[2 * k] = (i / nu) * uvs[0];
      uv[2 * k + 1] = (j / nv) * uvs[1];
    }
  const index: number[] = [];
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * l + i;
      const b = a + 1;
      const c = a + l + 1;
      const d = a + l;
      if (inverse) index.push(a, c, b, a, d, c);
      else index.push(a, b, c, a, c, d);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  if (groupes) {
    let j0 = 0;
    for (const [vFin, m] of groupes) {
      const j1 = Math.round(vFin * nv);
      if (j1 > j0) geo.addGroup(j0 * nu * 6, (j1 - j0) * nu * 6, m);
      j0 = j1;
    }
  }
  return lisser(geo);
}

/** Ajoute un triangle tourné vers `n` (la face visible est celle qui regarde n). */
function triVers(I: number[], P: number[], a: number, b: number, c: number, n: THREE.Vector3) {
  const ux = P[3 * b] - P[3 * a];
  const uy = P[3 * b + 1] - P[3 * a + 1];
  const uz = P[3 * b + 2] - P[3 * a + 2];
  const vx = P[3 * c] - P[3 * a];
  const vy = P[3 * c + 1] - P[3 * a + 1];
  const vz = P[3 * c + 2] - P[3 * a + 2];
  const d = (uy * vz - uz * vy) * n.x + (uz * vx - ux * vz) * n.y + (ux * vy - uy * vx) * n.z;
  if (d >= 0) I.push(a, b, c);
  else I.push(a, c, b);
}

type Section = { l: number; e: number; rond?: boolean };

/**
 * Ruban le long d'une courbe (sangle, arceau, câble plat) : largeur `l` perpendiculaire à `haut`,
 * épaisseur `e` selon `haut`. `haut` peut changer d'un point de passage à l'autre.
 */
function ruban(parent: THREE.Object3D, points: Trio[], s: Section, m: THREE.Material, haut: Trio | Trio[] = [0, 1, 0], segments = 40, ombre = true, uvLong = 1) {
  const courbe = new THREE.CatmullRomCurve3(points.map((p) => V(...p)));
  const hauts = (Array.isArray(haut[0]) ? haut : [haut]) as Trio[];
  const P: number[] = [];
  const N: number[] = [];
  const U: number[] = [];
  const I: number[] = [];
  const ajouter = (p: THREE.Vector3, n: THREE.Vector3, u: number, v: number) => {
    P.push(p.x, p.y, p.z);
    N.push(n.x, n.y, n.z);
    U.push(u, v);
    return P.length / 3 - 1;
  };
  // Repères le long de la courbe
  const reperes: { p: THREE.Vector3; w: THREE.Vector3; n: THREE.Vector3; t: THREE.Vector3 }[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = courbe.getPoint(t);
    const tg = courbe.getTangent(t).normalize();
    const k = t * (hauts.length - 1);
    const k0 = Math.floor(k);
    const k1 = Math.min(hauts.length - 1, k0 + 1);
    const h = V(...hauts[k0]).lerp(V(...hauts[k1]), k - k0);
    const n = h.sub(tg.clone().multiplyScalar(tg.dot(h))).normalize();
    const w = tg.clone().cross(n).normalize();
    reperes.push({ p, w, n, t: tg });
  }
  const coin = (r: (typeof reperes)[number], cw: number, cn: number) => r.p.clone().addScaledVector(r.w, cw).addScaledVector(r.n, cn);
  if (s.rond) {
    const K = 12;
    const coupe = Array.from({ length: K + 1 }, (_, k) => {
      const a = (k / K) * Math.PI * 2;
      const c = Math.cos(a);
      const si = Math.sin(a);
      const w = Math.sign(c) * Math.abs(c) ** 0.5 * (s.l / 2);
      const nn = Math.sign(si) * Math.abs(si) ** 0.5 * (s.e / 2);
      const gw = (Math.sign(w) * Math.abs(w / (s.l / 2)) ** 3) / (s.l / 2);
      const gn = (Math.sign(nn) * Math.abs(nn / (s.e / 2)) ** 3) / (s.e / 2);
      const lg = Math.hypot(gw, gn) || 1;
      return [w, nn, gw / lg, gn / lg];
    });
    reperes.forEach((r, i) => {
      for (let k = 0; k <= K; k++) {
        const [w, nn, gw, gn] = coupe[k];
        ajouter(coin(r, w, nn), r.w.clone().multiplyScalar(gw).addScaledVector(r.n, gn), (i / segments) * uvLong, k / K);
      }
    });
    for (let i = 0; i < segments; i++)
      for (let k = 0; k < K; k++) {
        const a = i * (K + 1) + k;
        const b = a + 1;
        const c = a + K + 2;
        const d = a + K + 1;
        const n = V(N[3 * a], N[3 * a + 1], N[3 * a + 2]);
        triVers(I, P, a, b, c, n);
        triVers(I, P, a, c, d, n);
      }
  } else {
    const c2: [number, number][] = [
      [-s.l / 2, -s.e / 2],
      [s.l / 2, -s.e / 2],
      [s.l / 2, s.e / 2],
      [-s.l / 2, s.e / 2],
    ];
    const normales: [number, number][] = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];
    for (let f = 0; f < 4; f++) {
      const [aw, an] = c2[f];
      const [bw, bn] = c2[(f + 1) % 4];
      const [nw, nn] = normales[f];
      const base = P.length / 3;
      reperes.forEach((r, i) => {
        const no = r.w.clone().multiplyScalar(nw).addScaledVector(r.n, nn);
        ajouter(coin(r, aw, an), no, (i / segments) * uvLong, 0);
        ajouter(coin(r, bw, bn), no, (i / segments) * uvLong, 1);
      });
      for (let i = 0; i < segments; i++) {
        const a = base + 2 * i;
        const no = V(N[3 * a], N[3 * a + 1], N[3 * a + 2]);
        triVers(I, P, a, a + 1, a + 3, no);
        triVers(I, P, a, a + 3, a + 2, no);
      }
    }
    // Bouts
    for (const [r, sens] of [
      [reperes[0], -1],
      [reperes[segments], 1],
    ] as const) {
      const no = r.t.clone().multiplyScalar(sens);
      const ids = c2.map(([w, n]) => ajouter(coin(r, w, n), no, 0, 0));
      triVers(I, P, ids[0], ids[1], ids[2], no);
      triVers(I, P, ids[0], ids[2], ids[3], no);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  geo.setIndex(I);
  return maille(parent, geo, m, [0, 0, 0], undefined, ombre);
}

/** Cylindre tendu entre deux points (pieds, stylos, tiges). */
function barre(parent: THREE.Object3D, a: Trio, b: Trio, r1: number, r2: number, m: THREE.Material, segments = 12, ombre = true) {
  const pa = V(...a);
  const d = V(...b).sub(pa);
  const mesh = maille(parent, new THREE.CylinderGeometry(r2, r1, d.length(), segments), m, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], undefined, ombre);
  mesh.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return mesh;
}

/**
 * Petites pièces de couleurs différentes dans un seul matériau (une case de couleur par pièce) :
 * elles se fondent en un seul maillage, donc un seul appel de dessin.
 */
function nuancier(couleurs: string[], options: THREE.MeshStandardMaterialParameters = {}, lumineux = false) {
  const n = couleurs.length;
  const tex = texture(n * 4, 4, (g) =>
    couleurs.forEach((c, k) => {
      g.fillStyle = c;
      g.fillRect(k * 4, 0, 4, 4);
    }),
  );
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  const m = lumineux ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, ...options });
  const teindre = <T extends THREE.Mesh>(mesh: T, couleur: string) => {
    const k = Math.max(0, couleurs.indexOf(couleur));
    const uv = mesh.geometry.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (k + 0.5) / n, 0.5);
    return mesh;
  };
  return { m, teindre };
}

// ——— Champs de distance (négatifs dedans) ———
type Champ = (x: number, y: number, z: number) => number;

const sdEllipsoide = (x: number, y: number, z: number, a: number, b: number, c: number) => {
  const k0 = Math.hypot(x / a, y / b, z / c);
  const k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c));
  return k1 < 1e-9 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
};
/** Rectangle aux coins arrondis, en 2D. */
const sdRect = (px: number, py: number, hx: number, hy: number, r: number) => {
  const qx = Math.abs(px) - hx + r;
  const qy = Math.abs(py) - hy + r;
  return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
};
/** Segment au rayon variable (r1 en a, r2 en b). */
const sdSegment = (x: number, y: number, z: number, a: Trio, b: Trio, r1: number, r2: number) => {
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const bz = b[2] - a[2];
  const px = x - a[0];
  const py = y - a[1];
  const pz = z - a[2];
  const h = borne((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h);
};
const smin = (a: number, b: number, k: number) => {
  const h = borne(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return b + (a - b) * h - k * h * (1 - h);
};
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

const COINS = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [1, 1, 1],
  [0, 1, 1],
];
const ARETES = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
  [4, 5],
  [5, 6],
  [6, 7],
  [7, 4],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
];

function gradient(f: Champ, x: number, y: number, z: number, h = 2e-4) {
  return V(f(x + h, y, z) - f(x - h, y, z), f(x, y + h, z) - f(x, y - h, z), f(x, y, z + h) - f(x, y, z - h)).normalize();
}

/**
 * Surface d'un champ de distance par « marching cubes » : sommets partagés, normales tirées du
 * gradient (aucune facette visible). `uvDe` donne les UV de chaque sommet.
 */
function implicite(f: Champ, min: Trio, max: Trio, pas: number, uvDe: (x: number, y: number, z: number) => [number, number]) {
  const n = [0, 1, 2].map((k) => Math.max(1, Math.ceil((max[k] - min[k]) / pas)));
  const sx = n[0] + 1;
  const sy = n[1] + 1;
  const sz = n[2] + 1;
  const champ = new Float32Array(sx * sy * sz);
  for (let k = 0; k < sz; k++) for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) champ[i + sx * (j + sy * k)] = f(min[0] + i * pas, min[1] + j * pas, min[2] + k * pas);
  const pos: number[] = [];
  const index: number[] = [];
  const deja = new Map<number, number>();
  const v = new Float32Array(8);
  const g = new Int32Array(8);
  for (let k = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++) {
        let cas = 0;
        for (let c = 0; c < 8; c++) {
          const o = COINS[c];
          g[c] = i + o[0] + sx * (j + o[1] + sy * (k + o[2]));
          v[c] = champ[g[c]];
          if (v[c] < 0) cas |= 1 << c;
        }
        if (!edgeTable[cas]) continue;
        for (let t = 0; t < 16; t++) {
          const e = triTable[cas * 16 + t];
          if (e === -1) break;
          const [a, b] = ARETES[e];
          const pa = COINS[a];
          const pb = COINS[b];
          const axe = pa[0] !== pb[0] ? 0 : pa[1] !== pb[1] ? 1 : 2;
          const cle = Math.min(g[a], g[b]) * 3 + axe;
          let id = deja.get(cle);
          if (id === undefined) {
            const s = v[a] / (v[a] - v[b]);
            pos.push(min[0] + (i + pa[0] + s * (pb[0] - pa[0])) * pas, min[1] + (j + pa[1] + s * (pb[1] - pa[1])) * pas, min[2] + (k + pa[2] + s * (pb[2] - pa[2])) * pas);
            id = pos.length / 3 - 1;
            deja.set(cle, id);
          }
          index.push(id);
        }
      }
  const nv = pos.length / 3;
  const normales = new Float32Array(nv * 3);
  const uv = new Float32Array(nv * 2);
  for (let q = 0; q < nv; q++) {
    const gr = gradient(f, pos[3 * q], pos[3 * q + 1], pos[3 * q + 2], pas * 0.3);
    normales[3 * q] = gr.x;
    normales[3 * q + 1] = gr.y;
    normales[3 * q + 2] = gr.z;
    const [u, w] = uvDe(pos[3 * q], pos[3 * q + 1], pos[3 * q + 2]);
    uv[2 * q] = u;
    uv[2 * q + 1] = w;
  }
  // Les triangles doivent regarder vers l'extérieur (le sens des tables dépend de la convention).
  const tri: number[] = [];
  const no = V();
  for (let t = 0; t < index.length; t += 3) {
    no.set(normales[3 * index[t]], normales[3 * index[t] + 1], normales[3 * index[t] + 2]);
    triVers(tri, pos, index[t], index[t + 1], index[t + 2], no);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normales, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(tri);
  return geo;
}

/** Premier point du champ rencontré par un rayon (null s'il n'y en a pas). */
function toucher(f: Champ, depart: Trio, dir: Trio, max = 0.6): THREE.Vector3 | null {
  const o = V(...depart);
  const d = V(...dir).normalize();
  const en = (t: number) => o.clone().addScaledVector(d, t);
  let precedent = f(o.x, o.y, o.z);
  const pas = 0.003;
  for (let t = pas; t <= max; t += pas) {
    const p = en(t);
    const val = f(p.x, p.y, p.z);
    if (precedent > 0 && val <= 0) {
      let a = t - pas;
      let b = t;
      for (let k = 0; k < 18; k++) {
        const m = (a + b) / 2;
        const q = en(m);
        if (f(q.x, q.y, q.z) > 0) a = m;
        else b = m;
      }
      return en(b);
    }
    precedent = val;
  }
  return null;
}

/** Boule de papier froissé, aux normales lisses (pas de facettes d'origami). */
function boulette(parent: THREE.Object3D, r: number, m: THREE.Material, pos: Trio, echelle: Trio = [1, 1, 1], force = 0.22) {
  let geo: THREE.BufferGeometry = new THREE.IcosahedronGeometry(r, 4);
  geo.deleteAttribute("normal");
  geo.deleteAttribute("uv");
  geo = mergeVertices(geo);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).divideScalar(r);
    // Papier froissé : des pans presque plats, séparés par des plis nets (creux en |sin| aigus).
    const pli = (a: number) => 1 - Math.abs(Math.sin(a)) ** 0.6;
    const n =
      0.45 * pli(v.x * 4.1 + v.y * 1.9 + 1) +
      0.4 * pli(v.y * 4.7 - v.z * 2.9 + 2) +
      0.35 * pli(v.z * 5.3 + v.x * 3.1) +
      0.25 * pli(v.x * 7.9 - v.y * 6.3 + v.z * 2.2 + 0.5) +
      0.12 * Math.sin(v.x * 3 + v.z * 2);
    v.multiplyScalar(r * (1 - force * n));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const mesh = maille(parent, geo, m, pos);
  mesh.scale.set(...echelle);
  return mesh;
}

/** Feuille, couverture ou chiffon posé à plat : plan déformé (relief en y, en mètres). */
function feuille(parent: THREE.Object3D, l: number, p: number, m: THREE.Material, pos: Trio, rotY: number, relief: (u: number, v: number) => number, nu = 12, nv = 12, rotX = 0) {
  const geo = new THREE.PlaneGeometry(l, p, nu, nv);
  geo.rotateX(-Math.PI / 2);
  const q = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < q.count; i++) {
    const u = q.getX(i) / l + 0.5;
    const v = q.getZ(i) / p + 0.5;
    q.setY(i, relief(u, v));
  }
  geo.computeVertexNormals();
  const mesh = maille(parent, geo, m, pos, [rotX, rotY, 0]);
  mesh.rotation.order = "YXZ";
  return mesh;
}

export function construireBureau(scene: THREE.Scene) {
  const noir = mat("#18191c", { roughness: 0.45 });
  const metal = mat("#b8bbbf", { metalness: 0.9, roughness: 0.28 });
  const gris = mat("#2b2d31", { roughness: 0.4, metalness: 0.5 });
  const cableNoir = mat("#141416", { roughness: 0.55 });
  const cableBlanc = mat("#efefec", { roughness: 0.45 });

  // ——— Plateau et tréteaux ———
  const bureau = objet(scene, "bureau");
  const L = BUREAU.x1 - BUREAU.x0;
  const D = BUREAU.z1 - BUREAU.z0;
  const miel = boisMiel();
  // Rugosité du vernis : plus brillant là où les mains frottent, rayures plus mates.
  // UV du dessus d'un pavé arrondi : u va de la droite (0) à la gauche (1), v du fond (0) au devant (1).
  const rugosite = texture(
    1024,
    380,
    (g, W, H) => {
      g.fillStyle = "rgb(205,205,205)";
      g.fillRect(0, 0, W, H);
      const ici = (x: number, z: number): [number, number] => [(1 - (x - BUREAU.x0) / L) * W, (1 - (z - BUREAU.z0) / D) * H];
      for (const [x, z, rx, rz, f] of [
        [1.22, 0.6, 0.22, 0.12, 0.55],
        [1.6, 0.5, 0.16, 0.2, 0.45],
        [0.7, 0.6, 0.25, 0.1, 0.3],
      ]) {
        const [cx, cy] = ici(x, z);
        const d = g.createRadialGradient(cx, cy, 0, cx, cy, (rx / L) * W);
        d.addColorStop(0, `rgba(120,120,120,${f})`);
        d.addColorStop(1, "rgba(120,120,120,0)");
        g.save();
        g.translate(cx, cy);
        g.scale(1, ((rz / D) * H) / ((rx / L) * W));
        g.translate(-cx, -cy);
        g.fillStyle = d;
        g.fillRect(0, 0, W, H * 4);
        g.restore();
      }
      for (let k = 0; k < 160; k++) {
        const x = alea() * W;
        const y = alea() * H;
        const a = entre(-0.25, 0.25) + (alea() > 0.8 ? Math.PI / 2 : 0);
        const long = entre(6, 40);
        g.strokeStyle = `rgba(255,255,255,${entre(0.2, 0.5)})`;
        g.lineWidth = entre(0.5, 1.2);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long);
        g.stroke();
      }
    },
    false,
  );
  const plateau = new THREE.MeshPhysicalMaterial({ map: miel, roughness: 0.6, roughnessMap: rugosite, clearcoat: 0.25, clearcoatRoughness: 0.32 });
  // Chant : le même bois, fil serré ; bouts du plateau plus sombres (bois de bout).
  const mielChant = miel.clone();
  mielChant.repeat.set(1, 0.07);
  mielChant.needsUpdate = true;
  const chant = new THREE.MeshStandardMaterial({ map: mielChant, roughness: 0.5, color: "#f3e7da" });
  const bout = new THREE.MeshStandardMaterial({ map: mielChant, roughness: 0.6, color: "#c9ab8e" });
  const dessous = new THREE.MeshStandardMaterial({ map: miel, roughness: 0.8, color: "#d9c3ab" });
  maille(
    bureau,
    new RoundedBoxGeometry(L, 0.032, D, 2, 0.003),
    [bout, bout, plateau, dessous, chant, chant],
    [(BUREAU.x0 + BUREAU.x1) / 2, Y - 0.016, (BUREAU.z0 + BUREAU.z1) / 2],
  );
  // Usure visible : rayures claires et taches de vernis mat (calque transparent sur le dessus).
  const usure = texture(1024, 380, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    for (let k = 0; k < 90; k++) {
      const x = alea() * W;
      const y = alea() * H;
      const a = entre(-0.2, 0.2) + (alea() > 0.85 ? entre(0.6, 1.4) : 0);
      const long = entre(8, 60);
      g.strokeStyle = `rgba(255,236,210,${entre(0.08, 0.22)})`;
      g.lineWidth = entre(0.4, 1);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * long * 0.5, y + Math.sin(a) * long * 0.5 + entre(-2, 2), x + Math.cos(a) * long, y + Math.sin(a) * long);
      g.stroke();
    }
    // Vernis usé devant le clavier et sous le poignet
    for (const [u, v, r] of [
      [0.47, 0.88, 70],
      [0.76, 0.85, 55],
    ]) {
      const d = g.createRadialGradient(u * W, v * H, 0, u * W, v * H, r);
      d.addColorStop(0, "rgba(255,240,220,0.07)");
      d.addColorStop(1, "rgba(255,240,220,0)");
      g.fillStyle = d;
      g.fillRect(0, 0, W, H);
    }
    // Trace ronde d'un verre, à peine visible
    g.strokeStyle = "rgba(255,240,215,0.1)";
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(0.3 * W, 0.62 * H, 17, 0.3, Math.PI * 1.7);
    g.stroke();
  });
  maille(
    bureau,
    new THREE.PlaneGeometry(L - 0.004, D - 0.004),
    new THREE.MeshStandardMaterial({ map: usure, transparent: true, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }),
    [(BUREAU.x0 + BUREAU.x1) / 2, Y + 0.0003, (BUREAU.z0 + BUREAU.z1) / 2],
    [-Math.PI / 2, 0, 0],
    false,
  );

  // Tréteaux en bois laqué blanc, un peu salis en bas (côtés : v = 0 en bas, soit le bas du canevas).
  const salissure = texture(16, 256, (g, W, H) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, W, H);
    const d = g.createLinearGradient(0, H, 0, H * 0.86);
    d.addColorStop(0, "rgba(150,132,110,0.3)");
    d.addColorStop(1, "rgba(150,132,110,0)");
    g.fillStyle = d;
    g.fillRect(0, H * 0.86, W, H * 0.14);
    for (let k = 0; k < 24; k++) {
      g.fillStyle = `rgba(120,105,90,${entre(0.05, 0.16)})`;
      g.fillRect(alea() * W, H - alea() ** 2 * H * 0.2, entre(1, 3), entre(1, 3));
    }
  });
  const laque = mat("#f4f2ed", { roughness: 0.4, map: salissure });
  const laqueNette = mat("#f4f2ed", { roughness: 0.4 });
  const treteau = (c: number) => {
    const angle = 0.2;
    for (const s of [-1, 1]) {
      const echelle = new THREE.Group();
      echelle.position.set(c + s * 0.028, Y - 0.032, 0);
      echelle.rotation.z = s * angle;
      for (const z of [0.15, 0.59]) {
        pave(echelle, [-0.021, 0.021], [-0.74, 0], [z - 0.014, z + 0.014], laque);
        // Patin en plastique gris
        pave(echelle, [-0.022, 0.022], [-0.746, -0.736], [z - 0.016, z + 0.016], mat("#cfccc6", { roughness: 0.6 }), false);
      }
      pave(echelle, [-0.017, 0.017], [-0.07, -0.025], [0.15, 0.59], laqueNette);
      pave(echelle, [-0.017, 0.017], [-0.66, -0.615], [0.15, 0.59], laque);
      bureau.add(echelle);
    }
    // Tête du tréteau (charnière) et barres d'écartement en métal noir, plates, boulonnées
    arrondi(bureau, [c - 0.05, c + 0.05], [Y - 0.052, Y - 0.032], [0.14, 0.6], 0.006, laqueNette);
    for (const z of [0.128, 0.612]) {
      pave(bureau, [c - 0.1, c + 0.1], [0.395, 0.417], [z - 0.0015, z + 0.0015], mat("#1b1c1f", { roughness: 0.35, metalness: 0.6 }));
      for (const s of [-1, 1]) cylindre(bureau, 0.0055, 0.0055, 0.006, metal, [c + s * 0.092, 0.406, z + (z < 0.3 ? -0.003 : 0.003)], 10, [Math.PI / 2, 0, 0]);
    }
  };
  treteau(0.5);
  treteau(1.62);

  // ——— Écran sur socle plat, barre lumineuse au-dessus ———
  const ecran = objet(scene, "ecran");
  const ex: Bornes = [0.928, 1.472];
  const cadre = mat("#17181b", { roughness: 0.5 });
  arrondi(ecran, ex, [0.95, 1.27], [0.222, 0.242], 0.005, cadre, true, 3);
  arrondi(ecran, [1.04, 1.36], [1.0, 1.23], [0.19, 0.225], 0.03, cadre, true, 3);
  const dalle = maille(
    ecran,
    new THREE.PlaneGeometry(0.533, 0.3),
    new THREE.MeshBasicMaterial({ map: avecPhoto(ecranJeu(), "ecran"), toneMapped: false, color: "#d8d8d8" }),
    [1.2, 1.117, 0.2425],
    undefined,
    false,
  );
  dalle.userData.garder = true;
  // Reflet de la pièce sur la dalle mate : un voile clair en dégradé, ajouté (pas d'assombrissement).
  const voile = texture(256, 160, (g, W, H) => {
    const d = g.createLinearGradient(0, 0, W, H);
    d.addColorStop(0, "rgba(255,255,255,0.10)");
    d.addColorStop(0.45, "rgba(255,255,255,0.035)");
    d.addColorStop(1, "rgba(255,255,255,0.0)");
    g.fillStyle = d;
    g.fillRect(0, 0, W, H);
    // Reflet flou de la fenêtre de la porte (bande verticale claire)
    const b = g.createLinearGradient(W * 0.62, 0, W * 0.8, 0);
    b.addColorStop(0, "rgba(255,255,255,0)");
    b.addColorStop(0.5, "rgba(255,255,255,0.05)");
    b.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = b;
    g.fillRect(0, 0, W, H);
  });
  maille(
    ecran,
    new THREE.PlaneGeometry(0.533, 0.3),
    new THREE.MeshBasicMaterial({ map: voile, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    [1.2, 1.117, 0.2428],
    undefined,
    false,
  );
  // Pied : socle plat au devant biseauté (vidéo), colonne, logo rouge sur le socle
  const profilSocle = new THREE.Shape();
  profilSocle.moveTo(0, 0);
  profilSocle.lineTo(0.19, 0);
  profilSocle.lineTo(0.19, 0.006);
  profilSocle.quadraticCurveTo(0.188, 0.017, 0.165, 0.018);
  profilSocle.lineTo(0.0, 0.018);
  profilSocle.lineTo(0, 0);
  extrusion(ecran, profilSocle, 0.25, gris, [1.325, Y, 0.11], [0, -Math.PI / 2, 0], 0.002);
  arrondi(ecran, [1.168, 1.232], [Y + 0.016, 1.06], [0.14, 0.172], 0.01, gris, true, 3);
  arrondi(ecran, [1.17, 1.23], [1.02, 1.11], [0.165, 0.2], 0.008, gris);
  const logo = new THREE.Shape();
  logo.moveTo(-0.014, 0);
  logo.quadraticCurveTo(0, 0.009, 0.014, 0);
  logo.quadraticCurveTo(0, 0.004, -0.014, 0);
  const voyants = nuancier(["#ff2638", "#ff3a3a", "#3dff7a"], {}, true);
  voyants.teindre(maille(ecran, new THREE.ShapeGeometry(logo), voyants.m, [1.2, Y + 0.0185, 0.255], [-Math.PI / 2, 0, 0], false), "#ff2638");
  // Petite diode rouge sous l'écran
  voyants.teindre(pave(ecran, [1.192, 1.208], [0.952, 0.955], [0.2425, 0.2435], voyants.m, false), "#ff3a3a");
  // Barre lumineuse posée sur l'écran (pince à l'arrière)
  const barreMat = mat("#26272b", { metalness: 0.6, roughness: 0.32 });
  cylindre(ecran, 0.013, 0.013, 0.46, barreMat, [1.2, 1.29, 0.232], 20, [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) cylindre(ecran, 0.0135, 0.0135, 0.004, mat("#1c1d20", { roughness: 0.6 }), [1.2 + s * 0.23, 1.29, 0.232], 20, [0, 0, Math.PI / 2]);
  arrondi(ecran, [1.18, 1.22], [1.255, 1.285], [0.214, 0.244], 0.004, barreMat);
  arrondi(ecran, [1.18, 1.22], [1.205, 1.285], [0.2, 0.214], 0.004, barreMat);
  // Récepteur sans fil (diode verte)
  arrondi(ecran, [1.43, 1.47], [Y, Y + 0.012], [0.16, 0.19], 0.004, noir);
  voyants.teindre(pave(ecran, [1.446, 1.454], [Y + 0.012, Y + 0.0135], [0.168, 0.174], voyants.m, false), "#3dff7a");
  // Lueur de la dalle (image en noir et blanc) : blanche et faible.
  const lueurEcran = new THREE.PointLight("#e4e9f0", 0.3, 1.6, 1.5);
  lueurEcran.position.set(1.2, 1.1, 0.5);
  ecran.add(lueurEcran);

  // ——— Clavier 75 % : boîtier alu, touches gris clair sculptées, rétroéclairage bleuté ———
  const clavier = objet(scene, "clavier");
  const k0x = 1.06;
  const k0z = 0.338;
  const kL = 0.322;
  const kP = 0.135;
  arrondi(clavier, [k0x, k0x + kL], [Y, Y + 0.02], [k0z, k0z + kP], 0.005, mat("#2a2b2f", { roughness: 0.42, metalness: 0.55 }), true, 3);
  // Plaque lumineuse : on la voit entre les touches
  pave(clavier, [k0x + 0.007, k0x + kL - 0.007], [Y + 0.0199, Y + 0.0202], [k0z + 0.006, k0z + kP - 0.006], new THREE.MeshBasicMaterial({ color: "#8fcfff", toneMapped: false }), false);
  {
    const u = 0.0192;
    const ecartT = 0.0024;
    const rangs: number[][] = [
      [1, 0.25, 1, 1, 1, 1, 0.25, 1, 1, 1, 1, 0.25, 1, 1, 1, 1, 0.25, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1],
      [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, 1],
      [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25, 1],
      [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.75, 1, 1],
      [1.25, 1.25, 1.25, 6.25, 1, 1, 1, 1, 1, 1],
    ];
    // Profil sculpté (OEM) : hauteur au fond et au devant de chaque rangée
    const profils: [number, number][] = [
      [0.0099, 0.0091],
      [0.0103, 0.0093],
      [0.0095, 0.0089],
      [0.0089, 0.0089],
      [0.0089, 0.0095],
      [0.0091, 0.0099],
    ];
    type Touche = { x0: number; x1: number; z0: number; z1: number; hAr: number; hAv: number };
    const claires: Touche[] = [];
    const foncees: Touche[] = [];
    rangs.forEach((rang, r) => {
      let x = k0x + 0.008;
      const z = k0z + 0.009 + r * u * 1.02 + (r > 0 ? 0.004 : 0);
      rang.forEach((largeur, i) => {
        if (largeur === 0.25) {
          x += largeur * u;
          return;
        }
        if (!(r === 0 && i === rang.length - 1)) {
          const t = { x0: x + ecartT / 2, x1: x + largeur * u - ecartT / 2, z0: z + ecartT / 2, z1: z + u - ecartT / 2, hAr: profils[r][0], hAv: profils[r][1] };
          const fonce = largeur > 1.2 || (r === 0 && i === 0) || (r === 5 && i >= 4);
          (fonce ? foncees : claires).push(t);
        }
        x += largeur * u;
      });
    });
    const y0 = Y + 0.0205;
    const retrait = 0.0019;
    const chanfrein = 0.0008;
    const capuchons = (liste: Touche[]) => {
      const P: number[] = [];
      const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, dehors: THREE.Vector3) => {
        const n = b.clone().sub(a).cross(c.clone().sub(a));
        if (n.dot(dehors) < 0) P.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z);
        else P.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      };
      for (const t of liste) {
        const hz = (z: number) => y0 + t.hAr + ((t.hAv - t.hAr) * (z - t.z0)) / (t.z1 - t.z0);
        const anneauDe = (dx: number, dy: number) =>
          [
            [t.x0 + dx, t.z0 + dx],
            [t.x1 - dx, t.z0 + dx],
            [t.x1 - dx, t.z1 - dx],
            [t.x0 + dx, t.z1 - dx],
          ].map(([x, z]) => V(x, dy === 0 ? y0 : hz(z) - dy, z));
        const B = anneauDe(0, 0);
        const T = anneauDe(retrait, chanfrein);
        const I = anneauDe(retrait + chanfrein, 0.00001);
        const cx = (t.x0 + t.x1) / 2;
        const cz = (t.z0 + t.z1) / 2;
        const C = V(cx, hz(cz) - 0.0006, cz);
        const centre = V(cx, y0 + 0.004, cz);
        for (let k = 0; k < 4; k++) {
          const k2 = (k + 1) % 4;
          const dehors = B[k].clone().add(B[k2]).multiplyScalar(0.5).sub(centre).setY(0).normalize();
          tri(B[k], B[k2], T[k2], dehors.clone().setY(0.2));
          tri(B[k], T[k2], T[k], dehors.clone().setY(0.2));
          tri(T[k], T[k2], I[k2], dehors.clone().setY(1));
          tri(T[k], I[k2], I[k], dehors.clone().setY(1));
          tri(I[k], I[k2], C, V(0, 1, 0));
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
      geo.computeVertexNormals();
      return geo;
    };
    maille(clavier, capuchons(claires), mat("#cfd0d3", { roughness: 0.55 }), [0, 0, 0]);
    maille(clavier, capuchons(foncees), mat("#acaeb2", { roughness: 0.55 }), [0, 0, 0]);
    // Légendes traversées par la lumière : un trait bleuté en haut de chaque touche
    const P: number[] = [];
    for (const t of [...claires, ...foncees]) {
      const w = Math.min(0.0075, (t.x1 - t.x0) * 0.45);
      const za = t.z0 + retrait + chanfrein + 0.0013;
      const zb = za + 0.0011;
      const y = (z: number) => y0 + t.hAr + ((t.hAv - t.hAr) * (z - t.z0)) / (t.z1 - t.z0) - 0.00045;
      const xa = (t.x0 + t.x1) / 2 - w / 2;
      const xb = xa + w;
      P.push(xa, y(za), za, xa, y(zb), zb, xb, y(zb), zb, xa, y(za), za, xb, y(zb), zb, xb, y(za), za);
    }
    const legendes = new THREE.BufferGeometry();
    legendes.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    legendes.computeVertexNormals();
    legendes.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    maille(clavier, legendes, new THREE.MeshBasicMaterial({ color: "#d6eeff", toneMapped: false }), [0, 0, 0], undefined, false);
    // Molette crantée en alu
    const molette = new THREE.CylinderGeometry(0.0092, 0.0092, 0.015, 36, 1);
    const q = molette.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < q.count; i++) {
      const a = Math.atan2(q.getZ(i), q.getX(i));
      const r = Math.hypot(q.getX(i), q.getZ(i));
      if (r > 0.005) {
        const k = 1 + 0.035 * Math.max(0, Math.cos(a * 18));
        q.setX(i, q.getX(i) * k);
        q.setZ(i, q.getZ(i) * k);
      }
    }
    molette.computeVertexNormals();
    maille(clavier, molette, mat("#c9ccd0", { metalness: 0.85, roughness: 0.3 }), [k0x + 0.305, Y + 0.0285, k0z + 0.0185]);
    // Câble USB-C qui part derrière le bureau
    tube(clavier, [
      [k0x + 0.05, Y + 0.012, k0z - 0.002],
      [k0x + 0.045, Y + 0.004, k0z - 0.05],
      [k0x + 0.0, Y + 0.004, 0.2],
      [0.99, Y + 0.004, 0.1],
      [0.975, Y - 0.02, 0.065],
      [0.97, Y - 0.2, 0.07],
    ], 0.0022, cableNoir, 48);
  }

  // ——— Tapis et souris ———
  const souris = objet(scene, "souris");
  {
    const tl = 0.36;
    const tp = 0.42;
    const tapisTex = texture(720, 840, (g, W, H) => {
      g.fillStyle = "#292726";
      g.fillRect(0, 0, W, H);
      // Trame du tissu, très fine
      for (let y = 0; y < H; y += 2) {
        g.fillStyle = `rgba(0,0,0,${entre(0.05, 0.12)})`;
        g.fillRect(0, y, W, 1);
      }
      for (let k = 0; k < 9000; k++) {
        g.fillStyle = `rgba(255,255,255,${alea() * 0.03})`;
        g.fillRect(alea() * W, alea() * H, 1, 1);
      }
      // Usé et un peu plus clair sous le poignet
      const d = g.createRadialGradient(W * 0.55, H * 0.72, 0, W * 0.55, H * 0.72, W * 0.4);
      d.addColorStop(0, "rgba(255,245,235,0.05)");
      d.addColorStop(1, "rgba(255,245,235,0)");
      g.fillStyle = d;
      g.fillRect(0, 0, W, H);
      // Bord cousu
      g.strokeStyle = "rgba(120,118,115,0.9)";
      g.lineWidth = 5;
      g.strokeRect(2.5, 2.5, W - 5, H - 5);
      g.strokeStyle = "rgba(170,168,164,0.7)";
      g.lineWidth = 1.2;
      g.setLineDash([3, 2]);
      g.strokeRect(2.5, 2.5, W - 5, H - 5);
      g.setLineDash([]);
      g.fillStyle = "rgba(230,230,230,0.7)";
      g.font = "italic bold 17px Arial";
      g.fillText("glide", W - 62, H - 18);
    });
    tapisTex.repeat.set(1 / tl, 1 / tp);
    const rugoTapis = texture(
      128,
      150,
      (g, W, H) => {
        g.fillStyle = "rgb(245,245,245)";
        g.fillRect(0, 0, W, H);
        const d = g.createRadialGradient(W * 0.55, H * 0.45, 0, W * 0.55, H * 0.45, W * 0.35);
        d.addColorStop(0, "rgba(170,170,170,1)");
        d.addColorStop(1, "rgba(170,170,170,0)");
        g.fillStyle = d;
        g.fillRect(0, 0, W, H);
      },
      false,
    );
    rugoTapis.repeat.set(1 / tl, 1 / tp);
    const tapis = new THREE.MeshStandardMaterial({ map: tapisTex, roughness: 1, roughnessMap: rugoTapis });
    extrusion(souris, rectArrondi(tl, tp, 0.014), 0.0017, tapis, [1.42, Y + 0.0006, 0.63], [-Math.PI / 2, 0, 0], 0.0006);

    // Souris de jeu symétrique, noire mate : demi-sphère déformée, flancs presque droits.
    const sL = 0.061;
    const sW = 0.0315;
    const sH = 0.0385;
    const prof = (zr: number) => 0.56 + 0.44 * (1 - ((zr - 0.22) / 1.22) ** 2);
    const haut = (zr: number, y: number) => sH * prof(zr) * (1 - (1 - y) ** 2.2);
    const geoS = new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2);
    const ps = geoS.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < ps.count; i++) {
      const x = ps.getX(i);
      const y = ps.getY(i);
      const z = ps.getZ(i);
      const taille = 1 - 0.09 * Math.exp(-(((z - 0.05) / 0.42) ** 2));
      ps.setXYZ(i, x * sW * taille, haut(z, y), z * sL);
    }
    lisser(geoS);
    const sx = 1.6;
    const sz = 0.43;
    const gS = new THREE.Group();
    gS.position.set(sx, Y + 0.0034, sz);
    gS.rotation.y = 0.1;
    maille(gS, geoS, mat("#141416", { roughness: 0.5 }), [0, 0, 0]);
    // Séparation des deux boutons, du devant jusqu'à la molette
    const raie: Trio[] = [];
    for (let k = 0; k <= 8; k++) {
      const zr = -1 + k * 0.08;
      raie.push([0, haut(zr, Math.sqrt(Math.max(0, 1 - zr * zr))) - 0.0001, zr * sL]);
    }
    const pieces = nuancier(["#050506", "#060607", "#3a3a3e", "#1c1c1f"], { roughness: 0.6 });
    pieces.teindre(tube(gS, raie, 0.0003, pieces.m, 16, false), "#050506");
    // Molette caoutchoutée dans sa fente
    const zm = -0.55;
    const ym = haut(zm, Math.sqrt(1 - zm * zm));
    pieces.teindre(arrondi(gS, [-0.0045, 0.0045], [ym - 0.003, ym + 0.0004], [zm * sL - 0.011, zm * sL + 0.011], 0.002, pieces.m, false), "#060607");
    pieces.teindre(cylindre(gS, 0.0088, 0.0088, 0.0065, pieces.m, [0, ym - 0.0035, zm * sL], 20, [0, 0, Math.PI / 2]), "#3a3a3e");
    // Deux boutons latéraux sur le flanc gauche
    for (const dz of [-0.012, 0.01]) pieces.teindre(arrondi(gS, [-sW * 0.955, -sW * 0.86], [0.0195, 0.0245], [dz - 0.0085, dz + 0.0085], 0.002, pieces.m), "#1c1c1f");
    souris.add(gS);
  }

  // ——— Classeurs : chemise bleue, feuilles en désordre, cahier jaune imprimé (bout gauche) ———
  const classeurs = objet(scene, "classeurs");
  {
    const papier = mat("#f6f4ee", { roughness: 0.9, side: THREE.DoubleSide });
    const bleu = mat("#2f78c2", { roughness: 0.38, side: THREE.DoubleSide });
    const bleuClair = mat("#5aaee8", { roughness: 0.3, side: THREE.DoubleSide, transparent: true, opacity: 0.82 });
    const tranche = texture(64, 32, (g, W, H) => {
      g.fillStyle = "#efece4";
      g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 2) {
        g.fillStyle = `rgba(150,140,125,${entre(0.15, 0.45)})`;
        g.fillRect(0, y, W, 1);
      }
    });
    const trancheMat = new THREE.MeshStandardMaterial({ map: tranche, roughness: 0.9 });
    const dessusMat = mat("#f4f2ec", { roughness: 0.9 });
    const bloc = (l: number, h: number, p: number, pos: Trio, rot: number) => {
      const b = pave(classeurs, [-l / 2, l / 2], [0, h], [-p / 2, p / 2], [trancheMat, trancheMat, dessusMat, dessusMat, trancheMat, trancheMat]);
      b.position.set(...pos);
      b.rotation.y = rot;
      return b;
    };
    const cx = 0.5;
    const cz = 0.3;
    // Chemise bleue à élastiques : deux couvertures et les feuilles dedans
    const r0 = 0.05;
    feuille(classeurs, 0.32, 0.24, bleu, [cx, Y + 0.0005, cz], r0, () => 0, 2, 2);
    bloc(0.31, 0.0055, 0.232, [cx + 0.002, Y + 0.0008, cz], r0);
    feuille(classeurs, 0.32, 0.24, bleu, [cx, Y + 0.0068, cz], r0, (u, v) => 0.006 * lisse(0.7, 1, u) * lisse(0.6, 1, v), 10, 8);
    // Élastiques noirs sur deux coins
    for (const [dx, dz, a] of [
      [0.145, 0.105, 0.78],
      [-0.145, 0.105, -0.78],
    ]) {
      const e = pave(classeurs, [-0.03, 0.03], [0, 0.0012], [-0.0018, 0.0018], mat("#1c1c1e", { roughness: 0.7 }), false);
      e.position.set(cx + dx * Math.cos(r0) + dz * Math.sin(r0), Y + 0.0074, cz - dx * Math.sin(r0) + dz * Math.cos(r0));
      e.rotation.y = r0 + a;
    }
    // Feuilles volantes qui dépassent en éventail
    const feuilles: [number, number, number, number][] = [
      [cx - 0.04, cz + 0.06, -0.32, 0.0078],
      [cx + 0.05, cz + 0.035, 0.24, 0.0084],
      [cx - 0.015, cz - 0.02, 0.5, 0.009],
    ];
    for (const [x, z, r, y] of feuilles)
      feuille(classeurs, 0.297, 0.21, papier, [x, Y + y, z], r, (u, v) => 0.0012 * Math.sin(u * 3.1) + 0.007 * lisse(0.75, 1, v) * lisse(0.5, 1, u), 10, 8);
    // Pochette plastique bleu clair
    feuille(classeurs, 0.31, 0.225, bleuClair, [cx + 0.01, Y + 0.0098, cz - 0.005], -0.08, (u) => 0.0015 * Math.sin(u * 3.14), 6, 4);
    // Cahier jaune à couverture souple, texte imprimé, coin qui se relève
    const imprime = texture(600, 424, (g, W, H) => {
      g.fillStyle = "#f0c22c";
      g.fillRect(0, 0, W, H);
      g.fillStyle = "rgba(255,255,255,0.12)";
      g.fillRect(0, 0, W, 6);
      g.fillStyle = "#2a2a28";
      g.fillRect(40, 36, 300, 22);
      g.fillRect(40, 66, 190, 10);
      g.fillStyle = "rgba(40,38,30,0.55)";
      for (let k = 0; k < 15; k++) {
        const y = 104 + k * 16;
        let x = 40;
        while (x < 520) {
          const w = entre(12, 46);
          if (x + w > 540) break;
          g.fillRect(x, y, w, 5);
          x += w + 6;
        }
      }
      g.fillStyle = "#2a2a28";
      g.beginPath();
      g.arc(W / 2 - 40, H - 34, 9, 0, Math.PI * 2);
      g.fill();
      g.fillRect(W / 2 - 24, H - 39, 90, 10);
      g.strokeStyle = "rgba(120,90,10,0.25)";
      g.lineWidth = 2;
      g.strokeRect(14, 14, W - 28, H - 28);
    });
    const jaune = new THREE.MeshStandardMaterial({ map: imprime, roughness: 0.5, side: THREE.DoubleSide });
    const rj = 0.13;
    const yj = Y + 0.0108;
    const inclinaison = 0.045;
    feuille(classeurs, 0.297, 0.21, mat("#ecbf2c", { roughness: 0.55, side: THREE.DoubleSide }), [cx + 0.005, yj, cz + 0.002], rj, (u) => 0.002 * Math.sin(u * 3.14), 6, 4, inclinaison);
    const pages = bloc(0.292, 0.0025, 0.205, [cx + 0.005, yj + 0.0004, cz + 0.002], rj);
    pages.rotation.order = "YXZ";
    pages.rotation.x = inclinaison;
    feuille(
      classeurs,
      0.297,
      0.21,
      jaune,
      [cx + 0.005, yj + 0.0032, cz + 0.002],
      rj,
      (u, v) => 0.002 * Math.sin(u * 3.14) + 0.016 * lisse(0.72, 1, u) * lisse(0.55, 1, v) ** 1.5 + 0.004 * lisse(0.85, 1, u) * lisse(0.0, 0.2, 1 - v),
      16,
      12,
      inclinaison,
    );
  }

  // ——— Trousse en feutrine bordeaux, molle et ouverte, stylos qui dépassent ———
  const trousse = objet(scene, "trousse");
  {
    // Feutre : des fibres en tous sens, pas de fil ni de côtes
    const fibres = texture(
      128,
      128,
      (g, W, H) => {
        g.fillStyle = "#808080";
        g.fillRect(0, 0, W, H);
        for (let k = 0; k < 1400; k++) {
          const x = alea() * W;
          const y = alea() * H;
          const a = alea() * Math.PI;
          const l = entre(1, 4);
          g.strokeStyle = alea() > 0.5 ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.35)";
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
          g.stroke();
        }
      },
      false,
    );
    fibres.wrapS = fibres.wrapT = THREE.RepeatWrapping;
    const feutrine = tissu("#7a1621", { roughness: 1, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color("#a8404c"), bumpMap: fibres, bumpScale: 0.8 });
    const interieur = tissu("#240a0e", { roughness: 1, sheen: 0.3 });
    const Lt = 0.205;
    const Wd = 0.041;
    const Ht = 0.07;
    // Coupe : le contour extérieur part de la lèvre avant, fait le tour par le fond jusqu'à la
    // lèvre arrière, roule sur la lèvre, descend dedans, traverse le fond sombre et remonte.
    const coupe = (u: number, v: number): Trio => {
      const t = Math.abs(2 * u - 1);
      const s = (1 - t ** 4) ** 0.3;
      const x = (u - 0.5) * Lt * (1 - 0.04 * Math.sin(v * Math.PI * 2) ** 2);
      // Ouverte au milieu, fermeture refermée près des bouts
      const ouvert = lisse(0.04, 0.3, u) * lisse(0.96, 0.7, u);
      const phi0 = 0.004 + 0.68 * ouvert;
      // Aux deux bouts, la feutrine est pincée en une couture verticale (pas en pointe).
      const a = Wd * s;
      const b = (Ht / 2) * (0.5 + 0.5 * s ** 0.6);
      const yc = b;
      const affaisse = 0.012 * ouvert;
      const exterieur = (phi: number): [number, number] => {
        const sn = Math.sin(phi);
        const cs = Math.cos(phi);
        let z = a * Math.sign(sn) * Math.abs(sn) ** 0.62;
        let y = yc + b * Math.sign(cs) * Math.abs(cs) ** 0.62;
        // Le bas s'étale, le haut s'affaisse et les lèvres s'écartent
        z *= 1 + 0.1 * lisse(0, -1, cs) - 0.06 * lisse(0.3, 1, cs);
        y -= affaisse * lisse(0.2, 1, cs);
        y = Math.max(y, 0.0015 * s);
        return [z, y];
      };
      const [zL, yL] = exterieur(phi0);
      const [zR, yR] = exterieur(2 * Math.PI - phi0);
      const prof = 0.016 * ouvert;
      let p: [number, number];
      if (v <= 0.8) p = exterieur(phi0 + (v / 0.8) * (2 * Math.PI - 2 * phi0));
      else if (v <= 0.84) {
        const k = (v - 0.8) / 0.04;
        const r = 0.002;
        p = [zR + r - r * Math.cos(k * Math.PI), yR + r * Math.sin(k * Math.PI) * 1.2];
      } else if (v <= 0.88) {
        const k = (v - 0.84) / 0.04;
        p = [zR + 0.004 + k * 0.002 * ouvert, yR - k * prof];
      } else if (v <= 0.96) {
        const k = (v - 0.88) / 0.08;
        p = [zR + 0.006 * ouvert + k * (zL - zR - 0.012 * ouvert), yR - prof + Math.sin(k * Math.PI) * -0.004 * ouvert];
      } else {
        const k = (v - 0.96) / 0.04;
        p = [zL - 0.006 * ouvert + k * 0.006 * ouvert, yL - prof * (1 - k)];
      }
      // Petits plis de feutre mou, irréguliers
      const pli = 0.0011 * (Math.sin(u * 23 + v * 9 + 1.3) * Math.sin(v * 17 - u * 7) + 0.6 * Math.sin(u * 41 - v * 29 + 0.4) * Math.sin(u * 13)) * s;
      return [x, p[1] + pli, p[0] + pli * 0.5];
    };
    const gT = new THREE.Group();
    gT.position.set(0.73, Y, 0.44);
    gT.rotation.y = 1.83;
    // Anneaux resserrés vers les bouts, pour que la couture pincée s'arrondisse
    maille(gT, surface(36, 60, (u, v) => coupe(0.5 - 0.5 * Math.cos(Math.PI * u), v), [7, 6], true, [[0.84, 0], [1, 1]]), [feutrine, interieur], [0, 0, 0]);
    // Fermeture éclair : deux rubans noirs à dents le long des lèvres, curseur et tirette
    const dents = texture(64, 16, (g, W, H) => {
      g.fillStyle = "#18181a";
      g.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 8) {
        g.fillStyle = "#3b3b3e";
        g.fillRect(x, 0, 5, H * 0.45);
      }
    });
    dents.wrapS = THREE.RepeatWrapping;
    const ruban0 = new THREE.MeshStandardMaterial({ map: dents, roughness: 0.6 });
    for (const lev of [0, 0.8]) {
      const pts: Trio[] = [];
      for (let k = 0; k <= 16; k++) {
        const u = 0.06 + (k / 16) * 0.88;
        const p = coupe(u, lev);
        pts.push([p[0], p[1] + 0.0012, p[2] * 1.04]);
      }
      ruban(gT, pts, { l: 0.0065, e: 0.0014 }, ruban0, [0, 1, 0], 40, false, 50);
    }
    const bout0 = coupe(0.07, 0);
    const curseur = mat("#3c3c40", { metalness: 0.7, roughness: 0.35 });
    arrondi(gT, [bout0[0] - 0.006, bout0[0] + 0.006], [bout0[1] + 0.0005, bout0[1] + 0.0055], [-0.005, 0.005], 0.0015, curseur);
    ruban(gT, [[bout0[0] - 0.004, bout0[1] + 0.004, 0], [bout0[0] - 0.016, bout0[1] + 0.0015, 0.003], [bout0[0] - 0.026, bout0[1] - 0.006, 0.006]], { l: 0.006, e: 0.0015 }, mat("#121214", { roughness: 0.8 }), [0, 1, 0], 10);
    // Stylos : couchés dans la longueur, ils sortent de l'ouverture vers l'avant
    const stylos: [string, string, number, number, number, number][] = [
      ["#f4f4f2", "#2f62c9", 0.145, 0.004, -0.006, 0.44],
      ["#f1f1ef", "#a9abb0", 0.14, 0.0048, 0.007, 0.38],
      ["#7fd04a", "#2a2a2a", 0.12, 0.0062, 0.0, 0.52],
      ["#1d1d1f", "#1d1d1f", 0.138, 0.0045, -0.012, 0.4],
      ["#cfe4f5", "#1f3f9a", 0.15, 0.0038, 0.012, 0.33],
      ["#d7b27a", "#3a3a3a", 0.15, 0.0035, -0.002, 0.58],
    ];
    const encres = nuancier([...new Set(stylos.flatMap(([a, b]) => [a, b]))], { roughness: 0.38 });
    stylos.forEach(([corps, capuchon, long, r, dz, pente], i) => {
      const xa = 0.07 - i * 0.005;
      const a: Trio = [xa, 0.012, dz];
      const dir = V(-Math.cos(pente), Math.sin(pente), dz * 1.5).normalize();
      const b: Trio = [a[0] + dir.x * long, a[1] + dir.y * long, a[2] + dir.z * long];
      const c: Trio = [a[0] + dir.x * long * 0.62, a[1] + dir.y * long * 0.62, a[2] + dir.z * long * 0.62];
      encres.teindre(barre(gT, a, c, r, r, encres.m, i === 5 ? 6 : 10), corps);
      encres.teindre(barre(gT, c, b, r * 1.12, r * 0.95, encres.m, 10), capuchon);
      if (i !== 5 && i !== 2) encres.teindre(barre(gT, [c[0] + dir.x * 0.008, c[1] + dir.y * 0.008 + r * 1.2, c[2]], [b[0] - dir.x * 0.004, b[1] - dir.y * 0.004 + r * 1.2, b[2]], 0.0011, 0.0011, encres.m, 6, false), capuchon);
    });
    trousse.add(gT);
  }

  // ——— Manette Xbox vert olive : une seule coque moulée ———
  const manette = objet(scene, "manette");
  {
    const grainTex = texture(
      128,
      128,
      (g, W, H) => {
        g.fillStyle = "#808080";
        g.fillRect(0, 0, W, H);
        for (let k = 0; k < 2600; k++) {
          g.fillStyle = alea() > 0.5 ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.25)";
          g.fillRect(alea() * W, alea() * H, 1, 1);
        }
      },
      false,
    );
    grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping;
    const marbre = texture(256, 256, (g, W, H) => {
      g.fillStyle = "#6d705b";
      g.fillRect(0, 0, W, H);
      for (let k = 0; k < 70; k++) {
        const x = alea() * W;
        const y = alea() * H;
        const r = entre(6, 26);
        const d = g.createRadialGradient(x, y, 0, x, y, r);
        const c = alea() > 0.5 ? "88,92,78" : "102,106,92";
        d.addColorStop(0, `rgba(${c},0.5)`);
        d.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = d;
        g.fillRect(0, 0, W, H);
      }
    });
    const coque = new THREE.MeshStandardMaterial({ map: marbre, roughness: 0.62, bumpMap: grainTex, bumpScale: 0.25 });
    const champ: Champ = (x, y, z) => {
      const ax = Math.abs(x);
      let d = sdEllipsoide(x, y - 0.03, z + 0.006, 0.058, 0.0165, 0.035);
      d = smin(d, sdEllipsoide(ax - 0.04, y - 0.031, z + 0.02, 0.033, 0.018, 0.025), 0.014);
      d = smin(d, sdSegment(ax, y, z, [0.043, 0.031, -0.002], [0.058, 0.017, 0.052], 0.0215, 0.0185), 0.016);
      // Gâchettes sous l'avant
      d = smin(d, sdEllipsoide(ax - 0.042, y - 0.016, z + 0.033, 0.014, 0.012, 0.016), 0.008);
      // Dessus un peu creusé au milieu, entre les sticks
      d += 0.0025 * Math.exp(-((x / 0.025) ** 2) - (((z - 0.005) / 0.025) ** 2)) * lisse(0.03, 0.045, y);
      return d;
    };
    const geoM = implicite(champ, [-0.09, -0.004, -0.065], [0.09, 0.058, 0.085], 0.004, (x, _y, z) => [x * 14, z * 14]);
    geoM.computeBoundingBox();
    const bas = geoM.boundingBox!.min.y;
    const gM = new THREE.Group();
    gM.position.set(0.47, Y - bas, 0.55);
    gM.rotation.y = -0.28;
    maille(gM, geoM, coque, [0, 0, 0]);
    const dessus = (x: number, z: number) => toucher(champ, [x, 0.07, z], [0, -1, 0], 0.1)?.y ?? 0.045;
    const boutons = nuancier(["#2d2f2a", "#3a3c36", "#33352f", "#ecebe6"], { roughness: 0.45 });
    const sombre = boutons.m;
    const pieceCoque = mat("#686b5c", { roughness: 0.55 });
    // Sticks : socle sombre, tige, tête concave couleur de la coque au centre caoutchouté
    const profilTete = [
      V(0.0001, 0.0068),
      V(0.0045, 0.0071),
      V(0.0078, 0.0083),
      V(0.0098, 0.0089),
      V(0.0101, 0.0081),
      V(0.0099, 0.0058),
      V(0.0086, 0.0048),
      V(0.004, 0.0044),
      V(0.0035, 0.0),
    ].map((p) => new THREE.Vector2(p.x, p.y));
    for (const [sx2, sz2] of [
      [-0.038, -0.012],
      [0.021, 0.015],
    ]) {
      const y = dessus(sx2, sz2);
      boutons.teindre(cylindre(gM, 0.0128, 0.0135, 0.004, sombre, [sx2, y - 0.0005, sz2], 20), "#2d2f2a");
      maille(gM, new THREE.LatheGeometry(profilTete, 20), pieceCoque, [sx2, y + 0.003, sz2]);
      boutons.teindre(cylindre(gM, 0.0058, 0.0058, 0.0005, sombre, [sx2, y + 0.0101, sz2], 16, undefined, false), "#3a3c36");
    }
    // Croix directionnelle
    {
      const y = dessus(-0.021, 0.016);
      boutons.teindre(cylindre(gM, 0.0115, 0.0115, 0.002, sombre, [-0.021, y + 0.0002, 0.016], 20), "#2d2f2a");
      arrondi(gM, [-0.0292, -0.0128], [y + 0.0008, y + 0.0035], [0.0137, 0.0183], 0.001, pieceCoque);
      arrondi(gM, [-0.0233, -0.0187], [y + 0.0008, y + 0.0035], [0.0078, 0.0242], 0.001, pieceCoque);
    }
    // A, B, X, Y en losange, gris fumé
    for (const [dx, dz] of [
      [0, -0.0092],
      [0, 0.0092],
      [-0.0092, 0],
      [0.0092, 0],
    ]) {
      const x = 0.041 + dx;
      const z = -0.012 + dz;
      const y = dessus(x, z);
      boutons.teindre(cylindre(gM, 0.0044, 0.0046, 0.0035, sombre, [x, y + 0.0012, z], 16), "#33352f");
    }
    // Bouton Xbox (blanc cassé), boutons Affichage, Menu et Partage
    {
      const y = dessus(0, -0.029);
      boutons.teindre(cylindre(gM, 0.0072, 0.0074, 0.0022, sombre, [0, y + 0.0004, -0.029], 24), "#ecebe6");
      for (const [x, z] of [
        [-0.011, -0.011],
        [0.011, -0.011],
        [0, -0.004],
      ])
        boutons.teindre(cylindre(gM, 0.0028, 0.0028, 0.0022, sombre, [x, dessus(x, z) + 0.0004, z], 12), "#2d2f2a");
    }
    // Gâchettes hautes (bumpers) le long du bord avant, séparées par un creux sombre
    for (const s of [-1, 1]) {
      const pts: Trio[] = [];
      for (let k = 0; k <= 6; k++) {
        const x = s * (0.018 + k * 0.0075);
        const p = toucher(champ, [x, 0.03, -0.09], [0, 0, 1], 0.1);
        if (p) pts.push([p.x, p.y + 0.001, p.z + 0.0018]);
      }
      if (pts.length > 2) ruban(gM, pts, { l: 0.008, e: 0.005, rond: true }, pieceCoque, [0, 0, -1], 20);
    }
    manette.add(gM);
  }

  // ——— Bout droit : carnet, clés, chiffon noir ———
  const papiers = objet(scene, "papiers");
  {
    // Carnet A6 à spirale, couverture blanche cartonnée dont un coin se soulève
    const gC = new THREE.Group();
    gC.position.set(1.865, Y, 0.565);
    gC.rotation.y = 0.07;
    const cl = 0.105;
    const cp = 0.148;
    feuille(gC, cl, cp, mat("#8e8a83", { roughness: 0.85, side: THREE.DoubleSide }), [0, 0.0004, 0], 0, () => 0, 1, 1);
    const tranche = texture(64, 32, (g, W, H) => {
      g.fillStyle = "#f1eee7";
      g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 2) {
        g.fillStyle = `rgba(150,140,125,${entre(0.2, 0.5)})`;
        g.fillRect(0, y, W, 1);
      }
    });
    const tr = new THREE.MeshStandardMaterial({ map: tranche, roughness: 0.9 });
    pave(gC, [-cl / 2 + 0.002, cl / 2 - 0.002], [0.0008, 0.0078], [-cp / 2 + 0.008, cp / 2 - 0.002], [tr, tr, mat("#f6f4ee"), tr, tr, tr]);
    feuille(gC, cl, cp - 0.006, mat("#f3f2ee", { roughness: 0.45, side: THREE.DoubleSide }), [0, 0.0082, 0.003], 0, (u, v) => 0.006 * lisse(0.6, 1, u) ** 2 * lisse(0.55, 1, v) ** 2, 8, 10);
    // Spirale
    const spirale = mat("#9da1a6", { metalness: 0.8, roughness: 0.35 });
    for (let k = 0; k < 13; k++) {
      const x = -cl / 2 + 0.008 + k * ((cl - 0.016) / 12);
      maille(gC, new THREE.TorusGeometry(0.0046, 0.0007, 4, 10), spirale, [x, 0.0045, -cp / 2 + 0.0035], [0, Math.PI / 2, 0]);
    }
    papiers.add(gC);

    // Trousseau : clés découpées (dents, tête percée) qui se chevauchent, porte-clés bleu
    const profilCle = (long: number, dents: number[], tete: "ronde" | "carree") => {
      const s = new THREE.Shape();
      const r = 0.012;
      if (tete === "ronde") {
        s.moveTo(r * Math.cos(0.42), -r * Math.sin(0.42));
        s.absarc(0, 0, r, -0.42, 0.42, true);
      } else {
        s.moveTo(r * 0.9, -0.004);
        s.lineTo(r * 0.9, -r * 0.8);
        s.quadraticCurveTo(r * 0.9, -r, r * 0.6, -r);
        s.lineTo(-r * 0.7, -r);
        s.quadraticCurveTo(-r, -r, -r, -r * 0.7);
        s.lineTo(-r, r * 0.7);
        s.quadraticCurveTo(-r, r, -r * 0.7, r);
        s.lineTo(r * 0.6, r);
        s.quadraticCurveTo(r * 0.9, r, r * 0.9, r * 0.8);
        s.lineTo(r * 0.9, 0.004);
      }
      const x0 = r * 0.92;
      s.lineTo(x0 + 0.004, 0.0045);
      s.lineTo(long - 0.006, 0.0045);
      s.lineTo(long, 0.001);
      // Dents sur le dessus de la lame, du bout vers la tête
      const pas = (long - x0 - 0.012) / dents.length;
      let x = long - 0.004;
      s.lineTo(x, -0.0005);
      for (const d of dents) {
        s.lineTo(x - pas * 0.5, -0.0005 - d);
        x -= pas;
        s.lineTo(x, -0.0005);
      }
      s.lineTo(x0 + 0.004, -0.004);
      s.lineTo(x0, -0.004);
      const trou = new THREE.Path();
      trou.absarc(-0.005, 0, 0.0028, 0, Math.PI * 2, true);
      s.holes.push(trou);
      return s;
    };
    const nickel = mat("#c8cacd", { metalness: 0.85, roughness: 0.3 });
    const laiton = mat("#c9a24a", { metalness: 0.85, roughness: 0.32 });
    const gK = new THREE.Group();
    gK.position.set(1.905, Y + 0.0015, 0.455);
    gK.rotation.y = 0.5;
    maille(gK, new THREE.TorusGeometry(0.0125, 0.0011, 5, 28), nickel, [0, 0.0012, 0], [Math.PI / 2, 0, 0]);
    const cles: [number, number[], "ronde" | "carree", THREE.Material, number][] = [
      [0.056, [0.0022, 0.0012, 0.0026, 0.0009, 0.0018], "ronde", nickel, 0.1],
      [0.05, [0.0015, 0.0025, 0.001, 0.002], "carree", laiton, 0.75],
      [0.06, [0.0026, 0.0011, 0.0019, 0.0024, 0.0012], "ronde", nickel, -0.55],
      [0.045, [0.0018, 0.0012, 0.0022], "carree", nickel, 1.5],
    ];
    cles.forEach(([long, dents, tete, m, a], k) => {
      const piv = new THREE.Group();
      piv.rotation.y = a;
      piv.position.y = 0.0008 + k * 0.0021;
      // Le trou de la tête est sur l'anneau
      const geoCle = new THREE.ExtrudeGeometry(profilCle(long, dents, tete), { depth: 0.0016, bevelEnabled: true, bevelSize: 0.0003, bevelThickness: 0.0003, bevelSegments: 1, curveSegments: 6 });
      const cle = maille(piv, geoCle, m, [0.0125 + 0.005, 0, 0], [Math.PI / 2, 0, 0]);
      cle.rotation.z = k % 2 ? 0.05 : -0.04;
      gK.add(piv);
    });
    const fob = rectArrondi(0.022, 0.036, 0.008);
    const trouFob = new THREE.Path();
    trouFob.absarc(0.011, 0.031, 0.0025, 0, Math.PI * 2, true);
    fob.holes.push(trouFob);
    const pivFob = new THREE.Group();
    pivFob.rotation.y = 2.6;
    extrusion(pivFob, fob, 0.0032, mat("#2f8ea0", { roughness: 0.55 }), [-0.011 + 0.0125 + 0.002, 0.0005 + 0.0034, -0.031 + 0.0], [Math.PI / 2, 0, 0], 0.0008);
    gK.add(pivFob);
    papiers.add(gK);

    // Chiffon noir posé derrière le tapis : un pan replié et deux plis mous, presque à plat
    feuille(
      papiers,
      0.21,
      0.13,
      tissu("#16171a", { roughness: 0.95, sheen: 0.35, side: THREE.DoubleSide }),
      [1.72, Y + 0.0032, 0.148],
      0.2,
      (u, v) => {
        const pan = 0.0075 * Math.exp(-(((u - 0.62 - 0.1 * v) / 0.085) ** 2));
        const pli1 = 0.005 * Math.exp(-(((v - 0.38 + 0.2 * u) / 0.075) ** 2)) * lisse(0.05, 0.45, u);
        const pli2 = 0.004 * Math.exp(-(((u + v - 1.2) / 0.06) ** 2));
        const bord = Math.min(u, 1 - u, v, 1 - v);
        return (pan + pli1 + pli2) * lisse(0, 0.16, bord) + 0.0007 * Math.sin(u * 21 + v * 9) * Math.sin(v * 13 + 1);
      },
      22,
      14,
    );
  }

  // ——— Lampe boule en papier, sur un trépied en fil ———
  const lampe = objet(scene, "lampe");
  {
    const lx = 1.885;
    const lz = 0.355;
    const R = 0.082;
    const ouverture = 0.5;
    const nervures = 15;
    const dTheta = Math.PI / nervures;
    const longueurTheta = Math.PI - ouverture;
    const papier = texture(512, 512, (g, W, H) => {
      g.fillStyle = "#f7f3ea";
      g.fillRect(0, 0, W, H);
      for (let k = 0; k < 900; k++) {
        g.fillStyle = `rgba(205,195,175,${alea() * 0.16})`;
        g.fillRect(alea() * W, alea() * H, entre(1, 4), 1);
      }
      // Le fil des nervures, qu'on devine à travers le papier
      for (let k = 1; k < nervures; k++) {
        const y = ((k * dTheta) / longueurTheta) * H;
        if (y > H) break;
        g.fillStyle = "rgba(150,140,125,0.45)";
        g.fillRect(0, y - 1, W, 2);
      }
      // Coutures verticales des bandes de papier
      for (let k = 0; k < 6; k++) {
        g.fillStyle = "rgba(180,170,150,0.25)";
        g.fillRect((k / 6) * W, 0, 2, H);
      }
    });
    const geoL = new THREE.SphereGeometry(1, 32, 52, 0, Math.PI * 2, 0, longueurTheta);
    const pl = geoL.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pl.count; i++) {
      const v = V(pl.getX(i), pl.getY(i), pl.getZ(i));
      const theta = Math.acos(borne(v.y, -1, 1));
      const phi = Math.atan2(v.z, v.x);
      // Le papier se creuse entre deux nervures
      const creux = Math.sin((Math.PI * theta) / dTheta) ** 2;
      const r = R * (1 - 0.034 * creux) * (1 + 0.007 * Math.sin(3 * phi + theta * 2));
      pl.setXYZ(i, v.x * r, v.y * r * 0.95, v.z * r);
    }
    lisser(geoL);
    const yc = Y + 0.04 + R * 0.95 * Math.cos(ouverture);
    maille(lampe, geoL, mat("#ffffff", { map: papier, roughness: 0.93, side: THREE.DoubleSide, emissive: "#fff1dc", emissiveIntensity: 0.05 }), [lx, yc, lz]);
    // Ampoule et douille, qu'on voit par l'ouverture du bas
    maille(lampe, new THREE.SphereGeometry(0.018, 16, 12), mat("#f4f2ec", { roughness: 0.3 }), [lx, Y + 0.075, lz]);
    cylindre(lampe, 0.011, 0.011, 0.02, mat("#e9e7e2", { roughness: 0.5 }), [lx, Y + 0.052, lz], 14);
    // Trépied en fil blanc : un anneau sous la boule, trois pattes en V
    const fil = mat("#f3f3f0", { roughness: 0.4 });
    const ra = R * Math.sin(ouverture) * 0.98;
    const ya = yc - R * 0.95 * Math.cos(ouverture) + 0.001;
    maille(lampe, new THREE.TorusGeometry(ra, 0.0013, 5, 32), fil, [lx, ya, lz], [Math.PI / 2, 0, 0]);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.4;
      const p = (ang: number, r: number, y: number): Trio => [lx + Math.cos(ang) * r, y, lz + Math.sin(ang) * r];
      tube(lampe, [p(a - 0.45, ra, ya), p(a - 0.18, ra + 0.012, Y + 0.018), p(a, 0.058, Y + 0.0015), p(a + 0.18, ra + 0.012, Y + 0.018), p(a + 0.45, ra, ya)], 0.0013, fil, 24);
    }
    // Câble blanc qui passe par-dessus le bout du bureau (la suite, jusqu'à la multiprise, est rangée
    // avec les câbles du sol : sinon le cadrage de la lampe engloberait tout le bout de la pièce).
    tube(lampe, [
      [lx + 0.01, ya - 0.002, lz + 0.01],
      [lx + 0.03, Y + 0.0035, lz + 0.05],
      [1.955, Y + 0.003, lz + 0.09],
      [1.9715, Y - 0.012, lz + 0.1],
      [1.972, Y - 0.06, lz + 0.11],
    ], 0.0022, cableBlanc, 24);
  }

  // ——— Chaise : coque blanche moulée d'un seul tenant, pieds en hêtre ———
  const chaise = objet(scene, "chaise");
  {
    const coqueMat = mat("#f1efea", { roughness: 0.45 });
    const g = new THREE.Group();
    g.position.set(1.2, 0, 1.02);
    g.rotation.y = 0.06;
    // Profil de la coque (milieu), de l'avant de l'assise au haut du dossier ; la chaise regarde −z.
    const profil = new THREE.CatmullRomCurve3(
      [
        [-0.212, 0.418],
        [-0.204, 0.45],
        [-0.17, 0.466],
        [-0.08, 0.461],
        [0.03, 0.46],
        [0.12, 0.47],
        [0.165, 0.5],
        [0.19, 0.57],
        [0.205, 0.66],
        [0.222, 0.76],
        [0.24, 0.862],
      ].map(([z, y]) => V(0, y, z)),
    );
    const S = profil.getLength();
    const largeur = (s: number) => {
      // demi-largeur selon l'abscisse curviligne : coins arrondis devant, taille au creux, haut rond
      const v = s / S;
      let w = 0.228 - 0.03 * Math.exp(-(((v - 0.53) / 0.12) ** 2)) - 0.008 * lisse(0.6, 0.85, v);
      const rAv = 0.05;
      if (s < rAv) w = w - rAv + Math.sqrt(rAv * rAv - (rAv - s) ** 2);
      const rH = 0.1;
      if (s > S - rH) w = w - rH + Math.sqrt(Math.max(0, rH * rH - (s - (S - rH)) ** 2));
      return Math.max(w, 0.004);
    };
    const creux = (v: number) => 0.022 + 0.045 * lisse(0.45, 0.75, v) - 0.04 * lisse(0.8, 1, v);
    const dessus = (u: number, v: number): THREE.Vector3 => {
      const s = v * S;
      const p = profil.getPointAt(v);
      const t = profil.getTangentAt(v);
      const n = V(0, t.z, -t.y); // vers la personne assise
      const x = (2 * u - 1) * largeur(s);
      const uu = 2 * u - 1;
      const releve = creux(v) * uu * uu - (v > 0.12 && v < 0.5 ? 0.008 * (1 - uu * uu) * Math.sin(((v - 0.12) / 0.38) * Math.PI) : 0);
      // Le haut du dossier est bombé : le milieu monte plus haut que les coins.
      return V(x, p.y, p.z).addScaledVector(n, releve).addScaledVector(t, 0.03 * (1 - uu * uu) * lisse(0.75, 1, v));
    };
    const ep = 0.011;
    const normaleDessus = (u: number, v: number) => {
      const e = 1e-3;
      const du = dessus(Math.min(1, u + e), v).sub(dessus(Math.max(0, u - e), v));
      const dv = dessus(u, Math.min(1, v + e)).sub(dessus(u, Math.max(0, v - e)));
      return du.cross(dv).normalize().negate();
    };
    const dessous = (u: number, v: number) => dessus(u, v).addScaledVector(normaleDessus(u, v), -ep);
    const nu = 30;
    const nv = 46;
    // Rangs resserrés vers l'avant de l'assise et le haut du dossier, là où la coque tourne
    const rv = (v: number) => v - (0.55 * Math.sin(2 * Math.PI * v)) / (2 * Math.PI);
    const ru = (u: number) => u - (0.5 * Math.sin(2 * Math.PI * u)) / (2 * Math.PI);
    maille(g, surface(nu, nv, (u, v) => dessus(ru(u), rv(v)).toArray() as Trio, [1, 1], true), coqueMat, [0, 0, 0]);
    maille(g, surface(nu, nv, (u, v) => dessous(ru(u), rv(v)).toArray() as Trio, [1, 1], false), coqueMat, [0, 0, 0]);
    // Rebord arrondi qui relie le dessus et le dessous tout autour
    const bordure: [number, number][] = [];
    for (let i = 0; i <= nu; i++) bordure.push([ru(i / nu), 0]);
    for (let j = 1; j <= nv; j++) bordure.push([1, rv(j / nv)]);
    for (let i = nu - 1; i >= 0; i--) bordure.push([ru(i / nu), 1]);
    for (let j = nv - 1; j >= 0; j--) bordure.push([0, rv(j / nv)]);
    const P: number[] = [];
    const I: number[] = [];
    const K = 6;
    const centreCoque = V(0, 0.55, 0.05);
    bordure.forEach(([u, v], k) => {
      const a = dessus(u, v);
      const b = dessous(u, v);
      const m = a.clone().add(b).multiplyScalar(0.5);
      const [u2, v2] = bordure[Math.min(bordure.length - 1, k + 1)];
      const [u1, v1] = bordure[Math.max(0, k - 1)];
      const tg = dessus(u2, v2).sub(dessus(u1, v1)).normalize();
      const n = normaleDessus(u, v);
      let dehors = tg.clone().cross(n).normalize();
      if (dehors.dot(m.clone().sub(centreCoque)) < 0 && Math.abs(dehors.y) < 0.9) dehors.negate();
      if (u > 0 && u < 1) dehors = v === 0 ? dessus(u, 0).sub(dessus(u, 0.02)).normalize() : dessus(u, 1).sub(dessus(u, 0.98)).normalize();
      for (let q = 0; q <= K; q++) {
        const th = (q / K) * Math.PI;
        const p = m.clone().addScaledVector(a.clone().sub(m), Math.cos(th)).addScaledVector(dehors, (ep / 2) * Math.sin(th));
        P.push(p.x, p.y, p.z);
      }
    });
    for (let k = 0; k < bordure.length - 1; k++)
      for (let q = 0; q < K; q++) {
        const a = k * (K + 1) + q;
        const b = a + 1;
        const c = a + K + 2;
        const d = a + K + 1;
        const milieu = V(P[3 * a], P[3 * a + 1], P[3 * a + 2]);
        const [u, v] = bordure[k];
        const centreBord = dessus(u, v).add(dessous(u, v)).multiplyScalar(0.5);
        const dir = milieu.sub(centreBord);
        if (dir.lengthSq() < 1e-10) dir.copy(normaleDessus(u, v));
        triVers(I, P, a, b, c, dir);
        triVers(I, P, a, c, d, dir);
      }
    const geoBord = new THREE.BufferGeometry();
    geoBord.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    geoBord.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    geoBord.setIndex(I);
    lisser(geoBord);
    maille(g, geoBord, coqueMat, [0, 0, 0]);
    // Platine noire sous l'assise et quatre pieds en hêtre, évasés, patins de feutre
    const fer = mat("#1c1d20", { roughness: 0.4, metalness: 0.6 });
    // Entretoise en X : deux plats d'acier noir vissés sous l'assise
    for (const s of [-1, 1]) {
      const plat = pave(g, [-0.2, 0.2], [0, 0.005], [-0.012, 0.012], fer);
      plat.position.set(0, 0.4425, 0.01);
      plat.rotation.y = s * 0.72;
    }
    cylindre(g, 0.028, 0.028, 0.006, fer, [0, 0.442, 0.01], 20);
    const hetre = mat("#d6b68b", { roughness: 0.55 });
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const haut2: Trio = [sx * 0.148, 0.441, sz * 0.13 + 0.01];
      const bas2: Trio = [sx * 0.205, 0.008, sz * 0.19 + 0.01];
      barre(g, bas2, haut2, 0.0115, 0.0165, hetre, 14);
      cylindre(g, 0.0118, 0.0118, 0.008, mat("#d9d5cc", { roughness: 0.9 }), [bas2[0], 0.004, bas2[2]], 12);
    }
    chaise.add(g);
  }

  // ——— Multiprises et câbles ———
  const multiprise = objet(scene, "multiprise");
  {
    const plastique = mat("#f3f3f1", { roughness: 0.38 });
    const creux = mat("#d8d8d4", { roughness: 0.5 });
    const trou = mat("#1b1b1c", { roughness: 0.9 });
    const chrome = mat("#cfd2d6", { metalness: 0.9, roughness: 0.25 });
    // Fiche ronde à stries (noire ou blanche)
    const ficheRonde = (g: THREE.Object3D, x: number, m: THREE.Material) => {
      const geo = new THREE.CylinderGeometry(0.0145, 0.0168, 0.026, 27, 2);
      const q = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < q.count; i++) {
        const a = Math.atan2(q.getZ(i), q.getX(i));
        const r = Math.hypot(q.getX(i), q.getZ(i));
        if (r > 0.01) {
          const k = 1 + 0.045 * Math.max(0, Math.cos(a * 9)) ** 2;
          q.setX(i, q.getX(i) * k);
          q.setZ(i, q.getZ(i) * k);
        }
      }
      geo.computeVertexNormals();
      maille(g, geo, m, [x, 0.054, 0]);
      maille(g, new THREE.SphereGeometry(0.0146, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, [x, 0.067, 0]).scale.set(1, 0.45, 1);
      cylindre(g, 0.0042, 0.0055, 0.012, m, [x, 0.078, 0], 12);
    };
    const prise = (x: number, z: number, rot: number, fiches: Record<number, "noire" | "blanche" | "chargeur">) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rot;
      arrondi(g, [-0.17, 0.17], [0, 0.041], [-0.031, 0.031], 0.013, plastique, true, 2);
      for (let k = 0; k < 5; k++) {
        const cx = -0.12 + k * 0.05;
        // Alvéole en creux : fond plus sombre, bord arrondi, deux trous et la broche de terre
        cylindre(g, 0.0172, 0.0172, 0.002, creux, [cx, 0.0402, 0], 20);
        maille(g, new THREE.TorusGeometry(0.0176, 0.0014, 3, 20), plastique, [cx, 0.0412, 0], [Math.PI / 2, 0, 0], false);
        for (const e of [-0.0095, 0.0095]) cylindre(g, 0.0024, 0.0024, 0.0008, trou, [cx + e, 0.0414, 0], 8, undefined, false);
        cylindre(g, 0.0023, 0.0023, 0.006, chrome, [cx, 0.044, 0.0105], 10);
        const f = fiches[k];
        if (f === "noire") ficheRonde(g, cx, noir);
        else if (f === "blanche") ficheRonde(g, cx, plastique);
        else if (f === "chargeur") arrondi(g, [cx - 0.019, cx + 0.019], [0.041, 0.083], [-0.022, 0.022], 0.006, plastique);
      }
      // Interrupteur à bascule rouge, éclairé
      arrondi(g, [0.142, 0.164], [0.036, 0.0465], [-0.0135, 0.0135], 0.003, mat("#c81c1c", { roughness: 0.3, emissive: "#ff2a20", emissiveIntensity: 0.35 }));
      multiprise.add(g);
      return g;
    };
    // Première multiprise sous l'assise, entre les pieds avant de la chaise
    const p1: [number, number] = [1.44, 0.735];
    prise(p1[0], p1[1], 0.18, { 0: "noire", 1: "chargeur", 3: "noire" });
    prise(1.74, 1.02, -0.3, { 1: "blanche", 4: "chargeur" });
    // Les câbles se croisent, se tordent et frôlent le sol (léger relief où ils se chevauchent).
    // Les longs câbles qui partent sous le bureau sont rangés avec le bureau (`l`) : le cadrage des
    // multiprises reste ainsi serré sur elles.
    const c = (pts: Trio[], r: number, m: THREE.Material) => tube(multiprise, pts, r, m, 42);
    const l = (pts: Trio[], r: number, m: THREE.Material) => tube(bureau, pts, r, m, 48);
    const a0 = (dx: number, dz: number, y = 0.003): Trio => [p1[0] + dx * Math.cos(0.18) + dz * Math.sin(0.18), y, p1[1] - dx * Math.sin(0.18) + dz * Math.cos(0.18)];
    // Câble de la multiprise vers la prise murale, sous le bureau
    l([a0(0.17, 0), a0(0.2, 0.0, 0.004), [1.66, 0.004, 0.74], [1.6, 0.0035, 0.58], [1.45, 0.004, 0.4], [1.42, 0.006, 0.2], [1.39, 0.05, 0.02], [1.38, 0.15, 0.012]], 0.0038, cableBlanc);
    // Alimentation de la tour (noir), qui passe par-dessus le câble blanc
    l([a0(-0.12, 0, 0.09), a0(-0.12, 0.01, 0.07), a0(-0.13, -0.03, 0.006), [1.18, 0.008, 0.64], [0.95, 0.004, 0.6], [0.7, 0.0045, 0.45], [0.45, 0.004, 0.3], [0.26, 0.004, 0.27], [0.15, 0.02, 0.29], [0.15, 0.12, 0.295]], 0.0042, cableNoir);
    // Alimentation de l'écran, qui remonte derrière le plateau
    l([a0(0.03, 0, 0.088), a0(0.035, -0.02, 0.05), a0(0.04, -0.05, 0.007), [1.36, 0.006, 0.6], [1.3, 0.05, 0.3], [1.24, 0.3, 0.12], [1.21, Y - 0.04, 0.1], [1.2, Y + 0.012, 0.15]], 0.0042, cableNoir);
    // Chargeur : câble blanc lâche par terre, embout USB-C au bout
    const lache: Trio[] = [a0(-0.07, 0, 0.085), a0(-0.07, 0.025, 0.04), a0(-0.06, 0.06, 0.004), [1.37, 0.004, 0.93], [1.47, 0.0045, 1.0], [1.55, 0.004, 0.96], [1.5, 0.004, 0.9], [1.6, 0.004, 0.88]];
    c(lache, 0.0022, cableBlanc);
    barre(multiprise, [1.6, 0.0035, 0.88], [1.625, 0.0035, 0.879], 0.0035, 0.0035, plastique, 10);
    // Chargeurs bleus par terre, près de la poubelle
    arrondi(multiprise, [1.84, 1.91], [0, 0.028], [0.95, 0.99], 0.008, mat("#3b6fd0", { roughness: 0.4 }));
    arrondi(multiprise, [1.6, 1.65], [0, 0.024], [1.1, 1.14], 0.008, mat("#5a8ee0", { roughness: 0.4 }));
    // Suite du câble de la lampe : il descend le long de l'armoire, contourne la poubelle et se branche
    l([[1.972, Y - 0.06, 0.465], [1.975, 0.4, 0.52], [1.976, 0.06, 0.6], [1.982, 0.004, 0.68], [1.982, 0.004, 0.84], [1.94, 0.004, 0.93], [1.8, 0.004, 0.935], [1.71, 0.004, 0.95], [1.676, 0.03, 0.985], [1.673, 0.075, 0.999]], 0.0022, cableBlanc);
    // Câble du chargeur bleu, branché sur la deuxième multiprise
    c([[1.816, 0.078, 1.044], [1.828, 0.05, 1.032], [1.848, 0.006, 1.004], [1.868, 0.006, 0.99], [1.874, 0.012, 0.975]], 0.0018, cableBlanc);
  }

  // ——— Poubelle : seau en métal laqué crème, sac blanc rabattu sur le bord ———
  const poubelle = objet(scene, "poubelle");
  {
    const px = 1.855;
    const pz = 0.785;
    const tole = new THREE.MeshStandardMaterial({ color: "#ebe7dd", roughness: 0.36, side: THREE.DoubleSide });
    const hP = 0.3;
    const rH = 0.118;
    const rB = 0.102;
    const rayon = (y: number) => rB + ((rH - rB) * y) / hP;
    maille(poubelle, new THREE.CylinderGeometry(rH, rB, hP, 40, 1, true), tole, [px, hP / 2 + 0.003, pz]);
    cylindre(poubelle, rB, rB, 0.004, tole, [px, 0.004, pz], 40);
    maille(poubelle, new THREE.TorusGeometry(rH + 0.002, 0.0035, 6, 40), tole, [px, hP + 0.003, pz], [Math.PI / 2, 0, 0]);
    maille(poubelle, new THREE.TorusGeometry(rB + 0.0015, 0.0028, 5, 40), tole, [px, 0.006, pz], [Math.PI / 2, 0, 0]);
    maille(poubelle, new THREE.TorusGeometry(rayon(0.035) + 0.0008, 0.0016, 4, 40), tole, [px, 0.038, pz], [Math.PI / 2, 0, 0]);
    // Sac : dedans le long de la paroi, par-dessus le bord, puis il pend dehors en plis
    const sacMat = new THREE.MeshStandardMaterial({ color: "#f4f4f1", roughness: 0.42, side: THREE.DoubleSide, normalMap: plisCommuns(), normalScale: new THREE.Vector2(0.7, 0.7) });
    const yBord = hP + 0.003;
    const sacP = (u: number, v: number): Trio => {
      const phi = u * Math.PI * 2;
      const plis = 0.004 * Math.max(0, Math.sin(7 * phi + 0.8 * Math.sin(3 * phi))) + 0.002 * Math.sin(13 * phi);
      let r: number;
      let y: number;
      if (v < 0.45) {
        const k = v / 0.45;
        y = 0.12 + k * (yBord - 0.12);
        r = rayon(y) - 0.004 - plis * (1 - k);
      } else if (v < 0.55) {
        const k = (v - 0.45) / 0.1;
        const a = k * Math.PI;
        r = rH + 0.002 - 0.006 * Math.cos(a);
        y = yBord + 0.0065 * Math.sin(a);
      } else {
        const k = (v - 0.55) / 0.45;
        const pend = 0.05 + 0.018 * Math.sin(2 * phi + 1) + 0.01 * Math.sin(5 * phi + 2);
        y = yBord - k * pend;
        r = rayon(Math.max(0, y)) + 0.0085 + plis * (0.6 + k) + 0.004 * k * k;
      }
      return [px + Math.cos(phi) * r, y, pz + Math.sin(phi) * r];
    };
    maille(poubelle, surface(64, 24, sacP, [6, 2]), sacMat, [0, 0, 0]);
    // Papiers froissés et une grande feuille pliée qui dépasse
    const feuilleMat = mat("#f5f3ee", { roughness: 0.85, side: THREE.DoubleSide });
    boulette(poubelle, 0.05, feuilleMat, [px - 0.035, hP - 0.02, pz - 0.02], [1, 0.85, 1]);
    boulette(poubelle, 0.042, feuilleMat, [px + 0.04, hP - 0.03, pz + 0.035], [1, 0.9, 1.1]);
    const grande = feuille(poubelle, 0.13, 0.15, feuilleMat, [px - 0.01, hP - 0.005, pz - 0.04], 0.4, (u, v) => 0.025 * Math.abs(u - 0.45) + 0.008 * Math.sin(v * 3) - 0.015 * v * v, 10, 10, -0.75);
    grande.rotation.z = 0.12;
  }

  // ——— Sac à dos noir, mou et affaissé, debout entre la caisse et la chaise ———
  const sac = objet(scene, "sac");
  {
    const nylon = tissu("#17181c", { roughness: 0.82, sheen: 0, normalScale: new THREE.Vector2(0.5, 0.5) });
    const sangle = mat("#101114", { roughness: 0.75 });
    const zip = mat("#2a2b2f", { roughness: 0.45, metalness: 0.2 });
    const zb = -0.058; // dos plat
    // Profil de face (largeur) et de côté (épaisseur) selon la hauteur ; le haut retombe en avant.
    const champ: Champ = (x, y, z) => {
      const t = borne(y / 0.41, 0, 1);
      // Le haut, vide, retombe vers l'avant ; le bas, plein, s'élargit et bombe.
      const zz = z - 0.05 * t * t + 0.008 * Math.sin(t * Math.PI);
      const hw = 0.148 + 0.022 * (1 - t) ** 2 + 0.004 * Math.sin(y * 31);
      const face = sdRect(x, y - 0.205, hw, 0.205, y > 0.205 ? 0.12 : 0.05);
      const bombe = 0.072 * (1 - 0.55 * t * t) * (1 - 0.25 * (x / hw) ** 2);
      const cote = sdRect(zz - (zb + bombe), y - 0.205, bombe, 0.205, 0.035);
      let d = smax(face, cote, 0.03);
      // Poche avant bombée
      const yp = 0.125;
      const fp = zb + 2 * 0.068 * (1 - 0.42 * (yp / 0.41) ** 2);
      const poche = smax(sdRect(x, y - yp, 0.112, 0.092, 0.04), sdEllipsoide(0, y - yp, zz - fp + 0.012, 1, 0.13, 0.034) + 0.0 * x, 0.012);
      d = smin(d, poche, 0.008);
      // Fond posé à plat, tissu qui fait des plis mous
      d = smax(d, 0.003 - y, 0.012);
      d += 0.0022 * Math.sin(x * 33 + y * 9) * Math.sin(y * 21 - z * 6) + 0.0012 * Math.sin(x * 71 - y * 47 + 2);
      d += 0.0035 * Math.exp(-(((y - 0.31) / 0.018) ** 2)) * (1 - (x / hw) ** 2) * lisse(0, 0.04, z - zb);
      return d;
    };
    const geoSac = implicite(champ, [-0.19, -0.004, -0.085], [0.19, 0.43, 0.13], 0.0115, (x, y, z) => [((Math.atan2(x, z + 0.0001) + Math.PI) / (Math.PI * 2)) * 3, y * 2.4]);
    const pose = new THREE.Group();
    pose.position.set(0.62, 0, 1.1);
    pose.rotation.y = 0.65;
    maille(pose, geoSac, nylon, [0, 0, 0]);
    // Fermetures éclair : le tour du compartiment principal et le haut de la poche
    const surFace = (x: number, y: number) => {
      const p = toucher(champ, [x, y, 0.2], [0, 0, -1], 0.4);
      return p ? ([p.x, p.y, p.z + 0.0015] as Trio) : null;
    };
    const tour: Trio[] = [];
    for (let k = 0; k <= 24; k++) {
      const a = Math.PI * (k / 24);
      const x = -Math.cos(a) * 0.132;
      const y = 0.09 + Math.sin(a) ** 0.55 * 0.275;
      const p = surFace(x, y);
      if (p) tour.push(p);
    }
    tube(pose, tour, 0.0023, zip, 80);
    const pochePts: Trio[] = [];
    for (let k = 0; k <= 10; k++) {
      const x = -0.1 + k * 0.02;
      const p = surFace(x, 0.198 - 0.012 * (x / 0.1) ** 2);
      if (p) pochePts.push(p);
    }
    tube(pose, pochePts, 0.002, zip, 30);
    // Curseurs et tirettes en sangle qui pendent
    const tirette = (p: Trio | undefined, pend: number) => {
      if (!p) return;
      arrondi(pose, [p[0] - 0.007, p[0] + 0.007], [p[1] - 0.004, p[1] + 0.004], [p[2], p[2] + 0.006], 0.0015, zip);
      ruban(pose, [[p[0], p[1] - 0.003, p[2] + 0.006], [p[0] + 0.004, p[1] - pend * 0.5, p[2] + 0.009], [p[0] + 0.002, p[1] - pend, p[2] + 0.007]], { l: 0.009, e: 0.0016 }, sangle, [0, 0, 1], 8);
    };
    tirette(tour[11], 0.035);
    tirette(tour[14], 0.03);
    tirette(pochePts[9], 0.028);
    // Étiquette tissée sur la poche
    const et = surFace(0, 0.15);
    if (et) arrondi(pose, [-0.022, 0.022], [et[1] - 0.007, et[1] + 0.007], [et[2] - 0.002, et[2] + 0.0005], 0.002, mat("#2e3036", { roughness: 0.7 }), false);
    // Poignée en sangle sur le dessus
    const sommet = toucher(champ, [0, 0.5, zb + 0.03], [0, -1, 0], 0.2);
    if (sommet) ruban(pose, [[-0.03, sommet.y - 0.004, sommet.z - 0.01], [-0.012, sommet.y + 0.02, sommet.z - 0.012], [0.012, sommet.y + 0.021, sommet.z - 0.01], [0.03, sommet.y - 0.004, sommet.z - 0.008]], { l: 0.025, e: 0.003 }, sangle, [0, 0, 1], 16);
    // Bretelles rembourrées contre le dos, puis sangles plates couchées au sol en S
    const surDos = (x: number, y: number, ecart: number): Trio => {
      const p = toucher(champ, [x, y, -0.25], [0, 0, 1], 0.4);
      return [x, y, (p ? p.z : zb) - ecart];
    };
    for (const s of [-1, 1]) {
      ruban(pose, [surDos(s * 0.045, 0.37, 0.006), surDos(s * 0.07, 0.3, 0.008), surDos(s * 0.098, 0.19, 0.009), surDos(s * 0.118, 0.09, 0.008), surDos(s * 0.128, 0.045, 0.006)], { l: 0.062, e: 0.015, rond: true }, nylon, [0, 0, -1], 30);
      const depart = surDos(s * 0.13, 0.035, 0.004);
      arrondi(pose, [depart[0] - 0.015, depart[0] + 0.015], [depart[1] - 0.009, depart[1] + 0.006], [depart[2] - 0.005, depart[2] + 0.001], 0.002, mat("#0c0c0e", { roughness: 0.5 }));
      const sol: Trio[] =
        s > 0
          ? [depart, [0.15, 0.012, zb - 0.035], [0.2, 0.0025, zb - 0.03], [0.25, 0.0025, 0.02], [0.3, 0.0025, 0.12], [0.36, 0.0025, 0.24], [0.39, 0.0025, 0.33]]
          : [depart, [-0.15, 0.012, zb - 0.035], [-0.19, 0.0025, zb - 0.045], [-0.235, 0.0025, zb - 0.02], [-0.26, 0.0025, 0.02], [-0.25, 0.0025, 0.06]];
      const hauts: Trio[] = sol.map((_, k) => (k === 0 ? [0, 0, -1] : k === 1 ? [0, 0.7, -0.7] : [0, 1, 0]));
      ruban(pose, sol, { l: 0.025, e: 0.002 }, sangle, hauts, 60);
      const fin = sol[sol.length - 1];
      const avant = sol[sol.length - 2];
      const d = V(fin[0] - avant[0], 0, fin[2] - avant[2]).normalize();
      barre(pose, [fin[0] - d.x * 0.004, 0.003, fin[2] - d.z * 0.004], [fin[0] + d.x * 0.012, 0.003, fin[2] + d.z * 0.012], 0.0025, 0.0025, mat("#0b0b0c", { roughness: 0.4 }), 8);
    }
    sac.add(pose);
  }

  // ——— Casque à grosses coques ovales, debout sur ses oreillettes, et boîtier d'écouteurs ———
  const casque = objet(scene, "casque");
  {
    const coque = mat("#1c1c1f", { roughness: 0.55 });
    const brillant = mat("#151517", { roughness: 0.22 });
    const similicuir = tissu("#1f1f22", { roughness: 0.55, sheen: 0.25, sheenRoughness: 0.4, normalScale: new THREE.Vector2(0.3, 0.3) });
    const tissuInt = tissu("#2a2a2e", { roughness: 0.95, sheen: 0.4 });
    const metalCasque = mat("#55585d", { metalness: 0.7, roughness: 0.38 });
    const g = new THREE.Group();
    g.position.set(0.94, Y, 0.43);
    g.rotation.y = 0.15;
    const yc = 0.052;
    const ay = 0.05;
    const az = 0.042;
    for (const cote of [1, -1]) {
      const o = new THREE.Group();
      o.rotation.y = cote > 0 ? 0 : Math.PI;
      // Coque ovale bombée vers l'extérieur
      const dome = (rho: number, w: number, gonfle = 0): Trio => [0.067 + 0.026 * (1 - rho ** 2.2) ** 0.55 + gonfle, yc + ay * rho * Math.cos(w * Math.PI * 2), az * rho * Math.sin(w * Math.PI * 2)];
      maille(o, surface(10, 28, (u, v) => dome(u, v)), coque, [0, 0, 0]);
      maille(o, surface(6, 28, (u, v) => dome(u * 0.6, v, 0.0006)), brillant, [0, 0, 0]);
      // Coussinet en similicuir (tore ovale), un peu écrasé côté tête
      const coussin = (u: number, v: number): Trio => {
        const t = u * Math.PI * 2;
        const s = v * Math.PI * 2;
        const cy = 0.037 * Math.cos(t);
        const cz = 0.029 * Math.sin(t);
        const n = V(0, 0.029 * Math.cos(t), 0.037 * Math.sin(t)).normalize();
        const w = Math.sin(s);
        const xr = 0.011 * Math.max(w, -0.75);
        const rr = 0.0122 * Math.cos(s);
        return [0.056 + xr, yc + cy + n.y * rr, cz + n.z * rr];
      };
      maille(o, surface(32, 12, coussin, [4, 1], true), similicuir, [0, 0, 0]);
      maille(o, new THREE.CircleGeometry(1, 24), tissuInt, [0.061, yc, 0], [0, -Math.PI / 2, 0]).scale.set(0.024, 0.031, 1);
      // Fourche autour du haut de l'oreillette, pivots sur les côtés
      const fourche: Trio[] = [];
      const hautsF: Trio[] = [];
      for (let k = 0; k <= 10; k++) {
        const a = -Math.PI / 2 + (Math.PI * k) / 10;
        fourche.push([0.07, yc + 0.057 * Math.cos(a), 0.048 * Math.sin(a)]);
        hautsF.push([0, Math.cos(a) / 0.057, Math.sin(a) / 0.048]);
      }
      ruban(o, fourche, { l: 0.011, e: 0.0055, rond: true }, coque, hautsF, 30);
      for (const s of [-1, 1]) cylindre(o, 0.006, 0.006, 0.004, metalCasque, [0.07, yc, s * 0.05], 14, [Math.PI / 2, 0, 0]);
      g.add(o);
    }
    // Arceau : coulisses, coque et coussin, penché en arrière
    const arceau = new THREE.Group();
    arceau.position.set(0, yc + 0.06, 0);
    arceau.rotation.x = -0.32;
    for (const s of [-1, 1]) arrondi(arceau, [s * 0.07 - 0.0045, s * 0.07 + 0.0045], [-0.004, 0.026], [-0.0035, 0.0035], 0.0015, metalCasque);
    const arc = (k: number, retrait: number): Trio => {
      const b = Math.PI * k;
      const ax2 = 0.07 + 0.011 * Math.sin(b) - retrait;
      const by = 0.08 - retrait;
      return [Math.cos(b) * ax2, 0.024 + Math.sin(b) * by, 0];
    };
    const ptsA: Trio[] = [];
    const hautsA: Trio[] = [];
    for (let k = 0; k <= 16; k++) {
      const b = Math.PI * (k / 16);
      ptsA.push(arc(k / 16, 0));
      hautsA.push([Math.cos(b) / 0.07, Math.sin(b) / 0.08, 0]);
    }
    ruban(arceau, ptsA, { l: 0.032, e: 0.0075, rond: true }, coque, hautsA, 40);
    const ptsC: Trio[] = [];
    const hautsC: Trio[] = [];
    for (let k = 0; k <= 10; k++) {
      const f = 0.22 + (k / 10) * 0.56;
      ptsC.push(arc(f, 0.0095));
      hautsC.push([Math.cos(Math.PI * f) / 0.07, Math.sin(Math.PI * f) / 0.08, 0]);
    }
    ruban(arceau, ptsC, { l: 0.026, e: 0.012, rond: true }, similicuir, hautsC, 30);
    g.add(arceau);
    // Micro : tige souple sur l'oreillette gauche, grosse bonnette en mousse
    tube(g, [[-0.08, 0.026, 0.03], [-0.086, 0.028, 0.06], [-0.078, 0.032, 0.095], [-0.056, 0.036, 0.118], [-0.036, 0.038, 0.124]], 0.0028, coque, 24);
    const mousse = texture(
      64,
      64,
      (gg, W, H) => {
        gg.fillStyle = "#808080";
        gg.fillRect(0, 0, W, H);
        for (let k = 0; k < 700; k++) {
          gg.fillStyle = alea() > 0.5 ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)";
          gg.beginPath();
          gg.arc(alea() * W, alea() * H, entre(0.6, 1.6), 0, Math.PI * 2);
          gg.fill();
        }
      },
      false,
    );
    mousse.wrapS = mousse.wrapT = THREE.RepeatWrapping;
    mousse.repeat.set(3, 2);
    const bonnette = maille(g, new THREE.CapsuleGeometry(0.0115, 0.014, 6, 14), tissu("#1a1a1c", { roughness: 1, sheen: 0.3, bumpMap: mousse, bumpScale: 1.5 }), [-0.028, 0.039, 0.126]);
    bonnette.rotation.set(0, 0, Math.PI / 2 - 0.08);
    bonnette.rotation.y = -0.3;
    casque.add(g);
    // Boîtier blanc brillant des écouteurs, couvercle et diode
    const gB = new THREE.Group();
    gB.position.set(1.02, Y, 0.6);
    gB.rotation.y = 0.4;
    arrondi(gB, [-0.0235, 0.0235], [0, 0.0215], [-0.0285, 0.0285], 0.0095, mat("#f6f6f3", { roughness: 0.22 }), true, 4);
    const joint = maille(gB, new THREE.TorusGeometry(1, 0.016, 4, 40), mat("#bdbdb8", { roughness: 0.5 }), [0, 0.0148, 0], [Math.PI / 2, 0, 0], false);
    joint.scale.set(0.0236, 0.0286, 0.025);
    cylindre(gB, 0.0012, 0.0012, 0.0005, new THREE.MeshBasicMaterial({ color: "#9dff9a", toneMapped: false }), [0, 0.011, 0.0286], 8, [Math.PI / 2, 0, 0], false);
    casque.add(gB);
  }

  // ——— Tour de l'ordinateur : façade vitrée, trois ventilateurs RGB vers la porte ———
  const pc = objet(scene, "pc");
  {
    const tx: Bornes = [0.04, 0.25];
    const tz: Bornes = [0.3, 0.76];
    const ty: Bornes = [0.015, 0.48];
    const acier = mat("#131417", { roughness: 0.52, metalness: 0.35 });
    // Caisson, puis un cadre en façade : les ventilateurs sont dans le creux, derrière la vitre
    arrondi(pc, [tx[0], tx[1] - 0.003], ty, [tz[0], tz[1] - 0.034], 0.004, acier, true, 2);
    const fz: Bornes = [tz[1] - 0.04, tz[1] - 0.003];
    pave(pc, [tx[0], tx[0] + 0.012], ty, fz, acier);
    pave(pc, [tx[1] - 0.015, tx[1] - 0.003], ty, fz, acier);
    pave(pc, [tx[0] + 0.012, tx[1] - 0.015], [ty[0], 0.03], fz, acier);
    pave(pc, [tx[0] + 0.012, tx[1] - 0.015], [0.452, ty[1]], fz, acier);
    for (const [x, z] of [
      [tx[0] + 0.03, tz[0] + 0.04],
      [tx[1] - 0.03, tz[0] + 0.04],
      [tx[0] + 0.03, tz[1] - 0.04],
      [tx[1] - 0.03, tz[1] - 0.04],
    ])
      cylindre(pc, 0.016, 0.016, 0.015, noir, [x, 0.0075, z], 14);
    // Ventilateurs : anneau lumineux en dégradé violet → bleu, pales sombres, moyeu qui luit
    const degrade = texture(256, 16, (g, W, H) => {
      const d = g.createLinearGradient(0, 0, W, 0);
      d.addColorStop(0, "#b46cff");
      d.addColorStop(0.3, "#6f7dff");
      d.addColorStop(0.55, "#9c6bff");
      d.addColorStop(0.8, "#e07bff");
      d.addColorStop(1, "#b46cff");
      g.fillStyle = d;
      g.fillRect(0, 0, W, H);
      const c = g.createLinearGradient(0, 0, 0, H);
      c.addColorStop(0, "rgba(255,255,255,0)");
      c.addColorStop(0.5, "rgba(255,240,255,0.55)");
      c.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = c;
      g.fillRect(0, 0, W, H);
    });
    const anneauLum = new THREE.MeshBasicMaterial({ map: degrade, toneMapped: false, color: "#d9d2e6" });
    const halo = texture(128, 128, (g, W) => {
      const d = g.createRadialGradient(W / 2, W / 2, W * 0.3, W / 2, W / 2, W / 2);
      d.addColorStop(0, "rgba(150,110,255,0)");
      d.addColorStop(0.55, "rgba(150,110,255,0.32)");
      d.addColorStop(1, "rgba(150,110,255,0)");
      g.fillStyle = d;
      g.fillRect(0, 0, W, W);
    });
    const haloMat = new THREE.MeshBasicMaterial({ map: halo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const pale = new THREE.PlaneGeometry(0.044, 0.02, 4, 1);
    {
      const q = pale.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < q.count; i++) {
        const x = q.getX(i) + 0.022;
        const y = q.getY(i);
        q.setXYZ(i, x, y + x * 0.25, y * 0.5 + Math.sin(x * 40) * 0.002);
      }
      pale.computeVertexNormals();
    }
    const paleMat = new THREE.MeshStandardMaterial({ color: "#1c1922", roughness: 0.5, side: THREE.DoubleSide, emissive: "#2b1650", emissiveIntensity: 0.5 });
    const zf = tz[1] - 0.019;
    const moyeu = new THREE.MeshStandardMaterial({ color: "#2a2433", emissive: "#a47bff", emissiveIntensity: 0.9 });
    for (let i = 0; i < 3; i++) {
      const fy = 0.375 - i * 0.123;
      maille(pc, new THREE.TorusGeometry(0.055, 0.0052, 8, 40), anneauLum, [0.145, fy, zf], [0, 0, 0], false);
      maille(pc, new THREE.PlaneGeometry(0.15, 0.15), haloMat, [0.145, fy, zf + 0.004], undefined, false);
      maille(pc, new THREE.CircleGeometry(0.05, 28), mat("#100e14", { roughness: 0.8 }), [0.145, fy, zf - 0.006], undefined, false);
      for (let k = 0; k < 9; k++) {
        const p = maille(pc, pale, paleMat, [0.145, fy, zf - 0.002], undefined, false);
        p.rotation.z = (k / 9) * Math.PI * 2 + i;
      }
      cylindre(pc, 0.017, 0.017, 0.004, moyeu, [0.145, fy, zf], 20, [Math.PI / 2, 0, 0], false);
      arrondi(pc, [0.083, 0.207], [fy - 0.062, fy + 0.062], [zf - 0.012, zf - 0.007], 0.004, mat("#0d0d10", { roughness: 0.7 }), false);
    }
    // Façade en verre fumé qui reflète, sur un cadre noir
    const verre = new THREE.MeshPhysicalMaterial({ color: "#0e0f14", roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false });
    pave(pc, [tx[0] + 0.006, tx[1] - 0.006], [0.026, 0.455], [tz[1] - 0.006, tz[1] - 0.003], verre, false);
    // Dessus : grille en nid d'abeille, quatrième ventilateur qu'on voit luire dessous
    const dessus = texture(256, 512, (g, W, H) => {
      g.fillStyle = "#101114";
      g.fillRect(0, 0, W, H);
      const d = g.createRadialGradient(W * 0.5, H * 0.42, W * 0.12, W * 0.5, H * 0.42, W * 0.36);
      d.addColorStop(0, "rgba(40,24,70,1)");
      d.addColorStop(0.75, "rgba(170,110,255,0.9)");
      d.addColorStop(0.88, "rgba(230,190,255,0.95)");
      d.addColorStop(1, "rgba(60,40,110,0)");
      g.fillStyle = d;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = "#16171b";
      g.lineWidth = 3.2;
      const r = 7;
      for (let y = 0; y < H + r; y += r * 1.5)
        for (let x = 0; x < W + r; x += r * Math.sqrt(3)) {
          const ox = (Math.round(y / (r * 1.5)) % 2) * ((r * Math.sqrt(3)) / 2);
          g.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI / 3) * k + Math.PI / 6;
            g.lineTo(x + ox + Math.cos(a) * r, y + Math.sin(a) * r);
          }
          g.closePath();
          g.stroke();
        }
      // Bande avant : bouton, prises USB et diodes
      g.fillStyle = "#0c0c0e";
      g.fillRect(0, H * 0.86, W, H * 0.14);
    });
    const lumDessus = new THREE.MeshStandardMaterial({ map: dessus, emissiveMap: dessus, emissive: "#ffffff", emissiveIntensity: 0.55, roughness: 0.7 });
    maille(pc, new THREE.PlaneGeometry(tx[1] - tx[0] - 0.02, tz[1] - tz[0] - 0.02), lumDessus, [(tx[0] + tx[1]) / 2, ty[1] + 0.0008, (tz[0] + tz[1]) / 2], [-Math.PI / 2, 0, 0], false);
    // Panneau avant du dessus : bouton rond, deux USB, prises audio, diodes rouge et bleue
    const io = tz[1] - 0.03;
    const leds = nuancier(["#ff3030", "#3a7dff", "#7aa8ff", "#b993f0", "#7fd0ff", "#ff7ad9"], {}, true);
    const sombres = nuancier(["#1d1e22", "#050506", "#1a1a1c", "#1d2026", "#202226", "#16171a", "#2a2c31"], { roughness: 0.5, metalness: 0.35 });
    sombres.teindre(cylindre(pc, 0.0075, 0.0075, 0.003, sombres.m, [0.085, ty[1] + 0.002, io], 20), "#1d1e22");
    leds.teindre(maille(pc, new THREE.TorusGeometry(0.0078, 0.0009, 4, 24), leds.m, [0.085, ty[1] + 0.0032, io], [Math.PI / 2, 0, 0], false), "#7aa8ff");
    for (const [x, c] of [
      [0.104, "#ff3030"],
      [0.112, "#3a7dff"],
    ] as const)
      leds.teindre(cylindre(pc, 0.0015, 0.0015, 0.0012, leds.m, [x, ty[1] + 0.0015, io + 0.004], 8, undefined, false), c);
    for (const x of [0.128, 0.146]) sombres.teindre(pave(pc, [x, x + 0.013], [ty[1] + 0.0008, ty[1] + 0.0014], [io - 0.003, io + 0.003], sombres.m, false), "#050506");
    for (const x of [0.166, 0.178]) sombres.teindre(cylindre(pc, 0.0025, 0.0025, 0.0012, sombres.m, [x, ty[1] + 0.0012, io], 10, undefined, false), "#050506");
    // Deux câbles tressés branchés devant, qui montent au bureau
    const tresse = mat("#3a3b3f", { roughness: 0.7 });
    for (const [x, fin] of [
      [0.134, [0.36, Y + 0.004, 0.5]],
      [0.152, [0.33, Y + 0.004, 0.3]],
    ] as const) {
      sombres.teindre(arrondi(pc, [x - 0.0045, x + 0.0175], [ty[1] + 0.001, ty[1] + 0.018], [io - 0.006, io + 0.006], 0.002, sombres.m), "#1a1a1c");
      // Le câble lui-même est rangé avec le bureau : sinon le cadrage de la tour engloberait la moitié du bureau.
      tube(bureau, [[x + 0.0065, ty[1] + 0.018, io], [x + 0.03, ty[1] + 0.06, io - 0.04], [0.26, Y - 0.14, fin[2] + 0.05], [0.305, Y - 0.02, fin[2] + 0.02], [0.31, Y + 0.004, fin[2]], fin as unknown as Trio], 0.0028, tresse, 60);
    }
    // Côté vitré vers le bureau : carte mère, carte graphique, barrettes, ventirad
    pave(pc, [tx[1] - 0.002, tx[1] + 0.001], [0.035, 0.46], [tz[0] + 0.02, tz[1] - 0.025], new THREE.MeshStandardMaterial({ color: "#0b0c10", roughness: 0.28, metalness: 0.3, transparent: true, opacity: 0.9, depthWrite: false }), false);
    sombres.teindre(pave(pc, [0.055, 0.06], [0.2, 0.45], [0.36, 0.6], sombres.m), "#1d2026");
    sombres.teindre(pave(pc, [0.06, 0.2], [0.2, 0.245], [0.33, 0.66], sombres.m), "#202226");
    leds.teindre(pave(pc, [0.199, 0.2], [0.205, 0.24], [0.36, 0.62], leds.m, false), "#b993f0");
    for (let k = 0; k < 2; k++) {
      sombres.teindre(pave(pc, [0.06, 0.1], [0.33, 0.42], [0.43 + k * 0.012, 0.437 + k * 0.012], sombres.m), "#16171a");
      leds.teindre(pave(pc, [0.06, 0.1], [0.42, 0.428], [0.43 + k * 0.012, 0.437 + k * 0.012], leds.m, false), k ? "#7fd0ff" : "#ff7ad9");
    }
    sombres.teindre(cylindre(pc, 0.04, 0.04, 0.06, sombres.m, [0.12, 0.37, 0.52], 24, [0, 0, Math.PI / 2]), "#2a2c31");
    anneau(pc, 0.04, 0.004, anneauLum, [0.151, 0.37, 0.52], [0, Math.PI / 2, 0]);
    // Câbles qui partent derrière
    tube(pc, [[0.12, 0.47, 0.32], [0.13, 0.5, 0.3], [0.16, 0.5, 0.26], [0.2, 0.47, 0.22]], 0.004, cableNoir);
    // Halo violet léger sur le parquet, devant les ventilateurs
    const tache = texture(128, 128, (g, W) => {
      const d = g.createRadialGradient(W / 2, W * 0.15, 0, W / 2, W * 0.3, W * 0.62);
      d.addColorStop(0, "rgba(150,105,255,0.22)");
      d.addColorStop(1, "rgba(150,105,255,0)");
      g.fillStyle = d;
      g.fillRect(0, 0, W, W);
    });
    maille(pc, new THREE.PlaneGeometry(0.36, 0.24), new THREE.MeshBasicMaterial({ map: tache, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), [0.15, 0.0018, tz[1] + 0.115], [-Math.PI / 2, 0, 0], false);
    const lueur = new THREE.PointLight("#a466ff", 0.2, 0.6, 1.6);
    lueur.position.set(0.15, 0.25, 0.86);
    pc.add(lueur);
  }
}
