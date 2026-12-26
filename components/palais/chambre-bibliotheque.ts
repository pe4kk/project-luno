// Le mur de la bibliothèque : bibliothèque en escalier et tout ce qu'elle porte, caisse de
// cahiers, sac Carrefour, pochette, poster, haltère et élastiques.
import * as THREE from "three";
import {
  Atlas,
  alea,
  anneau,
  arrondi,
  boule,
  choix,
  cylindre,
  ecrire,
  entre,
  mat,
  maille,
  objet,
  pave,
  paveAtlas,
  texture,
  tissu,
  tube,
  type Bornes,
  type Rect,
} from "./outils";
import { affichePorquerolles, carton, dessinCouvercle } from "./textures";

type Livre = {
  ep: number;
  h: number;
  fond: string;
  texte?: string;
  encre?: string;
  bandeau?: string;
  prof?: number;
  /** Petit texte en bas de la tranche (auteur, éditeur). */
  bas?: string;
  penche?: number;
};

export function construireBibliotheque(scene: THREE.Scene) {
  const blancMeuble = mat("#f7f6f3", { roughness: 0.42 });
  const noir = mat("#18191c", { roughness: 0.45 });

  // ——— Atlas des tranches de livres ———
  const atlas = new Atlas(2048, 2048);
  const atlasMat = new THREE.MeshStandardMaterial({ map: atlas.texture, roughness: 0.62 });
  const pagesR = atlas.case(64, 64, (g, w, h) => {
    g.fillStyle = "#efe7d4";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      g.fillStyle = `rgba(150,130,100,${entre(0.05, 0.2)})`;
      g.fillRect(0, y, w, 1);
    }
  });
  const ppm = 1100; // pixels par mètre sur les tranches
  const tranche = (l: Livre): Rect =>
    atlas.case(l.ep * ppm, l.h * ppm, (g, w, h) => {
      g.fillStyle = l.fond;
      g.fillRect(0, 0, w, h);
      // Relief du dos : clair au milieu, plus sombre aux bords
      const d = g.createLinearGradient(0, 0, w, 0);
      d.addColorStop(0, "rgba(0,0,0,0.25)");
      d.addColorStop(0.18, "rgba(255,255,255,0.08)");
      d.addColorStop(0.5, "rgba(255,255,255,0.0)");
      d.addColorStop(0.85, "rgba(0,0,0,0.08)");
      d.addColorStop(1, "rgba(0,0,0,0.3)");
      g.fillStyle = d;
      g.fillRect(0, 0, w, h);
      if (l.bandeau) {
        g.fillStyle = l.bandeau;
        g.fillRect(0, h * 0.06, w, h * 0.06);
        g.fillRect(0, h * 0.88, w, h * 0.06);
      }
      if (l.texte) {
        g.save();
        g.translate(w / 2, h * 0.84);
        g.rotate(-Math.PI / 2);
        ecrire(g, l.texte, 0, 0, h * 0.66, "bold %px Arial, sans-serif", Math.min(w * 0.62, 30), l.encre ?? "#ffffff");
        g.restore();
      }
      if (l.bas) {
        g.save();
        g.translate(w / 2, h * 0.975);
        g.rotate(-Math.PI / 2);
        ecrire(g, l.bas, 0, 0, h * 0.12, "%px Arial", Math.min(w * 0.4, 12), l.encre ?? "#ffffff");
        g.restore();
      }
    });
  const couvertures = new Map<string, Rect>();
  const couv = (c: string) => {
    if (!couvertures.has(c)) couvertures.set(c, atlas.couleur(c));
    return couvertures.get(c)!;
  };

  /** Une rangée de livres debout, tranches vers la pièce (+x), de zDebut vers zFin. */
  const rangee = (parent: THREE.Object3D, zDebut: number, zFin: number, y0: number, livres: Livre[]) => {
    let z = zDebut;
    const sens = zFin > zDebut ? 1 : -1;
    for (const l of livres) {
      if ((zFin - z) * sens < l.ep) break;
      const za = sens > 0 ? z : z - l.ep;
      const prof = l.prof ?? 0.19;
      const x1 = 0.285 - entre(0, 0.012);
      const m = paveAtlas(parent, [x1 - prof, x1], [y0, y0 + l.h], [za, za + l.ep], atlasMat, [tranche(l), couv(l.fond), pagesR, pagesR, couv(l.fond), couv(l.fond)], pagesR, true);
      if (l.penche) {
        m.rotation.x = l.penche;
        m.position.y += Math.abs(Math.sin(l.penche)) * l.ep * 0.5;
      }
      z += (l.ep + 0.0008) * sens;
    }
    return z;
  };

  // ——— Bibliothèque en escalier ———
  const biblio = objet(scene, "bibliotheque");
  const P = 0.3; // profondeur
  const ep = 0.018;
  const planche = (y: number, z0: number, z1: number) => pave(biblio, [0.0, P], [y, y + ep], [z0, z1], blancMeuble);
  const montant = (z: number, y0: number, y1: number) => pave(biblio, [0.0, P], [y0, y1], [z - ep / 2, z + ep / 2], blancMeuble);
  // Niveaux : bas 0–0,3 ; deuxième 0,3–0,58 ; troisième (romans) 0,58–0,9 ; dessus 0,9.
  const N = { bas: 0.0, b2: 0.3, b3: 0.58, haut: 0.9 };
  planche(N.bas + 0.02, 1.42, 2.2);
  pave(biblio, [0.27, P], [0, 0.02], [1.42, 2.2], blancMeuble);
  montant(1.43, 0, N.b2 + ep);
  montant(1.95, 0, N.b2);
  montant(2.19, 0, N.b2 + ep);
  planche(N.b2, 1.32, 2.37);
  montant(1.33, N.b2, N.b3 + ep);
  montant(2.36, N.b2, N.b3 + ep);
  planche(N.b3, 1.32, 2.37);
  montant(1.33, N.b3, N.haut);
  montant(1.99, N.b3, N.haut);
  montant(2.36, N.b3, N.haut);
  planche(N.haut, 1.3, 2.46);
  // Fond
  pave(biblio, [0.0, 0.006], [0.02, N.haut], [1.33, 2.36], mat("#f1f0ec", { roughness: 0.6 }), false);
  // Taquets visibles
  for (const z of [1.6, 2.1]) cylindre(biblio, 0.004, 0.004, 0.002, mat("#d8d6d0"), [0.2, N.b2 + ep + 0.001, z], 8);

  // ——— Romans (troisième niveau, à droite du cube des boîtes en métal) ———
  const romans = objet(scene, "romans");
  const wof = ["#7a2c5a", "#c74a2c", "#3b6f8f", "#e08a2e", "#2f6b3f", "#8a2f2f", "#3e7a5a", "#5b3a7a", "#2a5d7a", "#b0352d", "#3f8a6a", "#244d3a", "#a8462a", "#2b4f8a"];
  const yRomans = N.b3 + ep;
  rangee(romans, 1.985, 1.34, yRomans, [
    { ep: 0.033, h: 0.205, fond: "#1b1c20", texte: "LES IMPOSTEURS", encre: "#e9e2d0", bas: "GRISHAM" },
    { ep: 0.038, h: 0.212, fond: "#b3262e", texte: "GONE · L'ÉPIDÉMIE", bandeau: "#f0eee8", bas: "PKJ" },
    { ep: 0.04, h: 0.212, fond: "#1f3e66", texte: "GONE", bas: "PKJ" },
    { ep: 0.04, h: 0.212, fond: "#244d3a", texte: "GONE · MENSONGES", bas: "PKJ" },
    { ep: 0.035, h: 0.205, fond: "#1b1c20", texte: "JOHN GRISHAM", encre: "#e9e2d0" },
    { ep: 0.04, h: 0.212, fond: "#1e5572", texte: "GONE · LA PLAIE", bas: "PKJ" },
    { ep: 0.04, h: 0.212, fond: "#2b3f63", texte: "GONE · LA FAIM", bas: "PKJ" },
    ...wof.map((c, i) => ({ ep: 0.026 + (i % 3) * 0.002, h: 0.19 + (i % 2) * 0.004, fond: c, texte: "WINGS OF FIRE", encre: i % 4 === 3 ? "#ffffff" : "#f4d58a", bas: String(i + 1) })),
  ]);
  // The Hawthorne Legacy, couché sur les Wings of Fire
  const hawthorne = atlas.case(460, 38, (g, w, h) => {
    g.fillStyle = "#1d2a4a";
    g.fillRect(0, 0, w, h);
    ecrire(g, "THE HAWTHORNE LEGACY", 12, h / 2, w - 24, "bold %px Georgia, serif", 24, "#e8e2d4");
  });
  paveAtlas(romans, [0.1, 0.285], [yRomans + 0.196, yRomans + 0.23], [1.38, 1.7], atlasMat, [hawthorne, couv("#1d2a4a"), couv("#22315a"), couv("#22315a"), pagesR, pagesR], pagesR);

  const cartePostale = objet(scene, "carte-postale");
  const photoNB = texture(300, 200, (g, L, H) => {
    g.fillStyle = "#f4f2ee";
    g.fillRect(0, 0, L, H);
    const ciel = g.createLinearGradient(0, 10, 0, H - 10);
    ciel.addColorStop(0, "#d9d7d2");
    ciel.addColorStop(1, "#9b9892");
    g.fillStyle = ciel;
    g.fillRect(10, 10, L - 20, H - 20);
    g.fillStyle = "#5f5c57";
    g.beginPath();
    g.moveTo(110, H - 10);
    g.lineTo(140, 50);
    g.lineTo(165, 28);
    g.lineTo(190, 60);
    g.lineTo(215, H - 10);
    g.closePath();
    g.fill();
    g.fillStyle = "#86837d";
    g.beginPath();
    g.moveTo(10, H - 10);
    g.lineTo(70, 110);
    g.lineTo(120, H - 10);
    g.closePath();
    g.fill();
    g.fillStyle = "#3e3b37";
    g.fillRect(10, H - 40, L - 20, 30);
    for (let k = 0; k < 30; k++) {
      g.fillStyle = "rgba(40,40,40,0.5)";
      g.fillRect(14 + k * 9, H - 52 + Math.sin(k) * 4, 5, 14);
    }
  });
  const carteNB = maille(cartePostale, new THREE.PlaneGeometry(0.15, 0.1), new THREE.MeshStandardMaterial({ map: photoNB, roughness: 0.5 }), [0.296, yRomans + 0.051, 1.87], [0, Math.PI / 2, 0], false);
  carteNB.rotateX(-0.12);
  const photoCouleur = texture(140, 200, (g, L, H) => {
    g.fillStyle = "#fbfaf6";
    g.fillRect(0, 0, L, H);
    const d = g.createLinearGradient(0, 8, 0, H - 8);
    d.addColorStop(0, "#7fb8e0");
    d.addColorStop(1, "#e7cf8a");
    g.fillStyle = d;
    g.fillRect(8, 8, L - 16, H - 16);
    g.fillStyle = "#b38a58";
    g.beginPath();
    g.moveTo(30, H - 8);
    g.lineTo(62, 40);
    g.lineTo(78, 32);
    g.lineTo(110, H - 8);
    g.fill();
    g.fillStyle = "#e9d9a8";
    g.fillRect(8, H - 40, L - 16, 32);
  });
  const carteC = maille(cartePostale, new THREE.PlaneGeometry(0.075, 0.105), new THREE.MeshStandardMaterial({ map: photoCouleur, roughness: 0.5 }), [0.296, yRomans + 0.054, 1.375], [0, Math.PI / 2 - 0.2, 0], false);
  carteC.rotateX(-0.1);

  const eventail = objet(scene, "eventail");
  const feuilleEv = texture(256, 256, (g) => {
    g.fillStyle = "#f8f5ee";
    g.beginPath();
    g.moveTo(52, 20);
    g.quadraticCurveTo(128, 2, 204, 20);
    g.quadraticCurveTo(250, 70, 236, 128);
    g.quadraticCurveTo(250, 190, 204, 236);
    g.quadraticCurveTo(128, 254, 52, 236);
    g.quadraticCurveTo(6, 190, 20, 128);
    g.quadraticCurveTo(6, 70, 52, 20);
    g.fill();
    // Calligraphie : trois caractères au pinceau, stylisés
    g.strokeStyle = "#141414";
    g.lineCap = "round";
    const trait = (pts: number[][], w: number) => {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (const q of pts.slice(1)) g.lineTo(q[0], q[1]);
      g.stroke();
    };
    trait([[112, 52], [100, 82]], 6);
    trait([[106, 66], [150, 62]], 5);
    trait([[128, 56], [128, 96]], 6);
    trait([[110, 112], [148, 110]], 5);
    trait([[128, 104], [126, 146]], 6);
    trait([[112, 130], [144, 128]], 4);
    trait([[106, 160], [150, 158]], 5);
    trait([[128, 160], [128, 196]], 6);
    trait([[110, 198], [148, 196]], 5);
    g.fillStyle = "#c9232f";
    g.font = "14px Arial";
    g.fillText("Good luck", 150, 225);
  });
  const ev = maille(eventail, new THREE.PlaneGeometry(0.18, 0.18), new THREE.MeshStandardMaterial({ map: feuilleEv, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 }), [0.2, yRomans + 0.205, 1.4], [0, Math.PI / 2 - 0.3, 0.12], false);
  ev.userData.garder = true;
  tube(eventail, [[0.24, yRomans + 0.13, 1.4], [0.29, yRomans + 0.12, 1.395], [0.297, yRomans + 0.07, 1.39]], 0.0025, mat("#c9232f"));
  cylindre(eventail, 0.002, 0.011, 0.06, tissu("#c9232f"), [0.297, yRomans + 0.035, 1.39], 10);

  // ——— Cube de gauche : deux boîtes en métal, protège-cartes, bouchons d'oreille ———
  const tins = objet(scene, "tins");
  const tinTex = (a: string, b: string) =>
    texture(512, 128, (g, L, H) => {
      const d = g.createLinearGradient(0, 0, L, 0);
      d.addColorStop(0, a);
      d.addColorStop(0.5, b);
      d.addColorStop(1, a);
      g.fillStyle = d;
      g.fillRect(0, 0, L, H);
      g.strokeStyle = "rgba(255,255,255,0.35)";
      g.lineWidth = 3;
      for (let k = 0; k < 8; k++) {
        g.beginPath();
        g.arc(k * 64 + 32, H / 2, 22, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = "rgba(255,220,60,0.9)";
      g.fillRect(0, 6, L, 6);
    });
  const tinA = new THREE.MeshStandardMaterial({ map: tinTex("#2c5a8a", "#6fb0c8"), metalness: 0.6, roughness: 0.35 });
  const tinB = new THREE.MeshStandardMaterial({ map: tinTex("#7a2a2a", "#d9824a"), metalness: 0.6, roughness: 0.35 });
  const y2 = N.b3 + ep;
  cylindre(tins, 0.088, 0.088, 0.125, tinA, [0.14, y2 + 0.0625, 2.27], 8, [0, 0.2, 0]);
  cylindre(tins, 0.091, 0.091, 0.012, tinA, [0.14, y2 + 0.13, 2.27], 8, [0, 0.2, 0]);
  cylindre(tins, 0.085, 0.085, 0.11, tinB, [0.17, y2 + 0.055, 2.09], 8, [0, 0.55, 0]);
  for (let k = 0; k < 9; k++) {
    const etui = pave(tins, [-0.034, 0.034], [0, 0.002], [-0.047, 0.047], mat("#1a1b1e", { roughness: 0.3 }), false);
    etui.position.set(0.17 + entre(-0.02, 0.02), y2 + 0.11 + k * 0.0024, 2.09 + entre(-0.02, 0.02));
    etui.rotation.set(entre(-0.15, 0.15), entre(0, 3), entre(-0.15, 0.15));
  }
  for (const dz of [0, 0.032]) cylindre(tins, 0.0075, 0.009, 0.024, mat("#ff7a2a", { roughness: 0.9 }), [0.26, y2 + 0.009, 2.15 + dz], 12, [0, 0, Math.PI / 2 - 0.2]);

  // ——— Deuxième niveau : encyclopédies, deux boîtes couchées, livres de poche, étui ———
  const encyclopedies = objet(scene, "encyclopedies");
  const yb2 = N.b2 + ep;
  rangee(encyclopedies, 2.345, 2.2, yb2, [
    { ep: 0.022, h: 0.255, fond: "#14151a", texte: "MON ENCYCLOPÉDIE DU CIEL ET DE L'ESPACE", encre: "#5fb4ff", prof: 0.25 },
    { ep: 0.026, h: 0.255, fond: "#1b1c22", texte: "ENCYCLOPÉDIE DE L'ESPACE", encre: "#ffffff", prof: 0.25 },
    { ep: 0.03, h: 0.25, fond: "#202128", texte: "ATLAS DU COSMOS", encre: "#e2e2e2", prof: 0.25 },
    { ep: 0.022, h: 0.25, fond: "#272832", texte: "LE SYSTÈME SOLAIRE", encre: "#e2e2e2", prof: 0.25, penche: -0.1 },
  ]);

  const petitesBoites = objet(scene, "petites-boites");
  const atlasBoites = new Atlas(1024, 512);
  const boiteMat = new THREE.MeshStandardMaterial({ map: atlasBoites.texture, roughness: 0.42, metalness: 0.12 });
  const noirR = atlasBoites.couleur("#141518");
  const dessins: [string, string, string][] = [
    ["#2b67c4", "#141c3c", "#e3c13a"],
    ["#3b5fbe", "#a8d4ec", "#ffffff"],
    ["#1f6d6b", "#123030", "#7fe0c4"],
    ["#1f2340", "#3a3f6a", "#e3d53a"],
    ["#e8f0ea", "#6fd08a", "#e06ac0"],
    ["#2f5a2f", "#7fd06a", "#0f1a0f"],
    ["#3a4fb8", "#a85fc9", "#e9e4ff"],
    ["#f4f2f8", "#c8d0ea", "#6a5aa8"],
    ["#7fc6ea", "#f2d86a", "#c9902a"],
    ["#f0eef5", "#b7c3e8", "#6f6aa8"],
    ["#4a4fb8", "#8b5fc9", "#e9e4ff"],
  ];
  const faces = dessins.map(([a, b, t], i) => atlasBoites.case(250, 165, dessinCouvercle(a, b, t, i)));
  const flancs = dessins.map(([a]) => atlasBoites.couleur(a));
  /** Boîte de cartes : couvercle illustré sur un fond noir. Face illustrée vers +x. */
  const boiteCartes = (parent: THREE.Object3D, i: number, x: Bornes, y: Bornes, z: Bornes, rotY = 0) => {
    const b = paveAtlas(parent, x, y, z, boiteMat, [faces[i], flancs[i], flancs[i], noirR, flancs[i], flancs[i]], noirR);
    if (rotY) b.rotation.y = rotY;
    // Liseré du couvercle
    const hauteur = y[1] - y[0];
    pave(parent, [x[1] - 0.001, x[1] + 0.0005], [y[0] + hauteur * 0.3, y[0] + hauteur * 0.31], [z[0], z[1]], noir, false).rotation.y = rotY;
    return b;
  };
  boiteCartes(petitesBoites, 9, [0.07, 0.24], [yb2, yb2 + 0.125], [1.97, 2.19]);
  boiteCartes(petitesBoites, 10, [0.07, 0.24], [yb2, yb2 + 0.125], [1.74, 1.965]);

  const poches = objet(scene, "poches");
  const titres = ["HERNANI", "CANDIDE", "LE CID", "BEL-AMI", "PHÈDRE", "ANTIGONE", "LES FAUX-MONNAYEURS", "L'ÉTRANGER", "MADAME BOVARY", "LE HORLA", "GERMINAL", "LA PESTE", "", "", "", ""];
  const fondsPoche = ["#f3f0ea", "#b3262e", "#f3f0ea", "#8a1f24", "#e9e2d4", "#f3f0ea", "#c2410c", "#f4d23a", "#f3f0ea", "#1f3e66", "#f3f0ea", "#e9e2d4"];
  rangee(
    poches,
    1.725,
    1.345,
    yb2,
    titres.map((t, i) => {
      const fond = fondsPoche[i % fondsPoche.length];
      const clair = fond === "#f3f0ea" || fond === "#e9e2d4" || fond === "#f4d23a";
      return {
        ep: 0.014 + (i % 3) * 0.005,
        h: 0.175 + (i % 4) * 0.006,
        fond,
        texte: t,
        encre: clair ? "#2a2a2d" : "#ffffff",
        bandeau: clair && i % 2 === 0 ? "#b3262e" : undefined,
        prof: 0.12,
        bas: clair ? "FOLIO" : "",
      };
    }),
  );

  const etui = objet(scene, "etui");
  arrondi(etui, [0.15, 0.27], [yb2 + 0.194, yb2 + 0.232], [1.42, 1.6], 0.017, mat("#141416", { roughness: 0.55 }), true, 3);
  cylindre(etui, 0.011, 0.011, 0.002, mat("#c9a64a", { metalness: 0.85, roughness: 0.3 }), [0.271, yb2 + 0.214, 1.51], 20, [0, 0, Math.PI / 2]);

  // ——— Niveau du bas : BD Résistance et serviette, série Cherub, boîte en plastique ———
  const yBas = N.bas + 0.02 + ep;
  const bd = objet(scene, "bd");
  const couvBd = texture(300, 380, (g, L, H) => {
    g.fillStyle = "#cdbb9c";
    g.fillRect(0, 0, L, H);
    g.fillStyle = "#8a7354";
    g.fillRect(24, 150, L - 48, H - 190);
    g.fillStyle = "#5a4a38";
    for (let k = 0; k < 5; k++) g.fillRect(40 + k * 48, 200 + (k % 2) * 30, 22, 120);
    ecrire(g, "Les enfants de la", 20, 50, L - 40, "italic %px Georgia, serif", 26, "#2a2a2d");
    ecrire(g, "RÉSISTANCE", 16, 105, L - 32, "bold %px Georgia, serif", 54, "#2a2a2d");
  });
  const bdMat = new THREE.MeshStandardMaterial({ map: couvBd, roughness: 0.6 });
  for (let k = 0; k < 4; k++) {
    const b = pave(bd, [-0.14, 0.14], [0, 0.011], [-0.105, 0.105], [mat("#bfae90"), mat("#bfae90"), bdMat, mat("#bfae90"), mat("#efe7d4"), mat("#bfae90")], false);
    b.position.set(0.15, yBas + k * 0.0112, 2.07);
    b.rotation.y = entre(-0.06, 0.06);
  }
  const serviette = tissu("#4fbcc4", { roughness: 0.95 });
  arrondi(bd, [0.06, 0.27], [yBas + 0.045, yBas + 0.08], [1.97, 2.17], 0.015, serviette, true, 3);
  const plis = maille(bd, new THREE.SphereGeometry(0.06, 20, 12), serviette, [0.24, yBas + 0.08, 2.06]);
  plis.scale.set(0.7, 0.6, 1.4);
  const lettres = texture(256, 64, (g, L, H) => {
    g.fillStyle = "#4fbcc4";
    g.fillRect(0, 0, L, H);
    ecrire(g, "ARTENGO", 10, H / 2, L - 20, "bold %px Arial", 40, "#ffffff");
  });
  maille(bd, new THREE.PlaneGeometry(0.15, 0.035), new THREE.MeshStandardMaterial({ map: lettres, roughness: 0.95 }), [0.271, yBas + 0.062, 2.07], [0, Math.PI / 2, 0], false);

  const cherub = objet(scene, "cherub");
  const titresCherub = ["#f2c230", "#5fbf6a", "#e05a9a", "#5fc9c4", "#f28a3a", "#9a7fe0", "#e05a5a", "#7fd06a", "#5fa8e0", "#f2c230", "#e05a9a"];
  rangee(cherub, 1.94, 1.57, yBas, [
    ...titresCherub.map((c, i) => ({ ep: 0.026, h: 0.195, fond: "#121214", texte: "CHERUB", encre: c, bas: String(i + 1) })),
    { ep: 0.032, h: 0.21, fond: "#1b1c22", texte: "LA VOIE LACTÉE", encre: "#f2f2f2" },
    { ep: 0.024, h: 0.2, fond: "#3a2b22", texte: "", encre: "#f2f2f2" },
    { ep: 0.02, h: 0.19, fond: "#2c3a52", texte: "", encre: "#f2f2f2" },
  ]);

  const boitePlastique = objet(scene, "boite-plastique");
  const plastiqueTransp = new THREE.MeshStandardMaterial({ color: "#dfe5ea", roughness: 0.15, transparent: true, opacity: 0.55, depthWrite: false });
  pave(boitePlastique, [0.05, 0.27], [yBas, yBas + 0.14], [1.445, 1.565], plastiqueTransp, false);
  pave(boitePlastique, [0.045, 0.275], [yBas + 0.14, yBas + 0.155], [1.44, 1.57], mat("#cfd5db", { roughness: 0.3 }));
  for (let k = 0; k < 5; k++) pave(boitePlastique, [0.07, 0.25], [yBas + 0.004 + k * 0.012, yBas + 0.014 + k * 0.012], [1.46, 1.55], mat(choix(["#e9e4da", "#3b5a8a", "#c9c4ba", "#7a2c2c"]), { roughness: 0.9 }), false);

  // ——— Dessus : neuf boîtes de cartes, pièce, dés, boîte ronde, support, Zweig, plante ———
  const boites = objet(scene, "boites");
  const yh = N.haut + ep;
  const W = 0.25;
  const Hb = 0.158;
  const placement = [
    [2.47, 0.0, -0.01],
    [2.22, 0.01, 0.015],
    [1.97, 0.005, -0.01],
    [2.46, 0.0, 0.012],
    [2.21, 0.0, -0.008],
    [1.96, 0.0, 0.01],
    [2.5, 0.0, 0.02],
    [2.25, 0.0, -0.012],
    [1.98, 0.0, 0.008],
  ];
  placement.forEach(([zHaut, dx, rot], i) => {
    const rang = Math.floor(i / 3);
    const y0 = yh + rang * (Hb + 0.001);
    boiteCartes(boites, [6, 7, 8, 3, 4, 5, 0, 1, 2][i], [0.035 + dx, 0.175 + dx], [y0, y0 + Hb], [zHaut - W, zHaut - 0.004], rot);
  });

  const piece = objet(scene, "piece");
  cylindre(piece, 0.031, 0.031, 0.005, mat("#2a2b30", { metalness: 0.75, roughness: 0.35 }), [0.235, yh + 0.0025, 2.3], 32);
  anneau(piece, 0.026, 0.0012, mat("#55575d", { metalness: 0.8, roughness: 0.3 }), [0.235, yh + 0.005, 2.3]);
  const sachet = maille(piece, new THREE.IcosahedronGeometry(0.04, 1), new THREE.MeshStandardMaterial({ color: "#f4f4f4", transparent: true, opacity: 0.45, roughness: 0.15, depthWrite: false }), [0.24, yh + 0.012, 2.17]);
  sachet.scale.set(1.3, 0.32, 0.9);
  for (let k = 0; k < 6; k++) {
    const de = maille(piece, new THREE.IcosahedronGeometry(0.0085, 0), mat(k % 2 ? "#4fc9c4" : "#2f8fa0", { roughness: 0.25, metalness: 0.15 }), [0.225 + (k % 3) * 0.013, yh + 0.012, 2.15 + Math.floor(k / 3) * 0.018]);
    de.rotation.set(alea() * 3, alea() * 3, alea() * 3);
  }
  boule(piece, 0.005, mat("#f4f4f4"), [0.24, yh + 0.004, 2.05]);

  const boiteRonde = objet(scene, "boite-ronde");
  const alu = mat("#c1c4c9", { metalness: 0.92, roughness: 0.22 });
  cylindre(boiteRonde, 0.037, 0.037, 0.024, alu, [0.2, yh + 0.012, 1.665], 32);
  cylindre(boiteRonde, 0.038, 0.038, 0.008, alu, [0.2, yh + 0.026, 1.665], 32);
  maille(boiteRonde, new THREE.CircleGeometry(0.03, 24), mat("#3a3a3e", { metalness: 0.6, roughness: 0.4 }), [0.2, yh + 0.0305, 1.665], [-Math.PI / 2, 0, 0], false);
  // Support noir en L
  pave(boiteRonde, [0.03, 0.09], [yh, yh + 0.008], [1.61, 1.64], noir);
  const dos = pave(boiteRonde, [-0.004, 0.004], [0, 0.05], [-0.015, 0.015], noir);
  dos.position.set(0.04, yh + 0.025, 1.625);
  dos.rotation.z = 0.35;

  const zweig = objet(scene, "zweig");
  const couvZweig = texture(260, 380, (g, L, H) => {
    g.fillStyle = "#b8463f";
    g.fillRect(0, 0, L, H);
    ecrire(g, "Zweig", 26, 52, L - 52, "bold %px Georgia, serif", 56, "#f3ead8");
    ecrire(g, "Le Joueur d'échecs", 26, 98, L - 52, "italic %px Georgia, serif", 22, "#f3ead8");
    g.fillStyle = "#6f8a6a";
    g.fillRect(26, 140, L - 52, 200);
    g.fillStyle = "#3e4a3a";
    for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) if ((k + j) % 2) g.fillRect(40 + k * 45, 160 + j * 42, 45, 42);
  });
  const zm = new THREE.MeshStandardMaterial({ map: couvZweig, roughness: 0.6 });
  const pages = mat("#efe7d4", { roughness: 0.85 });
  const livreZ = pave(zweig, [-0.088, 0.088], [0, 0.02], [-0.054, 0.054], [pages, pages, zm, pages, pages, pages], false);
  livreZ.position.set(0.17, yh + 0.017, 1.55);
  livreZ.rotation.y = 0.12;
  const livreB = pave(zweig, [-0.1, 0.1], [0, 0.017], [-0.06, 0.06], [pages, pages, mat("#ece8de"), pages, pages, pages], false);
  livreB.position.set(0.165, yh, 1.548);
  livreB.rotation.y = 0.05;

  const plante = objet(scene, "plante");
  const terre = mat("#b6653d", { roughness: 0.92 });
  const px = 0.17;
  const pz = 1.4;
  cylindre(plante, 0.1, 0.09, 0.022, terre, [px, yh + 0.011, pz], 32);
  maille(plante, new THREE.CylinderGeometry(0.088, 0.066, 0.175, 32, 1, true), new THREE.MeshStandardMaterial({ color: "#b6653d", roughness: 0.92, side: THREE.DoubleSide }), [px, yh + 0.11, pz]);
  anneau(plante, 0.09, 0.008, terre, [px, yh + 0.197, pz]);
  cylindre(plante, 0.082, 0.082, 0.005, mat("#3a2a1a", { roughness: 1 }), [px, yh + 0.18, pz], 24);
  // Étiquette du pot
  const etiquette = maille(plante, new THREE.PlaneGeometry(0.05, 0.02), mat("#f4f4f2"), [px + 0.081, yh + 0.13, pz], [0, Math.PI / 2, 0], false);
  etiquette.rotation.z = -0.1;
  // Tiges et feuilles rondes (pilea), quelques feuilles abîmées
  const feuilleVerte = mat("#557f3a", { roughness: 0.6, side: THREE.DoubleSide });
  const feuilleClaire = mat("#78a04a", { roughness: 0.6, side: THREE.DoubleSide });
  const feuilleSeche = mat("#4a3b22", { roughness: 0.85, side: THREE.DoubleSide });
  const tige = mat("#5b6b2e", { roughness: 0.7 });
  const formeFeuille = new THREE.CircleGeometry(1, 16);
  // Tige principale tordue
  tube(plante, [[px, yh + 0.18, pz], [px + 0.01, yh + 0.26, pz - 0.01], [px - 0.02, yh + 0.33, pz + 0.01], [px + 0.01, yh + 0.4, pz]], 0.008, mat("#3d3524", { roughness: 0.9 }));
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4;
    const hauteur = 0.06 + (i % 5) * 0.07;
    const base: [number, number, number] = [px + Math.sin(a) * 0.01, yh + 0.2 + hauteur * 0.6, pz + Math.cos(a) * 0.01];
    const bout: [number, number, number] = [px + Math.sin(a) * (0.05 + (i % 3) * 0.03), yh + 0.2 + hauteur, pz + Math.cos(a) * (0.05 + (i % 3) * 0.03)];
    tube(plante, [base, [(base[0] + bout[0]) / 2, bout[1] + 0.01, (base[2] + bout[2]) / 2], bout], 0.0025, tige, 10);
    const r = 0.028 + (i % 4) * 0.008;
    const f = maille(plante, formeFeuille, i % 6 === 5 ? feuilleSeche : i % 3 ? feuilleVerte : feuilleClaire, bout);
    f.scale.setScalar(r);
    f.rotation.set(-Math.PI / 2 + 0.6 * Math.cos(a), a, 0.4 * Math.sin(a));
  }
  // Feuilles tombées sur la soucoupe et une pièce
  maille(plante, formeFeuille, feuilleClaire, [px + 0.08, yh + 0.024, pz - 0.04], [-Math.PI / 2, 0, 0.4], false).scale.setScalar(0.02);
  cylindre(plante, 0.012, 0.012, 0.002, mat("#c9a64a", { metalness: 0.9, roughness: 0.3 }), [px + 0.09, yh + 0.001, pz + 0.07], 16);

  // ——— Caisse de cahiers (coin de la fenêtre), carton appuyé derrière ———
  const caisse = objet(scene, "caisse");
  const sapin = new THREE.MeshStandardMaterial({ color: "#d9ad74", roughness: 0.85, map: carton() });
  const cz: Bornes = [0.82, 1.24];
  const cx: Bornes = [0.03, 0.43];
  pave(caisse, cx, [0, 0.015], cz, sapin);
  for (const [y0, y1] of [
    [0.015, 0.12],
    [0.15, 0.28],
  ]) {
    pave(caisse, cx, [y0, y1], [cz[0], cz[0] + 0.016], sapin);
    pave(caisse, cx, [y0, y1], [cz[1] - 0.016, cz[1]], sapin);
    pave(caisse, [cx[0], cx[0] + 0.016], [y0, y1], cz, sapin);
    pave(caisse, [cx[1] - 0.016, cx[1]], [y0, y1], cz, sapin);
  }
  for (const x of [cx[0] + 0.02, cx[1] - 0.04])
    for (const z of [cz[0] + 0.02, cz[1] - 0.04]) pave(caisse, [x, x + 0.02], [0.015, 0.28], [z, z + 0.02], sapin, false);
  // Poignées découpées (sombres)
  for (const x of [cx[0] - 0.0005, cx[1] - 0.0005]) pave(caisse, [x, x + 0.001], [0.2, 0.23], [0.98, 1.08], mat("#3a2a1a"), false);
  const couleurs = ["#e9e4da", "#5a7fae", "#3d6b4f", "#d7d2c7", "#b5c6d6", "#f0ede6", "#7b5d8a", "#9ec7e0", "#2f4f7a", "#c94a3a", "#f2c230", "#e9e4da", "#6aa6e0", "#f4f1ea"];
  for (let i = 0; i < 17; i++) {
    const haut = 0.3 + (i % 4) * 0.015;
    const cah = pave(caisse, [0.06, 0.4], [0.015, haut], [-0.0075, 0.0075], mat(couleurs[i % couleurs.length], { roughness: 0.85 }), false);
    cah.position.z = cz[0] + 0.03 + i * 0.021;
    cah.rotation.x = (i % 2 ? 1 : -1) * entre(0.04, 0.12);
    // Spirale de cahier
    if (i % 3 === 0) pave(caisse, [0.058, 0.4], [haut - 0.004, haut], [cah.position.z - 0.006, cah.position.z + 0.006], mat("#9a9da2", { metalness: 0.7, roughness: 0.4 }), false);
  }
  const plaque = pave(caisse, [-0.004, 0.004], [0, 0.42], [-0.17, 0.17], new THREE.MeshStandardMaterial({ map: carton(), roughness: 0.9, color: "#d8b88a" }));
  plaque.position.set(0.012, 0.21, 1.02);
  plaque.rotation.z = -0.06;

  const sacCourses = objet(scene, "sac-courses");
  const sacTex = texture(512, 256, (g, L, H) => {
    g.fillStyle = "#f1f1ee";
    g.fillRect(0, 0, L, H);
    // Le sac est couché : on voit le logo sur une face et l'adresse sur l'autre.
    for (const cx of [0.27, 0.77]) {
      g.fillStyle = "#e0c43a";
      g.beginPath();
      g.arc(L * cx, H * 0.5, 30, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#2f5aa8";
      g.beginPath();
      g.moveTo(L * cx - 14, H * 0.5);
      g.lineTo(L * cx + 2, H * 0.5 - 16);
      g.lineTo(L * cx + 2, H * 0.5 + 16);
      g.closePath();
      g.fill();
    }
    g.save();
    g.translate(L * 0.52, H * 0.5);
    ecrire(g, "carrefour.fr", -50, 0, 100, "bold %px Arial", 16, "#33445e");
    g.restore();
  });
  const sacMesh = maille(sacCourses, new THREE.SphereGeometry(0.2, 48, 32), new THREE.MeshStandardMaterial({ map: sacTex, roughness: 0.45 }), [0.5, 0.075, 1.42]);
  {
    const pos = sacMesh.geometry.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      // Plis du plastique : bosses fines et grandes ondulations
      const n = Math.sin(v.x * 47 + v.z * 23) * Math.cos(v.y * 39 + v.x * 11) * 0.07 + Math.sin(v.y * 90 + v.z * 60) * 0.025 + Math.sin(v.z * 15) * 0.05;
      v.multiplyScalar(1 + n);
      if (v.y < -0.15) v.y = -0.15 - (v.y + 0.15) * 0.1;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    sacMesh.geometry.computeVertexNormals();
  }
  sacMesh.scale.set(1.1, 0.42, 0.8);
  sacMesh.rotation.y = 0.6;
  // Anses
  tube(sacCourses, [[0.38, 0.1, 1.33], [0.3, 0.13, 1.3], [0.27, 0.06, 1.42], [0.33, 0.1, 1.46]], 0.011, mat("#ecebe7", { roughness: 0.5 }));

  const classeur = objet(scene, "classeur");
  const pochette = pave(classeur, [-0.14, 0.14], [0, 0.29], [-0.016, 0.016], mat("#252b3d", { roughness: 0.75 }));
  pochette.position.set(0.2, 0.0, 1.27);
  pochette.rotation.x = 0.16;
  const rabat = pave(classeur, [-0.13, 0.13], [0.2, 0.26], [0.016, 0.019], mat("#3a4258", { roughness: 0.7 }), false);
  rabat.position.set(0.2, 0, 1.27);
  rabat.rotation.x = 0.16;
  const elastique = pave(classeur, [0.1, 0.106], [0, 0.29], [-0.0175, 0.0175], mat("#101114"), false);
  elastique.position.set(0.2, 0, 1.27);
  elastique.rotation.x = 0.16;

  // ——— Poster de Porquerolles ———
  const poster = objet(scene, "poster");
  pave(poster, [0.0, 0.028], [1.24, 1.98], [2.6, 3.13], mat("#fbfbf9", { roughness: 0.3 }));
  pave(poster, [0.028, 0.03], [1.27, 1.95], [2.63, 3.1], mat("#f6f6f3"), false);
  maille(poster, new THREE.PlaneGeometry(0.44, 0.64), new THREE.MeshStandardMaterial({ map: affichePorquerolles(), roughness: 0.35 }), [0.031, 1.61, 2.865], [0, Math.PI / 2, 0], false);
  maille(poster, new THREE.PlaneGeometry(0.47, 0.68), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.08, depthWrite: false }), [0.033, 1.61, 2.865], [0, Math.PI / 2, 0], false).userData.garder = true;

  // ——— Haltère (barre et disques en fonte, écrous à ressort) ———
  const halteres = objet(scene, "halteres");
  const chrome = mat("#cfd2d6", { metalness: 0.95, roughness: 0.18 });
  const fonte = mat("#1e1f22", { roughness: 0.55, metalness: 0.35 });
  const hz = 3.06;
  const hx = 0.13;
  const halt = new THREE.Group();
  halt.position.set(hx, 0.088, hz);
  halt.rotation.y = 0.12;
  cylindre(halt, 0.0125, 0.0125, 0.44, chrome, [0, 0, 0], 16, [Math.PI / 2, 0, 0]);
  // Moletage de la poignée
  for (let k = -4; k <= 4; k++) anneau(halt, 0.0128, 0.0012, mat("#9a9da2", { metalness: 0.9, roughness: 0.4 }), [0, 0, k * 0.008], [0, 0, 0]);
  for (const s of [-1, 1]) {
    cylindre(halt, 0.087, 0.087, 0.032, fonte, [0, 0, s * 0.105], 40, [Math.PI / 2, 0, 0]);
    anneau(halt, 0.075, 0.004, fonte, [0, 0, s * 0.123], [0, 0, 0]);
    cylindre(halt, 0.06, 0.06, 0.022, fonte, [0, 0, s * 0.133], 32, [Math.PI / 2, 0, 0]);
    cylindre(halt, 0.024, 0.024, 0.05, chrome, [0, 0, s * 0.165], 16, [Math.PI / 2, 0, 0]);
    // Filetage
    for (let k = 0; k < 6; k++) anneau(halt, 0.0145, 0.002, chrome, [0, 0, s * (0.195 + k * 0.006)], [0, 0, 0]);
  }
  halteres.add(halt);

  // ——— Élastiques sur le sac noir et le tapis ———
  const elastiques = objet(scene, "elastiques");
  const tapis = tissu("#141518", { roughness: 0.9 });
  arrondi(elastiques, [0.02, 0.55], [0, 0.018], [2.4, 2.9], 0.008, tapis);
  arrondi(elastiques, [0.04, 0.33], [0.018, 0.17], [2.47, 2.82], 0.05, tissu("#18191d", { roughness: 0.85 }), true, 3);
  pave(elastiques, [0.33, 0.335], [0.06, 0.15], [2.55, 2.75], mat("#5a5c60", { metalness: 0.5 }), false);
  const couleursEl = ["#e2807e", "#86d8ae", "#8b72cc", "#d9686a", "#86d8ae", "#c9707a"];
  couleursEl.forEach((c, i) => {
    const pts: THREE.Vector3[] = [];
    const cxE = 0.4 + (i % 3) * 0.035;
    const czE = 2.56 + i * 0.045;
    const rx = 0.1 + (i % 2) * 0.04;
    const rz = 0.06 + (i % 3) * 0.02;
    const tourne = i * 0.7;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const lx = Math.cos(a) * rx;
      const lz = Math.sin(a) * rz;
      const x = cxE + lx * Math.cos(tourne) - lz * Math.sin(tourne);
      const z = czE + lx * Math.sin(tourne) + lz * Math.cos(tourne);
      // Les élastiques qui passent sur le sac s'y posent, les autres restent sur le tapis.
      const surSac = x < 0.33 && z > 2.47 && z < 2.82;
      const y = surSac ? 0.174 + i * 0.003 : 0.022 + i * 0.004 + Math.sin(a * 3 + i) * 0.004;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const courbe = new THREE.CatmullRomCurve3(pts, true, "centripetal");
    const geo = new THREE.TubeGeometry(courbe, 120, 0.006, 5, true);
    maille(elastiques, geo, mat(c, { roughness: 0.7 }), [0, 0, 0]).scale.set(1, 1, 1);
  });
}
