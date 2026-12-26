// Chambre de l'élève reconstruite à partir de sa vidéo et de ses photos (2026-12-26).
// Aucune photo n'est utilisée : le dépôt est public, tout est dessiné par le code.
// Repère : x le long du mur de la fenêtre (0 = mur de la bibliothèque), z vers la porte
// (0 = mur de la fenêtre), y vers le haut. Mesures en mètres, estimées d'après les meubles
// standard (lit 90 × 200, armoire de 150 cm, bureau sur tréteaux de 180 cm).
import * as THREE from "three";

export const PIECE = { l: 3.0, p: 3.6, h: 2.6 };

export type ObjetPalais = { id: string; nom: string; detail: string };

export const OBJETS: ObjetPalais[] = [
  { id: "porte", nom: "La porte", detail: "Le début du parcours : on entre dans la chambre." },
  { id: "halteres", nom: "Les haltères et les élastiques", detail: "Au pied du mur, à droite de la porte." },
  { id: "poster", nom: "Le poster de la calanque", detail: "Une affiche de voyage encadrée de blanc." },
  { id: "boites", nom: "Les neuf boîtes Pokémon", detail: "Empilées trois par trois sur la bibliothèque." },
  { id: "bibliotheque", nom: "La bibliothèque", detail: "Gone, Wings of Fire, Cherub, John Grisham…" },
  { id: "plante", nom: "La plante en pot", detail: "Un pot de terre cuite, au bout de la bibliothèque." },
  { id: "caisse", nom: "La caisse de cahiers", detail: "Une caisse en bois dans le coin, pleine de cahiers." },
  { id: "pc", nom: "L'ordinateur", detail: "La tour aux trois ventilateurs violets." },
  { id: "fenetre", nom: "La fenêtre", detail: "Vue sur les toits, entre les rideaux bleu nuit." },
  { id: "bureau", nom: "Le bureau", detail: "Un plateau en bois sur deux tréteaux blancs." },
  { id: "ecran", nom: "L'écran", detail: "Au milieu du bureau, devant la fenêtre." },
  { id: "clavier", nom: "Le clavier", detail: "Devant l'écran." },
  { id: "souris", nom: "Le tapis et la souris", detail: "À droite du clavier." },
  { id: "trousse", nom: "La trousse rouge", detail: "À gauche du bureau, avec la manette et les classeurs." },
  { id: "lampe", nom: "La lampe boule", detail: "Une boule en papier, au bout du bureau." },
  { id: "chaise", nom: "La chaise blanche", detail: "Devant le bureau." },
  { id: "sac", nom: "Le sac à dos", detail: "Posé par terre, à côté de la chaise." },
  { id: "poubelle", nom: "La poubelle", detail: "Sous le bout du bureau." },
  { id: "armoire", nom: "L'armoire à miroir", detail: "Porte coulissante en miroir et tiroirs." },
  { id: "lit", nom: "Le lit", detail: "Couette bleu nuit, tête de lit blanche dans le coin." },
  { id: "panier", nom: "Le meuble en osier", detail: "Entre le lit et la porte." },
];

