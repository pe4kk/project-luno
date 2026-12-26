// Chambre de l'élève reconstruite à partir de sa vidéo et de ses photos (2026-12-26).
// Aucune photo n'est utilisée : le dépôt est public, tout est dessiné par le code.
// Repère : x le long du mur de la fenêtre (0 = mur de la bibliothèque), z vers la porte
// (0 = mur de la fenêtre), y vers le haut. Mesures en mètres, estimées d'après les meubles
// standard (lit 90 × 200, armoire de 150 cm, bureau sur tréteaux de 180 cm).
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const PIECE = { l: 3.0, p: 3.6, h: 2.6 };

export type ObjetPalais = { id: string; nom: string; detail: string };

/** Les lieux du parcours, dans l'ordre : on part de la porte et on fait le tour de la chambre. */
export const OBJETS: ObjetPalais[] = [
  { id: "porte", nom: "La porte", detail: "Blanche, charnières côté bibliothèque, butée ronde au sol." },
  { id: "feuille", nom: "La feuille quadrillée", detail: "Par terre, au pied du meuble en osier." },
  { id: "halteres", nom: "L'haltère", detail: "Couché le long du mur, deux disques noirs." },
  { id: "elastiques", nom: "Les élastiques", detail: "Vert, rose, violet, emmêlés sur le tapis noir." },
  { id: "poster", nom: "Le poster de Porquerolles", detail: "Une affiche de voyage bleue, cadre blanc." },
  { id: "bibliotheque", nom: "La bibliothèque en escalier", detail: "Blanche, trois rangées en décalé, plus large en haut." },
  { id: "boites", nom: "Les neuf boîtes", detail: "Empilées trois par trois sur la bibliothèque." },
  { id: "piece", nom: "La pièce et les dés", detail: "Devant les boîtes : une grosse pièce noire, des dés dans un sachet." },
  { id: "boite-ronde", nom: "La boîte ronde en métal", detail: "À droite des boîtes, à côté du support noir." },
  { id: "zweig", nom: "Le livre de Zweig", detail: "Posé à plat sur la bibliothèque, couverture rouge." },
  { id: "plante", nom: "La plante en pot", detail: "Un pot de terre cuite et sa soucoupe, au bout du meuble." },
  { id: "tins", nom: "Les boîtes en métal", detail: "Deux boîtes à huit côtés, les bouchons d'oreille orange devant." },
  { id: "romans", nom: "Les romans", detail: "Gone, John Grisham, Wings of Fire ; The Hawthorne Legacy couché dessus." },
  { id: "carte-postale", nom: "La carte postale", detail: "En noir et blanc, appuyée contre les romans." },
  { id: "eventail", nom: "L'éventail", detail: "Blanc, écrit en noir, avec un pompon rouge." },
  { id: "encyclopedies", nom: "Les encyclopédies de l'espace", detail: "Le ciel et l'espace, l'atlas du cosmos." },
  { id: "petites-boites", nom: "Les deux boîtes couchées", detail: "Sur l'étagère du milieu, à côté des encyclopédies." },
  { id: "poches", nom: "Les livres de poche", detail: "Les classiques du lycée, Hernani…" },
  { id: "etui", nom: "L'étui à lunettes", detail: "Noir, posé devant les livres de poche." },
  { id: "bd", nom: "La BD Résistance", detail: "En bas, avec un tissu turquoise." },
  { id: "cherub", nom: "La série Cherub", detail: "En bas à droite, avec La Voie lactée." },
  { id: "boite-plastique", nom: "La boîte en plastique", detail: "Tout en bas, au bout de la bibliothèque." },
  { id: "classeur", nom: "La pochette bleu marine", detail: "Appuyée contre la bibliothèque, au-dessus du sac Carrefour." },
  { id: "sac-courses", nom: "Le sac Carrefour", detail: "Par terre, entre la bibliothèque et la caisse." },
  { id: "caisse", nom: "La caisse de cahiers", detail: "Une caisse en bois dans le coin, pleine de cahiers." },
  { id: "pc", nom: "L'ordinateur", detail: "La tour aux trois ventilateurs violets." },
  { id: "fenetre", nom: "La fenêtre", detail: "Vue sur l'immeuble d'en face, ses balcons et ses cheminées." },
  { id: "rideaux", nom: "Les rideaux bleu nuit", detail: "Ils couvrent tout le mur, du plafond au sol." },
  { id: "radiateur", nom: "Le radiateur", detail: "Sous la fenêtre, derrière le bureau." },
  { id: "bureau", nom: "Le bureau", detail: "Un plateau en bois sur deux tréteaux blancs." },
  { id: "classeurs", nom: "Les classeurs jaune et bleus", detail: "Empilés au bout gauche du bureau." },
  { id: "trousse", nom: "La trousse rouge", detail: "À côté des classeurs." },
  { id: "manette", nom: "La manette", detail: "Grise, au bord du bureau." },
  { id: "ecran", nom: "L'écran", detail: "Avec sa barre lumineuse, devant la fenêtre." },
  { id: "clavier", nom: "Le clavier", detail: "Touches claires, rétroéclairé." },
  { id: "souris", nom: "Le tapis et la souris", detail: "Un grand tapis noir à droite du clavier." },
  { id: "papiers", nom: "Les papiers et les clés", detail: "Un carnet blanc et un trousseau de clés." },
  { id: "lampe", nom: "La lampe boule", detail: "Une boule en papier, au bout droit du bureau." },
  { id: "chaise", nom: "La chaise blanche", detail: "Coque blanche, pieds en bois." },
  { id: "multiprise", nom: "La multiprise", detail: "Par terre sous le bureau, interrupteur rouge." },
  { id: "sac", nom: "Le sac à dos", detail: "Noir, posé par terre à côté de la chaise." },
  { id: "poubelle", nom: "La poubelle", detail: "Un seau blanc sous le bout du bureau." },
  { id: "armoire", nom: "L'armoire à miroir", detail: "La porte coulissante reflète toute la chambre." },
  { id: "tiroirs", nom: "Les tiroirs", detail: "Quatre tiroirs à façade vitrée, dans l'armoire." },
  { id: "penderie", nom: "La penderie", detail: "Les vêtements noirs sur la tringle, la boîte jaune et rose." },
  { id: "lit", nom: "Le lit", detail: "Couette bleu nuit, tête de lit blanche arrondie." },
  { id: "oreiller", nom: "L'oreiller", detail: "Taie bleu nuit sur un oreiller blanc." },
  { id: "prises", nom: "Les prises", detail: "Deux prises au mur, à côté de la tête de lit." },
  { id: "gourde", nom: "La gourde rouge", detail: "Par terre, au pied de la tête de lit." },
  { id: "vetements", nom: "Les vêtements par terre", detail: "Un tas noir près du lit." },
  { id: "tote-bag", nom: "Le tote bag", detail: "Blanc, imprimé rouge, au pied du lit." },
  { id: "panier", nom: "Le meuble en osier", detail: "Entre le lit et la porte, deux tiroirs tressés." },
];

// ——— Outils ———
const mat = (couleur: string | number, options: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.75, ...options });

function texture(l: number, h: number, dessin: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = l;
  c.height = h;
  dessin(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

let graine = 11;
const alea = () => ((graine = (graine * 9301 + 49297) % 233280) / 233280);

type Bornes = [number, number];

/** Pavé donné par ses bornes en x, y et z. */
function pave(parent: THREE.Object3D, x: Bornes, y: Bornes, z: Bornes, m: THREE.Material | THREE.Material[], ombre = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]), m);
  mesh.position.set((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  mesh.castShadow = ombre;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function arrondi(parent: THREE.Object3D, x: Bornes, y: Bornes, z: Bornes, rayon: number, m: THREE.Material) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0], 3, rayon), m);
  mesh.position.set((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylindre(parent: THREE.Object3D, r1: number, r2: number, h: number, m: THREE.Material, pos: [number, number, number], segments = 24) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, segments), m);
  mesh.position.set(...pos);
  mesh.castShadow = true;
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

/** Face avant d'un pavé (vers +x, vers la pièce pour ce qui est contre la bibliothèque). */
function faceX(m: THREE.Material, reste: THREE.Material): THREE.Material[] {
  return [m, reste, reste, reste, reste, reste];
}

// Tranches de livres, mises en cache.
const tranches = new Map<string, THREE.Material>();
function tranche(fond: string, texte = "", encre = "#ffffff", bandeau?: string) {
  const cle = `${fond}|${texte}|${encre}|${bandeau}`;
  const deja = tranches.get(cle);
  if (deja) return deja;
  const t = texture(64, 512, (g) => {
    g.fillStyle = fond;
    g.fillRect(0, 0, 64, 512);
    if (bandeau) {
      g.fillStyle = bandeau;
      g.fillRect(0, 300, 64, 70);
    }
    g.fillStyle = "rgba(255,255,255,0.08)";
    g.fillRect(0, 0, 6, 512);
    if (texte) {
      g.save();
      g.translate(40, 470);
      g.rotate(-Math.PI / 2);
      g.fillStyle = encre;
      g.font = `bold ${texte.length > 10 ? 26 : 38}px Arial, sans-serif`;
      g.fillText(texte, 0, 0, 440);
      g.restore();
    }
  });
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
  tranches.set(cle, m);
  return m;
}
const pages = mat("#f1ebdc", { roughness: 0.9 });

