// Le coin bureau : plateau sur tréteaux, écran, clavier, souris, affaires de cours,
// chaise, multiprises et câbles, poubelle, sac à dos, tour de l'ordinateur.
import * as THREE from "three";
import {
  alea,
  anneau,
  arrondi,
  boule,
  cylindre,
  extrusion,
  mat,
  maille,
  objet,
  pave,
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

/** Boule de papier ou de plastique froissé. */
function froisse(parent: THREE.Object3D, r: number, m: THREE.Material, pos: Trio, echelle: Trio = [1, 1, 1], force = 0.25) {
  const geo = new THREE.IcosahedronGeometry(r, 3);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  // Déformation régulière (même bosse pour un même sommet, pour garder la surface fermée)
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 61 + v.y * 23) * Math.cos(v.z * 47 - v.x * 13) + Math.sin(v.y * 89 + v.z * 31) * 0.5;
    v.multiplyScalar(1 + n * force);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const mesh = maille(parent, geo, m, pos);
  mesh.scale.set(...echelle);
  return mesh;
}

export function construireBureau(scene: THREE.Scene) {
  const blancLaque = mat("#f6f5f2", { roughness: 0.38 });
  const noir = mat("#18191c", { roughness: 0.45 });
  const noirMat = mat("#151619", { roughness: 0.9 });
  const metal = mat("#b8bbbf", { metalness: 0.9, roughness: 0.28 });
  const gris = mat("#2b2d31", { roughness: 0.4, metalness: 0.5 });

  // ——— Plateau et tréteaux ———
  const bureau = objet(scene, "bureau");
  const miel = boisMiel();
  const plateau = new THREE.MeshStandardMaterial({ map: miel, roughness: 0.42, color: "#ffffff" });
  const chant = mat("#b87a44", { roughness: 0.5 });
  pave(bureau, [BUREAU.x0, BUREAU.x1], [Y - 0.032, Y], [BUREAU.z0, BUREAU.z1], [chant, chant, plateau, chant, chant, chant]);
  const treteau = (c: number) => {
    const angle = 0.2;
    for (const s of [-1, 1]) {
      const echelle = new THREE.Group();
      echelle.position.set(c + s * 0.028, Y - 0.032, 0);
      echelle.rotation.z = s * angle;
      for (const z of [0.15, 0.59]) {
        pave(echelle, [-0.021, 0.021], [-0.74, 0], [z - 0.014, z + 0.014], blancLaque);
        // Patin
        pave(echelle, [-0.022, 0.022], [-0.745, -0.735], [z - 0.016, z + 0.016], mat("#d8d6d1", { roughness: 0.6 }), false);
      }
      pave(echelle, [-0.017, 0.017], [-0.07, -0.025], [0.15, 0.59], blancLaque);
      pave(echelle, [-0.017, 0.017], [-0.66, -0.615], [0.15, 0.59], blancLaque);
      bureau.add(echelle);
    }
    // Charnière du haut et barres d'écartement noires
    pave(bureau, [c - 0.05, c + 0.05], [Y - 0.05, Y - 0.032], [0.14, 0.6], blancLaque);
    for (const z of [0.13, 0.61]) {
      pave(bureau, [c - 0.1, c + 0.1], [0.4, 0.412], [z - 0.004, z + 0.004], noir);
      for (const s of [-1, 1]) cylindre(bureau, 0.006, 0.006, 0.012, metal, [c + s * 0.1, 0.406, z], 10, [Math.PI / 2, 0, 0]);
    }
  };
  treteau(0.5);
  treteau(1.62);

  // ——— Écran et lampe d'écran ———
  const ecran = objet(scene, "ecran");
  const ex: Bornes = [0.928, 1.472];
  arrondi(ecran, ex, [0.95, 1.27], [0.222, 0.242], 0.006, noir);
  arrondi(ecran, [1.04, 1.36], [1.0, 1.23], [0.19, 0.225], 0.03, noir);
  const dalle = maille(
    ecran,
    new THREE.PlaneGeometry(0.533, 0.3),
    new THREE.MeshBasicMaterial({ map: avecPhoto(ecranJeu(), "ecran"), toneMapped: false, color: "#d8d8d8" }),
    [1.2, 1.115, 0.2425],
    undefined,
    false,
  );
  dalle.userData.garder = true;
  // Pied : colonne et base en trépied, lumière rouge projetée sur le bureau
  pave(ecran, [1.17, 1.23], [Y + 0.02, 1.12], [0.17, 0.192], gris);
  pave(ecran, [1.19, 1.21], [0.86, 1.1], [0.1915, 0.193], mat("#3a3c40", { metalness: 0.6, roughness: 0.3 }), false);
  cylindre(ecran, 0.035, 0.04, 0.02, gris, [1.2, Y + 0.01, 0.17], 24);
  for (const [a, long] of [
    [-0.6, 0.17],
    [0.6, 0.17],
    [Math.PI, 0.1],
  ] as const) {
    const pied = pave(ecran, [0, long], [0, 0.012], [-0.022, 0.022], gris);
    pied.position.set(1.2, Y + 0.006, 0.17);
    pied.rotation.y = -Math.PI / 2 + a;
    pied.translateX(long / 2);
  }
  const rouge = maille(ecran, new THREE.CircleGeometry(0.03, 24), new THREE.MeshBasicMaterial({ color: "#ff2a3a", transparent: true, opacity: 0.55, toneMapped: false }), [1.2, Y + 0.0015, 0.27], [-Math.PI / 2, 0, 0], false);
  rouge.userData.garder = true;
  // Petite diode rouge sous l'écran
  pave(ecran, [1.192, 1.208], [0.951, 0.955], [0.2425, 0.2435], new THREE.MeshBasicMaterial({ color: "#ff3a3a", toneMapped: false }), false);
  // Barre lumineuse posée sur l'écran
  cylindre(ecran, 0.013, 0.013, 0.46, mat("#26272b", { metalness: 0.6, roughness: 0.3 }), [1.2, 1.29, 0.232], 20, [0, 0, Math.PI / 2]);
  pave(ecran, [1.18, 1.22], [1.255, 1.285], [0.214, 0.244], mat("#26272b", { metalness: 0.6, roughness: 0.3 }));
  pave(ecran, [1.18, 1.22], [1.23, 1.285], [0.205, 0.214], mat("#26272b", { metalness: 0.6, roughness: 0.3 }));
  // Récepteur sans fil (diode verte)
  arrondi(ecran, [1.43, 1.47], [Y, Y + 0.012], [0.16, 0.19], 0.004, noir);
  pave(ecran, [1.446, 1.454], [Y + 0.012, Y + 0.0135], [0.168, 0.174], new THREE.MeshBasicMaterial({ color: "#3dff7a", toneMapped: false }), false);
  const lueurEcran = new THREE.PointLight("#ffc27a", 0.5, 1.6, 1.5);
  lueurEcran.position.set(1.2, 1.1, 0.5);
  ecran.add(lueurEcran);

  // ——— Clavier 75 % ———
  const clavier = objet(scene, "clavier");
  const k0x = 1.06;
  const k0z = 0.338;
  arrondi(clavier, [k0x, k0x + 0.322], [Y, Y + 0.022], [k0z, k0z + 0.135], 0.008, mat("#2c2e33", { roughness: 0.5, metalness: 0.3 }));
  pave(clavier, [k0x + 0.006, k0x + 0.316], [Y + 0.0225, Y + 0.023], [k0z + 0.006, k0z + 0.129], new THREE.MeshBasicMaterial({ color: "#bfe6ff", toneMapped: false }), false);
  const touche = mat("#dedbd5", { roughness: 0.55 });
  const toucheFoncee = mat("#a9a7a3", { roughness: 0.55 });
  const u = 0.0192;
  const rangs: number[][] = [
    [1, 0.25, 1, 1, 1, 1, 0.25, 1, 1, 1, 1, 0.25, 1, 1, 1, 1, 0.25, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1],
    [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, 1],
    [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25, 1],
    [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.75, 1, 1],
    [1.25, 1.25, 1.25, 6.25, 1, 1, 1, 1, 1, 1],
  ];
  rangs.forEach((rang, r) => {
    let x = k0x + 0.008;
    const z = k0z + 0.009 + r * u * 1.02 + (r > 0 ? 0.004 : 0);
    rang.forEach((largeur, i) => {
      if (largeur === 0.25) {
        x += largeur * u;
        return;
      }
      const w = largeur * u - 0.0018;
      const fonce = largeur > 1.2 || (r === 0 && i === 0) || (r === 5 && i >= 4);
      if (!(r === 0 && i === rang.length - 1)) {
        arrondi(clavier, [x, x + w], [Y + 0.022, Y + 0.0335 - r * 0.0008], [z, z + u - 0.0018], 0.0022, fonce ? toucheFoncee : touche, false);
      }
      x += largeur * u;
    });
  });
  cylindre(clavier, 0.009, 0.009, 0.014, mat("#c9ccd0", { metalness: 0.9, roughness: 0.3 }), [k0x + 0.305, Y + 0.03, k0z + 0.018], 24);

  // ——— Tapis et souris ———
  const souris = objet(scene, "souris");
  const tapisTex = texture(512, 440, (g, L, H) => {
    g.fillStyle = "#26221f";
    g.fillRect(0, 0, L, H);
    for (let k = 0; k < 4000; k++) {
      g.fillStyle = `rgba(255,255,255,${alea() * 0.025})`;
      g.fillRect(alea() * L, alea() * H, 1, 1);
    }
    g.strokeStyle = "rgba(255,255,255,0.08)";
    g.lineWidth = 3;
    g.strokeRect(4, 4, L - 8, H - 8);
    g.fillStyle = "rgba(235,235,235,0.75)";
    g.font = "italic bold 18px Arial";
    g.fillText("— glide", L - 90, H - 18);
  });
  arrondi(souris, [1.42, 1.78], [Y, Y + 0.003], [0.19, 0.63], 0.002, new THREE.MeshStandardMaterial({ map: tapisTex, roughness: 0.95 }), false);
  const corpsSouris = maille(souris, new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat("#121214", { roughness: 0.35 }), [1.62, Y + 0.003, 0.445]);
  corpsSouris.scale.set(0.032, 0.036, 0.061);
  corpsSouris.rotation.y = 0.12;
  pave(souris, [1.6195, 1.6205], [Y + 0.02, Y + 0.04], [0.39, 0.43], mat("#000000"), false).rotation.y = 0.12;
  cylindre(souris, 0.008, 0.008, 0.006, mat("#3a3a3e", { roughness: 0.6 }), [1.617, Y + 0.034, 0.41], 16, [0, 0, Math.PI / 2]);

  // ——— Classeurs, trousse, manette (bout gauche du bureau) ———
  const classeurs = objet(scene, "classeurs");
  const feuille = mat("#f7f5ef", { roughness: 0.9 });
  const posePlat = (x: Bornes, z: Bornes, ep: number, y0: number, m: THREE.Material, rot: number) => {
    const b = pave(classeurs, [-(x[1] - x[0]) / 2, (x[1] - x[0]) / 2], [0, ep], [-(z[1] - z[0]) / 2, (z[1] - z[0]) / 2], m);
    b.position.set((x[0] + x[1]) / 2, y0, (z[0] + z[1]) / 2);
    b.rotation.y = rot;
    return y0 + ep;
  };
  let y = Y;
  y = posePlat([0.32, 0.65], [0.1, 0.4], 0.012, y, mat("#5b9be0", { roughness: 0.5 }), 0.05);
  y = posePlat([0.34, 0.64], [0.11, 0.41], 0.004, y, feuille, -0.08);
  y = posePlat([0.33, 0.66], [0.12, 0.42], 0.01, y, mat("#3f7fd0", { roughness: 0.5 }), 0.1);
  y = posePlat([0.35, 0.63], [0.11, 0.39], 0.003, y, feuille, 0.18);
  posePlat([0.34, 0.69], [0.1, 0.36], 0.008, y, mat("#f3c11f", { roughness: 0.45 }), 0.16);
  // Élastique du classeur jaune
  pave(classeurs, [0.345, 0.69], [y + 0.0081, y + 0.0095], [0.33, 0.335], mat("#1e1e1e"), false).rotation.y = 0.16;

  const trousse = objet(scene, "trousse");
  const rougeTissu = tissu("#c5222f", { roughness: 0.85 });
  const corpsTrousse = maille(trousse, new THREE.CapsuleGeometry(0.036, 0.15, 8, 20), rougeTissu, [0.7, Y + 0.034, 0.53], [0, 0, Math.PI / 2]);
  corpsTrousse.rotation.y = 0.5;
  corpsTrousse.scale.set(1, 1, 0.85);
  // Fermeture éclair ouverte, stylos qui dépassent
  const fermeture = pave(trousse, [-0.09, 0.09], [0, 0.003], [-0.004, 0.004], mat("#8a8a8a", { metalness: 0.7 }), false);
  fermeture.position.set(0.7, Y + 0.066, 0.53);
  fermeture.rotation.y = 0.5;
  for (const [dx, c] of [
    [0, "#f4f4f4"],
    [0.02, "#222"],
    [-0.02, "#2f62c9"],
  ] as const) {
    const stylo = cylindre(trousse, 0.0045, 0.0045, 0.06, mat(c, { roughness: 0.4 }), [0, 0, 0], 8);
    stylo.position.set(0.625 + dx * 0.3, Y + 0.068, 0.575 + dx * 0.5);
    stylo.rotation.set(0, 0.5, Math.PI / 2 - 0.35);
  }

  const manette = objet(scene, "manette");
  // Manette Xbox vert olive (photos du 2026-12-26)
  const grisManette = mat("#5d6142", { roughness: 0.55 });
  const mx = 0.9;
  const mz = 0.57;
  const groupeManette = new THREE.Group();
  groupeManette.position.set(mx, Y, mz);
  groupeManette.rotation.y = -0.35;
  arrondi(groupeManette, [-0.055, 0.055], [0.004, 0.032], [-0.032, 0.02], 0.014, grisManette);
  for (const s of [-1, 1]) {
    const poignee = boule(groupeManette, 0.03, grisManette, [s * 0.048, 0.016, 0.03], [0.85, 0.5, 1.3]);
    poignee.rotation.y = s * 0.4;
    cylindre(groupeManette, 0.012, 0.01, 0.012, mat("#2a2b2e", { roughness: 0.7 }), [s * 0.028, 0.038, s < 0 ? -0.012 : 0.008], 16);
    cylindre(groupeManette, 0.0135, 0.0135, 0.004, mat("#2a2b2e", { roughness: 0.7 }), [s * 0.028, 0.045, s < 0 ? -0.012 : 0.008], 16);
    arrondi(groupeManette, [s * 0.05 - 0.018, s * 0.05 + 0.018], [0.02, 0.03], [-0.038, -0.026], 0.004, grisManette);
  }
  pave(groupeManette, [-0.025, -0.009], [0.031, 0.036], [0.006, 0.01], mat("#3a3b3e"));
  pave(groupeManette, [-0.019, -0.015], [0.031, 0.036], [0.0, 0.016], mat("#3a3b3e"));
  for (const [dx, dz] of [
    [0.04, -0.018],
    [0.033, -0.011],
    [0.047, -0.011],
    [0.04, -0.004],
  ])
    cylindre(groupeManette, 0.0045, 0.0045, 0.006, mat("#5a5c5f", { roughness: 0.4 }), [dx, 0.034, dz], 12);
  cylindre(groupeManette, 0.007, 0.007, 0.004, mat("#e9e9e9", { emissive: "#ffffff", emissiveIntensity: 0.2 }), [0, 0.033, -0.02], 16);
  manette.add(groupeManette);

  // ——— Bout droit : carnet, clés, sac plastique, tissu noir, livre ———
  const papiers = objet(scene, "papiers");
  const carnet = pave(papiers, [-0.08, 0.08], [0, 0.009], [-0.05, 0.05], feuille);
  carnet.position.set(1.86, Y, 0.6);
  carnet.rotation.y = -0.1;
  for (let k = 0; k < 5; k++) {
    const trait = pave(papiers, [-0.065, 0.065], [0, 0.0005], [-0.0006, 0.0006], mat("#b9c7dc"), false);
    trait.position.set(1.86, Y + 0.0095, 0.575 + k * 0.012);
    trait.rotation.y = -0.1;
  }
  const trousseau = new THREE.Group();
  trousseau.position.set(1.71, Y + 0.002, 0.63);
  anneau(trousseau, 0.014, 0.0018, metal, [0, 0, 0]);
  for (let k = 0; k < 4; k++) {
    const cle = new THREE.Group();
    cle.rotation.y = k * 1.3 + 0.2;
    pave(cle, [0.012, 0.03], [0, 0.003], [-0.009, 0.009], k === 2 ? mat("#c9a64a", { metalness: 0.8, roughness: 0.3 }) : metal, false);
    pave(cle, [0.03, 0.066], [0, 0.0025], [-0.004, 0.004], k === 2 ? mat("#c9a64a", { metalness: 0.8, roughness: 0.3 }) : metal, false);
    trousseau.add(cle);
  }
  arrondi(trousseau, [-0.05, -0.016], [0, 0.009], [-0.012, 0.012], 0.005, mat("#2c3d6a", { roughness: 0.6 }));
  papiers.add(trousseau);
  froisse(papiers, 0.1, mat("#f4f4f2", { roughness: 0.45, transparent: true, opacity: 0.95 }), [1.85, Y + 0.075, 0.41], [1.15, 0.75, 0.9], 0.3);
  froisse(papiers, 0.08, noirMat, [1.6, Y + 0.035, 0.15], [1.4, 0.4, 1.1], 0.2);

  // ——— Lampe boule en papier ———
  const lampe = objet(scene, "lampe");
  const papier = texture(512, 256, (g, L, H) => {
    g.fillStyle = "#f8f4ec";
    g.fillRect(0, 0, L, H);
    for (let y2 = 4; y2 < H; y2 += 9) {
      g.fillStyle = "rgba(170,160,140,0.55)";
      g.fillRect(0, y2, L, 1.5);
    }
    for (let k = 0; k < 600; k++) {
      g.fillStyle = `rgba(200,190,170,${alea() * 0.2})`;
      g.fillRect(alea() * L, alea() * H, 2, 1);
    }
  });
  boule(lampe, 0.125, mat("#ffffff", { map: papier, roughness: 0.95, emissive: "#fff3dc", emissiveIntensity: 0.12 }), [1.865, Y + 0.14, 0.2], undefined, 40);
  cylindre(lampe, 0.05, 0.06, 0.02, blancLaque, [1.865, Y + 0.01, 0.2], 24);
  cylindre(lampe, 0.006, 0.006, 0.05, metal, [1.865, Y + 0.035, 0.2], 8);
  tube(lampe, [[1.88, Y + 0.004, 0.23], [1.93, Y + 0.002, 0.3], [1.965, Y - 0.1, 0.34], [1.95, 0.3, 0.45], [1.9, 0.004, 0.62]], 0.0025, mat("#f2f2f0"));

  // ——— Chaise : coque rembourrée blanche, pieds en bois ———
  const chaise = objet(scene, "chaise");
  const cuir = mat("#f3f1ec", { roughness: 0.55 });
  const chaiseG = new THREE.Group();
  chaiseG.position.set(1.2, 0, 1.0);
  chaiseG.rotation.y = 0.06;
  arrondi(chaiseG, [-0.22, 0.22], [0.43, 0.49], [-0.2, 0.22], 0.03, cuir, true, 4);
  // Dossier courbe : arc vu de dessus, extrudé vers le haut puis incliné
  const arc = new THREE.Shape();
  const R = 0.27;
  const ep = 0.034;
  const a0 = Math.PI * 0.12;
  const a1 = Math.PI * 0.88;
  arc.absarc(0, 0, R, a0, a1, false);
  arc.absarc(0, 0, R - ep, a1, a0, true);
  arc.closePath();
  extrusion(chaiseG, arc, 0.36, cuir, [0, 0.84, -0.05], [Math.PI / 2 + 0.14, 0, 0], 0.012);
  // Platine et pieds
  pave(chaiseG, [-0.12, 0.12], [0.41, 0.43], [-0.12, 0.14], noir);
  const chene = mat("#c99d66", { roughness: 0.5 });
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const pied = cylindre(chaiseG, 0.017, 0.011, 0.45, chene, [sx * 0.16, 0.215, sz * 0.15], 14);
    pied.rotation.set(-sz * 0.14, 0, sx * 0.14);
    cylindre(chaiseG, 0.0115, 0.0115, 0.006, mat("#e9e6df"), [sx * 0.19, 0.003, sz * 0.18], 12);
  }
  chaise.add(chaiseG);

  // ——— Multiprises et câbles ———
  const multiprise = objet(scene, "multiprise");
  const plastique = mat("#f3f3f1", { roughness: 0.4 });
  const prise = (x: number, z: number, rot: number, fiches: number[]) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    arrondi(g, [-0.17, 0.17], [0, 0.042], [-0.03, 0.03], 0.012, plastique);
    for (let k = 0; k < 5; k++) {
      cylindre(g, 0.018, 0.018, 0.003, mat("#e6e6e3"), [-0.12 + k * 0.05, 0.043, 0], 20);
      for (const ex of [-0.0095, 0.0095]) cylindre(g, 0.0025, 0.0025, 0.002, mat("#2a2a2a"), [-0.12 + k * 0.05 + ex, 0.0445, 0], 8);
      if (fiches.includes(k)) {
        const noire = k % 2 === 0;
        arrondi(g, [-0.12 + k * 0.05 - 0.017, -0.12 + k * 0.05 + 0.017], [0.042, 0.078], [-0.02, 0.02], 0.008, noire ? noir : plastique);
      }
    }
    pave(g, [0.142, 0.162], [0.041, 0.05], [-0.014, 0.014], new THREE.MeshBasicMaterial({ color: "#ff3030", toneMapped: false }), false);
    multiprise.add(g);
    return g;
  };
  prise(1.42, 0.8, 0.18, [0, 1, 3]);
  prise(1.74, 1.02, -0.3, [1]);
  const cableBlanc = mat("#f2f2f0", { roughness: 0.5 });
  const cableNoir = mat("#141416", { roughness: 0.6 });
  tube(multiprise, [[1.59, 0.02, 0.84], [1.63, 0.012, 0.94], [1.6, 0.01, 1.01]], 0.0035, cableBlanc);
  tube(multiprise, [[1.25, 0.02, 0.82], [0.95, 0.012, 0.62], [0.5, 0.012, 0.3], [0.36, 0.2, 0.016], [0.34, 0.28, 0.015]], 0.0035, cableBlanc);
  tube(multiprise, [[1.3, 0.06, 0.79], [1.15, 0.01, 0.65], [0.9, 0.01, 0.55], [0.4, 0.01, 0.55], [0.26, 0.15, 0.4]], 0.004, cableNoir);
  tube(multiprise, [[1.36, 0.06, 0.81], [1.3, 0.02, 0.6], [1.22, 0.2, 0.2], [1.2, Y - 0.04, 0.09], [1.2, Y + 0.02, 0.15]], 0.004, cableNoir);
  tube(multiprise, [[1.46, 0.07, 0.83], [1.55, 0.3, 0.5], [1.4, Y - 0.04, 0.12], [1.3, Y + 0.01, 0.16]], 0.003, cableNoir);
  // Chargeurs bleus par terre
  arrondi(multiprise, [1.82, 1.89], [0, 0.03], [0.93, 0.97], 0.008, mat("#3b6fd0", { roughness: 0.4 }));
  arrondi(multiprise, [1.88, 1.93], [0, 0.025], [1.02, 1.06], 0.008, mat("#5a8ee0", { roughness: 0.4 }));

  // ——— Poubelle en métal blanc ———
  const poubelle = objet(scene, "poubelle");
  const email = new THREE.MeshStandardMaterial({ color: "#efece6", roughness: 0.3, metalness: 0.25, side: THREE.DoubleSide });
  maille(poubelle, new THREE.CylinderGeometry(0.13, 0.11, 0.31, 40, 1, true), email, [1.83, 0.155, 0.5]);
  cylindre(poubelle, 0.11, 0.11, 0.004, email, [1.83, 0.004, 0.5], 40);
  anneau(poubelle, 0.13, 0.004, email, [1.83, 0.31, 0.5]);
  froisse(poubelle, 0.07, feuille, [1.8, 0.3, 0.48], [1, 0.8, 1]);
  froisse(poubelle, 0.06, feuille, [1.87, 0.29, 0.54], [1, 0.9, 1]);
  const feuilleDebout = pave(poubelle, [-0.07, 0.07], [0, 0.18], [-0.001, 0.001], feuille);
  feuilleDebout.position.set(1.83, 0.24, 0.46);
  feuilleDebout.rotation.set(0.25, 0.4, 0.1);

  // ——— Sac à dos noir, debout par terre entre la caisse et la chaise ———
  const sac = objet(scene, "sac");
  const nylon = tissu("#16171b", { roughness: 0.75, sheen: 0.4 });
  const pose = new THREE.Group();
  pose.position.set(0.62, 0, 1.12);
  pose.rotation.y = 1.25;
  const sacG = new THREE.Group();
  // Modelé couché (dos en bas, haut vers -z), puis redressé et un peu penché en arrière.
  sacG.rotation.x = -Math.PI / 2 + 0.14;
  sacG.position.y = 0.215;
  arrondi(sacG, [-0.16, 0.16], [0, 0.13], [-0.22, 0.22], 0.055, nylon, true, 3);
  arrondi(sacG, [-0.12, 0.12], [0.1, 0.165], [-0.04, 0.17], 0.03, nylon, true, 3);
  pave(sacG, [-0.11, 0.11], [0.166, 0.168], [0.12, 0.124], mat("#7a7c80", { metalness: 0.5 }), false);
  pave(sacG, [-0.15, 0.15], [0.131, 0.133], [-0.2, -0.196], mat("#7a7c80", { metalness: 0.5 }), false);
  // Poignée et bretelles
  tube(sacG, [[-0.03, 0.06, 0.22], [0, 0.08, 0.26], [0.03, 0.06, 0.22]], 0.008, nylon);
  for (const s of [-1, 1]) tube(sacG, [[s * 0.07, -0.005, 0.18], [s * 0.12, -0.03, 0.05], [s * 0.13, -0.035, -0.1], [s * 0.1, -0.01, -0.2]], 0.014, nylon);
  pave(sacG, [-0.04, 0.04], [0.131, 0.1325], [0.0, 0.05], mat("#bfbfbf", { roughness: 0.6 }), false);
  pose.add(sacG);
  sac.add(pose);

  // ——— Casque à micro et boîtier d'écouteurs ———
  const casque = objet(scene, "casque");
  {
    const noirCasque = mat("#151517", { roughness: 0.45 });
    const coussin = tissu("#1d1d20", { roughness: 0.95 });
    const g = new THREE.Group();
    g.position.set(0.82, Y, 0.32);
    g.rotation.y = 0.5;
    // Posé à plat : deux oreillettes, l'arceau entre elles
    for (const s of [-1, 1]) {
      cylindre(g, 0.048, 0.05, 0.03, noirCasque, [s * 0.085, 0.015, 0], 28);
      cylindre(g, 0.04, 0.042, 0.012, coussin, [s * 0.085, 0.036, 0], 28);
    }
    tube(g, [[-0.085, 0.03, -0.045], [-0.05, 0.06, -0.09], [0, 0.07, -0.1], [0.05, 0.06, -0.09], [0.085, 0.03, -0.045]], 0.009, noirCasque, 24);
    // Micro sur tige
    tube(g, [[-0.11, 0.02, 0.02], [-0.15, 0.025, 0.08], [-0.13, 0.03, 0.14]], 0.0035, noirCasque, 16);
    boule(g, 0.011, mat("#222225", { roughness: 0.9 }), [-0.13, 0.03, 0.145]);
    casque.add(g);
    // Boîtier blanc des écouteurs
    const boitier = arrondi(casque, [-0.025, 0.025], [0, 0.021], [-0.031, 0.031], 0.01, mat("#f7f7f5", { roughness: 0.25 }));
    boitier.position.set(1.0, Y, 0.6);
    boitier.rotation.y = 0.3;
  }

  // ——— Tour de l'ordinateur (ventilateurs violets vers la porte) ———
  const pc = objet(scene, "pc");
  const tx: Bornes = [0.04, 0.25];
  const tz: Bornes = [0.3, 0.76];
  pave(pc, tx, [0.015, 0.48], tz, mat("#121316", { roughness: 0.35, metalness: 0.4 }));
  for (const [x, z] of [
    [tx[0] + 0.03, tz[0] + 0.04],
    [tx[1] - 0.03, tz[0] + 0.04],
    [tx[0] + 0.03, tz[1] - 0.04],
    [tx[1] - 0.03, tz[1] - 0.04],
  ])
    cylindre(pc, 0.015, 0.015, 0.015, noir, [x, 0.0075, z], 12);
  // Façade vitrée et ventilateurs
  pave(pc, [tx[0] + 0.008, tx[1] - 0.008], [0.03, 0.47], [tz[1], tz[1] + 0.004], new THREE.MeshStandardMaterial({ color: "#1a1b20", roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.22, depthWrite: false }), false);
  const couleursAnneaux = ["#c78bff", "#9b6dff", "#b47bff"];
  for (let i = 0; i < 3; i++) {
    const fy = 0.385 - i * 0.125;
    anneau(pc, 0.051, 0.007, new THREE.MeshStandardMaterial({ color: "#e6ccff", emissive: couleursAnneaux[i], emissiveIntensity: 2.6 }), [0.145, fy, tz[1] - 0.006], [0, 0, 0]);
    maille(pc, new THREE.CircleGeometry(0.046, 28), mat("#22182f", { emissive: "#3b1d66", emissiveIntensity: 0.7 }), [0.145, fy, tz[1] - 0.008], undefined, false);
    for (let k = 0; k < 7; k++) {
      const pale = pave(pc, [0, 0.04], [-0.007, 0.007], [-0.001, 0.001], mat("#2e2540", { emissive: "#4a2a80", emissiveIntensity: 0.4 }), false);
      pale.position.set(0.145, fy, tz[1] - 0.007);
      pale.rotation.z = (k / 7) * Math.PI * 2;
    }
    cylindre(pc, 0.013, 0.013, 0.004, mat("#1a1a1e"), [0.145, fy, tz[1] - 0.006], 16, [Math.PI / 2, 0, 0]);
  }
  // Côté vitré vers le bureau : carte mère, carte graphique, barrettes, ventirad
  pave(pc, [tx[1], tx[1] + 0.003], [0.04, 0.46], [tz[0] + 0.02, tz[1] - 0.02], new THREE.MeshStandardMaterial({ color: "#20222a", roughness: 0.04, metalness: 0.5, transparent: true, opacity: 0.4 }), false);
  pave(pc, [0.055, 0.06], [0.2, 0.45], [0.36, 0.6], mat("#1d2026", { roughness: 0.6 }));
  pave(pc, [0.06, 0.2], [0.2, 0.245], [0.33, 0.66], mat("#202226", { metalness: 0.5, roughness: 0.35 }));
  pave(pc, [0.199, 0.2], [0.205, 0.24], [0.36, 0.62], new THREE.MeshBasicMaterial({ color: "#d9b3ff", toneMapped: false }), false);
  for (let k = 0; k < 2; k++) {
    pave(pc, [0.06, 0.1], [0.33, 0.42], [0.43 + k * 0.012, 0.437 + k * 0.012], mat("#16171a"));
    pave(pc, [0.06, 0.1], [0.42, 0.428], [0.43 + k * 0.012, 0.437 + k * 0.012], new THREE.MeshBasicMaterial({ color: k ? "#7fd0ff" : "#ff7ad9", toneMapped: false }), false);
  }
  cylindre(pc, 0.04, 0.04, 0.06, mat("#2a2c31", { metalness: 0.5 }), [0.12, 0.37, 0.52], 24, [0, 0, Math.PI / 2]);
  anneau(pc, 0.04, 0.004, new THREE.MeshStandardMaterial({ color: "#e6ccff", emissive: "#a66bff", emissiveIntensity: 2 }), [0.151, 0.37, 0.52], [0, Math.PI / 2, 0]);
  // Dessus : grille et câbles qui partent derrière
  pave(pc, [tx[0] + 0.02, tx[1] - 0.02], [0.48, 0.483], [tz[0] + 0.05, tz[1] - 0.05], mat("#24262b", { roughness: 0.8 }), false);
  tube(pc, [[0.12, 0.47, 0.34], [0.14, 0.52, 0.3], [0.2, 0.5, 0.2], [0.3, 0.6, 0.1]], 0.004, cableNoir);
  tube(pc, [[0.09, 0.47, 0.33], [0.1, 0.55, 0.28], [0.15, 0.62, 0.15], [0.3, Y - 0.04, 0.12]], 0.004, cableNoir);
  pave(pc, [0.06, 0.08], [0.45, 0.458], [tz[1] - 0.02, tz[1] - 0.005], new THREE.MeshBasicMaterial({ color: "#5ad1ff", toneMapped: false }), false);
  const lueur = new THREE.PointLight("#a466ff", 0.9, 1.3, 1.6);
  lueur.position.set(0.15, 0.25, 0.92);
  pc.add(lueur);

}
