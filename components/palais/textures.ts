// Textures du palais mental, toutes dessinées par le code (aucune photo de l'élève :
// le dépôt est public).
import * as THREE from "three";
import { PIECE, alea, entre, grain, imageScannee, texture, toile } from "./outils";

/** Parquet en chêne, lames larges dans le sens de la pièce (vers la fenêtre). Couvre
 * 1,5 m × 1,8 m ; on le répète deux fois dans chaque sens. Renvoie couleur et relief. */
export function parquet() {
  const L = 1024;
  const H = 1229;
  const lames = 8;
  const larg = L / lames;
  // Chêne miel homogène (photos : ni damier ni lames pâles), tons resserrés.
  const tons = ["#a87443", "#b07a48", "#ac7745", "#b98250", "#b37d4b", "#a97546", "#b47f4c", "#ae7947"];
  const couleur = document.createElement("canvas");
  couleur.width = L;
  couleur.height = H;
  const relief = document.createElement("canvas");
  relief.width = L;
  relief.height = H;
  const g = couleur.getContext("2d")!;
  const r = relief.getContext("2d")!;
  r.fillStyle = "#808080";
  r.fillRect(0, 0, L, H);

  const segment = (x: number, y0: number, long: number) => {
    // Un morceau de lame (peut dépasser en bas : on le recopie en haut pour que ça se répète).
    for (const dy of [0, -H]) {
      const y = y0 + dy;
      if (y > H || y + long < 0) continue;
      g.save();
      g.beginPath();
      g.rect(x, y, larg, long);
      g.clip();
      const ton = tons[Math.floor(alea() * tons.length)];
      g.fillStyle = ton;
      g.fillRect(x, y, larg, long);
      // Dégradé léger le long de la lame
      const d = g.createLinearGradient(x, y, x + larg, y + long);
      d.addColorStop(0, "rgba(255,240,220,0.06)");
      d.addColorStop(1, "rgba(60,30,10,0.08)");
      g.fillStyle = d;
      g.fillRect(x, y, larg, long);
      // Fil du bois
      for (let k = 0; k < 34; k++) {
        const fx = x + alea() * larg;
        g.strokeStyle = alea() > 0.5 ? "rgba(90,52,22,0.16)" : "rgba(255,226,180,0.10)";
        g.lineWidth = 0.6 + alea() * 1.4;
        g.beginPath();
        g.moveTo(fx, y);
        const onde = 1 + alea() * 3;
        for (let t = 0; t <= long; t += 24) g.lineTo(fx + Math.sin(t / (60 + k * 3) + k) * onde, y + t);
        g.stroke();
      }
      // Dessin en « cathédrale »
      if (alea() > 0.45) {
        const cx = x + larg * entre(0.3, 0.7);
        const cy = y + long * entre(0.25, 0.75);
        for (let k = 0; k < 7; k++) {
          g.strokeStyle = `rgba(95,55,22,${0.08 + k * 0.012})`;
          g.lineWidth = 1.2;
          g.beginPath();
          g.ellipse(cx, cy, 6 + k * 6, 40 + k * 22, 0, Math.PI * 0.05, Math.PI * 0.95);
          g.stroke();
        }
      }
      // Nœuds
      const noeuds = alea() > 0.8 ? 1 : 0;
      for (let k = 0; k < noeuds; k++) {
        const nx = x + larg * entre(0.2, 0.8);
        const ny = y + long * entre(0.1, 0.9);
        const rn = entre(2, 4.5);
        for (let a = 4; a >= 0; a--) {
          g.fillStyle = `rgba(${95 + a * 14},${62 + a * 9},${32 + a * 5},${0.35 - a * 0.05})`;
          g.beginPath();
          g.ellipse(nx, ny, rn + a * 2.2, (rn + a * 2.2) * 1.6, 0, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = "rgba(70,44,22,0.55)";
        g.beginPath();
        g.ellipse(nx, ny, rn * 0.6, rn, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
      // Joints : chanfrein sombre dans la couleur, creux dans le relief.
      g.fillStyle = "rgba(40,22,8,0.55)";
      g.fillRect(x, y, 2, long);
      g.fillRect(x, y + long - 2, larg, 2);
      r.fillStyle = "#202020";
      r.fillRect(x, y, 2, long);
      r.fillRect(x, y + long - 2, larg, 2);
    }
  };
  for (let i = 0; i < lames; i++) {
    let y = alea() * H;
    let reste = H;
    while (reste > 0) {
      // Lames de 1,2 à 1,8 m
      const long = Math.min(reste, entre(800, 1229));
      segment(i * larg, y, long);
      y = (y + long) % H;
      reste -= long;
    }
  }
  // Rayures fines et traces d'usage, surtout dans le sens des lames
  for (let k = 0; k < 140; k++) {
    const x = alea() * L;
    const y = alea() * H;
    const long = entre(12, 120);
    const a = Math.PI / 2 + entre(-0.35, 0.35) + (alea() > 0.85 ? entre(-1.2, 1.2) : 0);
    g.strokeStyle = alea() > 0.3 ? `rgba(255,236,205,${entre(0.06, 0.16)})` : `rgba(60,34,14,${entre(0.06, 0.14)})`;
    g.lineWidth = entre(0.4, 1.1);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long);
    g.stroke();
  }
  // Grain fin dans le relief
  const img = r.getImageData(0, 0, L, H);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = img.data[i] + (alea() - 0.5) * 18;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
  }
  r.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(couleur);
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(relief);
  for (const t of [map, bump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    // 8 lames sur la largeur de la texture : lames de 19 cm.
    t.repeat.set(PIECE.l / (lames * 0.19), PIECE.p / ((H / L) * lames * 0.19));
    t.anisotropy = 8;
  }
  return { map, bump };
}

/** Plateau du bureau : bois massif couleur miel, en bandes, avec des veines sombres. */
/**
 * Plateau en lamellé-collé (photos : lames de 4 à 8 cm sur toute la longueur, vernis ambre) fait du
 * placage de chêne scanné : chaque lame prend un morceau différent du scan, tourné pour que le fil
 * suive la lame, et un ton un peu différent. Toile : longueur du plateau en x, profondeur en y.
 */
function lamelles(scan: HTMLImageElement) {
  // Le scan couvre 1,83 m ; le plateau fait 1,67 × 0,62 m.
  const parM = scan.width / 1.83;
  return texture(2048, 512, (g, L, H) => {
    const mY = 0.62 / H;
    let y = 0;
    while (y < H) {
      const b = Math.min(H - y, Math.round(entre(0.042, 0.078) / mY));
      // Morceau du scan : hauteur = longueur du plateau (fil vertical dans le scan), largeur = la lame.
      const sw = (b * mY) * parM;
      const sh = 1.67 * parM;
      const sx = alea() * (scan.width - sw);
      const sy = alea() * Math.max(1, scan.height - sh);
      g.save();
      g.translate(0, y + b);
      g.rotate(-Math.PI / 2);
      // Après rotation : x de la toile = −y local ; on dessine le morceau sur b (hauteur) × L (longueur).
      g.drawImage(scan, sx, sy, sw, Math.min(sh, scan.height), 0, 0, b, L);
      g.restore();
      // Ton de la lame : ambre-brun des photos, chaque lame un peu plus claire ou plus sombre.
      const k = entre(0.9, 1.08);
      g.globalCompositeOperation = "multiply";
      g.fillStyle = `rgb(${Math.round(214 * k)},${Math.round(162 * k)},${Math.round(96 * k)})`;
      g.fillRect(0, y, L, b);
      g.globalCompositeOperation = "source-over";
      // Joint de colle entre deux lames, à peine visible
      g.fillStyle = "rgba(50,28,10,0.32)";
      g.fillRect(0, y, L, 1);
      y += b;
    }
  });
}

export function boisMiel() {
  const scan = imageScannee("bois-bureau-couleur");
  if (scan) return lamelles(scan);
  return texture(2048, 512, (g, L, H) => {
    let y = 0;
    while (y < H) {
      const b = entre(28, 70);
      // Ambre-brun (photos) : 30 % plus sombre que le miel d'avant.
      const ton = ["#a5682f", "#97602b", "#ad7136", "#8a5626", "#a26a32", "#93592a"][Math.floor(alea() * 6)];
      g.fillStyle = ton;
      g.fillRect(0, y, L, b);
      for (let k = 0; k < 16; k++) {
        const fy = y + alea() * b;
        g.strokeStyle = alea() > 0.4 ? `rgba(80,40,14,${entre(0.1, 0.3)})` : "rgba(255,220,170,0.12)";
        g.lineWidth = entre(0.5, 2.2);
        g.beginPath();
        g.moveTo(0, fy);
        for (let x = 0; x <= L; x += 32) g.lineTo(x, fy + Math.sin(x / entre(90, 200) + k) * entre(0.5, 3));
        g.stroke();
      }
      // Veines sombres de l'acacia
      if (alea() > 0.5) {
        const x0 = alea() * L;
        const d = g.createLinearGradient(x0 - 300, 0, x0 + 300, 0);
        d.addColorStop(0, "rgba(70,34,12,0)");
        d.addColorStop(0.5, `rgba(70,34,12,${entre(0.25, 0.5)})`);
        d.addColorStop(1, "rgba(70,34,12,0)");
        g.fillStyle = d;
        g.fillRect(x0 - 300, y, 600, b);
      }
      g.fillStyle = "rgba(60,30,10,0.25)";
      g.fillRect(0, y, L, 1);
      y += b;
    }
  });
}

/** Relief très fin d'un mur peint (se répète). */
export function platre() {
  // Grain fin, puis des ondulations douces et irrégulières de plusieurs tailles, raccordées aux
  // bords (aucune trame régulière ni couture visible de près).
  const t = texture(
    512,
    512,
    (g, l, h) => {
      grain(g, l, h, 128, 16, 1);
      for (let k = 0; k < 700; k++) {
        const x = alea() * l;
        const y = alea() * h;
        const r = entre(4, 46);
        const clair = alea() > 0.5;
        for (const dx of [-l, 0, l])
          for (const dy of [-h, 0, h]) {
            const cx = x + dx;
            const cy = y + dy;
            if (cx + r < 0 || cx - r > l || cy + r < 0 || cy - r > h) continue;
            const d = g.createRadialGradient(cx, cy, 0, cx, cy, r);
            const c = clair ? "255,255,255" : "0,0,0";
            d.addColorStop(0, `rgba(${c},${entre(0.025, 0.07)})`);
            d.addColorStop(1, `rgba(${c},0)`);
            g.fillStyle = d;
            g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
          }
      }
    },
    false,
  );
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Trame de tissu (rideaux, couette), en relief. */
export function trame(serre = 4) {
  const t = texture(
    128,
    128,
    (g, l, h) => {
      g.fillStyle = "#808080";
      g.fillRect(0, 0, l, h);
      for (let y = 0; y < h; y += serre) {
        g.fillStyle = `rgba(0,0,0,${entre(0.1, 0.25)})`;
        g.fillRect(0, y, l, 1);
      }
      for (let x = 0; x < l; x += serre) {
        g.fillStyle = `rgba(255,255,255,${entre(0.05, 0.15)})`;
        g.fillRect(x, 0, 1, h);
      }
    },
    false,
  );
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Osier tressé. */
export function osier() {
  const t = texture(256, 256, (g, l, h) => {
    g.fillStyle = "#7a5530";
    g.fillRect(0, 0, l, h);
    const pas = 16;
    for (let y = 0; y < h; y += pas / 2)
      for (let x = 0; x < l; x += pas) {
        const decal = (y / (pas / 2)) % 2 ? pas / 2 : 0;
        const d = g.createLinearGradient(x + decal, y, x + decal, y + pas / 2);
        d.addColorStop(0, "#c9a06a");
        d.addColorStop(0.5, "#e2be86");
        d.addColorStop(1, "#a37a48");
        g.fillStyle = d;
        g.beginPath();
        g.ellipse(x + decal + pas / 2, y + pas / 4, pas / 2 - 1, pas / 4 - 0.5, 0, 0, Math.PI * 2);
        g.fill();
      }
    for (let x = 0; x < l; x += pas) {
      g.fillStyle = "rgba(90,60,30,0.35)";
      g.fillRect(x, 0, 2, h);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Immeubles d'en face (style haussmannien, toits en zinc, lucarnes) et ciel. 12 m × 9 m. */
export function villeEnFace() {
  return texture(2048, 1536, (g, L, H) => {
    const m = L / 12; // pixels par mètre
    const ciel = g.createLinearGradient(0, 0, 0, H * 0.5);
    ciel.addColorStop(0, "#c3cbd2");
    ciel.addColorStop(1, "#e9ebec");
    g.fillStyle = ciel;
    g.fillRect(0, 0, L, H);
    // Nuages doux
    for (let k = 0; k < 14; k++) {
      const cx = alea() * L;
      const cy = alea() * H * 0.22;
      const d = g.createRadialGradient(cx, cy, 0, cx, cy, entre(80, 220));
      d.addColorStop(0, "rgba(255,255,255,0.7)");
      d.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = d;
      g.fillRect(cx - 230, cy - 230, 460, 460);
    }
    // Immeuble lointain à gauche
    g.fillStyle = "#cfc4b2";
    g.fillRect(0, H * 0.33, L * 0.18, H);
    g.fillStyle = "#7d8790";
    g.fillRect(0, H * 0.29, L * 0.2, H * 0.05);
    const toit = H * 0.36;
    // Toit en zinc (brisis) avec lucarnes
    g.fillStyle = "#8d98a3";
    g.beginPath();
    g.moveTo(L * 0.12, toit + 1.6 * m);
    g.lineTo(L * 0.16, toit);
    g.lineTo(L * 0.96, toit);
    g.lineTo(L, toit + 1.6 * m);
    g.closePath();
    g.fill();
    for (let x = L * 0.16; x < L; x += 18) {
      g.fillStyle = "rgba(60,70,80,0.18)";
      g.fillRect(x, toit, 2, 1.6 * m);
    }
    // Souches de cheminée
    for (const cx of [0.22, 0.27, 0.55, 0.6, 0.83]) {
      g.fillStyle = "#c2876a";
      g.fillRect(L * cx, toit - 1.1 * m, 0.45 * m, 1.1 * m);
      g.fillStyle = "#a96a4e";
      g.fillRect(L * cx, toit - 1.1 * m, 0.45 * m, 0.12 * m);
      for (let k = 0; k < 3; k++) {
        g.fillStyle = "#b5714f";
        g.fillRect(L * cx + 0.05 * m + k * 0.13 * m, toit - 1.45 * m, 0.09 * m, 0.35 * m);
      }
    }
    // Lucarnes
    for (const cx of [0.25, 0.42, 0.58, 0.75, 0.9]) {
      const x = L * cx;
      const y = toit + 0.2 * m;
      g.fillStyle = "#ece4d5";
      g.beginPath();
      g.moveTo(x - 0.1 * m, y + 1.4 * m);
      g.lineTo(x - 0.1 * m, y + 0.3 * m);
      g.lineTo(x + 0.45 * m, y - 0.15 * m);
      g.lineTo(x + 1.0 * m, y + 0.3 * m);
      g.lineTo(x + 1.0 * m, y + 1.4 * m);
      g.closePath();
      g.fill();
      g.fillStyle = "#3f4851";
      g.fillRect(x + 0.08 * m, y + 0.45 * m, 0.74 * m, 0.95 * m);
      g.fillStyle = "#f2efe8";
      g.fillRect(x + 0.42 * m, y + 0.45 * m, 0.06 * m, 0.95 * m);
      // garde-corps de la lucarne
      g.strokeStyle = "#1d2024";
      g.lineWidth = 2;
      g.strokeRect(x + 0.02 * m, y + 1.05 * m, 0.86 * m, 0.35 * m);
      for (let k = 0; k < 10; k++) {
        g.beginPath();
        g.moveTo(x + 0.02 * m + k * 0.086 * m, y + 1.05 * m);
        g.lineTo(x + 0.02 * m + k * 0.086 * m, y + 1.4 * m);
        g.stroke();
      }
    }
    // Corniche
    const corniche = toit + 1.6 * m;
    g.fillStyle = "#d6cab4";
    g.fillRect(L * 0.12, corniche, L, 0.25 * m);
    g.fillStyle = "rgba(0,0,0,0.12)";
    g.fillRect(L * 0.12, corniche + 0.25 * m, L, 0.08 * m);
    // Façade en pierre de taille
    g.fillStyle = "#e6dbc6";
    g.fillRect(L * 0.12, corniche + 0.33 * m, L, H);
    for (let y = corniche + 0.33 * m; y < H; y += 0.35 * m) {
      g.fillStyle = "rgba(140,120,90,0.15)";
      g.fillRect(L * 0.12, y, L, 1.5);
    }
    // Étages : fenêtres à balconnets et balcon filant
    for (let etage = 0; etage < 3; etage++) {
      const y = corniche + 0.8 * m + etage * 3.0 * m;
      for (const cx of [0.2, 0.37, 0.54, 0.71, 0.88]) {
        const x = L * cx;
        g.fillStyle = "#f1ebde";
        g.fillRect(x - 0.12 * m, y - 0.15 * m, 1.24 * m, 2.45 * m);
        g.fillStyle = "#5a636c";
        g.fillRect(x, y, 1.0 * m, 2.1 * m);
        const reflet = g.createLinearGradient(x, y, x + m, y + 2 * m);
        reflet.addColorStop(0, "rgba(255,255,255,0.25)");
        reflet.addColorStop(0.5, "rgba(255,255,255,0)");
        g.fillStyle = reflet;
        g.fillRect(x, y, 1.0 * m, 2.1 * m);
        g.fillStyle = "#f3f0ea";
        g.fillRect(x + 0.47 * m, y, 0.06 * m, 2.1 * m);
        g.fillRect(x, y + 0.7 * m, 1.0 * m, 0.05 * m);
        g.fillRect(x, y + 1.4 * m, 1.0 * m, 0.05 * m);
        // Persiennes repliées
        g.fillStyle = "#e9e3d6";
        g.fillRect(x - 0.12 * m, y, 0.1 * m, 2.1 * m);
        g.fillRect(x + 1.02 * m, y, 0.1 * m, 2.1 * m);
        // Garde-corps en fer forgé
        g.strokeStyle = "#1c1f23";
        g.lineWidth = 2.5;
        const gy = y + 1.45 * m;
        g.strokeRect(x - 0.05 * m, gy, 1.1 * m, 0.62 * m);
        for (let k = 0; k < 7; k++) {
          g.beginPath();
          g.arc(x + 0.08 * m + k * 0.15 * m, gy + 0.3 * m, 0.06 * m, 0, Math.PI * 2);
          g.stroke();
        }
      }
      if (etage === 1) {
        g.fillStyle = "#cdbfa6";
        g.fillRect(L * 0.12, y + 2.1 * m, L, 0.15 * m);
      }
    }
  });
}

/** Version courte de la vue, collée derrière la fenêtre pour la vue d'ensemble. */
export function vueProche() {
  return texture(1024, 1024, (g, L, H) => {
    const ciel = g.createLinearGradient(0, 0, 0, H * 0.3);
    ciel.addColorStop(0, "#c8cfd5");
    ciel.addColorStop(1, "#eaeced");
    g.fillStyle = ciel;
    g.fillRect(0, 0, L, H);
    g.fillStyle = "#8d98a3";
    g.beginPath();
    g.moveTo(0, H * 0.36);
    g.lineTo(L * 0.08, H * 0.22);
    g.lineTo(L * 0.92, H * 0.22);
    g.lineTo(L, H * 0.36);
    g.closePath();
    g.fill();
    for (const cx of [0.2, 0.62]) {
      g.fillStyle = "#c2876a";
      g.fillRect(L * cx, H * 0.14, 40, 80);
    }
    g.fillStyle = "#e6dbc6";
    g.fillRect(0, H * 0.36, L, H);
    for (const cx of [0.12, 0.42, 0.72]) {
      g.fillStyle = "#5a636c";
      g.fillRect(L * cx, H * 0.45, 170, 340);
      g.fillStyle = "#f3f0ea";
      g.fillRect(L * cx + 82, H * 0.45, 8, 340);
      g.strokeStyle = "#1c1f23";
      g.lineWidth = 4;
      g.strokeRect(L * cx - 8, H * 0.45 + 230, 186, 100);
    }
  });
}

/** Affiche de voyage de Porquerolles : pins, crique turquoise, rocher rose, titre manuscrit. */
export function affichePorquerolles() {
  return texture(600, 840, (g, L, H) => {
    const ciel = g.createLinearGradient(0, 0, 0, H * 0.34);
    ciel.addColorStop(0, "#4fa6dc");
    ciel.addColorStop(1, "#bfe2f1");
    g.fillStyle = ciel;
    g.fillRect(0, 0, L, H);
    // Mer au loin
    g.fillStyle = "#2f8fc7";
    g.fillRect(0, H * 0.3, L, H * 0.5);
    // Rocher rose et cap
    g.fillStyle = "#d9858a";
    g.beginPath();
    g.moveTo(L * 0.55, H * 0.3);
    g.quadraticCurveTo(L * 0.8, H * 0.06, L, H * 0.1);
    g.lineTo(L, H * 0.3);
    g.closePath();
    g.fill();
    g.fillStyle = "#24543a";
    g.beginPath();
    g.moveTo(L * 0.3, H * 0.31);
    g.quadraticCurveTo(L * 0.6, H * 0.2, L, H * 0.22);
    g.lineTo(L, H * 0.33);
    g.closePath();
    g.fill();
    g.fillStyle = "#6c4f7d";
    g.beginPath();
    g.moveTo(L * 0.42, H * 0.305);
    g.lineTo(L * 0.55, H * 0.27);
    g.lineTo(L * 0.66, H * 0.3);
    g.closePath();
    g.fill();
    // Crique turquoise
    const crique = g.createRadialGradient(L * 0.5, H * 0.62, 20, L * 0.5, H * 0.6, L * 0.6);
    crique.addColorStop(0, "#7fe0e0");
    crique.addColorStop(0.6, "#38b0cf");
    crique.addColorStop(1, "#2a86bb");
    g.fillStyle = crique;
    g.beginPath();
    g.ellipse(L * 0.5, H * 0.62, L * 0.42, H * 0.22, 0, 0, Math.PI * 2);
    g.fill();
    // Plage de sable et rochers
    g.fillStyle = "#ead8a8";
    g.beginPath();
    g.moveTo(0, H * 0.8);
    g.quadraticCurveTo(L * 0.4, H * 0.7, L * 0.78, H * 0.77);
    g.lineTo(L, H * 0.74);
    g.lineTo(L, H);
    g.lineTo(0, H);
    g.fill();
    g.fillStyle = "#b87b52";
    g.beginPath();
    g.moveTo(L * 0.62, H * 0.86);
    g.quadraticCurveTo(L * 0.85, H * 0.7, L, H * 0.72);
    g.lineTo(L, H * 0.9);
    g.closePath();
    g.fill();
    // Petits personnages sur la plage
    for (let k = 0; k < 6; k++) {
      g.fillStyle = ["#d9534f", "#ffffff", "#2c3e50", "#f0ad4e"][k % 4];
      g.fillRect(L * (0.2 + k * 0.07), H * (0.765 + (k % 2) * 0.01), 4, 9);
    }
    // Deux pins parasols
    const pin = (x: number, y: number, r: number, sens: number) => {
      g.strokeStyle = "#3b2a1c";
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(x + sens * r * 0.2, H * 0.98);
      g.quadraticCurveTo(x - sens * r * 0.4, y + r, x, y);
      g.stroke();
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(x, y + r * 0.4);
      g.lineTo(x + sens * r * 0.8, y + r * 0.1);
      g.stroke();
      for (const [dx, dy, rr] of [
        [0, 0, 1],
        [0.9, 0.25, 0.75],
        [-0.7, 0.2, 0.7],
        [0.4, -0.35, 0.65],
        [-0.3, -0.3, 0.6],
      ]) {
        const cx = x + dx * r * sens;
        const cy = y + dy * r;
        g.fillStyle = "#5e8a32";
        g.beginPath();
        g.ellipse(cx, cy, r * rr, r * rr * 0.45, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#86ad45";
        g.beginPath();
        g.ellipse(cx - r * 0.1, cy - r * rr * 0.12, r * rr * 0.7, r * rr * 0.25, 0, 0, Math.PI * 2);
        g.fill();
      }
    };
    pin(L * 0.16, H * 0.42, 95, 1);
    pin(L * 0.8, H * 0.5, 85, -1);
    pin(L * 0.12, H * 0.64, 70, 1);
    // Bandeau et titre
    g.fillStyle = "#1e3f78";
    g.fillRect(0, H * 0.86, L, H * 0.14);
    g.fillStyle = "#ffffff";
    g.font = "italic 600 76px 'Caveat', 'Brush Script MT', cursive";
    g.textBaseline = "middle";
    g.fillText("Porquerolles", L * 0.08, H * 0.93, L * 0.84);
    g.font = "600 16px Arial";
    g.fillText("ÎLES D'HYÈRES · VAR", L * 0.3, H * 0.98, L * 0.4);
  });
}

/** Écran : un stand de tir de jeu vidéo, couleurs chaudes, sans logo. */
export function ecranJeu() {
  return texture(960, 540, (g, L, H) => {
    const fond = g.createLinearGradient(0, 0, 0, H);
    fond.addColorStop(0, "#f7c56c");
    fond.addColorStop(1, "#c7843c");
    g.fillStyle = fond;
    g.fillRect(0, 0, L, H);
    // Sol et murs du stand
    g.fillStyle = "#e0a75a";
    g.beginPath();
    g.moveTo(0, H * 0.62);
    g.lineTo(L, H * 0.62);
    g.lineTo(L, H);
    g.lineTo(0, H);
    g.fill();
    g.fillStyle = "#f2c47c";
    g.fillRect(L * 0.18, H * 0.2, L * 0.64, H * 0.42);
    // Poutres en bois
    g.fillStyle = "#8a4f25";
    for (const x of [0.22, 0.5, 0.76]) g.fillRect(L * x, H * 0.08, 22, H * 0.56);
    g.fillRect(L * 0.1, H * 0.12, L * 0.8, 18);
    // Panneaux
    g.fillStyle = "#e8c690";
    g.fillRect(L * 0.32, H * 0.3, 90, 70);
    g.fillRect(L * 0.6, H * 0.32, 80, 60);
    // Vitraux violets
    g.fillStyle = "#6d63c9";
    g.fillRect(L * 0.06, H * 0.3, 26, 60);
    g.fillRect(L * 0.11, H * 0.3, 26, 60);
    // Cibles robots
    const robot = (x: number, y: number, s: number) => {
      g.fillStyle = "#3fb6c9";
      g.fillRect(x - 8 * s, y, 16 * s, 34 * s);
      g.fillStyle = "#24306a";
      g.fillRect(x - 6 * s, y - 12 * s, 12 * s, 12 * s);
      g.fillRect(x - 10 * s, y + 34 * s, 7 * s, 26 * s);
      g.fillRect(x + 3 * s, y + 34 * s, 7 * s, 26 * s);
    };
    robot(L * 0.3, H * 0.52, 2.2);
    robot(L * 0.66, H * 0.5, 1.6);
    robot(L * 0.83, H * 0.47, 1.2);
    // Arme au premier plan, à droite
    g.fillStyle = "#2a3a8a";
    g.beginPath();
    g.moveTo(L * 0.62, H);
    g.lineTo(L * 0.72, H * 0.72);
    g.lineTo(L * 0.9, H * 0.68);
    g.lineTo(L, H * 0.8);
    g.lineTo(L, H);
    g.closePath();
    g.fill();
    g.strokeStyle = "#7fd6ff";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(L * 0.7, H * 0.95);
    g.bezierCurveTo(L * 0.76, H * 0.7, L * 0.86, H * 0.9, L * 0.95, H * 0.74);
    g.stroke();
    g.strokeStyle = "#ff5b7a";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(L * 0.74, H * 0.98);
    g.bezierCurveTo(L * 0.8, H * 0.8, L * 0.88, H * 0.95, L * 0.98, H * 0.82);
    g.stroke();
    // Interface : scores, barre de vie, munitions
    g.fillStyle = "rgba(40,60,140,0.85)";
    g.fillRect(L * 0.38, 12, L * 0.24, 46);
    g.fillStyle = "#ffffff";
    g.font = "bold 34px Arial";
    g.textBaseline = "middle";
    g.fillText("00", L * 0.41, 36);
    g.fillText("00", L * 0.54, 36);
    g.fillStyle = "#e04a5a";
    g.fillRect(L * 0.62, 18, L * 0.2, 12);
    g.fillStyle = "#4ae07a";
    g.fillRect(L * 0.18, 18, L * 0.2, 12);
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.font = "bold 22px Arial";
    g.fillText("100", L * 0.04, H * 0.94);
    g.fillText("25 / 75", L * 0.52, H * 0.94);
    g.fillStyle = "rgba(20,20,30,0.55)";
    g.fillRect(L * 0.02, H * 0.4, 130, 46);
    g.fillStyle = "#ffffff";
    g.font = "16px Arial";
    g.fillText("Entraînement", L * 0.03, H * 0.43);
    // Viseur
    g.strokeStyle = "#7fffb0";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(L / 2 - 10, H / 2);
    g.lineTo(L / 2 + 10, H / 2);
    g.moveTo(L / 2, H / 2 - 10);
    g.lineTo(L / 2, H / 2 + 10);
    g.stroke();
  });
}

/** Une case de couvercle de boîte de cartes (dessin au trait, sans personnage reconnaissable). */
export function dessinCouvercle(a: string, b: string, trait: string, motif: number) {
  return (g: CanvasRenderingContext2D, L: number, H: number) => {
    const d = g.createLinearGradient(0, 0, L, H);
    d.addColorStop(0, a);
    d.addColorStop(1, b);
    g.fillStyle = d;
    g.fillRect(0, 0, L, H);
    // Rayons ou motif géométrique de fond
    g.globalAlpha = 0.3;
    g.strokeStyle = trait;
    g.lineWidth = 2;
    if (motif % 2 === 0) {
      for (let k = 0; k < 14; k++) {
        g.beginPath();
        g.moveTo(L / 2, H * 0.45);
        const ang = (k / 14) * Math.PI * 2;
        g.lineTo(L / 2 + Math.cos(ang) * L, H * 0.45 + Math.sin(ang) * L);
        g.stroke();
      }
    } else {
      for (let y = 0; y < H; y += 22)
        for (let x = (y / 22) % 2 ? 11 : 0; x < L; x += 22) {
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + 11, y + 19);
          g.lineTo(x - 11, y + 19);
          g.closePath();
          g.stroke();
        }
    }
    g.globalAlpha = 1;
    // Emblème au trait, différent pour chaque boîte
    g.strokeStyle = trait;
    g.fillStyle = trait;
    g.lineWidth = 4;
    g.lineJoin = "round";
    g.lineCap = "round";
    const cx = L * 0.5;
    const cy = H * 0.4;
    const r = Math.min(L, H) * 0.24;
    g.beginPath();
    switch (motif % 8) {
      case 0: // étoile
        for (let k = 0; k < 10; k++) {
          const a = -Math.PI / 2 + (k * Math.PI) / 5;
          const rr = k % 2 ? r * 0.45 : r;
          g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
        g.closePath();
        break;
      case 1: // éclair
        g.moveTo(cx + r * 0.2, cy - r);
        g.lineTo(cx - r * 0.5, cy + r * 0.1);
        g.lineTo(cx, cy + r * 0.1);
        g.lineTo(cx - r * 0.25, cy + r);
        g.lineTo(cx + r * 0.55, cy - r * 0.15);
        g.lineTo(cx + r * 0.05, cy - r * 0.15);
        g.closePath();
        break;
      case 2: // flamme
        g.moveTo(cx, cy - r);
        g.bezierCurveTo(cx + r * 0.9, cy - r * 0.1, cx + r * 0.7, cy + r, cx, cy + r);
        g.bezierCurveTo(cx - r * 0.7, cy + r, cx - r * 0.9, cy, cx - r * 0.2, cy - r * 0.3);
        g.bezierCurveTo(cx - r * 0.1, cy, cx + r * 0.1, cy - r * 0.5, cx, cy - r);
        break;
      case 3: // feuille
        g.moveTo(cx - r, cy + r * 0.6);
        g.quadraticCurveTo(cx - r * 0.6, cy - r, cx + r, cy - r * 0.7);
        g.quadraticCurveTo(cx + r * 0.6, cy + r * 0.9, cx - r, cy + r * 0.6);
        g.moveTo(cx - r, cy + r * 0.6);
        g.lineTo(cx + r * 0.4, cy - r * 0.3);
        break;
      case 4: // goutte
        g.moveTo(cx, cy - r);
        g.bezierCurveTo(cx + r * 0.2, cy - r * 0.4, cx + r * 0.8, cy, cx + r * 0.75, cy + r * 0.4);
        g.arc(cx, cy + r * 0.4, r * 0.75, 0, Math.PI);
        g.bezierCurveTo(cx - r * 0.8, cy, cx - r * 0.2, cy - r * 0.4, cx, cy - r);
        break;
      case 5: // croissant
        g.arc(cx, cy, r, Math.PI * 0.3, Math.PI * 1.7);
        g.arc(cx + r * 0.45, cy, r * 0.75, Math.PI * 1.55, Math.PI * 0.45, true);
        g.closePath();
        break;
      case 6: // cristal
        g.moveTo(cx, cy - r);
        g.lineTo(cx + r * 0.6, cy - r * 0.2);
        g.lineTo(cx + r * 0.3, cy + r);
        g.lineTo(cx - r * 0.3, cy + r);
        g.lineTo(cx - r * 0.6, cy - r * 0.2);
        g.closePath();
        g.moveTo(cx - r * 0.6, cy - r * 0.2);
        g.lineTo(cx + r * 0.6, cy - r * 0.2);
        g.moveTo(cx, cy - r);
        g.lineTo(cx, cy + r);
        break;
      default: // spirale de vent
        for (let k = 0; k < 60; k++) {
          const a = k * 0.2;
          const rr = r * (0.1 + k / 60);
          g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
    }
    g.globalAlpha = 0.25;
    g.fill();
    g.globalAlpha = 1;
    g.stroke();
    // Bas noir en pointe (la boîte en dessous)
    g.fillStyle = "#141518";
    g.beginPath();
    g.moveTo(0, H);
    g.lineTo(0, H * 0.74);
    g.lineTo(L * 0.5, H * 0.88);
    g.lineTo(L, H * 0.74);
    g.lineTo(L, H);
    g.closePath();
    g.fill();
    // Liseré doré
    g.strokeStyle = "rgba(230,200,120,0.8)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, H * 0.74);
    g.lineTo(L * 0.5, H * 0.88);
    g.lineTo(L, H * 0.74);
    g.stroke();
  };
}

/** Carton (dos de cahier, plaque appuyée au mur). */
export function carton() {
  return texture(256, 256, (g, l, h) => {
    grain(g, l, h, 150, 30, 2);
    g.globalCompositeOperation = "multiply";
    g.fillStyle = "#c9a477";
    g.fillRect(0, 0, l, h);
    g.globalCompositeOperation = "source-over";
    for (let x = 0; x < l; x += 9) {
      g.fillStyle = "rgba(120,80,40,0.08)";
      g.fillRect(x, 0, 3, h);
    }
  });
}

/** Petites étiquettes et visuels : canevas libres. */
export const canevas = toile;

/**
 * Carte de normales de papier plissé à arêtes vives (suspension et lampe boule, juge A tour 11) : des segments
 * droits, chacun une crête ou un creux au profil en toit (pente qui change net sur la ligne du pli), de toutes
 * les directions mais plutôt parallèles aux nervures (`biais` : part des plis horizontaux). Une tuile se répète
 * sans couture. `nombre` segments de `long` (fraction de tuile, mini et maxi).
 */
export function plisPapier(nombre = 280, long: [number, number] = [0.09, 0.26], biais = 0.5, N = 512) {
  const h = new Float32Array(N * N);
  let germe = 7331;
  const hasard = () => (germe = (germe * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < nombre; k++) {
    const x0 = hasard() * N;
    const y0 = hasard() * N;
    const angle = hasard() < biais ? (hasard() - 0.5) * 0.5 : hasard() * Math.PI;
    const L = (long[0] + hasard() * (long[1] - long[0])) * N;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const w = 2.5 + hasard() * 3.5; // demi-largeur du toit, en pixels
    const a = (hasard() < 0.55 ? 1 : -1) * (0.5 + hasard() * 0.5);
    const xmin = Math.floor(Math.min(x0, x0 + dx * L) - w - 1);
    const xmax = Math.ceil(Math.max(x0, x0 + dx * L) + w + 1);
    const ymin = Math.floor(Math.min(y0, y0 + dy * L) - w - 1);
    const ymax = Math.ceil(Math.max(y0, y0 + dy * L) + w + 1);
    for (let y = ymin; y <= ymax; y++)
      for (let x = xmin; x <= xmax; x++) {
        const px = x - x0;
        const py = y - y0;
        const t = Math.max(0, Math.min(L, px * dx + py * dy));
        const d = Math.hypot(px - dx * t, py - dy * t);
        if (d >= w) continue;
        // Le pli s'efface vers ses deux bouts (sur 25 % de sa longueur)
        const bout = Math.min(1, Math.min(t, L - t) / (0.25 * L));
        h[((y % N) + N) % N * N + (((x % N) + N) % N)] += a * (1 - d / w) * bout;
      }
  }
  const t = texture(
    N,
    N,
    (g) => {
      const img = g.createImageData(N, N);
      const H = (i: number, j: number) => h[((j + N) % N) * N + ((i + N) % N)];
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const ex = (H(i + 1, j) - H(i - 1, j)) * 1.2;
          const ey = (H(i, j + 1) - H(i, j - 1)) * 1.2;
          const n = Math.hypot(ex, ey, 1);
          const q = (j * N + i) * 4;
          img.data[q] = (-ex / n) * 127 + 128;
          img.data[q + 1] = (ey / n) * 127 + 128;
          img.data[q + 2] = (1 / n) * 127 + 128;
          img.data[q + 3] = 255;
        }
      g.putImageData(img, 0, 0);
    },
    false,
  );
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/**
 * Grain de la peinture mate des murs (tour 16) : bruit blanc pur, sans taches ni ondulations, 128 × 128 (une case de
 * 2,5 mm une fois posé). Hasard local : ne décale pas la suite d'`alea()`.
 */
export function grainPeinture() {
  let germe = 90210;
  const hasard = () => (germe = (germe * 9301 + 49297) % 233280) / 233280;
  const t = texture(
    128,
    128,
    (g, l, h) => {
      const img = g.createImageData(l, h);
      for (let i = 0; i < l * h; i++) {
        const v = Math.round(hasard() * 255);
        img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
        img.data[i * 4 + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    },
    false,
  );
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