// ——— Matières ———
function bois(clair: string, fonce: string, lames = 7, largeur = 1024) {
  const c = document.createElement("canvas");
  c.width = largeur;
  c.height = largeur;
  const g = c.getContext("2d")!;
  g.fillStyle = clair;
  g.fillRect(0, 0, largeur, largeur);
  const h = largeur / lames;
  let graine = 7;
  const alea = () => ((graine = (graine * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < lames; i++) {
    g.globalAlpha = 0.12 + alea() * 0.12;
    g.fillStyle = alea() > 0.5 ? fonce : clair;
    g.fillRect(0, i * h, largeur, h);
    g.globalAlpha = 0.18;
    g.strokeStyle = fonce;
    for (let k = 0; k < 9; k++) {
      g.beginPath();
      const y = i * h + alea() * h;
      g.moveTo(0, y);
      for (let x = 0; x <= largeur; x += 64) g.lineTo(x, y + Math.sin(x / 90 + k) * 3);
      g.stroke();
    }
    g.globalAlpha = 0.5;
    g.fillStyle = fonce;
    g.fillRect(0, i * h, largeur, 2);
    const joint = alea() * largeur;
    g.fillRect(joint, i * h, 2, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const mat = (couleur: string | number, options: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.75, ...options });

type Bornes = [number, number];

/** Pavé donné par ses bornes en x, y et z. */
function pave(parent: THREE.Object3D, x: Bornes, y: Bornes, z: Bornes, m: THREE.Material, ombre = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]), m);
  mesh.position.set((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  mesh.castShadow = ombre;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function objet(scene: THREE.Scene, id: string) {
  const g = new THREE.Group();
  g.userData.id = id;
  g.name = id;
  scene.add(g);
  return g;
}

function cylindre(parent: THREE.Object3D, r1: number, r2: number, h: number, m: THREE.Material, pos: [number, number, number], segments = 24) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, segments), m);
  mesh.position.set(...pos);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Rideau plissé : plan déformé en vagues. */
function rideau(parent: THREE.Object3D, x0: number, x1: number, plis: number, m: THREE.Material) {
  const largeur = x1 - x0;
  const geo = new THREE.PlaneGeometry(largeur, PIECE.h - 0.12, Math.max(8, plis * 8), 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, Math.sin(((x + largeur / 2) / largeur) * plis * Math.PI * 2) * 0.035);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set((x0 + x1) / 2, (PIECE.h - 0.12) / 2, 0.11);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

export type Murs = { mesh: THREE.Mesh; normale: THREE.Vector3; point: THREE.Vector3 }[];

export function construireChambre(scene: THREE.Scene): Murs {
  const { l, p, h } = PIECE;
  const blanc = mat("#f2efea", { roughness: 0.9 });
  const blancMeuble = mat("#f7f6f3", { roughness: 0.45 });
  const metal = mat("#9a9ca1", { metalness: 0.8, roughness: 0.35 });
  const noir = mat("#1d1e22", { roughness: 0.5 });

  // ——— Sol, plafond, murs ———
  const parquet = bois("#b07a45", "#6b4423", 6);
  parquet.repeat.set(2, 2.4);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(l, p), mat("#ffffff", { map: parquet, roughness: 0.55 }));
  sol.rotation.x = -Math.PI / 2;
  sol.position.set(l / 2, 0, p / 2);
  sol.receiveShadow = true;
  scene.add(sol);

  const plafond = new THREE.Mesh(new THREE.PlaneGeometry(l, p), blanc);
  plafond.rotation.x = Math.PI / 2;
  plafond.position.set(l / 2, h, p / 2);
  scene.add(plafond);

  const murs: Murs = [
    { mesh: plafond, normale: new THREE.Vector3(0, -1, 0), point: new THREE.Vector3(l / 2, h, p / 2) },
  ];
  const mur = (largeur: number, pos: THREE.Vector3, rotY: number, normale: THREE.Vector3, trou?: { x0: number; x1: number; y0: number; y1: number }) => {
    let geo: THREE.BufferGeometry;
    if (trou) {
      const forme = new THREE.Shape();
      forme.moveTo(-largeur / 2, 0);
      forme.lineTo(largeur / 2, 0);
      forme.lineTo(largeur / 2, h);
      forme.lineTo(-largeur / 2, h);
      forme.closePath();
      const t = new THREE.Path();
      t.moveTo(trou.x0 - largeur / 2, trou.y0);
      t.lineTo(trou.x1 - largeur / 2, trou.y0);
      t.lineTo(trou.x1 - largeur / 2, trou.y1);
      t.lineTo(trou.x0 - largeur / 2, trou.y1);
      t.closePath();
      forme.holes.push(t);
      geo = new THREE.ShapeGeometry(forme);
    } else {
      geo = new THREE.PlaneGeometry(largeur, h);
      geo.translate(0, h / 2, 0);
    }
    const m = new THREE.Mesh(geo, blanc);
    m.position.copy(pos);
    m.rotation.y = rotY;
    m.receiveShadow = true;
    scene.add(m);
    murs.push({ mesh: m, normale, point: pos.clone() });
    // Plinthe
    const plinthe = new THREE.Mesh(new THREE.BoxGeometry(largeur, 0.07, 0.012), blancMeuble);
    plinthe.position.copy(pos).add(normale.clone().multiplyScalar(0.006));
    plinthe.position.y = 0.035;
    plinthe.rotation.y = rotY;
    scene.add(plinthe);
    murs[murs.length - 1].mesh.userData.plinthe = plinthe;
  };
  mur(l, new THREE.Vector3(l / 2, 0, 0), 0, new THREE.Vector3(0, 0, 1), { x0: 0.5, x1: 1.35, y0: 0.85, y1: 2.35 });
  mur(l, new THREE.Vector3(l / 2, 0, p), Math.PI, new THREE.Vector3(0, 0, -1));
  mur(p, new THREE.Vector3(0, 0, p / 2), Math.PI / 2, new THREE.Vector3(1, 0, 0));
  mur(p, new THREE.Vector3(l, 0, p / 2), -Math.PI / 2, new THREE.Vector3(-1, 0, 0));

  // ——— Fenêtre et rideaux ———
  const fenetre = objet(scene, "fenetre");
  const ciel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 1.5),
    new THREE.MeshBasicMaterial({ color: "#dfe6ec" }),
  );
  ciel.position.set(0.925, 1.6, -0.06);
  fenetre.add(ciel);
  // Immeuble d'en face, simplifié
  const facade = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.9), new THREE.MeshBasicMaterial({ color: "#d9cfbf" }));
  facade.position.set(0.925, 1.3, -0.055);
  fenetre.add(facade);
  for (const fx of [0.72, 1.12]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.26), new THREE.MeshBasicMaterial({ color: "#8f8b86" }));
    f.position.set(fx, 1.35, -0.05);
    fenetre.add(f);
  }
  const toit = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.25), new THREE.MeshBasicMaterial({ color: "#7d8a96" }));
  toit.position.set(0.925, 1.85, -0.052);
  fenetre.add(toit);
  const cadre = mat("#eceae6", { roughness: 0.4 });
  pave(fenetre, [0.5, 1.35], [0.85, 0.9], [-0.04, 0.06], cadre);
  pave(fenetre, [0.5, 1.35], [2.3, 2.35], [-0.04, 0.02], cadre);
  pave(fenetre, [0.5, 0.55], [0.85, 2.35], [-0.04, 0.02], cadre);
  pave(fenetre, [1.3, 1.35], [0.85, 2.35], [-0.04, 0.02], cadre);
  pave(fenetre, [0.9, 0.95], [0.9, 2.3], [-0.03, 0.0], cadre);
  pave(fenetre, [0.55, 1.3], [1.18, 1.22], [-0.03, 0.0], cadre);
  const vitre = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 1.4),
    new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.2 }),
  );
  vitre.position.set(0.925, 1.6, -0.01);
  fenetre.add(vitre);
  const tissu = mat("#1b2236", { roughness: 0.95, side: THREE.DoubleSide });
  rideau(fenetre, 0.18, 0.55, 3, tissu);
  rideau(fenetre, 1.32, 2.42, 7, tissu);
  pave(fenetre, [0.1, 2.5], [h - 0.1, h - 0.08], [0.08, 0.14], metal, false);
  // Lumière du jour par la fenêtre
  const jour = new THREE.RectAreaLight("#fff6ea", 9, 0.75, 1.4);
  jour.position.set(0.925, 1.6, 0.02);
  jour.lookAt(0.925, 1.4, 2);
  scene.add(jour);

  // Radiateur sous le bureau
  const radiateur = objet(scene, "fenetre");
  pave(radiateur, [0.62, 1.32], [0.18, 0.72], [0.02, 0.09], blancMeuble);

  // ——— Bureau sur tréteaux ———
  const bureau = objet(scene, "bureau");
  const plateau = bois("#c9894e", "#8a5528", 4, 512);
  pave(bureau, [0.55, 2.33], [0.72, 0.76], [0.06, 0.72], mat("#ffffff", { map: plateau, roughness: 0.4 }));
  const treteau = (x: number) => {
    const t = new THREE.Group();
    const pied = (dx: number, inclinaison: number) => {
      const m = pave(t, [-0.02, 0.02], [0, 0.72], [-0.02, 0.02], blancMeuble);
      m.position.set(dx, 0.36, 0);
      m.rotation.z = inclinaison;
    };
    pied(-0.1, -0.16);
    pied(0.1, 0.16);
    const avant = t.clone();
    avant.position.set(x, 0, 0.62);
    t.position.set(x, 0, 0.16);
    pave(t, [-0.12, 0.12], [0.3, 0.33], [-0.015, 0.015], blancMeuble).position.set(0, 0.3, 0);
    bureau.add(t, avant);
    pave(bureau, [x - 0.015, x + 0.015], [0.3, 0.32], [0.16, 0.62], noir);
  };
  treteau(0.78);
  treteau(2.1);

  const ecran = objet(scene, "ecran");
  pave(ecran, [0.92, 1.52], [0.96, 1.32], [0.18, 0.2], noir);
  const jeu = new THREE.Mesh(
    new THREE.PlaneGeometry(0.57, 0.32),
    new THREE.MeshBasicMaterial({ color: "#e7a95a" }),
  );
  jeu.position.set(1.22, 1.14, 0.202);
  ecran.add(jeu);
  const ciel2 = new THREE.Mesh(new THREE.PlaneGeometry(0.57, 0.06), new THREE.MeshBasicMaterial({ color: "#6c7fd6" }));
  ciel2.position.set(1.22, 1.27, 0.203);
  ecran.add(ciel2);
  pave(ecran, [1.18, 1.26], [0.76, 0.97], [0.15, 0.19], noir);
  pave(ecran, [1.08, 1.36], [0.76, 0.775], [0.1, 0.26], noir);
  pave(ecran, [0.95, 1.5], [1.32, 1.35], [0.16, 0.2], noir);
  const ecranLumiere = new THREE.PointLight("#f2b878", 0.35, 1.5);
  ecranLumiere.position.set(1.22, 1.1, 0.45);
  ecran.add(ecranLumiere);

  const clavier = objet(scene, "clavier");
  pave(clavier, [1.04, 1.4], [0.76, 0.785], [0.36, 0.5], mat("#2a2b30"));
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 14; c++)
      pave(clavier, [1.06 + c * 0.024, 1.078 + c * 0.024], [0.785, 0.795], [0.375 + r * 0.03, 0.395 + r * 0.03], mat(r === 0 && c > 10 ? "#c99a5b" : "#d9d6cf", { roughness: 0.5 }), false);

  const souris = objet(scene, "souris");
  pave(souris, [1.5, 2.0], [0.76, 0.765], [0.26, 0.66], mat("#2d2a29", { roughness: 0.9 }));
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.04, 20, 12), noir);
  s.scale.set(0.8, 0.45, 1.3);
  s.position.set(1.8, 0.778, 0.5);
  s.castShadow = true;
  souris.add(s);

  const trousse = objet(scene, "trousse");
  const t1 = cylindre(trousse, 0.035, 0.035, 0.2, mat("#c62b35", { roughness: 0.8 }), [0.86, 0.795, 0.5]);
  t1.rotation.z = Math.PI / 2;
  t1.rotation.y = 0.5;
  pave(trousse, [0.6, 0.92], [0.76, 0.79], [0.14, 0.38], mat("#f2c230", { roughness: 0.6 }));
  pave(trousse, [0.62, 0.9], [0.76, 0.775], [0.12, 0.36], mat("#6fb6e8", { roughness: 0.6 }));
  const manette = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10), mat("#8d8f8c", { roughness: 0.6 }));
  manette.scale.set(1.3, 0.35, 0.8);
  manette.position.set(0.66, 0.78, 0.6);
  manette.castShadow = true;
  trousse.add(manette);

  const lampe = objet(scene, "lampe");
  const boule = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 32, 20),
    new THREE.MeshStandardMaterial({ color: "#fbf6ee", emissive: "#fff1d6", emissiveIntensity: 0.25, roughness: 0.9 }),
  );
  boule.position.set(2.2, 0.89, 0.25);
  boule.castShadow = true;
  lampe.add(boule);
  for (let k = -2; k <= 2; k++) {
    const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.13 * Math.cos(k * 0.45), 0.002, 4, 40), mat("#e7dfd2"));
    anneau.rotation.x = Math.PI / 2;
    anneau.position.set(2.2, 0.89 + 0.13 * Math.sin(k * 0.45), 0.25);
    lampe.add(anneau);
  }

  // ——— Chaise ———
  const chaise = objet(scene, "chaise");
  const coque = mat("#f4f1ec", { roughness: 0.4 });
  const assise = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.05, 32), coque);
  assise.scale.z = 0.95;
  assise.position.set(1.5, 0.46, 1.05);
  assise.castShadow = true;
  chaise.add(assise);
  const dossierGeo = new THREE.CylinderGeometry(0.23, 0.22, 0.4, 32, 1, true, -Math.PI * 0.45, Math.PI * 0.9);
  const dossier = new THREE.Mesh(dossierGeo, new THREE.MeshStandardMaterial({ color: "#f4f1ec", roughness: 0.4, side: THREE.DoubleSide }));
  dossier.position.set(1.5, 0.7, 1.08);
  dossier.rotation.y = 0;
  dossier.castShadow = true;
  chaise.add(dossier);
  const chene = mat("#c79a64", { roughness: 0.6 });
  for (const [dx, dz] of [[-0.14, -0.13], [0.14, -0.13], [-0.14, 0.13], [0.14, 0.13]]) {
    const pied = cylindre(chaise, 0.014, 0.01, 0.46, chene, [1.5 + dx * 1.1, 0.22, 1.05 + dz * 1.1], 10);
    pied.rotation.z = -dx * 0.5;
    pied.rotation.x = dz * 0.5;
  }

  // ——— Sac, poubelle, tour ———
  const sac = objet(scene, "sac");
  const corps = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.16), mat("#17181c", { roughness: 0.9 }));
  corps.position.set(0.85, 0.12, 1.25);
  corps.rotation.set(-1.35, 0.4, 0);
  corps.castShadow = true;
  sac.add(corps);
  const bretelle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 6, 20, Math.PI), mat("#17181c"));
  bretelle.position.set(0.98, 0.03, 1.46);
  bretelle.rotation.x = -Math.PI / 2;
  sac.add(bretelle);

  const poubelle = objet(scene, "poubelle");
  const seau = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.32, 28, 1, true), new THREE.MeshStandardMaterial({ color: "#ece9e2", roughness: 0.5, side: THREE.DoubleSide }));
  seau.position.set(2.2, 0.16, 0.45);
  seau.castShadow = true;
  poubelle.add(seau);
  cylindre(poubelle, 0.11, 0.11, 0.01, mat("#ece9e2"), [2.2, 0.005, 0.45]);
  pave(poubelle, [2.13, 2.27], [0.25, 0.36], [0.4, 0.5], mat("#ffffff"));

  const pc = objet(scene, "pc");
  pave(pc, [0.1, 0.32], [0, 0.48], [0.25, 0.7], mat("#141518", { roughness: 0.35 }));
  const vitrePc = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.42), new THREE.MeshStandardMaterial({ color: "#2a2c33", roughness: 0.1, metalness: 0.4 }));
  vitrePc.position.set(0.322, 0.25, 0.475);
  vitrePc.rotation.y = Math.PI / 2;
  pc.add(vitrePc);
  for (let i = 0; i < 3; i++) {
    const anneau = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.009, 10, 32),
      new THREE.MeshStandardMaterial({ color: "#b48cff", emissive: "#9a5cff", emissiveIntensity: 2.2 }),
    );
    anneau.position.set(0.326, 0.36 - i * 0.12, 0.62);
    anneau.rotation.y = Math.PI / 2;
    pc.add(anneau);
  }
  const lueur = new THREE.PointLight("#9a5cff", 0.5, 0.9);
  lueur.position.set(0.45, 0.25, 0.6);
  pc.add(lueur);

  // ——— Caisse de cahiers ———
  const caisse = objet(scene, "caisse");
  const caisseBois = mat("#d2a36d", { roughness: 0.8 });
  pave(caisse, [0.03, 0.45], [0, 0.02], [0.78, 1.18], caisseBois);
  pave(caisse, [0.03, 0.45], [0, 0.28], [0.78, 0.8], caisseBois);
  pave(caisse, [0.03, 0.45], [0, 0.28], [1.16, 1.18], caisseBois);
  pave(caisse, [0.03, 0.05], [0, 0.28], [0.78, 1.18], caisseBois);
  pave(caisse, [0.43, 0.45], [0, 0.28], [0.78, 1.18], caisseBois);
  const couleursCahiers = ["#e9e4da", "#5a7fae", "#3d6b4f", "#d7d2c7", "#b5c6d6", "#f0ede6", "#7b5d8a"];
  for (let i = 0; i < 16; i++) {
    const c = couleursCahiers[i % couleursCahiers.length];
    const m = pave(caisse, [0.07, 0.41], [0.02, 0.33 + (i % 3) * 0.02], [0.81 + i * 0.022, 0.828 + i * 0.022], mat(c, { roughness: 0.85 }), false);
    m.rotation.x = (i % 2 ? 1 : -1) * 0.06;
  }

  // ——— Bibliothèque en escalier ———
  const biblio = objet(scene, "bibliotheque");
  const prof = 0.3;
  const etages: { z0: number; z1: number; y0: number; y1: number; sep?: number }[] = [
    { z0: 1.25, z1: 2.25, y0: 0, y1: 0.3, sep: 1.6 },
    { z0: 1.32, z1: 2.32, y0: 0.3, y1: 0.6, sep: 2.0 },
    { z0: 1.2, z1: 2.2, y0: 0.6, y1: 0.9, sep: 1.55 },
    { z0: 1.28, z1: 2.38, y0: 0.9, y1: 0.93 },
  ];
  const couleursLivres = ["#a6262c", "#1f3b6b", "#2f6b3f", "#d9b15b", "#1d1d1f", "#6a2f6b", "#e8e2d4", "#b8532d", "#3a7f8c", "#efefea", "#2a5d3a", "#8c1f24"];
  let graine = 3;
  const alea = () => ((graine = (graine * 9301 + 49297) % 233280) / 233280);
  for (const e of etages) {
    pave(biblio, [0.02, 0.02 + prof], [e.y0, e.y0 + 0.022], [e.z0, e.z1], blancMeuble);
    if (e.y1 - e.y0 < 0.1) continue;
    pave(biblio, [0.02, 0.02 + prof], [e.y0, e.y1], [e.z0, e.z0 + 0.022], blancMeuble);
    pave(biblio, [0.02, 0.02 + prof], [e.y0, e.y1], [e.z1 - 0.022, e.z1], blancMeuble);
    if (e.sep) pave(biblio, [0.02, 0.02 + prof], [e.y0, e.y1], [e.sep - 0.011, e.sep + 0.011], blancMeuble);
    // Livres
    let z = (e.sep ?? e.z0) + 0.025;
    while (z < e.z1 - 0.06) {
      const ep = 0.022 + alea() * 0.025;
      const haut = 0.17 + alea() * 0.08;
      pave(biblio, [0.06, 0.06 + 0.16 + alea() * 0.04], [e.y0 + 0.022, e.y0 + 0.022 + haut], [z, z + ep], mat(couleursLivres[Math.floor(alea() * couleursLivres.length)], { roughness: 0.7 }), false);
      z += ep + 0.002;
    }
  }
  // Boîtes de cartes en métal et éventail dans les cases
  cylindre(biblio, 0.08, 0.08, 0.14, mat("#3d5aa8", { metalness: 0.5, roughness: 0.4 }), [0.16, 0.69, 1.35], 8);
  cylindre(biblio, 0.08, 0.08, 0.12, mat("#a33a2c", { metalness: 0.5, roughness: 0.4 }), [0.18, 0.68, 1.47], 8);
  const eventail = new THREE.Mesh(new THREE.CircleGeometry(0.09, 8), mat("#f8f5ee", { side: THREE.DoubleSide }));
  eventail.position.set(0.3, 0.8, 1.95);
  eventail.rotation.y = Math.PI / 2 - 0.4;
  biblio.add(eventail);

  const boites = objet(scene, "boites");
  const couleursBoites = ["#3a4fb8", "#e9e6ef", "#7fc6ea", "#2a2d4a", "#5fc27a", "#2f5a2f", "#2b67c4", "#4a7fd0", "#1f6d6b"];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      const z0 = 1.68 + c * 0.22 + (r === 1 ? 0.03 : 0);
      pave(boites, [0.05, 0.22], [0.93 + r * 0.17, 1.09 + r * 0.17], [z0, z0 + 0.21], mat(couleursBoites[(2 - r) * 3 + c], { roughness: 0.45 }));
      pave(boites, [0.05, 0.221], [0.93 + r * 0.17, 0.97 + r * 0.17], [z0, z0 + 0.21], noir, false);
    }

  const plante = objet(scene, "plante");
  cylindre(plante, 0.1, 0.075, 0.18, mat("#b3623b", { roughness: 0.9 }), [0.17, 1.02, 1.4]);
  cylindre(plante, 0.12, 0.12, 0.02, mat("#a85a36"), [0.17, 0.94, 1.4]);
  const feuille = mat("#4e7a3a", { roughness: 0.7, side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), feuille);
    const a = (i / 9) * Math.PI * 2;
    f.position.set(0.17 + Math.cos(a) * 0.06, 1.2 + (i % 3) * 0.06, 1.4 + Math.sin(a) * 0.06);
    f.rotation.set(-1 + (i % 2) * 0.4, a, 0.3);
    plante.add(f);
    const tige = cylindre(plante, 0.004, 0.006, 0.12, mat("#5b4a2e"), [0.17 + Math.cos(a) * 0.03, 1.14 + (i % 3) * 0.03, 1.4 + Math.sin(a) * 0.03], 5);
    tige.rotation.z = Math.cos(a) * 0.4;
  }

  // ——— Poster ———
  const poster = objet(scene, "poster");
  pave(poster, [0.0, 0.025], [1.25, 2.0], [2.55, 3.1], mat("#ffffff", { roughness: 0.3 }));
  const affiche = document.createElement("canvas");
  affiche.width = 256;
  affiche.height = 360;
  const ga = affiche.getContext("2d")!;
  const d = ga.createLinearGradient(0, 0, 0, 360);
  d.addColorStop(0, "#5fb4e6");
  d.addColorStop(0.45, "#a9d8ea");
  d.addColorStop(0.5, "#2b8fc7");
  d.addColorStop(1, "#1d5f9a");
  ga.fillStyle = d;
  ga.fillRect(0, 0, 256, 360);
  ga.fillStyle = "#3f5f3a";
  ga.beginPath();
  ga.moveTo(90, 120);
  ga.lineTo(256, 70);
  ga.lineTo(256, 160);
  ga.closePath();
  ga.fill();
  ga.fillStyle = "#6a8f3a";
  for (const [x, y] of [[40, 180], [190, 200], [60, 250]]) {
    ga.beginPath();
    ga.arc(x, y, 34, 0, Math.PI * 2);
    ga.fill();
  }
  ga.fillStyle = "#e8d5a6";
  ga.fillRect(0, 300, 256, 60);
  ga.fillStyle = "#ffffff";
  ga.font = "italic bold 34px Georgia, serif";
  ga.fillText("Calanque", 40, 340);
  const texAffiche = new THREE.CanvasTexture(affiche);
  texAffiche.colorSpace = THREE.SRGBColorSpace;
  const toile = new THREE.Mesh(new THREE.PlaneGeometry(0.47, 0.67), new THREE.MeshStandardMaterial({ map: texAffiche, roughness: 0.4 }));
  toile.position.set(0.027, 1.625, 2.825);
  toile.rotation.y = Math.PI / 2;
  poster.add(toile);

  // ——— Haltères et élastiques ———
  const halteres = objet(scene, "halteres");
  const barre = cylindre(halteres, 0.014, 0.014, 0.38, metal, [0.15, 0.08, 3.05], 12);
  barre.rotation.x = Math.PI / 2;
  for (const dz of [-0.11, 0.11]) {
    const disque = cylindre(halteres, 0.08, 0.08, 0.04, mat("#202124", { roughness: 0.6 }), [0.15, 0.08, 3.05 + dz], 28);
    disque.rotation.x = Math.PI / 2;
  }
  const couleursElastiques = ["#d96a6a", "#7fd6a8", "#8b6fc9", "#e07d7d"];
  couleursElastiques.forEach((c, i) => {
    const e = new THREE.Mesh(new THREE.TorusGeometry(0.16 + i * 0.02, 0.012, 6, 40), mat(c, { roughness: 0.7 }));
    e.rotation.x = Math.PI / 2;
    e.scale.set(1.3, 1, 1);
    e.position.set(0.3 + i * 0.03, 0.015 + i * 0.012, 2.6 + i * 0.04);
    e.castShadow = true;
    halteres.add(e);
  });

  // ——— Porte ———
  const porte = objet(scene, "porte");
  pave(porte, [0.12, 0.95], [0, 2.05], [p - 0.04, p - 0.005], mat("#f6f5f2", { roughness: 0.35 }));
  pave(porte, [0.08, 0.12], [0, 2.1], [p - 0.03, p], blancMeuble);
  pave(porte, [0.95, 0.99], [0, 2.1], [p - 0.03, p], blancMeuble);
  pave(porte, [0.08, 0.99], [2.05, 2.1], [p - 0.03, p], blancMeuble);
  const poignee = pave(porte, [0.82, 0.92], [1.0, 1.02], [p - 0.07, p - 0.05], metal);
  poignee.castShadow = false;
  pave(porte, [0.88, 0.9], [0.98, 1.04], [p - 0.05, p - 0.04], metal);

  // ——— Meuble en osier ———
  const panier = objet(scene, "panier");
  const osier = mat("#c9a26b", { roughness: 0.95 });
  pave(panier, [1.55, 1.95], [0, 0.62], [p - 0.36, p - 0.02], mat("#d8c3a0", { roughness: 0.8 }));
  for (let i = 0; i < 2; i++) pave(panier, [1.58, 1.92], [0.04 + i * 0.3, 0.3 + i * 0.3], [p - 0.37, p - 0.35], osier);

  // ——— Armoire à miroir ———
  const armoire = objet(scene, "armoire");
  const xFace = l - 0.6;
  pave(armoire, [xFace, l], [0, 2.36], [0.05, 0.07], blancMeuble);
  pave(armoire, [xFace, l], [0, 2.36], [1.53, 1.55], blancMeuble);
  pave(armoire, [xFace, l], [2.34, 2.36], [0.05, 1.55], blancMeuble);
  pave(armoire, [l - 0.02, l], [0, 2.36], [0.05, 1.55], blancMeuble);
  pave(armoire, [xFace + 0.02, l - 0.02], [0, 0.06], [0.07, 1.53], blancMeuble);
  const miroir = new THREE.MeshStandardMaterial({ color: "#d7dde2", metalness: 1, roughness: 0.06 });
  pave(armoire, [xFace - 0.03, xFace - 0.01], [0.04, 2.32], [0.07, 0.8], miroir);
  const alu = mat("#b9bcc0", { metalness: 0.9, roughness: 0.3 });
  pave(armoire, [xFace - 0.035, xFace - 0.005], [0.04, 2.32], [0.07, 0.1], alu);
  pave(armoire, [xFace - 0.035, xFace - 0.005], [0.04, 2.32], [0.77, 0.8], alu);
  for (const y of [0.8, 1.6]) pave(armoire, [xFace - 0.035, xFace - 0.005], [y, y + 0.02], [0.07, 0.8], alu);
  pave(armoire, [xFace - 0.04, l], [2.32, 2.36], [0.05, 1.55], alu);
  // Partie ouverte : tiroirs, étagère, vêtements
  for (let i = 0; i < 4; i++) {
    const y = 0.08 + i * 0.17;
    pave(armoire, [xFace + 0.03, l - 0.04], [y, y + 0.15], [0.84, 1.5], mat("#fbfaf7", { roughness: 0.4 }));
    pave(armoire, [xFace + 0.025, xFace + 0.03], [y + 0.04, y + 0.11], [0.9, 1.44], mat("#c9ccd0", { transparent: true, opacity: 0.55 }));
  }
  pave(armoire, [xFace + 0.02, l - 0.02], [0.78, 0.8], [0.82, 1.53], blancMeuble);
  pave(armoire, [xFace + 0.06, l - 0.08], [0.8, 0.95], [1.12, 1.48], mat("#1c1d22", { roughness: 0.95 }));
  pave(armoire, [xFace + 0.06, l - 0.12], [0.8, 0.92], [0.86, 1.06], mat("#e9df8a", { roughness: 0.8 }));
  pave(armoire, [xFace + 0.02, l - 0.02], [1.76, 1.78], [0.82, 1.53], metal);
  for (let i = 0; i < 7; i++) {
    const v = pave(armoire, [xFace + 0.08, l - 0.06], [1.05 + (i % 2) * 0.08, 1.74], [0.86 + i * 0.09, 0.9 + i * 0.09], mat(i % 3 ? "#1a1b1f" : "#2c2f3a", { roughness: 0.95 }), false);
    v.rotation.x = (i % 2 ? 1 : -1) * 0.05;
  }

  // ——— Lit ———
  const lit = objet(scene, "lit");
  const xl0 = l - 0.95;
  pave(lit, [xl0, l - 0.02], [0.1, 0.3], [1.6, p - 0.04], blancMeuble);
  pave(lit, [xl0 + 0.02, l - 0.04], [0.3, 0.46], [1.62, p - 0.08], mat("#f3f1ee", { roughness: 0.9 }));
  pave(lit, [xl0, l - 0.02], [0.1, 0.85], [p - 0.06, p - 0.03], blancMeuble);
  pave(lit, [xl0, l - 0.02], [0.1, 0.4], [1.58, 1.62], blancMeuble);
  const couette = new THREE.BoxGeometry(0.98, 0.14, 1.55, 20, 2, 30);
  const cp = couette.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i);
    const y = cp.getY(i);
    const z = cp.getZ(i);
    if (y > 0) cp.setY(i, y + Math.sin(z * 9 + x * 4) * 0.018 + Math.cos(x * 7 - z * 3) * 0.012);
    else cp.setY(i, y);
  }
  couette.computeVertexNormals();
  const drap = new THREE.Mesh(couette, mat("#1c2236", { roughness: 0.95 }));
  drap.position.set(xl0 + 0.46, 0.5, 1.62 + 0.8);
  drap.castShadow = true;
  drap.receiveShadow = true;
  lit.add(drap);
  const oreiller = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 12), mat("#232a40", { roughness: 0.95 }));
  oreiller.scale.set(1.2, 0.26, 0.55);
  oreiller.position.set(xl0 + 0.46, 0.53, p - 0.3);
  oreiller.castShadow = true;
  lit.add(oreiller);
  const taie = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 10), mat("#efe8d8", { roughness: 0.95 }));
  taie.scale.set(1.1, 0.3, 0.5);
  taie.position.set(xl0 + 0.62, 0.58, p - 0.22);
  lit.add(taie);
  // Gourde au pied
  cylindre(lit, 0.035, 0.035, 0.24, mat("#b3222c", { metalness: 0.4, roughness: 0.4 }), [xl0 - 0.12, 0.12, p - 0.3]);

  // Prises
  const prise = mat("#f4f4f2", { roughness: 0.3 });
  pave(scene, [l - 0.012, l], [0.25, 0.33], [p - 0.6, p - 0.44], prise, false);

  return murs;
}