/** Une rangée de livres debout contre le mur de gauche (tranches vers +x). */
function rangee(
  parent: THREE.Object3D,
  zDebut: number,
  zFin: number,
  y0: number,
  livres: { ep: number; h: number; fond: string; texte?: string; encre?: string; bandeau?: string; prof?: number }[],
) {
  let z = zDebut;
  const sens = zFin > zDebut ? 1 : -1;
  for (const l of livres) {
    if ((zFin - z) * sens < l.ep) break;
    const za = sens > 0 ? z : z - l.ep;
    const prof = l.prof ?? 0.18;
    pave(parent, [0.28 - prof, 0.28], [y0, y0 + l.h], [za, za + l.ep], faceX(tranche(l.fond, l.texte, l.encre, l.bandeau), pages), false);
    z += (l.ep + 0.001) * sens;
  }
}

function bois(clair: string, fonce: string, lames: number, taille = 1024) {
  const t = texture(taille, taille, (g) => {
    g.fillStyle = clair;
    g.fillRect(0, 0, taille, taille);
    const h = taille / lames;
    for (let i = 0; i < lames; i++) {
      g.globalAlpha = 0.1 + alea() * 0.15;
      g.fillStyle = alea() > 0.5 ? fonce : "#d9a36e";
      g.fillRect(i * h, 0, h, taille);
      g.globalAlpha = 0.16;
      g.strokeStyle = fonce;
      for (let k = 0; k < 10; k++) {
        g.beginPath();
        const x = i * h + alea() * h;
        g.moveTo(x, 0);
        for (let y = 0; y <= taille; y += 48) g.lineTo(x + Math.sin(y / 120 + k) * 4, y);
        g.stroke();
      }
      // Nœuds du bois
      g.globalAlpha = 0.35;
      for (let k = 0; k < 2; k++) {
        const cx = i * h + h * (0.25 + alea() * 0.5);
        const cy = alea() * taille;
        g.fillStyle = fonce;
        g.beginPath();
        g.ellipse(cx, cy, 5 + alea() * 6, 10 + alea() * 12, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 0.55;
      g.fillStyle = "#3e2614";
      g.fillRect(i * h, 0, 2, taille);
      const joint = alea() * taille;
      g.fillRect(i * h, joint, h, 2);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Rideau plissé : plan déformé en vagues. */
function rideau(parent: THREE.Object3D, x0: number, x1: number, plis: number, m: THREE.Material) {
  const largeur = x1 - x0;
  const geo = new THREE.PlaneGeometry(largeur, PIECE.h - 0.12, Math.max(8, plis * 10), 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const bas = (PIECE.h / 2 - y) / PIECE.h;
    pos.setZ(i, Math.sin(((x + largeur / 2) / largeur) * plis * Math.PI * 2) * (0.03 + bas * 0.015));
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set((x0 + x1) / 2, (PIECE.h - 0.12) / 2, 0.11);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

/** Façade haussmannienne d'en face, vue par la fenêtre. */
function facadeEnFace() {
  return texture(1024, 1024, (g) => {
    const ciel = g.createLinearGradient(0, 0, 0, 300);
    ciel.addColorStop(0, "#c9d6e2");
    ciel.addColorStop(1, "#eef1f3");
    g.fillStyle = ciel;
    g.fillRect(0, 0, 1024, 1024);
    // Toit en zinc et cheminées
    g.fillStyle = "#8b96a0";
    g.beginPath();
    g.moveTo(0, 330);
    g.lineTo(80, 210);
    g.lineTo(944, 210);
    g.lineTo(1024, 330);
    g.closePath();
    g.fill();
    for (const x of [180, 230, 620, 660, 700]) {
      g.fillStyle = "#b87a5b";
      g.fillRect(x, 150, 30, 62);
      g.fillStyle = "#9a5f44";
      g.fillRect(x + 4, 138, 22, 14);
    }
    // Lucarnes
    for (const x of [300, 520, 760]) {
      g.fillStyle = "#e9e1d2";
      g.fillRect(x, 235, 70, 90);
      g.fillStyle = "#4a535c";
      g.fillRect(x + 12, 250, 46, 70);
    }
    // Façade en pierre de taille
    g.fillStyle = "#e7dcc8";
    g.fillRect(0, 330, 1024, 694);
    g.strokeStyle = "rgba(150,130,100,0.18)";
    for (let y = 340; y < 1024; y += 26) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(1024, y);
      g.stroke();
    }
    // Corniche et balcon filant
    g.fillStyle = "#d8ccb6";
    g.fillRect(0, 330, 1024, 18);
    for (const [y, filant] of [[380, true], [640, false]] as const) {
      for (const x of [110, 330, 550, 770]) {
        g.fillStyle = "#f2ece1";
        g.fillRect(x - 14, y - 14, 128, 210);
        g.fillStyle = "#58616a";
        g.fillRect(x, y, 100, 190);
        g.fillStyle = "#eef0f2";
        g.fillRect(x + 47, y, 6, 190);
        g.fillRect(x, y + 70, 100, 5);
        if (!filant) {
          g.strokeStyle = "#1f2226";
          g.lineWidth = 3;
          g.strokeRect(x - 6, y + 128, 112, 58);
          for (let k = 0; k < 9; k++) {
            g.beginPath();
            g.moveTo(x - 6 + k * 14, y + 128);
            g.lineTo(x - 6 + k * 14, y + 186);
            g.stroke();
          }
        }
      }
      if (filant) {
        g.fillStyle = "#cbbfa8";
        g.fillRect(0, y + 186, 1024, 14);
        g.strokeStyle = "#1f2226";
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0, y + 130);
        g.lineTo(1024, y + 130);
        g.stroke();
        for (let k = 0; k < 74; k++) {
          g.beginPath();
          g.moveTo(k * 14, y + 130);
          g.lineTo(k * 14, y + 186);
          g.stroke();
        }
      }
    }
  });
}

/** Couvercle d'une boîte de cartes : deux couleurs, un dessin au trait stylisé, le bas noir en pointe. */
function couvercle(a: string, b: string, trait: string, motif: number) {
  return texture(256, 160, (g) => {
    const d = g.createLinearGradient(0, 0, 256, 160);
    d.addColorStop(0, a);
    d.addColorStop(1, b);
    g.fillStyle = d;
    g.fillRect(0, 0, 256, 160);
    g.strokeStyle = trait;
    g.lineWidth = 3;
    g.globalAlpha = 0.85;
    if (motif % 3 === 0) {
      for (let k = 0; k < 7; k++) {
        g.beginPath();
        g.arc(128, 70, 12 + k * 9, Math.PI * 0.9, Math.PI * 2.1);
        g.stroke();
      }
    } else if (motif % 3 === 1) {
      for (let k = 0; k < 9; k++) {
        g.beginPath();
        g.moveTo(-20 + k * 36, 0);
        g.lineTo(40 + k * 36, 160);
        g.stroke();
      }
      g.beginPath();
      g.arc(128, 66, 30, 0, Math.PI * 2);
      g.stroke();
    } else {
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        g.beginPath();
        g.ellipse(128 + Math.cos(ang) * 26, 70 + Math.sin(ang) * 20, 26, 12, ang, 0, Math.PI * 2);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
    g.fillStyle = "#16171a";
    g.beginPath();
    g.moveTo(0, 160);
    g.lineTo(0, 118);
    g.lineTo(128, 140);
    g.lineTo(256, 118);
    g.lineTo(256, 160);
    g.closePath();
    g.fill();
  });
}

export type Murs = { mesh: THREE.Object3D; normale: THREE.Vector3; point: THREE.Vector3 }[];

export function construireChambre(scene: THREE.Scene): Murs {
  const { l, p, h } = PIECE;
  graine = 11;
  const blanc = mat("#f3f0eb", { roughness: 0.92 });
  const blancMeuble = mat("#f7f6f3", { roughness: 0.4 });
  const metal = mat("#9a9ca1", { metalness: 0.85, roughness: 0.3 });
  const noir = mat("#1c1d21", { roughness: 0.5 });
  const noirMat = mat("#17181b", { roughness: 0.92 });

  // ——— Sol, plafond, murs ———
  const parquet = bois("#9a6236", "#4f2f17", 5);
  parquet.repeat.set(1.6, 2);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(l, p), mat("#ffffff", { map: parquet, roughness: 0.5 }));
  sol.rotation.x = -Math.PI / 2;
  sol.position.set(l / 2, 0, p / 2);
  sol.receiveShadow = true;
  scene.add(sol);

  const plafond = new THREE.Mesh(new THREE.PlaneGeometry(l, p), blanc);
  plafond.rotation.x = Math.PI / 2;
  plafond.position.set(l / 2, h, p / 2);
  scene.add(plafond);

  const murs: Murs = [{ mesh: plafond, normale: new THREE.Vector3(0, -1, 0), point: new THREE.Vector3(l / 2, h, p / 2) }];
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
    const g = new THREE.Group();
    g.position.copy(pos);
    g.rotation.y = rotY;
    const m = new THREE.Mesh(geo, blanc);
    m.receiveShadow = true;
    g.add(m);
    const plinthe = new THREE.Mesh(new THREE.BoxGeometry(largeur, 0.07, 0.012), blancMeuble);
    plinthe.position.set(0, 0.035, 0.006);
    g.add(plinthe);
    scene.add(g);
    murs.push({ mesh: g, normale, point: pos.clone() });
    return g;
  };
  const murFenetre = mur(l, new THREE.Vector3(l / 2, 0, 0), 0, new THREE.Vector3(0, 0, 1), { x0: 0.5, x1: 1.35, y0: 0.85, y1: 2.35 });
  mur(l, new THREE.Vector3(l / 2, 0, p), Math.PI, new THREE.Vector3(0, 0, -1));
  mur(p, new THREE.Vector3(0, 0, p / 2), Math.PI / 2, new THREE.Vector3(1, 0, 0));
  mur(p, new THREE.Vector3(l, 0, p / 2), -Math.PI / 2, new THREE.Vector3(-1, 0, 0));

  // Immeuble d’en face : un plan juste derrière la fenêtre, plus bas que le haut des murs (sinon il dépasse en vue d’ensemble).
  const enFace = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), new THREE.MeshBasicMaterial({ map: facadeEnFace() }));
  enFace.position.set(-0.575, 1.62, -0.45);
  murFenetre.add(enFace);

  // ——— Fenêtre ———
  const fenetre = objet(scene, "fenetre");
  const cadre = mat("#eceae6", { roughness: 0.35 });
  pave(fenetre, [0.5, 1.35], [0.85, 0.9], [-0.06, 0.07], cadre);
  pave(fenetre, [0.5, 1.35], [2.3, 2.35], [-0.06, 0.02], cadre);
  pave(fenetre, [0.5, 0.56], [0.85, 2.35], [-0.06, 0.02], cadre);
  pave(fenetre, [1.29, 1.35], [0.85, 2.35], [-0.06, 0.02], cadre);
  pave(fenetre, [0.9, 0.95], [0.9, 2.3], [-0.05, 0.0], cadre);
  pave(fenetre, [0.86, 0.88], [1.45, 1.6], [-0.0, 0.03], metal);
  const vitre = new THREE.Mesh(
    new THREE.PlaneGeometry(0.73, 1.4),
    new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.1, roughness: 0.02, metalness: 0.3 }),
  );
  vitre.position.set(0.925, 1.6, -0.03);
  fenetre.add(vitre);
  // Garde-corps extérieur
  pave(fenetre, [0.5, 1.35], [1.02, 1.04], [-0.12, -0.1], noir, false);
  for (let k = 0; k < 18; k++) pave(fenetre, [0.52 + k * 0.047, 0.528 + k * 0.047], [0.9, 1.02], [-0.12, -0.11], noir, false);
  const jour = new THREE.RectAreaLight("#fff6ea", 10, 0.75, 1.4);
  jour.position.set(0.925, 1.6, 0.02);
  jour.lookAt(0.925, 1.4, 2);
  scene.add(jour);

  const rideaux = objet(scene, "rideaux");
  const tissu = mat("#1a2033", { roughness: 0.96, side: THREE.DoubleSide });
  rideau(rideaux, 0.12, 0.55, 3, tissu);
  rideau(rideaux, 1.32, 2.42, 8, tissu);
  pave(rideaux, [0.05, 2.5], [h - 0.1, h - 0.08], [0.08, 0.14], metal, false);

  const radiateur = objet(scene, "radiateur");
  for (let k = 0; k < 12; k++) pave(radiateur, [0.66 + k * 0.055, 0.705 + k * 0.055], [0.15, 0.7], [0.03, 0.1], blancMeuble);
  pave(radiateur, [1.2, 1.26], [0.12, 0.17], [0.06, 0.12], metal, false);

  // ——— Bureau sur tréteaux ———
  const bureau = objet(scene, "bureau");
  const plateau = bois("#c98a4f", "#7a4a22", 3, 512);
  plateau.rotation = Math.PI / 2;
  pave(bureau, [0.55, 2.33], [0.72, 0.76], [0.06, 0.72], mat("#ffffff", { map: plateau, roughness: 0.35 }));
  const treteau = (x: number) => {
    for (const z of [0.16, 0.62]) {
      for (const dx of [-0.1, 0.1]) {
        const pied = pave(bureau, [-0.018, 0.018], [-0.37, 0.37], [-0.018, 0.018], blancMeuble);
        pied.position.set(x + dx, 0.36, z);
        pied.rotation.z = dx > 0 ? 0.16 : -0.16;
      }
      pave(bureau, [x - 0.13, x + 0.13], [0.33, 0.36], [z - 0.012, z + 0.012], blancMeuble);
      pave(bureau, [x - 0.07, x + 0.07], [0.69, 0.72], [z - 0.02, z + 0.02], blancMeuble);
    }
    pave(bureau, [x - 0.012, x + 0.012], [0.3, 0.32], [0.16, 0.62], noir);
  };
  treteau(0.8);
  treteau(2.08);

  const ecran = objet(scene, "ecran");
  pave(ecran, [0.92, 1.52], [0.96, 1.32], [0.18, 0.2], noir);
  const jeu = texture(512, 288, (g) => {
    const d = g.createLinearGradient(0, 0, 0, 288);
    d.addColorStop(0, "#f2c27a");
    d.addColorStop(1, "#c98a42");
    g.fillStyle = d;
    g.fillRect(0, 0, 512, 288);
    g.fillStyle = "#e9b86c";
    g.fillRect(120, 70, 280, 150);
    g.fillStyle = "#a96d3a";
    g.fillRect(150, 100, 50, 90);
    g.fillRect(320, 100, 50, 90);
    g.fillStyle = "#6f86e8";
    g.fillRect(170, 12, 180, 26);
    g.fillStyle = "#ffffff";
    g.font = "bold 22px Arial";
    g.fillText("00", 200, 33);
    g.fillText("00", 290, 33);
    g.fillStyle = "#4bc0d9";
    g.beginPath();
    g.moveTo(360, 288);
    g.lineTo(512, 200);
    g.lineTo(512, 288);
    g.closePath();
    g.fill();
  });
  const dalle = new THREE.Mesh(new THREE.PlaneGeometry(0.57, 0.33), new THREE.MeshBasicMaterial({ map: jeu }));
  dalle.position.set(1.22, 1.14, 0.202);
  ecran.add(dalle);
  pave(ecran, [1.17, 1.27], [0.76, 0.97], [0.14, 0.18], noir);
  pave(ecran, [1.05, 1.39], [0.76, 0.775], [0.09, 0.27], noir);
  pave(ecran, [1.2, 1.24], [0.8, 0.81], [0.181, 0.182], mat("#d3202a", { emissive: "#d3202a", emissiveIntensity: 0.6 }), false);
  // Barre lumineuse sur l'écran
  pave(ecran, [1.0, 1.44], [1.33, 1.355], [0.16, 0.2], mat("#202124", { metalness: 0.6, roughness: 0.3 }));
  const ecranLumiere = new THREE.PointLight("#f2b878", 0.35, 1.5);
  ecranLumiere.position.set(1.22, 1.1, 0.45);
  ecran.add(ecranLumiere);

  const clavier = objet(scene, "clavier");
  arrondi(clavier, [1.04, 1.4], [0.76, 0.788], [0.36, 0.5], 0.008, mat("#25262b"));
  const touche = mat("#dcd8d0", { roughness: 0.5 });
  const toucheAccent = mat("#c99a5b", { roughness: 0.5 });
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 15; c++) {
      if (r === 4 && c > 3 && c < 11 && c !== 4) continue;
      const large = r === 4 && c === 4 ? 0.15 : 0.019;
      pave(clavier, [1.055 + c * 0.0225, 1.055 + c * 0.0225 + large], [0.788, 0.798], [0.37 + r * 0.025, 0.389 + r * 0.025], (r === 0 && c === 0) || (r === 2 && c === 14) ? toucheAccent : touche, false);
    }
  const retro = new THREE.PointLight("#9fd2ff", 0.08, 0.3);
  retro.position.set(1.22, 0.8, 0.43);
  clavier.add(retro);

  const souris = objet(scene, "souris");
  arrondi(souris, [1.48, 2.02], [0.76, 0.764], [0.24, 0.68], 0.002, mat("#2b2828", { roughness: 0.95 }));
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.04, 24, 14), mat("#141414", { roughness: 0.35 }));
  s.scale.set(0.8, 0.45, 1.3);
  s.position.set(1.8, 0.778, 0.52);
  s.castShadow = true;
  souris.add(s);

  const classeurs = objet(scene, "classeurs");
  pave(classeurs, [0.58, 0.9], [0.76, 0.775], [0.1, 0.36], mat("#6aa6e0", { roughness: 0.6 }));
  pave(classeurs, [0.6, 0.92], [0.775, 0.79], [0.12, 0.38], mat("#4a83c9", { roughness: 0.6 }));
  const jaune = pave(classeurs, [0.6, 0.93], [0.79, 0.81], [0.11, 0.37], mat("#f2c230", { roughness: 0.55 }));
  jaune.rotation.y = 0.12;
  pave(classeurs, [0.62, 0.9], [0.81, 0.815], [0.14, 0.34], mat("#f6f4ef", { roughness: 0.9 }), false);

  const trousse = objet(scene, "trousse");
  const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.15, 6, 16), mat("#c62b35", { roughness: 0.8 }));
  t1.rotation.z = Math.PI / 2;
  t1.rotation.y = 0.45;
  t1.position.set(0.86, 0.795, 0.5);
  t1.castShadow = true;
  trousse.add(t1);
  pave(trousse, [0.84, 0.88], [0.825, 0.83], [0.47, 0.53], metal, false);

  const manette = objet(scene, "manette");
  const corpsManette = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 12), mat("#8e908d", { roughness: 0.55 }));
  corpsManette.scale.set(1.35, 0.38, 0.75);
  corpsManette.position.set(0.66, 0.78, 0.62);
  corpsManette.castShadow = true;
  manette.add(corpsManette);
  for (const dx of [-0.05, 0.05]) {
    const poignee = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), mat("#8e908d", { roughness: 0.55 }));
    poignee.scale.set(1, 0.6, 1.4);
    poignee.position.set(0.66 + dx, 0.775, 0.645);
    manette.add(poignee);
  }
  for (const dx of [-0.025, 0.025]) cylindre(manette, 0.009, 0.009, 0.012, noir, [0.66 + dx, 0.795, 0.615], 10);

  const papiers = objet(scene, "papiers");
  const carnet = pave(papiers, [1.95, 2.11], [0.76, 0.768], [0.42, 0.52], mat("#f8f6f1", { roughness: 0.9 }));
  carnet.rotation.y = -0.15;
  for (let k = 0; k < 3; k++) {
    const cle = pave(papiers, [0, 0.045], [0, 0.003], [0, 0.012], metal, false);
    cle.position.set(1.98 + k * 0.02, 0.763, 0.3 + k * 0.01);
    cle.rotation.y = k * 0.8;
  }
  const anneauCles = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.002, 6, 16), metal);
  anneauCles.rotation.x = Math.PI / 2;
  anneauCles.position.set(1.98, 0.763, 0.3);
  papiers.add(anneauCles);
  // Sac plastique et tissu noir au bout du bureau
  const sachet = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 1), mat("#f1f1ef", { roughness: 0.6, transparent: true, opacity: 0.92 }));
  sachet.scale.set(1.2, 0.8, 0.9);
  sachet.position.set(2.0, 0.83, 0.15);
  papiers.add(sachet);
  const chiffon = new THREE.Mesh(new THREE.DodecahedronGeometry(0.07, 1), noirMat);
  chiffon.scale.set(1.4, 0.4, 1);
  chiffon.position.set(1.88, 0.785, 0.18);
  papiers.add(chiffon);

  const lampe = objet(scene, "lampe");
  const boule = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 36, 24),
    new THREE.MeshStandardMaterial({ color: "#fbf6ee", emissive: "#fff1d6", emissiveIntensity: 0.3, roughness: 0.9 }),
  );
  boule.position.set(2.2, 0.89, 0.28);
  boule.castShadow = true;
  lampe.add(boule);
  for (let k = -3; k <= 3; k++) {
    const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.1305 * Math.cos(k * 0.36), 0.0018, 4, 48), mat("#e3dacb"));
    anneau.rotation.x = Math.PI / 2;
    anneau.position.set(2.2, 0.89 + 0.13 * Math.sin(k * 0.36), 0.28);
    lampe.add(anneau);
  }

  // ——— Chaise : coque arrondie, pieds en bois ———
  const chaise = objet(scene, "chaise");
  const coque = new THREE.MeshStandardMaterial({ color: "#f4f1ec", roughness: 0.35, side: THREE.DoubleSide });
  const profil = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.2, 0.0),
    new THREE.Vector2(0.22, 0.03),
    new THREE.Vector2(0.23, 0.1),
    new THREE.Vector2(0.235, 0.3),
    new THREE.Vector2(0.22, 0.42),
  ];
  const dossierGeo = new THREE.LatheGeometry(profil, 40, -Math.PI * 0.42, Math.PI * 0.84);
  const dossier = new THREE.Mesh(dossierGeo, coque);
  dossier.position.set(1.5, 0.44, 1.05);
  dossier.rotation.y = Math.PI;
  dossier.castShadow = true;
  chaise.add(dossier);
  const assise = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.2, 0.04, 40), coque);
  assise.position.set(1.5, 0.46, 1.03);
  assise.castShadow = true;
  chaise.add(assise);
  const chene = mat("#c79a64", { roughness: 0.55 });
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const pied = cylindre(chaise, 0.014, 0.01, 0.47, chene, [1.5 + dx * 0.15, 0.225, 1.03 + dz * 0.14], 10);
    pied.rotation.z = -dx * 0.12;
    pied.rotation.x = dz * 0.12;
  }

  const multiprise = objet(scene, "multiprise");
  arrondi(multiprise, [1.6, 1.92], [0, 0.04], [0.95, 1.01], 0.01, mat("#f2f2f0", { roughness: 0.4 }));
  for (let k = 0; k < 4; k++) cylindre(multiprise, 0.016, 0.016, 0.003, mat("#d9d9d6"), [1.64 + k * 0.06, 0.042, 0.98], 16);
  pave(multiprise, [1.87, 1.9], [0.04, 0.05], [0.965, 0.995], mat("#d0262c", { emissive: "#ff2a2a", emissiveIntensity: 0.8 }), false);
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.92, 0.02, 0.98),
      new THREE.Vector3(2.15, 0.01, 0.9),
      new THREE.Vector3(2.4, 0.01, 1.1),
      new THREE.Vector3(2.36, 0.01, 1.6),
    ]), 30, 0.005, 6),
    mat("#f2f2f0"),
  );
  multiprise.add(cable);
  const cable2 = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.6, 0.02, 0.98),
      new THREE.Vector3(1.3, 0.01, 0.7),
      new THREE.Vector3(1.1, 0.2, 0.15),
      new THREE.Vector3(1.2, 0.74, 0.1),
    ]), 30, 0.004, 6),
    noir,
  );
  multiprise.add(cable2);

  // ——— Sac, poubelle, tour ———
  const sac = objet(scene, "sac");
  const corps = arrondi(sac, [-0.17, 0.17], [-0.22, 0.22], [-0.08, 0.08], 0.06, mat("#16171b", { roughness: 0.9 }));
  corps.position.set(0.85, 0.09, 1.28);
  corps.rotation.set(-1.4, 0.45, 0);
  const poche = arrondi(sac, [-0.12, 0.12], [-0.1, 0.1], [-0.03, 0.03], 0.02, mat("#1e1f24", { roughness: 0.9 }));
  poche.position.set(0.86, 0.18, 1.3);
  poche.rotation.set(-1.4, 0.45, 0);
  for (const d of [-0.06, 0.06]) {
    const bretelle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 6, 24, Math.PI * 0.9), mat("#16171b"));
    bretelle.position.set(0.98 + d, 0.02, 1.5 + d);
    bretelle.rotation.x = -Math.PI / 2;
    bretelle.rotation.z = 0.45;
    sac.add(bretelle);
  }

  const poubelle = objet(scene, "poubelle");
  const seau = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.32, 32, 1, true), new THREE.MeshStandardMaterial({ color: "#ece9e2", roughness: 0.45, metalness: 0.2, side: THREE.DoubleSide }));
  seau.position.set(2.2, 0.16, 0.45);
  seau.castShadow = true;
  poubelle.add(seau);
  cylindre(poubelle, 0.11, 0.11, 0.01, mat("#ece9e2"), [2.2, 0.005, 0.45]);
  const ordures = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1, 1), mat("#ffffff", { roughness: 0.8 }));
  ordures.scale.set(1, 0.6, 0.9);
  ordures.position.set(2.2, 0.3, 0.45);
  poubelle.add(ordures);

  const pc = objet(scene, "pc");
  pave(pc, [0.1, 0.33], [0, 0.5], [0.24, 0.7], mat("#141518", { roughness: 0.3 }));
  const vitrePc = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.44), new THREE.MeshStandardMaterial({ color: "#2a2c33", roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.85 }));
  vitrePc.position.set(0.332, 0.26, 0.47);
  vitrePc.rotation.y = Math.PI / 2;
  pc.add(vitrePc);
  for (let i = 0; i < 3; i++) {
    const anneau = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.009, 10, 36),
      new THREE.MeshStandardMaterial({ color: "#c7a6ff", emissive: "#9a5cff", emissiveIntensity: 2.4 }),
    );
    anneau.position.set(0.336, 0.38 - i * 0.12, 0.64);
    anneau.rotation.y = Math.PI / 2;
    pc.add(anneau);
    const pales = new THREE.Mesh(new THREE.CircleGeometry(0.044, 24), mat("#2b2340", { emissive: "#3a1f6a", emissiveIntensity: 0.6 }));
    pales.position.set(0.334, 0.38 - i * 0.12, 0.64);
    pales.rotation.y = Math.PI / 2;
    pc.add(pales);
  }
  pave(pc, [0.12, 0.3], [0.5, 0.505], [0.28, 0.66], mat("#2a2c31", { metalness: 0.5 }), false);
  const lueur = new THREE.PointLight("#9a5cff", 0.6, 1);
  lueur.position.set(0.48, 0.25, 0.6);
  pc.add(lueur);

  // ——— Caisse de cahiers ———
  const caisse = objet(scene, "caisse");
  const caisseBois = mat("#d4a56e", { roughness: 0.8 });
  pave(caisse, [0.03, 0.45], [0, 0.02], [0.76, 1.16], caisseBois);
  for (const z of [0.76, 1.14]) pave(caisse, [0.03, 0.45], [0, 0.28], [z, z + 0.02], caisseBois);
  for (const x of [0.03, 0.43]) {
    pave(caisse, [x, x + 0.02], [0.02, 0.12], [0.76, 1.16], caisseBois);
    pave(caisse, [x, x + 0.02], [0.15, 0.28], [0.76, 1.16], caisseBois);
  }
  const couleursCahiers = ["#e9e4da", "#5a7fae", "#3d6b4f", "#d7d2c7", "#b5c6d6", "#f0ede6", "#7b5d8a", "#9ec7e0", "#2f4f7a"];
  for (let i = 0; i < 16; i++) {
    const m = pave(caisse, [0.07, 0.41], [0.02, 0.31 + (i % 3) * 0.025], [0.79 + i * 0.022, 0.806 + i * 0.022], mat(couleursCahiers[i % couleursCahiers.length], { roughness: 0.85 }), false);
    m.rotation.x = (i % 2 ? 1 : -1) * 0.07;
  }

  const sacCourses = objet(scene, "sac-courses");
  const plastique = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 2), mat("#f3f2ee", { roughness: 0.55 }));
  plastique.scale.set(1, 0.85, 0.75);
  plastique.position.set(0.42, 0.17, 1.33);
  plastique.castShadow = true;
  sacCourses.add(plastique);
  const rond = new THREE.Mesh(new THREE.CircleGeometry(0.08, 24), mat("#c9b23a", { roughness: 0.6 }));
  rond.position.set(0.62, 0.2, 1.33);
  rond.rotation.y = Math.PI / 2;
  sacCourses.add(rond);

  const classeur = objet(scene, "classeur");
  const c1 = pave(classeur, [0.33, 0.37], [0, 0.33], [1.18, 1.46], mat("#22283a", { roughness: 0.7 }));
  c1.rotation.z = -0.12;

  // ——— Bibliothèque en escalier (de face : à gauche la porte, à droite la fenêtre) ———
  const biblio = objet(scene, "bibliotheque");
  const prof = 0.3;
  const planche = (y: number, z0: number, z1: number) => pave(biblio, [0.0, prof], [y, y + 0.022], [z0, z1], blancMeuble);
  const montant = (z: number, y0: number, y1: number) => pave(biblio, [0.0, prof], [y0, y1], [z - 0.011, z + 0.011], blancMeuble);
  // Rangée du bas (0,02–0,32) : case BD à gauche, Cherub à droite
  planche(0.0, 1.2, 2.16);
  montant(2.15, 0, 0.32);
  montant(1.95, 0, 0.32);
  montant(1.21, 0, 0.32);
  // Rangée du milieu (0,32–0,6)
  planche(0.32, 1.2, 2.34);
  montant(2.33, 0.32, 0.6);
  montant(1.21, 0.32, 0.6);
  // Rangée du haut (0,6–0,93) : boîtes en métal à gauche, romans à droite
  planche(0.6, 1.2, 2.3);
  montant(2.29, 0.6, 0.93);
  montant(1.95, 0.6, 0.93);
  montant(1.21, 0.6, 0.93);
  // Dessus, plus large à gauche
  planche(0.93, 1.2, 2.45);
  pave(biblio, [0.0, 0.01], [0.0, 0.93], [1.2, 2.33], blancMeuble, false);

  const romans = objet(scene, "romans");
  rangee(romans, 1.94, 1.23, 0.622, [
    { ep: 0.035, h: 0.2, fond: "#1d1f24", texte: "JOHN GRISHAM", encre: "#e9e2d0" },
    { ep: 0.04, h: 0.21, fond: "#b3262e", texte: "GONE", bandeau: "#f0eee8" },
    { ep: 0.04, h: 0.21, fond: "#1f3e66", texte: "GONE" },
    { ep: 0.04, h: 0.21, fond: "#244d3a", texte: "GONE" },
    { ep: 0.035, h: 0.2, fond: "#1d1f24", texte: "JOHN GRISHAM", encre: "#e9e2d0" },
    { ep: 0.04, h: 0.21, fond: "#1e5572", texte: "GONE" },
    { ep: 0.04, h: 0.21, fond: "#2b3f63", texte: "GONE" },
    { ep: 0.028, h: 0.19, fond: "#7a2c5a", texte: "WINGS OF FIRE", encre: "#f4d58a" },
    { ep: 0.028, h: 0.19, fond: "#c74a2c", texte: "WINGS OF FIRE", encre: "#f4d58a" },
    { ep: 0.028, h: 0.19, fond: "#3b6f8f", texte: "WINGS OF FIRE", encre: "#f4d58a" },
    { ep: 0.028, h: 0.19, fond: "#e08a2e", texte: "WINGS OF FIRE", encre: "#ffffff" },
    { ep: 0.028, h: 0.19, fond: "#2f6b3f", texte: "WINGS OF FIRE", encre: "#f4d58a" },
    { ep: 0.028, h: 0.19, fond: "#8a2f2f", texte: "WINGS OF FIRE", encre: "#f4d58a" },
    { ep: 0.028, h: 0.19, fond: "#3e7a5a", texte: "WINGS OF FIRE", encre: "#f4d58a" },
    { ep: 0.028, h: 0.19, fond: "#5b3a7a", texte: "WINGS OF FIRE", encre: "#f4d58a" },
    { ep: 0.028, h: 0.19, fond: "#2a5d7a", texte: "WINGS OF FIRE", encre: "#f4d58a" },
    { ep: 0.028, h: 0.19, fond: "#b0352d", texte: "WINGS OF FIRE", encre: "#f4d58a" },
    { ep: 0.028, h: 0.19, fond: "#3f8a6a", texte: "WINGS OF FIRE", encre: "#f4d58a" },
    { ep: 0.028, h: 0.19, fond: "#244d3a", texte: "WINGS OF FIRE", encre: "#f4d58a" },
  ]);
  // The Hawthorne Legacy, couché sur les romans
  const hawthorne = texture(512, 64, (g) => {
    g.fillStyle = "#1d2a4a";
    g.fillRect(0, 0, 512, 64);
    g.fillStyle = "#e8e2d4";
    g.font = "bold 30px Georgia, serif";
    g.fillText("THE HAWTHORNE LEGACY", 20, 44, 470);
  });
  const hm = new THREE.MeshStandardMaterial({ map: hawthorne, roughness: 0.6 });
  pave(romans, [0.1, 0.28], [0.834, 0.866], [1.48, 1.9], faceX(hm, pages), false);

  const cartePostale = objet(scene, "carte-postale");
  const photo = texture(256, 180, (g) => {
    g.fillStyle = "#f4f2ee";
    g.fillRect(0, 0, 256, 180);
    g.fillStyle = "#b9b6b0";
    g.fillRect(10, 10, 236, 160);
    g.fillStyle = "#6e6b66";
    g.beginPath();
    g.moveTo(90, 170);
    g.lineTo(120, 40);
    g.lineTo(150, 30);
    g.lineTo(190, 170);
    g.closePath();
    g.fill();
    g.fillStyle = "#8f8c86";
    g.beginPath();
    g.moveTo(10, 170);
    g.lineTo(60, 110);
    g.lineTo(100, 170);
    g.closePath();
    g.fill();
    g.fillStyle = "#4e4b47";
    g.fillRect(10, 150, 236, 20);
  });
  const carte = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.105), new THREE.MeshStandardMaterial({ map: photo, roughness: 0.5 }));
  carte.position.set(0.27, 0.68, 1.85);
  carte.rotation.set(0, Math.PI / 2, 0);
  carte.rotateX(-0.12);
  cartePostale.add(carte);
  const carte2 = texture(128, 180, (g) => {
    const d = g.createLinearGradient(0, 0, 0, 180);
    d.addColorStop(0, "#7fb8e0");
    d.addColorStop(1, "#e0c27a");
    g.fillStyle = d;
    g.fillRect(0, 0, 128, 180);
    g.fillStyle = "#b08a5a";
    g.beginPath();
    g.moveTo(30, 180);
    g.lineTo(64, 30);
    g.lineTo(100, 180);
    g.fill();
  });
  const carteCouleur = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.1), new THREE.MeshStandardMaterial({ map: carte2, roughness: 0.5 }));
  carteCouleur.position.set(0.27, 0.68, 1.26);
  carteCouleur.rotation.set(0, Math.PI / 2 - 0.3, 0);
  cartePostale.add(carteCouleur);

  const eventail = objet(scene, "eventail");
  const feuilleEventail = texture(256, 256, (g) => {
    g.fillStyle = "#f8f5ee";
    g.beginPath();
    g.moveTo(40, 30);
    g.quadraticCurveTo(128, 0, 216, 30);
    g.quadraticCurveTo(256, 128, 216, 226);
    g.quadraticCurveTo(128, 256, 40, 226);
    g.quadraticCurveTo(0, 128, 40, 30);
    g.fill();
    g.fillStyle = "#1b1b1b";
    g.font = "bold 46px serif";
    g.fillText("佐", 106, 90);
    g.fillText("斬", 106, 140);
    g.fillText("江", 106, 190);
  });
  const ev = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), new THREE.MeshStandardMaterial({ map: feuilleEventail, transparent: true, side: THREE.DoubleSide, roughness: 0.6 }));
  ev.position.set(0.24, 0.76, 1.32);
  ev.rotation.set(0, Math.PI / 2 - 0.5, 0.2);
  eventail.add(ev);
  const manche = cylindre(eventail, 0.004, 0.004, 0.14, mat("#d8b27a"), [0.25, 0.66, 1.42], 6);
  manche.rotation.x = 1.1;
  const pompon = cylindre(eventail, 0.002, 0.012, 0.07, mat("#c9232f", { roughness: 0.9 }), [0.27, 0.625, 1.5], 8);
  pompon.rotation.x = 0.3;

  const tins = objet(scene, "tins");
  const tin1 = cylindre(tins, 0.085, 0.085, 0.13, mat("#3d5aa8", { metalness: 0.6, roughness: 0.35 }), [0.15, 0.69, 2.16], 8);
  tin1.rotation.y = 0.2;
  const tin2 = cylindre(tins, 0.08, 0.08, 0.11, mat("#a33a2c", { metalness: 0.6, roughness: 0.35 }), [0.18, 0.68, 2.03], 8);
  tin2.rotation.y = 0.5;
  for (let k = 0; k < 6; k++) {
    const sleeve = pave(tins, [0.12, 0.22], [0.74 + k * 0.004, 0.744 + k * 0.004], [1.98, 2.08], noir, false);
    sleeve.rotation.y = k * 0.3;
  }
  for (const dz of [0, 0.03]) {
    const bouchon = cylindre(tins, 0.008, 0.009, 0.025, mat("#ff7a2a", { roughness: 0.9 }), [0.26, 0.632, 2.1 + dz], 10);
    bouchon.rotation.z = Math.PI / 2;
  }

  const encyclopedies = objet(scene, "encyclopedies");
  rangee(encyclopedies, 2.31, 2.15, 0.342, [
    { ep: 0.022, h: 0.25, fond: "#15161b", texte: "MON ENCYCLOPÉDIE DU CIEL", encre: "#5fb4ff", prof: 0.24 },
    { ep: 0.025, h: 0.25, fond: "#1b1c22", texte: "ENCYCLOPÉDIE DE L'ESPACE", encre: "#ffffff", prof: 0.24 },
    { ep: 0.03, h: 0.24, fond: "#202128", texte: "ATLAS DU COSMOS", encre: "#e2e2e2", prof: 0.24 },
    { ep: 0.022, h: 0.24, fond: "#2a2b33", texte: "LE SYSTÈME SOLAIRE", encre: "#e2e2e2", prof: 0.24 },
  ]);

  const petitesBoites = objet(scene, "petites-boites");
  const tex1 = new THREE.MeshStandardMaterial({ map: couvercle("#f0eef5", "#b7c3e8", "#6f6aa8", 2), roughness: 0.45 });
  const tex2 = new THREE.MeshStandardMaterial({ map: couvercle("#4a4fb8", "#8b5fc9", "#d9d4f0", 0), roughness: 0.45 });
  pave(petitesBoites, [0.06, 0.25], [0.342, 0.462], [1.9, 2.12], faceX(tex1, noir));
  pave(petitesBoites, [0.06, 0.25], [0.342, 0.462], [1.68, 1.9], faceX(tex2, noir));

  const poches = objet(scene, "poches");
  const titres = ["HERNANI", "CANDIDE", "LES MISÉRABLES", "BEL-AMI", "MOLIÈRE", "ANTIGONE", "", "", "", "", "", "", "", ""];
  rangee(
    poches,
    1.66,
    1.23,
    0.342,
    titres.map((t, i) => ({
      ep: 0.016 + (i % 3) * 0.006,
      h: 0.17 + (i % 4) * 0.008,
      fond: ["#f3f0ea", "#b3262e", "#f3f0ea", "#8a1f24", "#e9e2d4", "#f3f0ea", "#c2410c"][i % 7],
      texte: t,
      encre: i % 7 === 1 || i % 7 === 3 || i % 7 === 6 ? "#ffffff" : "#2a2a2d",
      bandeau: i % 2 ? undefined : "#b3262e",
      prof: 0.11,
    })),
  );

  const etui = objet(scene, "etui");
  arrondi(etui, [0.14, 0.26], [0.342, 0.38], [1.25, 1.42], 0.015, mat("#141416", { roughness: 0.6 }));
  cylindre(etui, 0.012, 0.012, 0.002, mat("#c9a64a", { metalness: 0.8 }), [0.261, 0.362, 1.34], 16).rotation.z = Math.PI / 2;

  const bd = objet(scene, "bd");
  const couvertureBd = texture(256, 320, (g) => {
    g.fillStyle = "#c9b79a";
    g.fillRect(0, 0, 256, 320);
    g.fillStyle = "#2a2a2d";
    g.font = "bold 44px Georgia, serif";
    g.fillText("RÉSISTANCE", 10, 120, 236);
    g.fillStyle = "#7d6a52";
    g.fillRect(40, 160, 176, 130);
  });
  const bdm = new THREE.MeshStandardMaterial({ map: couvertureBd, roughness: 0.7 });
  for (let k = 0; k < 4; k++) {
    const b = pave(bd, [0.03, 0.05], [0.025, 0.29], [1.97 + k * 0.004, 2.14], faceX(bdm, mat("#bfae90")), false);
    b.position.x = 0.04 + k * 0.012;
  }
  const tissuBd = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 1), mat("#5fbfc4", { roughness: 0.9 }));
  tissuBd.scale.set(0.8, 1.2, 0.8);
  tissuBd.position.set(0.16, 0.12, 2.05);
  bd.add(tissuBd);

  const cherub = objet(scene, "cherub");
  const couleursCherub = ["#e05a5a", "#5fbf6a", "#f2c230", "#5fa8e0", "#c96fd0", "#f28a3a", "#5fbfc4", "#e05a5a", "#7fd06a", "#f2c230"];
  rangee(cherub, 1.93, 1.23, 0.022, [
    ...couleursCherub.map((c) => ({ ep: 0.026, h: 0.19, fond: "#141416", texte: "CHERUB", encre: c, bandeau: undefined })),
    { ep: 0.03, h: 0.2, fond: "#1b1c22", texte: "LA VOIE LACTÉE", encre: "#f2f2f2" },
    { ep: 0.026, h: 0.2, fond: "#2a2b33", texte: "", encre: "#f2f2f2" },
    { ep: 0.026, h: 0.2, fond: "#3a2b22", texte: "", encre: "#f2f2f2" },
  ]);

  const boitePlastique = objet(scene, "boite-plastique");
  pave(boitePlastique, [0.06, 0.28], [0.022, 0.15], [1.23, 1.5], mat("#dfe3e8", { roughness: 0.2, transparent: true, opacity: 0.7 }));
  pave(boitePlastique, [0.06, 0.28], [0.15, 0.165], [1.23, 1.5], mat("#cfd4da", { roughness: 0.3 }));

  // ——— Dessus de la bibliothèque ———
  const boites = objet(scene, "boites");
  const dessins: [string, string, string][] = [
    ["#2b67c4", "#1a2b5a", "#e3c13a"], // en bas
    ["#3b5fbe", "#9fd0ea", "#e8f4fa"],
    ["#1f6d6b", "#173d3d", "#7fe0c4"],
    ["#1f2340", "#3a3f6a", "#e3d53a"], // au milieu
    ["#e8f0ea", "#6fd08a", "#e08ac4"],
    ["#2f5a2f", "#7fd06a", "#0f1a0f"],
    ["#3a4fb8", "#a85fc9", "#d9d4f0"], // en haut
    ["#f4f2f8", "#c8d0ea", "#7a6aa8"],
    ["#7fc6ea", "#f2d86a", "#d9a43a"],
  ];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      const [a, b, t] = dessins[r * 3 + c];
      const z0 = 1.66 + c * 0.235 + (r === 1 ? -0.02 : r === 2 ? 0.0 : 0.02);
      const face = new THREE.MeshStandardMaterial({ map: couvercle(a, b, t, r * 3 + c), roughness: 0.4, metalness: 0.15 });
      pave(boites, [0.03, 0.2], [0.952 + r * 0.165, 1.112 + r * 0.165], [z0, z0 + 0.225], faceX(face, mat(a, { roughness: 0.45 })));
      pave(boites, [0.03, 0.202], [0.952 + r * 0.165, 0.992 + r * 0.165], [z0 + 0.005, z0 + 0.22], noir, false);
    }

  const piece = objet(scene, "piece");
  cylindre(piece, 0.03, 0.03, 0.006, mat("#2a2b30", { metalness: 0.7, roughness: 0.4 }), [0.24, 0.955, 1.78], 28);
  const sachetDes = new THREE.Mesh(new THREE.DodecahedronGeometry(0.035, 0), mat("#f2f2f2", { transparent: true, opacity: 0.5, roughness: 0.2 }));
  sachetDes.scale.set(1.4, 0.4, 1);
  sachetDes.position.set(0.24, 0.958, 1.93);
  piece.add(sachetDes);
  for (let k = 0; k < 5; k++) {
    const de = new THREE.Mesh(new THREE.IcosahedronGeometry(0.009, 0), mat("#5fc9c4", { roughness: 0.3, metalness: 0.2 }));
    de.position.set(0.23 + (k % 2) * 0.015, 0.962, 1.91 + k * 0.01);
    piece.add(de);
  }

  const boiteRonde = objet(scene, "boite-ronde");
  cylindre(boiteRonde, 0.035, 0.035, 0.025, mat("#b9bcc1", { metalness: 0.9, roughness: 0.25 }), [0.22, 0.965, 1.6], 28);
  const support = pave(boiteRonde, [0.12, 0.18], [0.952, 1.0], [1.5, 1.53], noir);
  support.rotation.z = 0.3;

  const zweig = objet(scene, "zweig");
  const couvZweig = texture(256, 360, (g) => {
    g.fillStyle = "#b8463f";
    g.fillRect(0, 0, 256, 360);
    g.fillStyle = "#f3ead8";
    g.font = "bold 54px Georgia, serif";
    g.fillText("Zweig", 40, 70);
    g.fillStyle = "#6f8a6a";
    g.fillRect(30, 140, 196, 190);
  });
  const zm = new THREE.MeshStandardMaterial({ map: couvZweig, roughness: 0.6 });
  const livreZweig = pave(zweig, [0.06, 0.24], [0.968, 0.988], [1.22, 1.35], [pages, pages, zm, pages, pages, pages], false);
  livreZweig.rotation.y = 0.15;
  pave(zweig, [0.05, 0.25], [0.952, 0.968], [1.21, 1.36], [pages, pages, mat("#ece8de"), pages, pages, pages], false);

  const plante = objet(scene, "plante");
  cylindre(plante, 0.095, 0.072, 0.17, mat("#b3623b", { roughness: 0.9 }), [0.17, 1.06, 1.45], 28);
  cylindre(plante, 0.1, 0.1, 0.02, mat("#a85a36"), [0.17, 1.15, 1.45], 28);
  cylindre(plante, 0.12, 0.11, 0.02, mat("#a85a36"), [0.17, 0.963, 1.45], 28);
  cylindre(plante, 0.085, 0.085, 0.005, mat("#3b2a1a"), [0.17, 1.14, 1.45], 20);
  const feuille = mat("#4e7a3a", { roughness: 0.65, side: THREE.DoubleSide });
  const feuilleSeche = mat("#4a3a22", { roughness: 0.8, side: THREE.DoubleSide });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + i;
    const r = 0.02 + (i % 3) * 0.025;
    const hauteur = 0.08 + (i % 4) * 0.05;
    const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.005, hauteur, 5), mat("#5b4a2e"));
    tige.position.set(0.17 + Math.cos(a) * r * 0.5, 1.14 + hauteur / 2, 1.45 + Math.sin(a) * r * 0.5);
    tige.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
    plante.add(tige);
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.04 + (i % 2) * 0.012, 14), i % 6 === 0 ? feuilleSeche : feuille);
    f.position.set(0.17 + Math.cos(a) * r, 1.15 + hauteur, 1.45 + Math.sin(a) * r);
    f.rotation.set(-1.1 + (i % 3) * 0.3, a, 0.2);
    f.castShadow = true;
    plante.add(f);
  }
  cylindre(plante, 0.01, 0.01, 0.002, mat("#c9a64a", { metalness: 0.9 }), [0.2, 0.975, 1.53], 16);

  // ——— Poster ———
  const poster = objet(scene, "poster");
  pave(poster, [0.0, 0.03], [1.25, 2.02], [2.56, 3.12], mat("#fbfbf9", { roughness: 0.3 }));
  const affiche = texture(320, 440, (g) => {
    const d = g.createLinearGradient(0, 0, 0, 440);
    d.addColorStop(0, "#5fb4e6");
    d.addColorStop(0.3, "#bfe3ef");
    d.addColorStop(0.36, "#3a9fd0");
    d.addColorStop(1, "#1d5f9a");
    g.fillStyle = d;
    g.fillRect(0, 0, 320, 440);
    g.fillStyle = "#d98a8a";
    g.beginPath();
    g.moveTo(170, 140);
    g.lineTo(260, 70);
    g.lineTo(320, 90);
    g.lineTo(320, 150);
    g.closePath();
    g.fill();
    g.fillStyle = "#2f5a3a";
    g.beginPath();
    g.moveTo(110, 150);
    g.lineTo(320, 110);
    g.lineTo(320, 170);
    g.closePath();
    g.fill();
    // Pins au premier plan
    g.fillStyle = "#6a8f3a";
    for (const [x, y, r] of [[40, 210, 46], [70, 300, 40], [260, 230, 48], [230, 320, 38]]) {
      g.beginPath();
      g.ellipse(x, y, r, r * 0.6, 0.3, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = "#3a2a1a";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(40, 230);
    g.lineTo(90, 330);
    g.moveTo(260, 250);
    g.lineTo(200, 340);
    g.stroke();
    g.fillStyle = "#e8d5a6";
    g.beginPath();
    g.moveTo(0, 360);
    g.quadraticCurveTo(160, 330, 320, 370);
    g.lineTo(320, 440);
    g.lineTo(0, 440);
    g.fill();
    g.fillStyle = "#ffffff";
    g.font = "italic bold 44px Georgia, serif";
    g.fillText("Porquerolles", 18, 410, 290);
  });
  const toile = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.66), new THREE.MeshStandardMaterial({ map: affiche, roughness: 0.35 }));
  toile.position.set(0.031, 1.635, 2.84);
  toile.rotation.y = Math.PI / 2;
  poster.add(toile);

  // ——— Haltère et élastiques ———
  const halteres = objet(scene, "halteres");
  const barre = cylindre(halteres, 0.013, 0.013, 0.4, metal, [0.12, 0.085, 3.05], 12);
  barre.rotation.x = Math.PI / 2;
  for (const dz of [-0.13, 0.13]) {
    const fin = cylindre(halteres, 0.016, 0.016, 0.05, mat("#c9ccd0", { metalness: 0.9, roughness: 0.2 }), [0.12, 0.085, 3.05 + dz * 1.35], 12);
    fin.rotation.x = Math.PI / 2;
  }
  for (const dz of [-0.11, 0.11]) {
    const disque = cylindre(halteres, 0.085, 0.085, 0.035, mat("#1f2023", { roughness: 0.55, metalness: 0.3 }), [0.12, 0.085, 3.05 + dz], 32);
    disque.rotation.x = Math.PI / 2;
    const moyeu = cylindre(halteres, 0.025, 0.025, 0.04, metal, [0.12, 0.085, 3.05 + dz], 16);
    moyeu.rotation.x = Math.PI / 2;
  }

  const elastiques = objet(scene, "elastiques");
  arrondi(elastiques, [0.02, 0.5], [0, 0.03], [2.35, 2.85], 0.01, noirMat);
  arrondi(elastiques, [0.05, 0.3], [0.03, 0.15], [2.45, 2.75], 0.04, mat("#1a1b1f", { roughness: 0.85 }));
  const couleursElastiques = ["#e07d7d", "#7fd6a8", "#8b6fc9", "#d96a6a", "#7fd6a8"];
  couleursElastiques.forEach((c, i) => {
    const e = new THREE.Mesh(new THREE.TorusGeometry(0.15 + i * 0.025, 0.011, 6, 48), mat(c, { roughness: 0.7 }));
    e.rotation.set(Math.PI / 2 + (i % 2 ? 0.25 : -0.2), 0, i * 0.7);
    e.scale.set(1.35, 1, 1);
    e.position.set(0.28 + i * 0.025, 0.05 + i * 0.022, 2.6 + (i - 2) * 0.03);
    e.castShadow = true;
    elastiques.add(e);
  });

  // ——— Porte (charnières côté bibliothèque, poignée côté osier) ———
  const porte = objet(scene, "porte");
  pave(porte, [0.12, 0.95], [0, 2.05], [p - 0.045, p - 0.005], mat("#f6f5f2", { roughness: 0.3 }));
  pave(porte, [0.08, 0.12], [0, 2.1], [p - 0.03, p], blancMeuble);
  pave(porte, [0.95, 0.99], [0, 2.1], [p - 0.03, p], blancMeuble);
  pave(porte, [0.08, 0.99], [2.05, 2.1], [p - 0.03, p], blancMeuble);
  for (const y of [0.25, 1.0, 1.85]) pave(porte, [0.11, 0.13], [y, y + 0.1], [p - 0.05, p - 0.04], metal, false);
  // Poignée en bec-de-cane
  cylindre(porte, 0.025, 0.025, 0.012, metal, [0.86, 1.02, p - 0.052], 20).rotation.x = Math.PI / 2;
  pave(porte, [0.74, 0.86], [1.012, 1.028], [p - 0.075, p - 0.06], metal);
  cylindre(porte, 0.008, 0.008, 0.02, metal, [0.86, 1.02, p - 0.065], 10).rotation.x = Math.PI / 2;
  cylindre(porte, 0.02, 0.025, 0.03, mat("#ede6da", { roughness: 0.6 }), [0.3, 0.015, p - 0.35], 16);

  const feuilleSol = objet(scene, "feuille");
  const quadrillage = texture(256, 320, (g) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 256, 320);
    g.strokeStyle = "#c9d4e6";
    for (let k = 0; k < 320; k += 10) {
      g.beginPath();
      g.moveTo(0, k);
      g.lineTo(256, k);
      g.stroke();
    }
    for (let k = 0; k < 256; k += 10) {
      g.beginPath();
      g.moveTo(k, 0);
      g.lineTo(k, 320);
      g.stroke();
    }
    g.strokeStyle = "#f28a3a";
    g.lineWidth = 8;
    g.strokeRect(0, 0, 256, 320);
  });
  const fe = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.27), new THREE.MeshStandardMaterial({ map: quadrillage, roughness: 0.9 }));
  fe.rotation.x = -Math.PI / 2;
  fe.rotation.z = 0.4;
  fe.position.set(1.25, 0.002, p - 0.5);
  feuilleSol.add(fe);

  // ——— Meuble en osier ———
  const panier = objet(scene, "panier");
  const osier = texture(256, 128, (g) => {
    g.fillStyle = "#b98d55";
    g.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 8)
      for (let x = 0; x < 256; x += 16) {
        g.fillStyle = (x / 16 + y / 8) % 2 ? "#d6ae74" : "#a37843";
        g.fillRect(x + ((y / 8) % 2) * 8, y, 12, 6);
      }
  });
  const osierM = new THREE.MeshStandardMaterial({ map: osier, roughness: 0.95 });
  pave(panier, [1.35, 1.85], [0, 0.66], [p - 0.36, p - 0.02], mat("#d8c3a0", { roughness: 0.8 }));
  for (let i = 0; i < 2; i++) pave(panier, [1.38, 1.82], [0.04 + i * 0.3, 0.3 + i * 0.3], [p - 0.38, p - 0.35], osierM);
  pave(panier, [1.4, 1.62], [0.66, 0.69], [p - 0.32, p - 0.06], mat("#3c5f8a", { roughness: 0.7 }));
  pave(panier, [1.42, 1.6], [0.69, 0.71], [p - 0.3, p - 0.08], mat("#e9e4da", { roughness: 0.8 }));

  // ——— Armoire : porte miroir coulissante, tiroirs, penderie ———
  const armoire = objet(scene, "armoire");
  const xFace = l - 0.6;
  pave(armoire, [xFace, l], [0, 2.36], [0.05, 0.07], blancMeuble);
  pave(armoire, [xFace, l], [0, 2.36], [1.53, 1.55], blancMeuble);
  pave(armoire, [xFace, l], [2.34, 2.36], [0.05, 1.55], blancMeuble);
  pave(armoire, [l - 0.02, l], [0, 2.36], [0.05, 1.55], blancMeuble);
  pave(armoire, [xFace + 0.02, l - 0.02], [0, 0.06], [0.07, 1.53], blancMeuble);
  pave(armoire, [xFace + 0.02, l - 0.02], [0.06, 2.34], [0.8, 0.82], blancMeuble);
  // Le miroir reflète vraiment la chambre.
  const miroir = new Reflector(new THREE.PlaneGeometry(0.7, 2.26), {
    clipBias: 0.003,
    textureWidth: 768,
    textureHeight: 2048,
    color: 0x9aa0a6,
  });
  miroir.position.set(xFace - 0.02, 1.18, 0.435);
  miroir.rotation.y = -Math.PI / 2;
  armoire.add(miroir);
  const alu = mat("#b9bcc0", { metalness: 0.9, roughness: 0.3 });
  pave(armoire, [xFace - 0.035, xFace - 0.015], [0.04, 2.32], [0.06, 0.09], alu);
  pave(armoire, [xFace - 0.035, xFace - 0.015], [0.04, 2.32], [0.78, 0.81], alu);
  for (const y of [0.04, 0.82, 1.6]) pave(armoire, [xFace - 0.035, xFace - 0.015], [y, y + 0.02], [0.06, 0.81], alu);
  pave(armoire, [xFace - 0.05, l], [2.32, 2.36], [0.05, 1.55], alu);
  pave(armoire, [xFace - 0.05, xFace - 0.03], [0, 0.03], [0.05, 1.55], alu);

  const tiroirs = objet(scene, "tiroirs");
  for (let i = 0; i < 4; i++) {
    const y = 0.08 + i * 0.17;
    const avance = i === 1 ? 0.06 : 0;
    pave(tiroirs, [xFace + 0.03 - avance, l - 0.04], [y, y + 0.155], [0.84, 1.5], mat("#fbfaf7", { roughness: 0.35 }));
    pave(tiroirs, [xFace + 0.024 - avance, xFace + 0.03 - avance], [y + 0.035, y + 0.12], [0.9, 1.44], mat("#9aa3ad", { transparent: true, opacity: 0.45, roughness: 0.1 }));
    for (let k = 0; k < 4; k++) pave(tiroirs, [xFace + 0.05, xFace + 0.25], [y + 0.02, y + 0.06], [0.92 + k * 0.13, 1.02 + k * 0.13], mat(["#2a2b30", "#c9c4ba", "#7a2c2c", "#3d4a6a"][(i + k) % 4], { roughness: 0.95 }), false);
  }

  const penderie = objet(scene, "penderie");
  pave(penderie, [xFace + 0.02, l - 0.02], [0.78, 0.8], [0.82, 1.53], blancMeuble);
  arrondi(penderie, [xFace + 0.06, l - 0.08], [0.8, 0.96], [1.12, 1.48], 0.03, noirMat);
  pave(penderie, [xFace + 0.06, l - 0.12], [0.8, 0.9], [0.86, 1.06], mat("#f2e27a", { roughness: 0.8 }));
  pave(penderie, [xFace + 0.06, l - 0.12], [0.8, 0.84], [0.86, 1.06], mat("#f0b8c8", { roughness: 0.8 }));
  pave(penderie, [xFace + 0.02, l - 0.02], [1.98, 2.0], [0.82, 1.53], blancMeuble);
  const tringle = cylindre(penderie, 0.012, 0.012, 0.7, metal, [l - 0.3, 1.9, 1.17], 10);
  tringle.rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const v = arrondi(penderie, [l - 0.52, l - 0.08], [1.05 + (i % 3) * 0.06, 1.86], [0.86 + i * 0.08, 0.9 + i * 0.08], 0.015, mat(i % 3 ? "#18191d" : "#2c2f3a", { roughness: 0.95 }));
    v.rotation.x = (i % 2 ? 1 : -1) * 0.05;
  }
  const cintre = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.002, 4, 3), mat("#d9d9d9", { metalness: 0.6 }));
  cintre.rotation.x = -Math.PI / 2;
  cintre.position.set(xFace - 0.1, 0.003, 1.75);
  penderie.add(cintre);

  // ——— Lit ———
  const lit = objet(scene, "lit");
  const xl0 = l - 0.95;
  arrondi(lit, [xl0, l - 0.02], [0.08, 0.3], [1.6, p - 0.04], 0.02, blancMeuble);
  arrondi(lit, [xl0 + 0.03, l - 0.05], [0.3, 0.45], [1.63, p - 0.08], 0.03, mat("#f3f1ee", { roughness: 0.9 }));
  arrondi(lit, [xl0, l - 0.02], [0.08, 0.82], [p - 0.07, p - 0.03], 0.06, blancMeuble);
  arrondi(lit, [xl0, l - 0.02], [0.08, 0.4], [1.58, 1.62], 0.02, blancMeuble);
  const couette = new RoundedBoxGeometry(1.0, 0.13, 1.7, 6, 0.05);
  const cp = couette.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i);
    const y = cp.getY(i);
    const z = cp.getZ(i);
    if (y > 0) cp.setY(i, y + Math.sin(z * 9 + x * 4) * 0.02 + Math.cos(x * 7 - z * 3) * 0.014);
    if (Math.abs(x) > 0.45) cp.setY(i, cp.getY(i) - 0.04);
  }
  couette.computeVertexNormals();
  const drap = new THREE.Mesh(couette, mat("#1c2236", { roughness: 0.97 }));
  drap.position.set(xl0 + 0.46, 0.5, 1.6 + 0.82);
  drap.castShadow = true;
  drap.receiveShadow = true;
  lit.add(drap);

  const oreiller = objet(scene, "oreiller");
  const o1 = arrondi(oreiller, [-0.32, 0.32], [-0.06, 0.06], [-0.22, 0.22], 0.06, mat("#232a40", { roughness: 0.97 }));
  o1.position.set(xl0 + 0.46, 0.51, p - 0.32);
  o1.rotation.y = 0.1;
  const o2 = arrondi(oreiller, [-0.14, 0.14], [-0.05, 0.05], [-0.18, 0.18], 0.05, mat("#efe8d8", { roughness: 0.97 }));
  o2.position.set(xl0 + 0.72, 0.57, p - 0.24);
  o2.rotation.set(0.3, 0.2, 0.2);
  pave(oreiller, [xl0 + 0.7, xl0 + 0.74], [0.6, 0.63], [p - 0.22, p - 0.2], mat("#d3202a"), false);

  const prises = objet(scene, "prises");
  for (const dz of [0, 0.085]) {
    arrondi(prises, [l - 0.014, l], [0.27, 0.35], [p - 0.62 + dz, p - 0.54 + dz], 0.008, mat("#f6f6f4", { roughness: 0.3 }));
    cylindre(prises, 0.022, 0.022, 0.004, mat("#e4e4e2"), [l - 0.016, 0.31, p - 0.58 + dz], 20).rotation.z = Math.PI / 2;
  }

  const gourde = objet(scene, "gourde");
  cylindre(gourde, 0.035, 0.035, 0.22, mat("#a71f2a", { metalness: 0.45, roughness: 0.35 }), [xl0 - 0.12, 0.11, p - 0.32], 24);
  cylindre(gourde, 0.026, 0.03, 0.04, noir, [xl0 - 0.12, 0.24, p - 0.32], 16);
  const anse = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.005, 6, 16, Math.PI), noir);
  anse.position.set(xl0 - 0.12, 0.26, p - 0.32);
  gourde.add(anse);

  const vetements = objet(scene, "vetements");
  for (let k = 0; k < 3; k++) {
    const v = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 1), noirMat);
    v.scale.set(1.3, 0.35, 1);
    v.position.set(xl0 - 0.3 + k * 0.08, 0.04 + k * 0.02, p - 0.65 + k * 0.08);
    v.rotation.y = k;
    v.castShadow = true;
    vetements.add(v);
  }

  const toteBag = objet(scene, "tote-bag");
  const imprime = texture(256, 256, (g) => {
    g.fillStyle = "#f4f2ee";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#d63a4a";
    g.lineWidth = 9;
    g.beginPath();
    for (let x = 20; x < 236; x += 6) g.lineTo(x, 110 + Math.sin(x / 9) * 22);
    g.stroke();
    g.beginPath();
    g.ellipse(90, 190, 30, 16, 0, 0, Math.PI * 2);
    g.stroke();
  });
  const tote = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.4), new THREE.MeshStandardMaterial({ map: imprime, roughness: 0.9, side: THREE.DoubleSide }));
  tote.rotation.x = -Math.PI / 2;
  tote.rotation.z = -0.3;
  tote.position.set(xl0 - 0.25, 0.006, 2.2);
  toteBag.add(tote);

  return murs;
}
