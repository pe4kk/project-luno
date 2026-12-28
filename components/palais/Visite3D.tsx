"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { LightProbeGridWebGL } from "three/examples/jsm/lighting/LightProbeGridWebGL.js";
import { ChevronDown, ChevronLeft, ChevronRight, Expand, Footprints, Gauge, Maximize2, Rotate3d, Shrink, X } from "lucide-react";
import { useSynchro } from "@/lib/synchro";
import { lienFichier } from "@/lib/liens";
import { construireChambre, OBJETS, PIECE, type Chambre } from "./scene-chambre";
import { FENETRE } from "./chambre-structure";
import { SPOT_JOUR } from "./chambre-ao";
import { appliquerPhotos, chargerPhotos } from "./photos";
import { parTranches, prochaineImage, rythme } from "./tranches";
import { chargerLumiereMurs, chargerSondes, posemetre, lampesSansDiffus } from "./lumiere-murs";
import { bruitDeCapteur, courbeDeTelephone, ombresSansGrain, prechargerMatieres, reglerDetail, sansRefletDuSpot } from "./outils";
import { prechargerModeles } from "./modeles";
import { Manette } from "./Manette";

/** Milieu de la vitre. */
const X_FENETRE = (FENETRE.x0 + FENETRE.x1) / 2;

type Vue = { camera: THREE.Vector3; cible: THREE.Vector3 };
const VUE_ENSEMBLE: Vue = {
  camera: new THREE.Vector3(PIECE.l * 0.5, 4.6, PIECE.p + 2.4),
  cible: new THREE.Vector3(PIECE.l * 0.5, 0.3, PIECE.p * 0.48),
};

/** Debout dans l'embrasure de la porte, on regarde le bureau et la fenêtre. */
const YEUX = 1.58;
/** Part de la barre de préparation prise par la construction de la pièce (le reste : programmes et textures). */
const PART_CONSTRUCTION = 40;
/** Jour ajouté quand on regarde la chambre du dehors (dos des meubles). */
const JOUR_PAR_DEHORS = 0.35;
const ENTREE: Vue = {
  camera: new THREE.Vector3(0.62, YEUX, PIECE.p - 0.38),
  cible: new THREE.Vector3(0.62, YEUX, PIECE.p - 0.38).add(new THREE.Vector3(0.6, -0.48, -2.7).normalize().multiplyScalar(0.05)),
};
/** La bibliothèque, ses boîtes comprises (pour l'exposition). */
const BOITE_LIVRES = new THREE.Box3(new THREE.Vector3(0, 0, 1.67), new THREE.Vector3(0.25, 1.27, 2.79));
type Mode = "ensemble" | "dedans";

/** Lumière indirecte calculée d'avance (grille de sondes : harmoniques sphériques, demi-flottants). */
type LumiereCuite = { res: [number, number, number]; profondeur: number; donnees: Uint16Array };

/** Lit `lumiere.json` (refait par `__palais.exporterLumiere()` après un changement de la pièce). */
async function chargerLumiere(): Promise<LumiereCuite | null> {
  try {
    const r = await fetch(lienFichier("documents/palais/lumiere.json"));
    if (!r.ok) return null;
    const j = (await r.json()) as { v: number; res: [number, number, number]; profondeur: number; donnees: string };
    if (j.v !== 1) return null;
    const binaire = atob(j.donnees);
    const octets = new Uint8Array(binaire.length);
    for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
    const donnees = new Uint16Array(octets.buffer);
    if (donnees.length !== j.res[0] * j.res[1] * j.profondeur * 4) return null;
    return { res: j.res, profondeur: j.profondeur, donnees };
  } catch {
    return null;
  }
}

/** `?murs=0` (développement) : lampes ordinaires au lieu de la lumière calculée, pour comparer. */
const essaiMurs = () => !(process.env.NODE_ENV !== "production" && location.search.includes("murs=0"));

const lisse = (t: number) => 1 - Math.pow(1 - t, 3);

