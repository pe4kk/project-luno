// Ombres de contact « cuites » dans des textures (occlusion ambiante) : sous chaque objet
// posé par terre, dans les angles de la pièce et derrière ce qui touche un mur. Calculées
// une fois, d'après la place des objets, sans rien coûter au rendu.
import * as THREE from "three";
import { PIECE } from "./outils";
import type { MurInfo } from "./chambre-structure";

const PPM = 170; // pixels par mètre

/** Toile blanche (aucune ombre) sur laquelle on peint des ombres floues. */
function toileAo(largeur: number, hauteur: number) {
  const c = document.createElement("canvas");
  c.width = Math.ceil(largeur * PPM);
  c.height = Math.ceil(hauteur * PPM);
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, c.width, c.height);
  return { c, g };
}

/** Rectangle flou (en mètres), par l'ombre portée du canevas : marche partout, Safari compris. */
function tache(g: CanvasRenderingContext2D, x: number, y: number, l: number, h: number, flou: number, force: number) {
  if (l <= 0 || h <= 0) return;
  const decal = 100000;
  g.save();
  g.shadowColor = `rgba(0,0,0,${force})`;
  g.shadowBlur = flou * PPM;
  g.shadowOffsetX = decal;
  g.fillStyle = "#000";
  g.fillRect(x * PPM - decal, y * PPM, l * PPM, h * PPM);
  g.restore();
}

function degrade(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, force: number, rect: [number, number, number, number]) {
  const d = g.createLinearGradient(x0 * PPM, y0 * PPM, x1 * PPM, y1 * PPM);
  d.addColorStop(0, `rgba(0,0,0,${force})`);
  d.addColorStop(0.45, `rgba(0,0,0,${force * 0.3})`);
  d.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = d;
  g.fillRect(rect[0] * PPM, rect[1] * PPM, rect[2] * PPM, rect[3] * PPM);
}

function enTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  // Donnée, pas une couleur : pas de conversion sRGB.
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

type Boite = { b: THREE.Box3; id: string };

export function cuireOmbres(scene: THREE.Scene, sol: THREE.Mesh, plafond: THREE.Mesh, murs: MurInfo[]) {
  const { l, p, h } = PIECE;
  scene.updateMatrixWorld(true);

  // Boîtes de chaque maillage et de chaque objet
  const pieces: Boite[] = [];
  const objets: Boite[] = [];
  for (const groupe of scene.children) {
    const id = groupe.userData.id as string | undefined;
    if (!id) continue;
    objets.push({ b: new THREE.Box3().setFromObject(groupe), id });
    groupe.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.castShadow) return;
      const mat = m.material as THREE.Material;
      if (mat.transparent) return;
      pieces.push({ b: new THREE.Box3().setFromObject(m), id });
    });
  }

  // ——— Sol ———
  {
    const { c, g } = toileAo(l, p);
    // Le long des murs
    degrade(g, 0, 0, 0.3, 0, 0.32, [0, 0, 0.3, p]);
    degrade(g, l, 0, l - 0.3, 0, 0.32, [l - 0.3, 0, 0.3, p]);
    degrade(g, 0, 0, 0, 0.3, 0.32, [0, 0, l, 0.3]);
    degrade(g, 0, p, 0, p - 0.3, 0.32, [0, p - 0.3, l, 0.3]);
    // Sous les meubles hauts : pénombre douce
    for (const { b, id } of objets) {
      if (b.min.y > 0.06 || id === "porte" || id === "fenetre" || id === "rideaux") continue;
      const haut = b.max.y - b.min.y;
      if (haut < 0.25) continue;
      tache(g, b.min.x, b.min.z, b.max.x - b.min.x, b.max.z - b.min.z, 0.09, haut > 1.5 ? 0.55 : 0.3);
    }
    // Contact de chaque pièce qui touche le sol
    for (const { b, id } of pieces) {
      if (b.min.y > 0.03 || id === "porte" || id === "rideaux") continue;
      const lx = b.max.x - b.min.x;
      const lz = b.max.z - b.min.z;
      const haut = Math.min(0.6, b.max.y - b.min.y);
      const flou = THREE.MathUtils.clamp(Math.min(lx, lz) * 0.35 + 0.012, 0.012, 0.06);
      tache(g, b.min.x, b.min.z, lx, lz, flou, 0.25 + haut * 0.6);
    }
    const ao = enTexture(c);
    const m = sol.material as THREE.MeshStandardMaterial;
    m.aoMap = ao;
    m.aoMapIntensity = 1;
    m.needsUpdate = true;
  }

  // ——— Plafond ———
  {
    const { c, g } = toileAo(l, p);
    degrade(g, 0, 0, 0.35, 0, 0.3, [0, 0, 0.35, p]);
    degrade(g, l, 0, l - 0.35, 0, 0.3, [l - 0.35, 0, 0.35, p]);
    degrade(g, 0, 0, 0, 0.35, 0.3, [0, 0, l, 0.35]);
    degrade(g, 0, p, 0, p - 0.35, 0.3, [0, p - 0.35, l, 0.35]);
    const m = plafond.material as THREE.MeshStandardMaterial;
    m.aoMap = enTexture(c);
    m.needsUpdate = true;
  }

  // ——— Murs ———
  for (const mur of murs) {
    const w = mur.largeur;
    const { c, g } = toileAo(w, h);
    // Jonction avec le sol et le plafond, angles
    degrade(g, 0, h, 0, h - 0.28, 0.34, [0, h - 0.28, w, 0.28]);
    degrade(g, 0, 0, 0, 0.22, 0.28, [0, 0, w, 0.22]);
    degrade(g, 0, 0, 0.25, 0, 0.3, [0, 0, 0.25, h]);
    degrade(g, w, 0, w - 0.25, 0, 0.3, [w - 0.25, 0, 0.25, h]);
    // Ce qui est collé au mur
    const n = mur.normale;
    for (const { b, id } of objets) {
      if (id === "porte" || id === "fenetre" || id === "prises") continue;
      // Distance au mur de la face la plus proche
      const proche = n.x !== 0 ? (n.x > 0 ? b.min.x : l - b.max.x) : n.z > 0 ? b.min.z : p - b.max.z;
      if (proche > 0.18) continue;
      const coins = [
        new THREE.Vector3(b.min.x, 0, b.min.z),
        new THREE.Vector3(b.max.x, 0, b.max.z),
      ].map((q) => mur.abscisse(q));
      const s0 = Math.min(...coins);
      const s1 = Math.max(...coins);
      const force = 0.42 * (1 - proche / 0.18);
      tache(g, s0, h - b.max.y, s1 - s0, b.max.y - b.min.y, 0.05 + proche * 0.4, force);
    }
    const m = mur.mesh.material as THREE.MeshStandardMaterial;
    const ao = enTexture(c);
    ao.repeat.set(1 / w, 1 / h);
    ao.offset.set(0.5, 0);
    m.aoMap = ao;
    m.aoMapIntensity = 1;
    m.needsUpdate = true;
  }
}