// ——— Test de fluidité (demandé le 2026-12-26 : « on peut tester plus de triangles, pour voir si je bug ») ———
const DETAILS = [1, 2, 4] as const;
type Detail = (typeof DETAILS)[number];
/** Résultat d'une mesure : tour complet sur soi-même au milieu de la pièce, 10 s, image redessinée à chaque fois. */
type Mesure = { detail: Detail; triangles: number; images: number; lentes: number; pire: number; pixels: string; le: string };
const CLE_DETAIL = "luno-palais-detail";
const CLE_MESURES = "luno-palais-mesures";
const lireDetail = (): Detail => {
  const d = Number(typeof localStorage !== "undefined" ? localStorage.getItem(CLE_DETAIL) : 1);
  return (DETAILS as readonly number[]).includes(d) ? (d as Detail) : 1;
};
const lireMesures = (): Mesure[] => {
  if (typeof localStorage === "undefined") return [];
  try {
    const m = JSON.parse(localStorage.getItem(CLE_MESURES) ?? "[]");
    return Array.isArray(m) ? m : [];
  } catch {
    return [];
  }
};
/** Les trois côtés de la chambre, dans l'ordre du parcours (chaque zone commence à l'objet nommé). */
const ZONES = [
  { titre: "Côté bibliothèque", depuis: "porte" },
  { titre: "Côté fenêtre", depuis: "sac" },
  { titre: "Côté lit", depuis: "armoire" },
];
/** Les coins de la chambre où l'on va d'un toucher, à l'intérieur : place des pieds, puis point regardé. */
const COINS_CHAMBRE: { nom: string; pieds: [number, number]; regarde: [number, number, number] }[] = [
  { nom: "Entrée", pieds: [0.62, PIECE.p - 0.38], regarde: [1.2, 1.1, 1.4] },
  { nom: "Biblio", pieds: [1.2, 2.45], regarde: [0.1, 0.85, 2.3] },
  { nom: "Bureau", pieds: [1.02, 1.5], regarde: [1.02, 0.86, 0.25] },
  { nom: "Armoire", pieds: [0.8, 1.95], regarde: [2.2, 1.1, 1.8] },
  { nom: "Lit", pieds: [0.75, 2.75], regarde: [1.85, 0.5, 3.5] },
];
/** « La chaise blanche » → « Chaise blanche » (étiquettes du parcours). */
function sansArticle(nom: string) {
  const court = nom.replace(/^(La |Le |Les |L')/, "");
  return court.charAt(0).toUpperCase() + court.slice(1);
}
const secondes = (s: number) => `${s.toLocaleString("fr-FR", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} s`;
const milliers = (n: number) => (n >= 1e6 ? `${(n / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M` : `${Math.round(n / 1000)} k`);

/**
 * Visite de la chambre en 3D (palais mental). Glisser pour tourner, pincer ou molette pour
 * s'approcher, toucher un objet pour zoomer dessus. Les murs entre la caméra et la pièce
 * s'effacent, comme une maison de poupée.
 */
export function Visite3D() {
  const hote = useRef<HTMLDivElement>(null);
  const [choisi, setChoisi] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("ensemble");
  const [lumiere, setLumiere] = useState<number | null>(null);
  // Préparation (fichiers, programmes de rendu, textures envoyées à la carte graphique) : pourcentage.
  const [preparation, setPreparation] = useState<number | null>(0);
  const [pleinEcran, setPleinEcran] = useState(false);
  /** À l'intérieur, le mode d'emploi s'efface dès qu'on a marché. */
  const [aMarche, setAMarche] = useState(false);
  const cadre = useRef<HTMLDivElement>(null);
  const historiquePlein = useRef(false);
  const api = useRef<{ choisir: (id: string | null) => void; changerMode: (m: Mode) => void; marcher: (cote: number, devant: number) => void; allerA: (coin: number) => void; mesurer: () => Promise<Mesure | null> } | null>(null);
  // Test de fluidité : niveau de détail (segments des formes arrondies ×1, ×2, ×4), compteur, mesures.
  const [detail, setDetail] = useState<Detail>(lireDetail);
  // Contexte graphique perdu puis rendu (iPhone sous pression mémoire) : on reconstruit la pièce, les toiles
  // des textures ayant été vidées après leur envoi à la carte graphique.
  const [relance, setRelance] = useState(0);
  const [triangles, setTriangles] = useState(0);
  const [compteur, setCompteur] = useState(false);
  const compteurRef = useRef(false);
  const [images, setImages] = useState<number | null>(null);
  const [mesures, setMesures] = useState<Mesure[]>(lireMesures);
  /** Durées du dernier chargement (secondes) : fichiers, construction de la pièce, préparation (programmes et textures). */
  const [chargement, setChargement] = useState<{ fichiers: number; construction: number; preparation: number } | null>(null);
  const debutChargement = useRef(0);
  const [mesureEnCours, setMesureEnCours] = useState(false);
  /** Fiche d'un objet, et hauteur du bas de la vue qu'elle masque sur téléphone (où elle prend toute la largeur). */
  const fiche = useRef<HTMLDivElement>(null);
  const couvert = useRef(0);
  const montrerCompteur = (oui: boolean) => {
    compteurRef.current = oui;
    setCompteur(oui);
    if (!oui) setImages(null);
  };

  useEffect(() => {
    const el = hote.current;
    if (!el) return;
    // Les matières scannées (parquet…) et les modèles téléchargés sont chargés avant de construire la pièce : la lumière
    // indirecte est calculée une fois, sur les vraies couleurs.
    let annule = false;
    let nettoyer: (() => void) | undefined;
    let lumiere: LumiereCuite | null = null;
    let carteMurs: THREE.Texture | null = null;
    setPreparation(0);
    setChargement(null);
    debutChargement.current = performance.now();
    setLumiere(null);
    setChoisi(null);
    setMode("ensemble");
    reglerDetail(lireDetail());
    sansRefletDuSpot();
    courbeDeTelephone();
    ombresSansGrain(window.matchMedia("(pointer: coarse)").matches ? 9 : 16);
    bruitDeCapteur();
    Promise.all([
      prechargerMatieres(),
      prechargerModeles(),
      // (points de mesure calculés dans Blender, sinon l'ancienne lumière cuite par le navigateur)
      (essaiMurs() ? chargerSondes().then((s) => s ?? chargerLumiere()) : chargerLumiere()).then((l) => {
        lumiere = l;
      }),
      chargerLumiereMurs().then((t) => {
        carteMurs = essaiMurs() ? t : null;
      }),
    ])
      .catch(() => undefined)
      .then(async () => {
        if (annule) return;
        const debut = performance.now();
        // Points de mesure fins (16 cases ou plus en profondeur) : la lumière des objets y est complète
        if (lumiere && lumiere.res[2] > 12) lampesSansDiffus();
        RectAreaLightUniformsLib.init();
        const scene = new THREE.Scene();
        // Une centaine d'étapes environ, qui comptent pour les premiers 40 % de la barre
        let pas = 0;
        const chambre = await parTranches(
          construireChambre(scene, window.matchMedia("(pointer: coarse)").matches, carteMurs),
          () => annule,
          () => setPreparation(Math.round(PART_CONSTRUCTION * (1 - Math.exp(-++pas / 45)))),
        );
        if (chambre && !annule) nettoyer = demarrer(el, lumiere, scene, chambre, debut);
      })
      .catch((e) => console.warn("Palais : construction", e));
    return () => {
      annule = true;
      nettoyer?.();
    };
  }, [detail, relance]);

  // Plein écran (demandé le 2026-12-26 : « le truc est trop petit »). Sur iPhone, Safari n'a pas
  // d'API plein écran pour une page : le cadre passe par-dessus tout (barres de Luno comprises), à la
  // taille de l'écran. Ailleurs (Android, ordinateur, iPad), on demande en plus le vrai plein écran.
  // Le geste retour, Échap ou le bouton en sortent.
  const quitterPleinEcran = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    if (historiquePlein.current) {
      historiquePlein.current = false;
      history.back();
    }
    setPleinEcran(false);
  };
  const entrerPleinEcran = () => {
    setPleinEcran(true);
    history.pushState({ ...(history.state ?? {}), palaisPlein: true }, "");
    historiquePlein.current = true;
    const el = cadre.current;
    if (el?.requestFullscreen && document.fullscreenEnabled) el.requestFullscreen({ navigationUI: "hide" }).catch(() => undefined);
  };
  useEffect(() => {
    if (!pleinEcran) return;
    const retour = () => {
      historiquePlein.current = false;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
      setPleinEcran(false);
    };
    // Sortie du vrai plein écran par le système (Échap, geste) : on sort aussi du nôtre.
    const changement = () => {
      if (!document.fullscreenElement && historiquePlein.current) {
        historiquePlein.current = false;
        history.back();
        setPleinEcran(false);
      }
    };
    window.addEventListener("popstate", retour);
    document.addEventListener("fullscreenchange", changement);
    const avant = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("popstate", retour);
      document.removeEventListener("fullscreenchange", changement);
      document.documentElement.style.overflow = avant;
    };
  }, [pleinEcran]);

  /** Construit la scène dans `el` ; rend la fonction qui la défait. */
  function demarrer(el: HTMLDivElement, lumiereCuite: LumiereCuite | null, scene: THREE.Scene, chambre: Chambre, t0: number) {
    const telephone = window.matchMedia("(pointer: coarse)").matches;
    let arrete = false;
    const jalon = (nom: string) => {
      if (process.env.NODE_ENV !== "production") console.info("[palais]", nom, Math.round(performance.now()), "programmes", rendu.info.programs?.length ?? 0);
    };

    const rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    jalon("démarrage");
    const restaure = () => setRelance((n) => n + 1);
    rendu.domElement.addEventListener("webglcontextrestored", restaure);
    rendu.setPixelRatio(Math.min(window.devicePixelRatio, telephone ? 2 : 1.75));
    rendu.shadowMap.enabled = true;
    // PCF à petit rayon : le filtre de three.js tourne 5 échantillons par un bruit différent à chaque
    // pixel, et un grand rayon semait des pointillés dans les pénombres. (VSM essayé : il dessinait
    // des ombres fantômes sur les murs, celle de la suspension et un grand pan d'ombre de l'armoire.)
    rendu.shadowMap.type = THREE.PCFShadowMap;
    // Rien ne bouge dans la chambre : les ombres sont calculées une seule fois.
    rendu.shadowMap.autoUpdate = false;
    rendu.toneMapping = THREE.NeutralToneMapping;
    // Un peu plus sombre qu’un rendu propre : les photos de la chambre sont environ 10 % plus sombres.
    rendu.toneMappingExposure = 0.9;
    el.appendChild(rendu.domElement);
    rendu.domElement.style.touchAction = "none";
    rendu.domElement.style.display = "block";

    const sondesCompletes = Boolean(lumiereCuite && lumiereCuite.res[2] > 12);
    const pmrem = new THREE.PMREMGenerator(rendu);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.42;

    const camera = new THREE.PerspectiveCamera(50, 1, 0.03, 60);
    camera.position.copy(VUE_ENSEMBLE.camera);

    // Lumière du jour par ciel couvert, comme sur les photos. Le ciel entre par la fenêtre :
    // une source placée dehors, au-dessus de la fenêtre, dont la lumière s'éteint doucement vers
    // les bords. Les murs, les rideaux et le cadre ne portent pas d'ombre pour elle : sinon la
    // fenêtre se dessinerait en tache nette sur les murs, comme un rayon de soleil. Seuls les
    // objets en portent (sous le bureau, derrière l'écran, entre les livres).
    // La vitre elle-même est une lumière rectangulaire (reflets sur ce qui brille). La lumière
    // qui rebondit sur les murs, le parquet et les meubles est calculée après le premier
    // affichage (grille de sondes) ; en attendant, un ciel diffus la remplace.
    // Lumières légèrement chaudes : les blancs des photos tirent sur le crème (174, 168, 156).
    const ambiance = new THREE.HemisphereLight("#f3f2ef", "#7d7366", 0.8);
    scene.add(ambiance);
    // Maison de poupée : on voit le dos des meubles poussés contre les murs, où il fait vraiment noir. Un peu de jour
    // les éclaire, seulement quand on regarde la pièce du dehors (éteinte et non cachée : rien ne se recompile).
    const parDehors = new THREE.AmbientLight("#f0ede8", 0);
    scene.add(parDehors);
    // Décroissance physique (carré de la distance) : le côté porte est nettement plus sombre que
    // le bureau, comme sur les photos (mur de 222 près de la fenêtre à 140 à deux mètres).
    // Lumière du jour neutre : près de la fenêtre, les blancs des photos sont neutres (c1, c3).
    // Reculé d'un mètre le long de son axe (mêmes directions d'ombre) : plus près, la décroissance en
    // carré de la distance brûlait le mur collé à la fenêtre (239 contre 210 sur c1).
    const jour = new THREE.SpotLight("#f5f5f3", 30, 0, 0.66, 0.75, 2);
    jour.position.copy(SPOT_JOUR);
    jour.target.position.set(X_FENETRE, 0.55, 1.42);
    jour.castShadow = true;
    const taille = telephone ? 1024 : 2048;
    jour.shadow.mapSize.set(taille, taille);
    jour.shadow.camera.near = 0.4;
    jour.shadow.camera.far = 7;
    jour.shadow.bias = -0.0006;
    jour.shadow.normalBias = 0.02;
    // Ciel couvert : ombres douces (à 3, celle de l'armoire tombait nette en diagonale sur la couette).
    jour.shadow.radius = telephone ? 3 : 6;
    // Par ciel couvert, une ombre portée n'est jamais noire : la lumière du ciel entre de partout
    // (sur c1 et vers_porte, aucune ombre dure).
    jour.shadow.intensity = 0.7;
    scene.add(jour, jour.target);
    // (4,2 et non 5 : le mur collé à la fenêtre sortait brûlé, 239 contre 210 sur c1)
    const ciel = new THREE.RectAreaLight("#f4f4f2", 4.2, FENETRE.x1 - FENETRE.x0 - 0.06, FENETRE.y1 - FENETRE.y0);
    ciel.position.set(X_FENETRE, (FENETRE.y0 + FENETRE.y1) / 2, 0.02);
    ciel.lookAt(X_FENETRE, 1.15, 2);
    // Avec la lumière calculée, la vitre ne donne plus que son reflet : bien plus claire que les murs, comme en vrai
    if (sondesCompletes) ciel.intensity = 12;
    scene.add(ciel);

    const { murs, sol, dehorsLoin, dehorsPres, suspension } = chambre;
    jalon("chambre construite");
    const t1 = performance.now();
    // `?croquis` (développement) : matériaux tout simples et sans reflets, pour comparer les places et les
    // dimensions aux photos (`__palais.photo()`) en quelques secondes au lieu de deux minutes de compilation.
    const croquis = process.env.NODE_ENV !== "production" && location.search.includes("croquis");
    if (croquis) {
      const simples = new Map<THREE.Material, THREE.Material>();
      const simple = (m: THREE.Material) => {
        // (murs éclairés d'avance : gardés, leur lumière ne dépend pas des lampes)
        if (m.userData.lumiereMur) return m;
        const deja = simples.get(m);
        if (deja) return deja;
        const s = m as THREE.MeshStandardMaterial;
        const o = { color: s.color ?? new THREE.Color(1, 1, 1), map: s.map ?? null, transparent: m.transparent, opacity: m.opacity, side: m.side, alphaTest: m.alphaTest };
        const c = m instanceof THREE.MeshBasicMaterial ? new THREE.MeshBasicMaterial(o) : new THREE.MeshLambertMaterial(o);
        // (couleur moyenne de l'image, pour le calcul de la lumière dans Blender : la toile est vidée ensuite)
        try {
          const petite = document.createElement("canvas");
          petite.width = petite.height = 8;
          const g = petite.getContext("2d", { willReadFrequently: true })!;
          if (o.map?.image) {
            g.drawImage(o.map.image as CanvasImageSource, 0, 0, 8, 8);
            const d = g.getImageData(0, 0, 8, 8).data;
            const s = [0, 0, 0];
            for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += Math.pow(d[i + k] / 255, 2.2) / 64;
            c.userData.moyenne = s;
          }
        } catch {}
        simples.set(m, c);
        return c;
      };
      scene.traverse((o) => {
        const x = o as THREE.Mesh & { isReflector?: boolean };
        if (!x.isMesh || x.isReflector) return;
        x.material = Array.isArray(x.material) ? x.material.map(simple) : simple(x.material);
        x.castShadow = x.receiveShadow = false;
      });
      scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a6a, 3));
    }
    {
      let n = 0;
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && m.visible) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
      });
      setTriangles(Math.round(n));
    }
    // La chaise, au milieu du chemin de la lumière, projetait sur le parquet une longue ombre nette de
    // soleil ; par temps couvert (les photos), il ne reste que l'ombre de contact sous ses pieds (cuite).
    // Même chose pour l'écran (triangle net sur le tapis de souris), la pile de boîtes (pans nets sur
    // le mur et le bas de la porte) et la porte (bande du chambranle sur le mur) : leurs ombres de
    // contact cuites suffisent. L'armoire garde son ombre (sans elle, le bord du faisceau du projecteur
    // dessinait un arc net sur le mur du lit, tour 8), mais la couette et l'oreiller ne reçoivent plus
    // d'ombre portée (bande droite en diagonale, tour 7 ; voir chambre-lit.ts). Penderie et tiroirs sont
    // des groupes à part : le pull dessinait sa silhouette au-dessus du lit.
    for (const nom of ["chaise", "ecran", ...OBJETS.map((o) => o.id).filter((id) => id.startsWith("etb-")), "porte", "penderie", "tiroirs"])
      scene.getObjectByName(nom)?.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.castShadow = false;
      });
    for (const id of ["rideaux", "fenetre", "suspension"])
      for (const g of scene.children) if (g.userData.id === id) g.traverse((o) => (o.castShadow = false));

    const controles = new OrbitControls(camera, rendu.domElement);
    controles.target.copy(VUE_ENSEMBLE.cible);
    controles.enableDamping = true;
    controles.dampingFactor = 0.08;
    controles.minDistance = 0.35;
    controles.maxDistance = 8;
    controles.maxPolarAngle = Math.PI * 0.62;
    controles.screenSpacePanning = true;
    controles.update();
    let modeActuel: Mode = "ensemble";
    const regler = (m: Mode) => {
      const dedans = m === "dedans";
      controles.enableZoom = !dedans;
      controles.enablePan = !dedans;
      controles.minDistance = dedans ? 0.01 : 0.35;
      controles.maxDistance = dedans ? 0.2 : 8;
      controles.minPolarAngle = dedans ? Math.PI * 0.12 : 0;
      controles.maxPolarAngle = dedans ? Math.PI * 0.88 : Math.PI * 0.62;
    };

    // ——— Rendu à la demande ———
    let aRendre = true;
    const demander = () => (aRendre = true);
    controles.addEventListener("change", demander);

    const redimensionner = () => {
      const { clientWidth: w, clientHeight: h } = el;
      // Une distance d'un écran de haut ferait un tour complet : à l'intérieur, on tourne la tête. Au doigt, un même geste
      // tourne autant en plein écran que dans la page (120° pour la largeur de l'écran).
      controles.rotateSpeed = modeActuel !== "dedans" ? 1 : telephone ? 0.42 * (h / 490) : 0.42;
      rendu.setSize(w, h);
      camera.aspect = w / h;
      // À l'intérieur, le champ de l'appareil de ses photos (tour 17, mesuré : 53° sur 67°) : 64° et 78° avant,
      // la chambre s'étirait sur les bords et les objets s'éloignaient.
      camera.fov = modeActuel === "dedans" ? (w < h ? 71 : 54) : w < h ? 62 : 50;
      appliquerDecalage();
      demander();
    };
    // Sur téléphone, la fiche d'un objet couvre le bas de la vue : l'image remonte de la moitié de ce qu'elle
    // cache, pour que l'objet regardé reste au milieu de la partie visible (glissé en douceur dans la boucle).
    let decalage = 0;
    function appliquerDecalage() {
      const { clientWidth: w, clientHeight: h } = el;
      if (decalage > 0.5) camera.setViewOffset(w, h, 0, decalage, w, h);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
    }
    const observateur = new ResizeObserver(redimensionner);
    observateur.observe(el);
    redimensionner();

    // Murs entre la caméra et la pièce : effacés (maison de poupée). Depuis l'intérieur,
    // on voit la ville au loin par la fenêtre ; de l'extérieur, une vue collée à la vitre
    // (sinon la ville dépasserait au-dessus des murs).
    const vers = new THREE.Vector3();
    const majMurs = () => {
      for (const m of murs) {
        vers.copy(camera.position).sub(m.point);
        const devant = vers.dot(m.normale) > 0;
        for (const o of m.objets) o.visible = devant;
      }
      const c = camera.position;
      const dedans = c.x > 0 && c.x < PIECE.l && c.z > 0 && c.z < PIECE.p && c.y < PIECE.h;
      dehorsLoin.visible = dedans;
      dehorsPres.visible = !dedans && c.z > 0;
      parDehors.intensity = dedans ? 0 : JOUR_PAR_DEHORS;
      // La suspension ne cache jamais l'objet qu'on regarde.
      if (suspension.visible && suspensionGene()) suspension.visible = false;
    };
    const boule = new THREE.Box3().setFromObject(suspension).getBoundingSphere(new THREE.Sphere());
    let regardSur: THREE.Vector3 | null = null;
    const segment = new THREE.Line3();
    const proche = new THREE.Vector3();
    /** Vrai si la suspension coupe la ligne entre les yeux et l'objet regardé. */
    const suspensionGene = () => {
      if (!regardSur) return false;
      segment.set(camera.position, regardSur);
      segment.closestPointToPoint(boule.center, true, proche);
      return proche.distanceTo(boule.center) < boule.radius + 0.03;
    };
    const visibleVraiment = (o: THREE.Object3D | null) => {
      for (; o; o = o.parent) if (!o.visible) return false;
      return true;
    };

    // Exposition réglée comme par l'appareil photo d'un téléphone : plus basse face à la fenêtre,
    // plus haute dos à elle (sur ses photos, le côté porte paraît clair parce que l'appareil
    // s'adapte ; la pièce, elle, est nettement plus sombre loin de la fenêtre).
    const direction = new THREE.Vector3();
    const versFenetre = new THREE.Vector3();
    // Coins de la vitre : quand elle entre dans le cadre, le téléphone baisse encore son exposition
    // pour ne pas la brûler, et le fond de la pièce tombe (depuis_lit : mur à 154 quand le rendu
    // donnait 206).
    const vitre = [
      new THREE.Vector3(FENETRE.x0, FENETRE.y0, 0),
      new THREE.Vector3(FENETRE.x1, FENETRE.y0, 0),
      new THREE.Vector3(FENETRE.x1, FENETRE.y1, 0),
      new THREE.Vector3(FENETRE.x0, FENETRE.y1, 0),
    ];
    const coin = new THREE.Vector3();
    /** Part de l'image occupée par la vitre (0 à 1), polygone projeté découpé au cadre. */
    const partDeLaVitre = () => {
      camera.updateMatrixWorld();
      let poly: [number, number][] = [];
      for (const v of vitre) {
        coin.copy(v).applyMatrix4(camera.matrixWorldInverse);
        if (coin.z > -camera.near) return 0;
        coin.applyMatrix4(camera.projectionMatrix);
        poly.push([coin.x, coin.y]);
      }
      // Découpe de Sutherland-Hodgman par les quatre bords du cadre [-1, 1]².
      for (const [axe, signe] of [[0, 1], [0, -1], [1, 1], [1, -1]] as const) {
        const dedans = (p: [number, number]) => signe * p[axe] <= 1;
        const sortie: [number, number][] = [];
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i];
          const b = poly[(i + 1) % poly.length];
          if (dedans(a)) sortie.push(a);
          if (dedans(a) !== dedans(b)) {
            const t = (signe - a[axe]) / (b[axe] - a[axe]);
            sortie.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
          }
        }
        poly = sortie;
        if (!poly.length) return 0;
      }
      let aire = 0;
      for (let i = 0; i < poly.length; i++) {
        const [x1, y1] = poly[i];
        const [x2, y2] = poly[(i + 1) % poly.length];
        aire += x1 * y2 - x2 * y1;
      }
      return Math.abs(aire) / 8;
    };
    // Tour 17 : avec les points de mesure complets, l'exposition suit ce que l'appareil vise. Réglage sur huit photos
    // calibrées (k = clarté de la photo / lumière calculée : 7,4 vers le coin de la fenêtre, 16 à 19 vers la pièce).
    const rayonPose = new THREE.Raycaster();
    const viseur = new THREE.Vector2();
    const pointPose = new THREE.Vector3();
    const lumiereVisee = sondesCompletes && lumiereCuite ? posemetre(lumiereCuite) : null;
    let vueDehors: THREE.MeshBasicMaterial | null = null;
    dehorsLoin.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m instanceof THREE.MeshBasicMaterial && m.userData.vueDehors) vueDehors = m;
    });
    const exposer = () => {
      camera.getWorldDirection(direction);
      if (lumiereVisee) {
        const recue = camera.position.y > PIECE.h ? 1.3 : lumiereVisee(camera.position, direction);
        // De près, les livres et les cases sombres remplissent l'image : le téléphone éclaircit (biblio_gone et
        // biblio_cosmos : un tiers de plus que ce que dit la lumière reçue)
        let livres = 0;
        for (let k = 0; k < 9; k++) {
          viseur.set(((k % 3) - 1) * 0.6, (Math.floor(k / 3) - 1) * 0.6);
          rayonPose.setFromCamera(viseur, camera);
          const t = rayonPose.ray.intersectBox(BOITE_LIVRES, pointPose);
          if (t) livres += (1 - THREE.MathUtils.smoothstep(t.distanceTo(camera.position), 0.9, 2)) / 9;
        }
        rendu.toneMappingExposure = THREE.MathUtils.clamp(0.92 * (1.3 / Math.max(recue, 0.1)) ** 0.49 * (1 + 0.35 * livres), 0.52, 1.25);
        // La rue suit la même pose : du fond de la pièce, le téléphone éclaircit et la vitre brûle (2,2 % de l'image sur
        // depuis_porte) ; de près, on voit l'immeuble d'en face (depuis_lit).
        vueDehors?.color.setScalar(THREE.MathUtils.clamp(1.3 * (rendu.toneMappingExposure / 0.8) ** 2, 1.05, 2.8));
        return;
      }
      versFenetre.set(X_FENETRE, 1.45, -0.1).sub(camera.position).normalize();
      const face = (direction.dot(versFenetre) + 1) / 2;
      const vitreVue = THREE.MathUtils.smoothstep(partDeLaVitre(), 0.01, 0.05);
      // (1,15 à 0,84 jusqu'au tour 16, quand les lampes ordinaires éclairaient les murs. Les murs calculés d'avance se
      // comparent aux photos point par point : le téléphone n'a presque pas changé d'exposition d'une vue à l'autre)
      rendu.toneMappingExposure = THREE.MathUtils.lerp(1.06, 1, face ** 1.5) * THREE.MathUtils.lerp(1, 0.97, vitreVue);
    };

    // Ombres : un seul calcul, tous les murs présents.
    for (const m of murs) for (const o of m.objets) o.visible = true;
    rendu.shadowMap.needsUpdate = true;

    // ——— Lumière qui rebondit : grille de sondes, quelques sondes par image ———
    // Chaque sonde photographie la pièce autour d'elle (soleil, ciel, murs éclairés) ; un
    // second passage ajoute un rebond. Résultat : coins et dessous des meubles plus sombres,
    // reflets chauds du parquet, bleu des rideaux. Sans les extensions nécessaires (vieux
    // téléphones), on garde le ciel diffus.
    const gl = rendu.getContext();
    const peutCuire = Boolean(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
    const miroirs: THREE.Object3D[] = [];
    scene.traverse((o) => {
      if ((o as unknown as { isReflector?: boolean }).isReflector) miroirs.push(o);
    });
    // Volume un peu plus grand que la pièce : un fragment dans un angle ou sur une plinthe reste
    // dans la grille (une marge positive laissait des bandes grises de 12 cm dans les angles).
    // Les sondes, au centre de leur case, restent loin des murs.
    const marge = -0.02;
    // `?cuisson=refaire` (développement) : on recalcule au lieu de lire le fichier, pour le refaire.
    const refaire = process.env.NODE_ENV !== "production" && location.search.includes("cuisson=refaire");
    const cuite = refaire ? null : lumiereCuite;
    const grille = new LightProbeGridWebGL(
      PIECE.l - 2 * marge,
      PIECE.h - 2 * marge,
      PIECE.p - 2 * marge,
      cuite ? cuite.res[0] : telephone ? 4 : 5,
      cuite ? cuite.res[1] : telephone ? 3 : 4,
      cuite ? cuite.res[2] : telephone ? 5 : 7,
    );
    grille.position.set(PIECE.l / 2, PIECE.h / 2, PIECE.p / 2);
    // Le volume n'est recalculé qu'à la cuisson : avec la lumière lue dans le fichier, il restait centré
    // sur le coin de la pièce (marches nettes sur les murs, pièce plus sombre, tour 6).
    grille.updateBoundingBox();
    // Lumière rebondie plus faible que la directe : le fond de la pièce reste sombre, comme sur les photos.
    // (1,2 avec les points complets : la courbe de tons retire 0,04 aux objets, ce que les murs calculés compensent déjà ;
    // chaise, armoire et suspension sortaient à 0,8 de la photo à côté du même mur)
    grille.intensity = sondesCompletes ? 1.2 : 0.55;
    grille.visible = false;
    const totalSondes = grille.resolution.x * grille.resolution.y * grille.resolution.z;
    const PASSES = 2;
    let cuisson: { passe: number; sonde: number } | null = null;
    // `?cuisson=0` (développement) : pas de lumière indirecte, pour des captures rapides.
    const sansCuisson = process.env.NODE_ENV !== "production" && location.search.includes("cuisson=0");
    // Lumière déjà calculée (fichier livré avec le site) : rien à cuire sur le téléphone. La cuisson
    // redessinait la pièce des centaines de fois et figeait l'iPhone pendant environ une minute.
    let dejaCuite = false;
    if (cuite && peutCuire && !sansCuisson) {
      const atlas = new THREE.Data3DTexture(cuite.donnees, cuite.res[0], cuite.res[1], cuite.profondeur);
      atlas.format = THREE.RGBAFormat;
      atlas.type = THREE.HalfFloatType;
      atlas.minFilter = atlas.magFilter = THREE.LinearFilter;
      atlas.generateMipmaps = false;
      atlas.unpackAlignment = 1;
      atlas.needsUpdate = true;
      grille.texture = atlas;
      scene.add(grille);
      dejaCuite = true;
    } else if (peutCuire && !sansCuisson) {
      scene.add(grille);
      cuisson = { passe: 0, sonde: 0 };
      setLumiere(0);
    }
    const ENV_FINAL = 0.16;
    // Reflets de la vraie pièce sur les métaux, les vitres et le laqué : une photo à 360° prise
    // au milieu de la chambre, refaite quand la lumière indirecte est prête.
    let refletsPiece: THREE.Texture | null = null;
    // Reflets locaux : un matériau qui porte `userData.refletLocal = [x, y, z]` reçoit la vue d'une
    // caméra cube placée en ce point (le dessus laqué de la bibliothèque y voit les boîtes posées dessus
    // et la fenêtre, ce que la photo prise au milieu de la pièce ne peut pas montrer).
    const refletsLocaux = new Map<string, THREE.Texture>();
    const photographier = (cible: THREE.WebGLCubeRenderTarget, point: THREE.Vector3, vitre = 1) => {
      const cube = new THREE.CubeCamera(0.02, 60, cible);
      // `vitre` : la vue du dehors plus lumineuse dans ce seul reflet (sur ses photos, la vitre est brûlée et
      // le parquet en renvoie une grande tache claire ; dans le rendu, elle n'est guère plus claire que les murs)
      const dehorsMats: [THREE.MeshBasicMaterial, THREE.Color][] = [];
      if (vitre !== 1)
        dehorsLoin.traverse((o) => {
          const m = (o as THREE.Mesh).material;
          // (une fois par matériau : la vue du dehors en partage un entre plusieurs plans)
          if (m instanceof THREE.MeshBasicMaterial && !dehorsMats.some(([d]) => d === m)) {
            dehorsMats.push([m, m.color.clone()]);
            m.color.multiplyScalar(vitre);
          }
        });
      cube.position.copy(point);
      const visibles = scene.children.map((o) => o.visible);
      // La suspension est éteinte de jour : son abat-jour blanc faisait une tache ronde dans le parquet verni.
      const suspensionVisible = suspension.visible;
      suspension.visible = false;
      for (const m of miroirs) m.visible = false;
      for (const m of murs) for (const o of m.objets) o.visible = true;
      dehorsLoin.visible = true;
      dehorsPres.visible = false;
      cube.update(rendu, scene);
      for (const [m, c] of dehorsMats) m.color.copy(c);
      scene.children.forEach((o, i) => (o.visible = visibles[i]));
      suspension.visible = suspensionVisible;
      for (const m of miroirs) m.visible = true;
    };
    const refleterLocalement = async () => {
      const parPoint = new Map<string, THREE.MeshStandardMaterial[]>();
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          const p = m.userData?.refletLocal as number[] | undefined;
          if (!(m instanceof THREE.MeshStandardMaterial) || !p) continue;
          const cle = [...p.map((v) => v.toFixed(2)), ((m.userData.refletVitre as number | undefined) ?? 1).toFixed(2)].join(",");
          const liste = parPoint.get(cle) ?? [];
          if (!liste.includes(m)) liste.push(m);
          parPoint.set(cle, liste);
        }
      });
      for (const [cle, mats] of parPoint) {
        // (une vue à 360° par image : à la suite, elles figeaient la page)
        await prochaineImage();
        if (arrete) return;
        const cible = new THREE.WebGLCubeRenderTarget(telephone ? 64 : 128, { type: THREE.HalfFloatType });
        const [px, py, pz, vitre] = cle.split(",").map(Number);
        photographier(cible, new THREE.Vector3(px, py, pz), vitre);
        const texture = pmrem.fromCubemap(cible.texture).texture;
        cible.dispose();
        for (const m of mats) {
          m.envMap = texture;
          m.envMapIntensity = (m.userData.refletIntensite as number | undefined) ?? 1;
          m.needsUpdate = true;
        }
        refletsLocaux.get(cle)?.dispose();
        refletsLocaux.set(cle, texture);
      }
    };
    const refleter = async () => {
      const cible = new THREE.WebGLCubeRenderTarget(telephone ? 96 : 128, { type: THREE.HalfFloatType });
      photographier(cible, new THREE.Vector3(PIECE.l / 2, 1.3, PIECE.p / 2));
      const ancien = refletsPiece;
      refletsPiece = pmrem.fromCubemap(cible.texture).texture;
      cible.dispose();
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (!(m instanceof THREE.MeshStandardMaterial) || m.userData?.refletLocal) continue;
          // (un modèle téléchargé garde ses matériaux d'une construction à l'autre : son ancien reflet,
          // effacé avec la pièce précédente, est remplacé)
          if (m.envMap && m.envMap !== ancien && !m.userData.refletPiece) continue;
          const metal = m.metalness >= 0.5;
          const brillant = m.roughness <= 0.3 || (m.transparent && m.opacity < 0.5);
          // Vernis (parquet, plateau du bureau) : reflet satiné de la fenêtre, surtout en rasant.
          const verni = m instanceof THREE.MeshPhysicalMaterial && m.clearcoat >= 0.15;
          if (!metal && !brillant && !verni) continue;
          m.envMap = refletsPiece;
          m.userData.refletPiece = true;
          // Une laque épaisse (clearcoat ≥ 0,4 : plateau, seau) reflète franchement la pièce.
          const laque = verni && (m as THREE.MeshPhysicalMaterial).clearcoat >= 0.4;
          m.envMapIntensity = metal || m.transparent ? 1 : laque ? 0.6 : verni && !brillant ? 0.35 : 0.3;
          m.needsUpdate = true;
        }
      });
      ancien?.dispose();
      await refleterLocalement();
      demander();
    };
    if (dejaCuite) {
      // État final d'emblée, avant de compiler : sinon chaque matériau serait compilé une première
      // fois avec le ciel diffus, puis une seconde avec la grille (le nombre de lumières change).
      scene.remove(ambiance);
      scene.environmentIntensity = ENV_FINAL;
      grille.visible = true;
    }

    // ——— Préparation par petits morceaux ———
    // Compiler les quelque 130 programmes de rendu et envoyer les textures d'un coup figeait le
    // téléphone de longues secondes. On le fait par tranches de 40 ms, avec un pourcentage, pour
    // l'écran puis pour les rendus dans une texture (miroir de l'armoire, reflets), avant la première image.
    let pret = false;
    let outilsDev: unknown = null;
    /** Pose exacte d'une photo posée par `__palais.photo()` : la boucle ne touche plus à la caméra. */
    let poseFixe = false;
    const preparer = async () => {
      type Programme = { isReady: () => boolean; getUniforms: () => unknown };
      const parallele = rendu.extensions.has("KHR_parallel_shader_compile");
      const maillages: THREE.Object3D[] = [];
      scene.traverse((o) => {
        const x = o as THREE.Mesh & { isLine?: boolean; isPoints?: boolean };
        if (x.isMesh || x.isLine || x.isPoints) maillages.push(o);
      });
      const textures = new Set<THREE.Texture>();
      const couleurs = new Set<THREE.Texture>();
      for (const o of maillages) {
        const m = (o as THREE.Mesh).material;
        for (const x of Array.isArray(m) ? m : [m])
          for (const [cle, v] of Object.entries(x))
            if (v instanceof THREE.Texture && !(v as THREE.Texture & { isRenderTargetTexture?: boolean }).isRenderTargetTexture) {
              textures.add(v);
              if (cle === "map" || cle === "emissiveMap") couleurs.add(v);
            }
      }
      // Textures que les photos de la chambre repeignent plus tard (et celles de leurs matériaux : masques,
      // reliefs refaits d'après la photo) : leur toile reste, et elles gardent leur propre source.
      const gardees = new Set<THREE.Texture>();
      for (const o of maillages) {
        const m = (o as THREE.Mesh).material;
        for (const x of Array.isArray(m) ? m : [m]) {
          const siennes = Object.values(x).filter((v): v is THREE.Texture => v instanceof THREE.Texture);
          const photo = siennes.some((t) => t.userData.photo || t.userData.cases || t.userData.apresPhotos || t.userData.irisation);
          for (const t of siennes) {
            if (photo || t.mipmaps?.length) gardees.add(t);
            if (t.userData.irisation) gardees.add(t.userData.irisation as THREE.Texture);
          }
        }
      }
      // Cartes refaites d'après les photos (relief, masque des coffrets) : réduites, elles ne suivraient plus leur toile.
      const refaites = new Set<THREE.Texture>();
      for (const o of maillages) {
        const m = (o as THREE.Mesh).material;
        for (const x of Array.isArray(m) ? m : [m])
          if ((x as THREE.MeshStandardMaterial).map?.userData.apresPhotos) for (const v of Object.values(x)) if (v instanceof THREE.Texture) refaites.add(v);
      }
      // Sur téléphone, textures plus petites (environ 250 Mo de mémoire graphique sinon) : 1024 px au
      // plus pour les images, moitié pour les cartes de relief et de rugosité de 1024 px et plus. Les
      // atlas repeints plus tard par les photos gardent leur taille (coordonnées en pixels). Une source
      // partagée (copies d'une texture) et une même image donnée à plusieurs textures ne sont réduites qu'une fois.
      // (niveaux de détail : ×2 garde 2048 px, ×4 toute la finesse ; son iPhone tient les deux, mesuré le 2026-12-27)
      const finesse = lireDetail();
      const pause = rythme();
      if (telephone && finesse < 4) {
        const reduites = new Map<unknown, Map<number, HTMLCanvasElement>>();
        const vues = new Set<THREE.Texture["source"]>();
        for (const t of textures) {
          if (vues.has(t.source)) continue;
          vues.add(t.source);
          const im = t.image as CanvasImageSource & { width?: number; height?: number };
          if (!im?.width || !im.height || t.userData.cases || refaites.has(t)) continue;
          const dessinable =
            im instanceof HTMLCanvasElement || im instanceof HTMLImageElement || (typeof ImageBitmap !== "undefined" && im instanceof ImageBitmap);
          if (!dessinable) continue;
          const max = Math.max(im.width, im.height);
          const k = couleurs.has(t) ? Math.min(1, (1024 * finesse) / max) : max >= 1024 ? 0.5 : 1;
          if (k >= 1) continue;
          const parTaille = reduites.get(im) ?? new Map<number, HTMLCanvasElement>();
          reduites.set(im, parTaille);
          let petite = parTaille.get(k);
          if (!petite) {
            petite = document.createElement("canvas");
            petite.width = Math.max(1, Math.round(im.width * k));
            petite.height = Math.max(1, Math.round(im.height * k));
            const g = petite.getContext("2d")!;
            g.imageSmoothingQuality = "high";
            g.drawImage(im, 0, 0, petite.width, petite.height);
            parTaille.set(k, petite);
            await pause();
            if (arrete) return;
          }
          t.image = petite;
          t.needsUpdate = true;
        }
      }
      // Une même image donnée à plusieurs textures (répétitions ou décalages différents : les neuf bandes de
      // la caisse, les tissus « au mètre ») n'est envoyée qu'une fois à la carte graphique : elles partagent
      // leur source (three.js ne garde qu'une copie par source et par réglages de filtrage).
      const parImage = new Map<unknown, THREE.Texture["source"]>();
      for (const t of textures) {
        if (gardees.has(t) || !t.image) continue;
        const s = parImage.get(t.image);
        if (!s) parImage.set(t.image, t.source);
        else if (s !== t.source) t.source = s;
      }
      jalon(`préparation : ${maillages.length} maillages, ${textures.size} textures, parallèle ${parallele}`);
      const cible = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
      const total = maillages.length * 2 + textures.size;
      let fait = 0;
      const enAttente: Programme[] = [];
      const images = rythme(() => setPreparation(Math.round(PART_CONSTRUCTION + (100 - PART_CONSTRUCTION) * Math.min(1, fait / total))));
      const souffler = async () => {
        await images();
        // (les programmes demandés se compilent à côté : on n'en laisse pas s'accumuler plus de quelques-uns)
        while (enAttente.length > 8 && enAttente.some((p) => !p.isReady())) await prochaineImage();
        if (enAttente.length > 8) enAttente.length = 0;
      };
      for (const variante of [null, cible]) {
        for (const o of maillages) {
          if (arrete) return;
          // Un objet qui porte une lumière serait compté deux fois par compile() : on passe par une copie sans enfants.
          let aCompiler = o;
          if (o.children.some((c) => c.getObjectsByProperty("isLight", true).length || (c as THREE.Light).isLight)) {
            const m = o as THREE.Mesh;
            aCompiler = new THREE.Mesh(m.geometry, m.material);
          }
          rendu.setRenderTarget(variante);
          const materiaux = rendu.compile(aCompiler, camera, scene);
          rendu.setRenderTarget(null);
          for (const m of materiaux) {
            const p = (rendu.properties.get(m) as { currentProgram?: Programme }).currentProgram;
            if (!p) continue;
            // Avec KHR_parallel_shader_compile, on attend sans bloquer ; sinon on attend ce programme-ci.
            if (parallele) enAttente.push(p);
            else p.getUniforms();
          }
          fait++;
          await souffler();
        }
      }
      while (enAttente.some((p) => !p.isReady())) await prochaineImage();
      cible.dispose();
      // Textures des shaders retouchés (uniformes ajoutées par onBeforeCompile) : connues après la compilation.
      for (const o of maillages) {
        const m = (o as THREE.Mesh).material;
        for (const x of Array.isArray(m) ? m : [m]) {
          const u = (rendu.properties.get(x) as { uniforms?: Record<string, { value?: unknown } | undefined> }).uniforms;
          if (u)
            for (const v of Object.values(u))
              if (v?.value instanceof THREE.Texture && !(v.value as THREE.Texture & { isRenderTargetTexture?: boolean }).isRenderTargetTexture) textures.add(v.value);
        }
      }
      for (const t of textures) {
        if (arrete) return;
        rendu.initTexture(t);
        fait++;
        await souffler();
      }
      // Formes : envoyées par petits lots, en dessinant quelques maillages à la fois dans une image d'un pixel (les
      // autres passent sur un calque que la caméra ne voit pas ; cachés, leurs lumières s'éteindraient avec eux).
      const image1 = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
      const calques = maillages.map((o) => o.layers.mask);
      const ecartes = maillages.map((o) => o.frustumCulled);
      const ombres = rendu.shadowMap.needsUpdate;
      rendu.shadowMap.needsUpdate = false;
      for (let i = 0; i < maillages.length; i += 12) {
        if (arrete) return;
        maillages.forEach((o, k) => {
          const dansLeLot = k >= i && k < i + 12 && !miroirs.includes(o);
          o.layers.mask = dansLeLot ? calques[k] : 0;
          o.frustumCulled = dansLeLot ? false : ecartes[k];
        });
        rendu.setRenderTarget(image1);
        rendu.render(scene, camera);
        rendu.setRenderTarget(null);
        maillages.forEach((o, k) => {
          o.layers.mask = calques[k];
          o.frustumCulled = ecartes[k];
        });
        await souffler();
      }
      image1.dispose();
      rendu.shadowMap.needsUpdate = ombres;
      jalon("formes envoyées");
      // Une fois envoyées à la carte graphique, les toiles ne servent plus : on les vide (iOS compte la mémoire
      // des toiles à part et recharge la page au-delà d'une limite). Celles que les photos repeignent restent.
      // Si le contexte graphique est perdu, la pièce est reconstruite (voir `webglcontextrestored`).
      const aGarder = new Set<unknown>([...gardees].map((t) => t.image));
      let liberes = 0;
      for (const t of textures) {
        const im = t.image;
        if (!(im instanceof HTMLCanvasElement) || aGarder.has(im) || im.width <= 1) continue;
        if (t.userData.photo || t.userData.cases || t.userData.apresPhotos || t.mipmaps?.length) continue;
        liberes += im.width * im.height * 4;
        im.width = im.height = 1;
      }
      jalon(`toiles vidées : ${Math.round(liberes / 1e6)} Mo`);
    };
    preparer()
      .catch((e) => console.warn("Palais : préparation", e))
      .then(async () => {
        if (arrete) return;
        await prochaineImage();
        exposer();
        rendu.render(scene, camera);
        jalon("première image");
        // Reflets avant d'annoncer que c'est prêt : ils tombaient juste après, quand on touche déjà l'écran
        await prochaineImage();
        if (!croquis && !arrete) await refleter();
        if (arrete) return;
        jalon("reflets");
        await prochaineImage();
        if (arrete) return;
        pret = true;
        setPreparation(null);
        jalon("préparé");
        const t2 = performance.now();
        setChargement({ fichiers: (t0 - debutChargement.current) / 1000, construction: (t1 - t0) / 1000, preparation: (t2 - t1) / 1000 });
        demander();
        if (outilsDev) (window as unknown as { __palais?: unknown }).__palais = outilsDev;
      });
    const cuire = () => {
      if (!cuisson) return;
      const parImage = telephone ? 3 : 6;
      const visibles = scene.children.map((o) => o.visible);
      // `userData.horsCuisson` : une lueur colorée (anneaux du PC) ne doit pas teindre les murs par les
      // sondes. Une lumière est éteinte plutôt que cachée (la cacher recompilerait tous les matériaux).
      const caches: THREE.Object3D[] = [];
      const eteintes: [THREE.Light, number][] = [];
      scene.traverse((o) => {
        if (!o.userData.horsCuisson) return;
        if (o instanceof THREE.Light) {
          eteintes.push([o, o.intensity]);
          o.intensity = 0;
        } else if (o.visible) {
          o.visible = false;
          caches.push(o);
        }
      });
      ambiance.visible = false;
      scene.environmentIntensity = ENV_FINAL;
      for (const m of miroirs) m.visible = false;
      for (const m of murs) for (const o of m.objets) o.visible = true;
      dehorsLoin.visible = true;
      dehorsPres.visible = false;
      try {
        const n = Math.min(parImage, totalSondes - cuisson.sonde);
        grille.bake(rendu, scene, { cubemapSize: 16, near: 0.02, far: 60, bounces: 0, start: cuisson.sonde, count: n, pass: cuisson.passe });
        cuisson.sonde += n;
        if (cuisson.sonde >= totalSondes) {
          cuisson.passe++;
          cuisson.sonde = 0;
        }
      } catch (e) {
        console.warn("Palais : lumière indirecte impossible", e);
        cuisson = null;
        scene.remove(grille);
        setLumiere(null);
      }
      scene.children.forEach((o, i) => (o.visible = visibles[i]));
      for (const m of miroirs) m.visible = true;
      for (const o of caches) o.visible = true;
      for (const [l, i] of eteintes) l.intensity = i;
      if (!cuisson) {
        ambiance.visible = true;
        scene.environmentIntensity = 0.42;
        return;
      }
      if (cuisson.passe >= PASSES) {
        cuisson = null;
        scene.remove(ambiance);
        scene.environmentIntensity = ENV_FINAL;
        grille.visible = true;
        setLumiere(null);
        refleter();
      } else {
        ambiance.visible = true;
        scene.environmentIntensity = 0.42;
        setLumiere(Math.round(((cuisson.passe * totalSondes + cuisson.sonde) / (PASSES * totalSondes)) * 100));
      }
      // Les ombres ont été recalculées pendant la cuisson, tous les murs présents : c'est la bonne.
      demander();
    };

    // ——— Photos de la chambre (stockage privé du compte) ———
    let photosChargees = false;
    let fini = false;
    const essayerPhotos = () => {
      const session = useSynchro.getState().session;
      if (photosChargees || !session) return;
      photosChargees = true;
      chargerPhotos(session.user.id, lireDetail() > 1)
        .then((photos) => {
          if (!photos || fini) return;
          return parTranches(appliquerPhotos(scene, photos.chambre, photos.coffrets), () => fini).then(demander);
        })
        .catch(() => (photosChargees = false));
    };
    essayerPhotos();
    const desabonner = useSynchro.subscribe(essayerPhotos);

    // ——— Mise en valeur d'un objet ———
    const groupes = (id: string) => scene.children.filter((o) => o.userData.id === id);
    const originaux = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
    let surligne: string | null = null;
    let pulsation = 0;
    let centres: THREE.Vector3[] = [];
    /** Place et taille d'un objet au repos (places.ts). */
    const REPOS = { position: new THREE.Vector3(0, 0, 0), scale: new THREE.Vector3(1, 1, 1) };
    const reposDe = (g: THREE.Object3D) => (g.userData.repos as typeof REPOS | undefined) ?? REPOS;
    const eteindre = () => {
      originaux.forEach((m, mesh) => (mesh.material = m));
      originaux.clear();
      if (surligne)
        for (const g of groupes(surligne)) {
          const repos = reposDe(g);
          g.scale.copy(repos.scale);
          g.position.copy(repos.position);
        }
      surligne = null;
      regardSur = null;
      suspension.visible = true;
    };
    const centreDe = (id: string) => {
      const b = new THREE.Box3();
      for (const g of groupes(id)) b.expandByObject(g);
      return b.getCenter(new THREE.Vector3());
    };
    const allumer = (id: string) => {
      eteindre();
      surligne = id;
      for (const g of groupes(id))
        g.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          const m = o.material;
          originaux.set(o, m);
          // Seuls les matériaux standard s'allument (le miroir garde le sien).
          const copie = (x: THREE.Material) => {
            if (!(x instanceof THREE.MeshStandardMaterial)) return x;
            const c = x.clone();
            c.emissive = new THREE.Color("#e08a5c");
            c.emissiveIntensity = 0.3;
            return c;
          };
          o.material = Array.isArray(m) ? m.map(copie) : copie(m);
        });
      centres = groupes(id).map((g) => new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3()));
      regardSur = id === "suspension" ? null : centreDe(id);
      pulsation = performance.now();
    };

    // ——— Voyage de la caméra ———
    let voyage: { de: Vue; a: Vue; debut: number; duree: number } | null = null;
    const partirVers = (a: Vue, duree = 900) => {
      voyage = { de: { camera: camera.position.clone(), cible: controles.target.clone() }, a, debut: performance.now(), duree };
      demander();
    };
    /** À l'intérieur : on garde le regard (la cible, tout près devant les yeux). */
    const regard = (pos: THREE.Vector3, versCible: THREE.Vector3) => pos.clone().add(versCible.clone().normalize().multiplyScalar(0.05));
    const dansLaPiece = (v: THREE.Vector3, m = 0.28) => {
      v.x = THREE.MathUtils.clamp(v.x, m, PIECE.l - m);
      v.z = THREE.MathUtils.clamp(v.z, m, PIECE.p - m);
      return v;
    };
    // Grands meubles qu'on ne traverse pas (vus de dessus, avec 13 cm d'épaules) : on glisse le long.
    const meublesHauts = ["bibliotheque", "bureau", "armoire", "lit"].flatMap((id) =>
      groupes(id).map((g) => new THREE.Box3().setFromObject(g).expandByScalar(0.13)),
    );
    const bloque = (x: number, z: number) => meublesHauts.some((b) => x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z);
    /** Hors des meubles : pousse le point au bord libre le plus proche. */
    const degager = (v: THREE.Vector3) => {
      if (!bloque(v.x, v.z)) return v;
      for (let d = 0.04; d < 1.6; d += 0.04)
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2;
          const p = dansLaPiece(new THREE.Vector3(v.x + Math.cos(a) * d, v.y, v.z + Math.sin(a) * d));
          if (!bloque(p.x, p.z)) return v.copy(p);
        }
      return v;
    };
    /** Un pas (mètres) : si un meuble gêne, on garde la part du mouvement qui le longe. */
    const avancerDe = (dx: number, dz: number) => {
      const p = camera.position;
      const avant = p.clone();
      const dedansMeuble = bloque(p.x, p.z); // (arrivé là par un autre chemin : on peut toujours en sortir)
      const essai = (x: number, z: number) => {
        const q = dansLaPiece(new THREE.Vector3(x, p.y, z));
        if (!dedansMeuble && bloque(q.x, q.z)) return false;
        p.copy(q);
        return true;
      };
      if (!essai(p.x + dx, p.z + dz) && !essai(p.x + dx, p.z)) essai(p.x, p.z + dz);
      controles.target.add(p.clone().sub(avant));
      aRendre = true;
    };
    const vueSur = (id: string): Vue => {
      const boite = new THREE.Box3();
      for (const g of groupes(id)) boite.expandByObject(g);
      const centre = boite.getCenter(new THREE.Vector3());
      if (modeActuel === "dedans") {
        // On s'avance vers l'objet s'il est loin, sans quitter la hauteur des yeux.
        const pos = camera.position.clone();
        const plat = centre.clone().sub(pos).setY(0);
        const d = plat.length();
        if (d > 1.4) pos.add(plat.multiplyScalar((d - 1.1) / d));
        degager(dansLaPiece(pos)).setY(YEUX);
        return { camera: pos, cible: regard(pos, centre.clone().sub(pos)) };
      }
      const impose = OBJETS.find((o) => o.id === id)?.vue;
      if (impose) return { camera: new THREE.Vector3(...impose.camera), cible: new THREE.Vector3(...impose.cible) };
      const rayon = Math.max(0.18, boite.getSize(new THREE.Vector3()).length() / 2);
      // On regarde l'objet depuis l'intérieur de la pièce, du côté de la caméra actuelle.
      const depuis = OBJETS.find((o) => o.id === id)?.depuis;
      const milieu = depuis ? new THREE.Vector3(depuis[0], centre.y, depuis[1]) : new THREE.Vector3(PIECE.l / 2, centre.y, PIECE.p / 2);
      const dir = milieu.sub(centre);
      dir.y = 0;
      if (dir.lengthSq() < 0.01) dir.copy(camera.position).sub(centre).setY(0);
      dir.normalize();
      dir.y = 0.45;
      dir.normalize();
      // Si la fiche va cacher le bas de la vue (téléphone), on recule pour que l'objet tienne au-dessus d'elle.
      const h = el.clientHeight;
      const cache = couvert.current || (matchMedia("(min-width: 640px)").matches ? 0 : 150);
      const recul = Math.min(1.35, h / Math.max(h * 0.5, h - cache));
      const distance = Math.min(2.6, rayon * (camera.aspect < 1 ? 3.4 : 2.6) * recul);
      const pos = centre.clone().addScaledVector(dir, distance);
      pos.x = THREE.MathUtils.clamp(pos.x, 0.15, PIECE.l - 0.15);
      pos.z = THREE.MathUtils.clamp(pos.z, 0.15, PIECE.p - 0.15);
      pos.y = THREE.MathUtils.clamp(pos.y, 0.3, PIECE.h - 0.1);
      // Jamais dans un autre meuble (la caméra du lit tombait dans la chaise) : on passe au-dessus d'un meuble bas.
      // Un meuble haut (armoire) collait la caméra au plafond, l'objet vu en plongée derrière son dessus (la
      // bibliothèque sur téléphone) : on s'arrête alors avant le premier meuble, en reculant depuis l'objet.
      const meubles: THREE.Box3[] = []; // ni posés sur l'objet ni le portant (l'éventail sur la bibliothèque)
      let haut = false;
      for (const autre of OBJETS) {
        if (autre.id === id || autre.id === "suspension") continue;
        const b = new THREE.Box3();
        for (const g of groupes(autre.id)) b.expandByObject(g);
        if (b.isEmpty()) continue;
        const porteur = b.containsPoint(centre);
        const voisin = b.intersectsBox(boite);
        b.expandByScalar(0.08);
        if (!voisin) meubles.push(b);
        if (!b.containsPoint(pos)) continue;
        if (!porteur && b.max.y + 0.1 > 2.2) haut = true;
        else pos.y = Math.min(PIECE.h - 0.1, b.max.y + 0.1);
      }
      if (haut) {
        let libre = 0.25;
        const p = new THREE.Vector3();
        for (let d = 0.25; d <= distance; d += 0.05) {
          p.copy(centre).addScaledVector(dir, d);
          const horsPiece = p.x < 0.15 || p.x > PIECE.l - 0.15 || p.z < 0.15 || p.z > PIECE.p - 0.15 || p.y > PIECE.h - 0.1;
          if (horsPiece || meubles.some((b) => b.containsPoint(p))) break;
          libre = d;
        }
        pos.copy(centre).addScaledVector(dir, libre);
      }
      return { camera: pos, cible: centre };
    };

    const changerMode = (m: Mode) => {
      if (m === modeActuel) return;
      modeActuel = m;
      eteindre();
      setChoisi(null);
      baton.set(0, 0);
      regler(m);
      redimensionner();
      partirVers(m === "dedans" ? ENTREE : VUE_ENSEMBLE, 1100);
      setMode(m);
    };
    // Mesure de fluidité : la caméra fait un tour complet sur elle-même au milieu de la pièce, à hauteur
    // d'yeux, en 10 s ; chaque image est redessinée et l'écart entre deux images noté.
    let mesure: { debut: number; duree: number; temps: number[]; fin: (m: Mesure | null) => void } | null = null;
    const rendus: number[] = [];
    let dernierCompte = 0;
    const mesurer = () =>
      new Promise<Mesure | null>((fin) => {
        if (!pret || mesure) return fin(null);
        if (modeActuel !== "dedans") changerMode("dedans");
        else eteindre();
        setTimeout(() => {
          voyage = null;
          camera.position.set(PIECE.l / 2, YEUX, PIECE.p / 2 + 0.15);
          controles.target.set(PIECE.l / 2, YEUX - 0.004, PIECE.p / 2 + 0.1);
          mesure = { debut: performance.now() + 300, duree: 10000, temps: [], fin };
          aRendre = true;
        }, 1400);
      });
    const finirMesure = () => {
      if (!mesure) return;
      const { temps, fin } = mesure;
      mesure = null;
      const ecarts = temps.slice(1).map((x, i) => x - temps[i]);
      if (ecarts.length < 2) return fin(null);
      const total = temps[temps.length - 1] - temps[0];
      const taille = rendu.getDrawingBufferSize(new THREE.Vector2());
      fin({
        detail: lireDetail(),
        triangles: 0,
        images: Math.round((ecarts.length / total) * 1000),
        lentes: Math.round((ecarts.filter((d) => d > 34).length / ecarts.length) * 100),
        pire: Math.round(Math.max(...ecarts)),
        pixels: `${taille.x}×${taille.y}`,
        le: new Date().toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
      });
    };
    /** Joystick : x vers la droite, y vers l'avant. */
    const baton = new THREE.Vector2();
    api.current = {
      mesurer,
      marcher: (x, y) => {
        baton.set(x, y);
        if (x || y) {
          voyage = null;
          setAMarche(true);
        }
      },
      allerA: (n) => {
        const c = COINS_CHAMBRE[n];
        const pos = degager(dansLaPiece(new THREE.Vector3(c.pieds[0], YEUX, c.pieds[1])));
        partirVers({ camera: pos, cible: regard(pos, new THREE.Vector3(...c.regarde).sub(pos)) }, 1000);
      },
      choisir: (id) => {
        if (id) {
          allumer(id);
          partirVers(vueSur(id));
        } else {
          eteindre();
          if (modeActuel === "ensemble") partirVers(VUE_ENSEMBLE);
        }
        setChoisi(id);
      },
      changerMode,
    };

    // Pour les captures de vérification (développement seulement).
    if (process.env.NODE_ENV !== "production") (window as unknown as { __palaisIds?: string[] }).__palaisIds = OBJETS.map((o) => o.id);
    // (exposé une fois la préparation finie : les scripts de capture attendent `window.__palais`)
    if (process.env.NODE_ENV !== "production")
      outilsDev = {
        voir: (c: number[], t: number[]) => {
          voyage = null;
          if (poseFixe) redimensionner();
          poseFixe = false;
          regardSur = null;
          suspension.visible = true;
          camera.position.set(c[0], c[1], c[2]);
          controles.target.set(t[0], t[1], t[2]);
          controles.update();
          demander();
        },
        /** Place la caméra exactement où une photo a été prise (pose calculée par calibration) : `m` = lignes
         * droite, bas, avant de l'appareil ; `f`, `l`, `h` en pixels de la photo. Le cadre de la photo est
         * centré dans la vue ; rend sa taille en pixels d'écran, pour superposer la 3D à la photo. */
        photo: (c: number[], m: number[][], f: number, l: number, h: number) => {
          eteindre();
          voyage = null;
          poseFixe = true;
          suspension.visible = true;
          const { clientWidth: cl, clientHeight: ch } = el;
          const k = Math.min(cl / l, ch / h);
          camera.clearViewOffset();
          camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(ch / (2 * f * k)));
          camera.aspect = cl / ch;
          camera.updateProjectionMatrix();
          camera.position.set(c[0], c[1], c[2]);
          const v = (l: number[], s: number) => new THREE.Vector3(...(l as [number, number, number])).multiplyScalar(s);
          camera.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(v(m[0], 1), v(m[1], -1), v(m[2], -1)));
          demander();
          return { l: l * k, h: h * k };
        },
        infos: () => rendu.info.render,
        /** Triangles de la scène et mémoire des géométries (Mo), pour le test de fluidité. */
        geometrie: () => {
          let triangles = 0;
          let octets = 0;
          const vues = new Set<THREE.BufferGeometry>();
          scene.traverse((o) => {
            const g = (o as THREE.Mesh).isMesh ? (o as THREE.Mesh).geometry : null;
            if (!g) return;
            triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
            if (vues.has(g)) return;
            vues.add(g);
            for (const a of Object.values(g.attributes)) octets += (a as THREE.BufferAttribute).array.byteLength;
            if (g.index) octets += g.index.array.byteLength;
          });
          return { triangles: Math.round(triangles), mo: Math.round(octets / 1e6) };
        },
        /** Ce qui est sous un point de l'image (x, y de 0 à 1) : maillage, objet, matériau, point touché. */
        quoi: (x: number, y: number) => {
          const r = new THREE.Raycaster();
          r.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera);
          return r.intersectObjects(scene.children, true).filter((t) => t.object.visible).slice(0, 4).map((t) => {
            const m = (t.object as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
            const chaine: string[] = [];
            for (let o: THREE.Object3D | null = t.object; o; o = o.parent) if (o.name) chaine.push(o.name);
            return { chaine, type: m?.type, couleur: m?.color?.getHexString(), rugosite: m?.roughness, vernis: m?.clearcoat, point: t.point.toArray().map((v) => +v.toFixed(3)) };
          });
        },
        /** Change le matériau sous un point de l'image (essais de réglage) : regler(0.5, 0.5, { roughness: 0.3 }). */
        regler: (x: number, y: number, valeurs: Record<string, unknown>) => {
          const r = new THREE.Raycaster();
          r.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera);
          const t = r.intersectObjects(scene.children, true).find((i) => i.object.visible);
          const m = t && ((t.object as THREE.Mesh).material as THREE.MeshPhysicalMaterial & Record<string, unknown>);
          if (!m) return null;
          for (const [k, v] of Object.entries(valeurs)) {
            const actuel = m[k];
            if (actuel instanceof THREE.Color) actuel.set(v as THREE.ColorRepresentation);
            else m[k] = v;
          }
          m.needsUpdate = true;
          demander();
          return m.name || m.type;
        },
        /** Programmes compilés et textures (taille, matériaux) : ce qui coûte au chargement. */
        stats: () => {
          const textures = new Map<THREE.Texture, string[]>();
          const materiaux = new Set<THREE.Material>();
          scene.traverse((o) => {
            const m = (o as THREE.Mesh).material;
            if (!m) return;
            for (const x of Array.isArray(m) ? m : [m]) {
              materiaux.add(x);
              for (const v of Object.values(x)) if (v instanceof THREE.Texture) textures.set(v, [...(textures.get(v) ?? []), x.type]);
            }
          });
          const liste = [...textures].map(([t, ms]) => {
            const im = t.image as { width?: number; height?: number } | null;
            return { l: im?.width ?? 0, h: im?.height ?? 0, nom: t.name, mats: ms.length, type: ms[0] };
          });
          const cles = (rendu.info.programs ?? []).map((p) => (p as unknown as { cacheKey: string; name: string }).cacheKey);
          return { programmes: rendu.info.programs?.length ?? 0, materiaux: materiaux.size, textures: liste, memoire: rendu.info.memory, cles };
        },
        exposition: () => ({ valeur: rendu.toneMappingExposure, vitre: partDeLaVitre() }),
        /** Pour les essais de lumière dans la console (éteindre une source, cacher la grille). */
        scene,
        rendu,
        grille,
        camera,
        THREE,
        rendre: () => demander(),
        /** Lumière indirecte calculée, à enregistrer dans public/documents/palais/lumiere.json. */
        exporterLumiere: () => {
          if (cuisson || dejaCuite) return null;
          const rt = (grille as unknown as { _renderTarget: THREE.WebGL3DRenderTarget | null })._renderTarget;
          if (!rt) return null;
          const [nx, ny, nz] = [rt.width, rt.height, rt.depth];
          const tout = new Uint16Array(nx * ny * nz * 4);
          const couche = new Uint16Array(nx * ny * 4);
          for (let z = 0; z < nz; z++) {
            rendu.setRenderTarget(rt, z);
            rendu.readRenderTargetPixels(rt, 0, 0, nx, ny, couche);
            tout.set(couche, z * nx * ny * 4);
          }
          rendu.setRenderTarget(null);
          let binaire = "";
          const octets = new Uint8Array(tout.buffer);
          for (let i = 0; i < octets.length; i++) binaire += String.fromCharCode(octets[i]);
          const r = grille.resolution;
          return { v: 1, res: [r.x, r.y, r.z], profondeur: nz, donnees: btoa(binaire) };
        },
        /** Boîte englobante de chaque objet, en mètres (vérification des places). */
        boites: () => {
          const r: Record<string, number[]> = {};
          scene.traverse((o) => {
            if (!o.userData.id) return;
            const b = new THREE.Box3().setFromObject(o);
            r[o.userData.id] = [...b.min.toArray(), ...b.max.toArray()].map((v) => +v.toFixed(3));
          });
          return r;
        },
        /** Boîtes de chaque maillage des objets (développement : ce qui touche le fond du bureau…). */
        pieces: (ids: string[]) => {
          const r: Record<string, number[][]> = {};
          scene.traverse((o) => {
            const id = o.parent?.userData.id;
            if (!(o instanceof THREE.Mesh) || !ids.includes(id)) return;
            const b = new THREE.Box3().setFromObject(o);
            (r[id] ??= []).push([...b.min.toArray(), ...b.max.toArray()].map((v) => +v.toFixed(3)));
          });
          return r;
        },
        lumiere: () => (cuisson ? cuisson.passe * totalSondes + cuisson.sonde : -1),
        /** Cadre un objet comme au toucher, sans le mettre en valeur (captures d'évaluation). */
        cadrer: (id: string) => {
          voyage = null;
          const v = vueSur(id);
          suspension.visible = true;
          regardSur = id === "suspension" ? null : centreDe(id);
          camera.position.copy(v.camera);
          controles.target.copy(v.cible);
          controles.update();
          demander();
        },
        mode: (m: Mode) => changerMode(m),
        pose: () => [...camera.position.toArray(), ...controles.target.clone().sub(camera.position).normalize().toArray()].map((v) => +v.toFixed(2)),
        photos: async (url: string, coffrets?: string) => {
          const lire = async (u: string) => createImageBitmap(await (await fetch(u)).blob());
          const n = await parTranches(appliquerPhotos(scene, await lire(url), coffrets ? await lire(coffrets) : null), () => fini);
          demander();
          return n;
        },
      };

    // ——— Toucher un objet ———
    // (deux doigts à l'intérieur : écarter pour avancer, pincer pour reculer ; la molette fait pareil)
    const doigts = new Map<number, { x: number; y: number }>();
    let ecart = 0;
    const versAvant = (m: number) => {
      const d = controles.target.clone().sub(camera.position).setY(0).normalize();
      avancerDe(d.x * m, d.z * m);
      setAMarche(true);
    };
    const ecartDoigts = () => {
      const [a, b] = [...doigts.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const doigtBas = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (doigts.size === 2) {
        ecart = ecartDoigts();
        depart = null; // ce n'est plus un toucher
      }
    };
    const doigtBouge = (e: PointerEvent) => {
      const d = doigts.get(e.pointerId);
      if (!d) return;
      d.x = e.clientX;
      d.y = e.clientY;
      if (doigts.size !== 2 || modeActuel !== "dedans") return;
      const n = ecartDoigts();
      versAvant((n - ecart) * 0.007);
      ecart = n;
    };
    const doigtHaut = (e: PointerEvent) => doigts.delete(e.pointerId);
    const molette = (e: WheelEvent) => {
      if (modeActuel !== "dedans" || !pret) return;
      e.preventDefault();
      voyage = null;
      versAvant(THREE.MathUtils.clamp(-e.deltaY * (e.deltaMode ? 20 : 1), -120, 120) * 0.0022);
    };
    const rayon = new THREE.Raycaster();
    const souris = new THREE.Vector2();
    let depart: { x: number; y: number; t: number } | null = null;
    const bas = (e: PointerEvent) => {
      depart = { x: e.clientX, y: e.clientY, t: performance.now() };
      voyage = null;
    };
    const haut = (e: PointerEvent) => {
      if (!depart) return;
      const bouge = Math.hypot(e.clientX - depart.x, e.clientY - depart.y);
      depart = null;
      if (bouge > 8) return;
      const r = rendu.domElement.getBoundingClientRect();
      souris.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      rayon.setFromCamera(souris, camera);
      const touches = rayon.intersectObjects(scene.children, true).filter((t) => t.object.layers.test(camera.layers) && visibleVraiment(t.object));
      for (const t of touches) {
        if (modeActuel === "dedans" && t.object === sol) {
          // Toucher le sol : on y marche, le regard garde sa direction.
          const pos = degager(dansLaPiece(t.point.clone())).setY(YEUX);
          setAMarche(true);
          partirVers({ camera: pos, cible: pos.clone().add(controles.target.clone().sub(camera.position)) }, 700);
          return;
        }
        let o: THREE.Object3D | null = t.object;
        while (o && !o.userData.id) o = o.parent;
        if (o?.userData.id) {
          api.current?.choisir(o.userData.id);
          return;
        }
        // Un mur ou le sol arrête le rayon.
        if (t.object instanceof THREE.Mesh) break;
      }
    };
    rendu.domElement.addEventListener("pointerdown", bas);
    rendu.domElement.addEventListener("pointerup", haut);
    rendu.domElement.addEventListener("pointerdown", doigtBas);
    rendu.domElement.addEventListener("wheel", molette, { passive: false });
    window.addEventListener("pointermove", doigtBouge);
    window.addEventListener("pointerup", doigtHaut);
    window.addEventListener("pointercancel", doigtHaut);

    // ——— Marcher au clavier (flèches, ZQSD ou WASD), à l'intérieur ———
    const touchesTenues = new Set<string>();
    const AVANT = ["ArrowUp", "z", "w"];
    const ARRIERE = ["ArrowDown", "s"];
    const GAUCHE = ["q", "a"];
    const DROITE = ["d"];
    // Flèches gauche et droite : tourner la tête (tout se fait au clavier, sans la souris)
    const toutes = [...AVANT, ...ARRIERE, ...GAUCHE, ...DROITE, "ArrowLeft", "ArrowRight"];
    const clavierBas = (e: KeyboardEvent) => {
      if (modeActuel !== "dedans" || e.metaKey || e.ctrlKey || e.altKey) return;
      const cible = e.target as HTMLElement | null;
      if (cible?.closest("input, textarea, [contenteditable]")) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!toutes.includes(k)) return;
      e.preventDefault();
      touchesTenues.add(k);
      voyage = null;
    };
    const clavierHaut = (e: KeyboardEvent) => touchesTenues.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    window.addEventListener("keydown", clavierBas);
    window.addEventListener("keyup", clavierHaut);
    window.addEventListener("blur", () => touchesTenues.clear());
    const devant = new THREE.Vector3();
    const allure = new THREE.Vector2();
    const cote = new THREE.Vector3();
    let derniere = 0;

    // ——— Boucle ———
    let anim = 0;
    const boucle = (t: number) => {
      anim = requestAnimationFrame(boucle);
      const dt = Math.min(0.05, (t - (derniere || t)) / 1000);
      derniere = t;
      if (modeActuel === "dedans" && pret && !mesure) {
        devant.copy(controles.target).sub(camera.position).setY(0).normalize();
        cote.set(-devant.z, 0, devant.x);
        const tient = (l: string[]) => (l.some((k) => touchesTenues.has(k)) ? 1 : 0);
        const vise = new THREE.Vector2(baton.x + tient(DROITE) - tient(GAUCHE), baton.y + tient(AVANT) - tient(ARRIERE));
        if (vise.length() > 1) vise.normalize();
        // Départ et arrêt en douceur (un dixième de seconde)
        allure.lerp(vise, 1 - Math.exp(-dt * 11));
        if (vise.lengthSq() === 0 && allure.length() < 0.02) allure.set(0, 0);
        if (allure.lengthSq() > 0) {
          const v = 1.25 * dt;
          avancerDe((devant.x * allure.y + cote.x * allure.x) * v, (devant.z * allure.y + cote.z * allure.x) * v);
        }
        const tour = tient(["ArrowLeft"]) - tient(["ArrowRight"]);
        if (tour) {
          const d = controles.target.clone().sub(camera.position).applyAxisAngle(new THREE.Vector3(0, 1, 0), tour * 1.7 * dt);
          controles.target.copy(camera.position).add(d);
          aRendre = true;
        }
      }
      if (!pret) return;
      const visee = couvert.current / 2;
      if (visee !== decalage) {
        decalage = Math.abs(visee - decalage) < 0.5 ? visee : decalage + (visee - decalage) * Math.min(1, dt * 8);
        appliquerDecalage();
        aRendre = true;
      }
      if (cuisson && !voyage && !depart) cuire();
      if (voyage) {
        const k = Math.min(1, (t - voyage.debut) / voyage.duree);
        const e = lisse(k);
        camera.position.lerpVectors(voyage.de.camera, voyage.a.camera, e);
        const deA = voyage.de.cible.distanceTo(voyage.de.camera);
        const aA = voyage.a.cible.distanceTo(voyage.a.camera);
        if (modeActuel === "dedans" && deA < 0.2 && aA < 0.2) {
          // À l'intérieur, la tête tourne (par le plus court) au lieu de passer par le point d'où l'on regarde
          const s0 = new THREE.Spherical().setFromVector3(voyage.de.cible.clone().sub(voyage.de.camera));
          const s1 = new THREE.Spherical().setFromVector3(voyage.a.cible.clone().sub(voyage.a.camera));
          const dTheta = ((((s1.theta - s0.theta) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
          s0.set(0.05, s0.phi + (s1.phi - s0.phi) * e, s0.theta + dTheta * e);
          controles.target.setFromSpherical(s0).add(camera.position);
        } else controles.target.lerpVectors(voyage.de.cible, voyage.a.cible, e);
        if (k >= 1) voyage = null;
        aRendre = true;
      }
      if (surligne) {
        const k = (t - pulsation) / 650;
        if (k < 1) {
          const s = 1 + Math.sin(k * Math.PI) * 0.045;
          groupes(surligne).forEach((g, i) => {
            const repos = reposDe(g);
            g.scale.copy(repos.scale).multiplyScalar(s);
            g.position.copy(repos.position).sub(centres[i]).multiplyScalar(s).add(centres[i]);
          });
          aRendre = true;
        } else {
          for (const g of groupes(surligne)) {
            const repos = reposDe(g);
            g.scale.copy(repos.scale);
            g.position.copy(repos.position);
          }
        }
      }
      if (mesure && t >= mesure.debut) {
        const a = ((t - mesure.debut) / mesure.duree) * Math.PI * 2;
        controles.target.set(camera.position.x - Math.sin(a) * 0.05, YEUX - 0.004, camera.position.z - Math.cos(a) * 0.05);
        aRendre = true;
      }
      if (compteurRef.current && t - dernierCompte > 500) {
        dernierCompte = t;
        while (rendus.length && t - rendus[0] > 1000) rendus.shift();
        setImages(rendus.length && t - rendus[rendus.length - 1] < 400 ? rendus.length : null);
      }
      const bouge = !poseFixe && controles.update();
      if (!aRendre && !bouge) return;
      aRendre = false;
      majMurs();
      exposer();
      rendu.render(scene, camera);
      if (compteurRef.current) rendus.push(t);
      if (mesure && t >= mesure.debut) {
        mesure.temps.push(t);
        if (t - mesure.debut >= mesure.duree) finirMesure();
      }
    };
    anim = requestAnimationFrame(boucle);

    return () => {
      cancelAnimationFrame(anim);
      mesure?.fin(null);
      mesure = null;
      fini = true;
      arrete = true;
      desabonner();
      window.removeEventListener("keydown", clavierBas);
      window.removeEventListener("keyup", clavierHaut);
      window.removeEventListener("pointermove", doigtBouge);
      window.removeEventListener("pointerup", doigtHaut);
      window.removeEventListener("pointercancel", doigtHaut);
      rendu.domElement.removeEventListener("pointerdown", doigtBas);
      rendu.domElement.removeEventListener("wheel", molette);
      grille.dispose();
      observateur.disconnect();
      controles.dispose();
      rendu.domElement.removeEventListener("pointerdown", bas);
      rendu.domElement.removeEventListener("pointerup", haut);
      rendu.domElement.removeEventListener("webglcontextrestored", restaure);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          const m = o.material;
          (Array.isArray(m) ? m : [m]).forEach((x) => {
            (x as THREE.MeshStandardMaterial).map?.dispose();
            x.dispose();
          });
        }
      });
      refletsPiece?.dispose();
      pmrem.dispose();
      rendu.dispose();
      rendu.domElement.remove();
      api.current = null;
    };
  }

  const objet = OBJETS.find((o) => o.id === choisi);
  const changerDetail = (d: Detail) => {
    if (d === detail || mesureEnCours) return;
    localStorage.setItem(CLE_DETAIL, String(d));
    setDetail(d);
  };
  const lancerMesure = async () => {
    if (!api.current || mesureEnCours || preparation !== null) return;
    setMesureEnCours(true);
    const etaitPlein = pleinEcran;
    if (!etaitPlein) entrerPleinEcran();
    await new Promise((r) => setTimeout(r, 500));
    const m = await api.current?.mesurer();
    if (!etaitPlein) quitterPleinEcran();
    setMesureEnCours(false);
    if (!m) return;
    setMesures((avant) => {
      const liste = [{ ...m, triangles }, ...avant].slice(0, 8);
      localStorage.setItem(CLE_MESURES, JSON.stringify(liste));
      return liste;
    });
  };

  // Hauteur de la vue cachée par la fiche d'un objet (téléphone seulement : ailleurs, elle tient dans un coin).
  useEffect(() => {
    const f = fiche.current;
    const c = cadre.current;
    const mesurerFiche = () => {
      couvert.current =
        f && c && !matchMedia("(min-width: 640px)").matches
          ? Math.max(0, c.getBoundingClientRect().bottom - f.getBoundingClientRect().top + 8)
          : 0;
    };
    mesurerFiche();
    if (!f) return;
    const obs = new ResizeObserver(mesurerFiche);
    obs.observe(f);
    if (c) obs.observe(c);
    return () => {
      obs.disconnect();
      couvert.current = 0;
    };
  }, [choisi, pleinEcran]);

  // Échap ferme la fiche (sur ordinateur, comme une fenêtre).
  useEffect(() => {
    if (!choisi) return;
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) api.current?.choisir(null);
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [choisi]);

  const rang = objet ? OBJETS.indexOf(objet) : -1;
  const choisirDansLeParcours = (id: string) => {
    api.current?.choisir(id);
    // La vue remonte à l'écran si elle en est sortie (en haut, ou sous la barre du bas du téléphone).
    const r = cadre.current?.getBoundingClientRect();
    if (r && !pleinEcran && (r.top < 60 || r.bottom > innerHeight - 90)) cadre.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const chargementTotal = chargement ? chargement.fichiers + chargement.construction + chargement.preparation : 0;

  // En plein écran, les commandes s'écartent de l'encoche et de la barre d'accueil de l'iPhone.
  const haut = pleinEcran ? "top-[max(0.75rem,env(safe-area-inset-top))]" : "top-3";
  const bas = pleinEcran ? "bottom-[max(0.75rem,env(safe-area-inset-bottom))]" : "bottom-3";

  return (
    <div className="grid grid-cols-1 gap-4">
      <div
        ref={cadre}
        className={
          pleinEcran
            ? "fixed inset-0 z-[90] overflow-hidden bg-blush"
            : "relative scroll-mt-20 overflow-hidden rounded-[22px] border border-line bg-blush shadow-card"
        }
      >
        <div
          ref={hote}
          className={pleinEcran ? "h-[100dvh] w-full" : "h-[calc(100dvh-22rem)] min-h-[340px] w-full sm:h-[68dvh]"}
          aria-label="Ta chambre en 3D"
          role="img"
        />
        <button
          type="button"
          onClick={pleinEcran ? quitterPleinEcran : entrerPleinEcran}
          aria-label={pleinEcran ? "Quitter le plein écran" : "Plein écran"}
          className={`absolute right-3 grid size-11 place-items-center rounded-full bg-surface/90 shadow-card hover:text-accent ${
            pleinEcran ? "top-[max(0.75rem,env(safe-area-inset-top))]" : "top-3"
          }`}
        >
          {pleinEcran ? <Shrink size={18} /> : <Expand size={18} />}
        </button>
        {compteur && preparation === null && (
          <p
            className={`pointer-events-none absolute right-3 rounded-full bg-surface/90 px-3 py-1.5 text-[12.5px] font-semibold tabular-nums shadow-card ${
              pleinEcran ? "top-[calc(max(0.75rem,env(safe-area-inset-top))+3.4rem)]" : "top-[3.65rem]"
            }`}
          >
            {images === null ? "— img/s" : `${images} img/s`}
          </p>
        )}
        {mesureEnCours && (
          <div className="pointer-events-none absolute inset-x-0 top-1/3 grid place-items-center">
            <p className="rounded-full bg-surface/90 px-4 py-2 text-[13px] font-medium text-muted shadow-card" aria-live="polite">
              Mesure en cours · 10 s, ne touche pas l&apos;écran
            </p>
          </div>
        )}
        {preparation !== null && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <div className="w-56 rounded-2xl bg-surface/90 px-4 py-2.5 shadow-card" role="status">
              <p className="text-center text-[13px] font-medium text-muted">Préparation de ta chambre · {preparation} %</p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${preparation}%` }} />
              </div>
            </div>
          </div>
        )}
        {/* À l'intérieur : aller droit à un coin de la chambre. */}
        {!choisi && mode === "dedans" && preparation === null && !mesureEnCours && (
          <div className={`absolute left-3 right-[4.25rem] ${haut}`}>
            <div className="flex gap-1 overflow-x-auto pb-2 sm:gap-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-defile role="group" aria-label="Aller à">
              {COINS_CHAMBRE.map((c, n) => (
                <button
                  key={c.nom}
                  type="button"
                  onClick={() => api.current?.allerA(n)}
                  className="min-h-11 min-w-11 shrink-0 rounded-full bg-surface/90 px-2.5 text-[13px] sm:px-3.5 font-semibold shadow-card hover:text-accent"
                >
                  {c.nom}
                </button>
              ))}
            </div>
          </div>
        )}
        {!choisi && preparation === null && !mesureEnCours && (mode === "ensemble" || !aMarche) && (
          <p
            className={`pointer-events-none absolute left-3 max-w-[calc(100%-4.75rem)] rounded-[14px] bg-surface/85 px-3 py-1.5 text-[12.5px] font-medium leading-snug text-muted shadow-card ${
              mode === "ensemble" ? haut : pleinEcran ? "top-[calc(max(0.75rem,env(safe-area-inset-top))+3.25rem)]" : "top-16"
            }`}
          >
            {mode === "ensemble" ? (
              <>
                <span className="hidden max-sm:pointer-coarse:inline">Glisse · pince · touche un objet</span>
                <span className="hidden sm:pointer-coarse:inline">Glisse pour tourner · pince pour t&apos;approcher · touche un objet</span>
                <span className="pointer-coarse:hidden">Glisse pour tourner · molette pour t&apos;approcher · clique sur un objet</span>
              </>
            ) : (
              <>
                <span className="hidden pointer-coarse:inline">Joystick pour marcher · glisse ailleurs pour regarder · touche un objet</span>
                <span className="pointer-coarse:hidden">Glisse pour regarder · flèches, ZQSD ou molette pour marcher · clique sur un objet</span>
              </>
            )}
          </p>
        )}
        {!choisi && preparation === null && (
          <div className={`pointer-events-none absolute inset-x-3 flex items-end justify-between gap-2 [&>*]:pointer-events-auto ${bas}`}>
            {mode === "dedans" && !mesureEnCours && <Manette marcher={(x, y) => api.current?.marcher(x, y)} />}
            <p
              className={`!pointer-events-none rounded-full bg-surface/85 px-3 py-1.5 text-[12px] font-medium text-muted shadow-card transition-opacity duration-500 ${
                lumiere === null ? "opacity-0" : "opacity-100"
              }`}
              aria-live="polite"
            >
              {lumiere !== null && (
                <>
                  <span className="sm:hidden">Lumière · {lumiere} %</span>
                  <span className="hidden sm:inline">Lumière en cours de calcul · {lumiere} %</span>
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => {
                // Sur téléphone, on marche en plein écran : le joystick a la place, et la page ne bouge pas sous le pouce.
                if (mode === "ensemble" && !pleinEcran && matchMedia("(pointer: coarse) and (max-width: 639px)").matches) entrerPleinEcran();
                api.current?.changerMode(mode === "ensemble" ? "dedans" : "ensemble");
              }}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-surface/95 px-4 text-[13.5px] font-semibold shadow-card hover:text-accent"
            >
              {mode === "ensemble" ? (
                <>
                  <Footprints size={16} /> Entrer dans la chambre
                </>
              ) : (
                <>
                  <Rotate3d size={16} /> Vue d&apos;ensemble
                </>
              )}
            </button>
          </div>
        )}
        {choisi && mode === "ensemble" && (
          <button
            type="button"
            onClick={() => api.current?.choisir(null)}
            className={`absolute right-16 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface/90 px-3 text-[13px] font-semibold shadow-card hover:text-accent ${haut}`}
          >
            <Maximize2 size={15} /> Toute la chambre
          </button>
        )}
        {objet && (
          <div
            ref={fiche}
            className={`absolute inset-x-3 rounded-2xl border border-line bg-surface/95 p-3.5 pb-1.5 shadow-card sm:p-4 sm:pb-2 sm:inset-x-auto sm:left-3 sm:w-[340px] ${bas}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="surtitre text-accent">
                  Objet {rang + 1} sur {OBJETS.length}
                </p>
                <h2 className="mt-0.5 text-[19px] leading-tight sm:text-[21px]">{objet.nom}</h2>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => api.current?.choisir(null)}
                className="-mr-2 -mt-1 grid size-10 shrink-0 place-items-center rounded-full text-muted hover:text-ink"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-1 text-[13.5px] leading-snug text-muted sm:text-[14px]">{objet.detail}</p>
            {/* Le parcours se fait dans l'ordre : d'un objet au suivant sans repasser par la liste. */}
            <div className="mt-2 -mx-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => api.current?.choisir(OBJETS[rang - 1].id)}
                className={`inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-[13.5px] font-semibold hover:text-accent ${rang === 0 ? "invisible" : ""}`}
              >
                <ChevronLeft size={17} /> Précédent
              </button>
              <button
                type="button"
                onClick={() => api.current?.choisir(OBJETS[rang + 1].id)}
                className={`inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-[13.5px] font-semibold text-accent hover:opacity-80 ${
                  rang === OBJETS.length - 1 ? "invisible" : ""
                }`}
              >
                Suivant <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}
      </div>

      <section>
        <h2 className="text-[18px]">Le parcours</h2>
        <p className="mt-0.5 text-[13px] leading-snug text-muted">
          Depuis la porte, dans le sens de la visite. Bientôt, tu pourras accrocher une notion à chaque objet.
        </p>
        {ZONES.map((zone, z) => {
          const de = OBJETS.findIndex((o) => o.id === zone.depuis);
          const suivante = ZONES[z + 1];
          const a = suivante ? OBJETS.findIndex((o) => o.id === suivante.depuis) : OBJETS.length;
          return (
            <div key={zone.titre} className="mt-3">
              <h3 className="surtitre mb-1.5 text-muted">{zone.titre}</h3>
              <div className="flex flex-wrap gap-1.5">
                {OBJETS.slice(de, a).map((o, k) => (
                  <button
                    key={o.id}
                    type="button"
                    aria-pressed={choisi === o.id}
                    onClick={() => choisirDansLeParcours(o.id)}
                    className={`min-h-9 rounded-full border px-3 text-[13px] font-medium transition-colors ${
                      choisi === o.id ? "border-accent bg-accent text-on-accent" : "border-line bg-surface hover:border-ink/30"
                    }`}
                  >
                    <span className="mr-1 text-[11px] opacity-60">{de + k + 1}</span>
                    {sansArticle(o.nom)}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {/* Outil de test (demandé pour mesurer la fluidité sur son iPhone) : replié, après le parcours. */}
      <details className="group rounded-[18px] border border-line bg-surface shadow-card">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-2 text-[16px] font-semibold">
            <Gauge size={17} className="text-accent" /> Test de fluidité
          </span>
          <span className="inline-flex items-center gap-2 text-[12.5px] tabular-nums text-muted">
            {chargement ? `Chargement ${secondes(chargementTotal)}` : triangles > 0 ? `${milliers(triangles)} triangles` : null}
            <ChevronDown size={17} className="transition-transform group-open:rotate-180" />
          </span>
        </summary>
        <div className="px-4 pb-4">
        {triangles > 0 && <p className="text-[12.5px] text-muted tabular-nums">{milliers(triangles)} triangles</p>}
        <p className="mt-1 text-[13px] leading-snug text-muted">
          ×2 : images deux fois plus fines (coffrets, tapis, livres) et formes plus rondes. ×4 : toutes les textures et tous les
          reliefs en pleine finesse. C&apos;est plus net de près, mais plus long à charger. Choisis un niveau, puis lance la mesure : la caméra fait un tour sur elle-même pendant 10 s, en plein écran.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-medium">Détails</span>
          {DETAILS.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={detail === d}
              onClick={() => changerDetail(d)}
              className={`min-h-9 min-w-12 rounded-full border px-3 text-[13px] font-semibold tabular-nums transition-colors ${
                detail === d ? "border-accent bg-accent text-on-accent" : "border-line bg-surface hover:border-ink/30"
              }`}
            >
              ×{d}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            onClick={lancerMesure}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-accent px-4 text-[13.5px] font-semibold text-on-accent shadow-card"
          >
            {mesureEnCours ? "Mesure en cours…" : preparation !== null ? "Préparation…" : "Mesurer (10 s)"}
          </button>
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-[13px]">
            <input type="checkbox" checked={compteur} onChange={(e) => montrerCompteur(e.target.checked)} className="size-4 accent-[var(--accent)]" />
            Afficher les images par seconde
          </label>
        </div>
        {chargement && (
          <p className="mt-2 text-[12.5px] tabular-nums text-muted">
            Chargement : <span className="font-semibold text-ink">{secondes(chargementTotal)}</span> (fichiers{" "}
            {secondes(chargement.fichiers)}, construction {secondes(chargement.construction)}, préparation {secondes(chargement.preparation)})
          </p>
        )}
        {mesures.length > 0 && (
          <div className="mt-3 overflow-x-auto" data-defile>
            <table className="w-full text-left text-[12px] sm:text-[12.5px] tabular-nums">
              <thead className="text-muted">
                <tr>
                  <th className="py-1 pr-2 sm:pr-3 font-medium">Détails</th>
                  <th className="py-1 pr-2 sm:pr-3 font-medium">Triangles</th>
                  <th className="py-1 pr-2 sm:pr-3 font-medium">Images/s</th>
                  <th className="py-1 pr-2 sm:pr-3 font-medium">Lentes</th>
                  <th className="py-1 pr-2 sm:pr-3 font-medium">Pire image</th>
                  <th className="hidden py-1 font-medium sm:table-cell">Le</th>
                </tr>
              </thead>
              <tbody>
                {mesures.map((m, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="py-1 pr-2 sm:pr-3 font-semibold">×{m.detail}</td>
                    <td className="py-1 pr-2 sm:pr-3">{milliers(m.triangles)}</td>
                    <td className={`py-1 pr-2 sm:pr-3 font-semibold ${m.images >= 50 ? "text-ink" : m.images >= 30 ? "text-accent" : "text-[color:var(--danger,#b5573d)]"}`}>{m.images}</td>
                    <td className="py-1 pr-2 sm:pr-3">{m.lentes} %</td>
                    <td className="py-1 pr-2 sm:pr-3">{m.pire} ms</td>
                    <td className="hidden py-1 text-muted sm:table-cell">{m.le}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[12px] leading-snug text-muted">
              À partir de 50 images par seconde, c&apos;est fluide ; sous 30, ça saccade. « Lentes » : images qui ont mis plus de 1/30 s.
            </p>
          </div>
        )}
        </div>
      </details>
    </div>
  );
}
