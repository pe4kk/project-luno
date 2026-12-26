"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { Maximize2, X } from "lucide-react";
import { construireChambre, OBJETS, PIECE } from "./scene-chambre";

type Vue = { camera: THREE.Vector3; cible: THREE.Vector3 };
const VUE_ENSEMBLE: Vue = {
  camera: new THREE.Vector3(PIECE.l * 0.5, 4.6, PIECE.p + 2.4),
  cible: new THREE.Vector3(PIECE.l * 0.5, 0.3, PIECE.p * 0.48),
};

const lisse = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Visite de la chambre en 3D (palais mental). Glisser pour tourner, pincer ou molette pour
 * s'approcher, toucher un objet pour zoomer dessus. Les murs entre la caméra et la pièce
 * s'effacent, comme une maison de poupée.
 */
export function Visite3D() {
  const hote = useRef<HTMLDivElement>(null);
  const [choisi, setChoisi] = useState<string | null>(null);
  const api = useRef<{ choisir: (id: string | null) => void } | null>(null);

  useEffect(() => {
    const el = hote.current;
    if (!el) return;
    const telephone = window.matchMedia("(pointer: coarse)").matches;

    const rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    rendu.setPixelRatio(Math.min(window.devicePixelRatio, telephone ? 2 : 1.75));
    rendu.shadowMap.enabled = true;
    rendu.shadowMap.type = THREE.PCFShadowMap;
    // Rien ne bouge dans la chambre : les ombres sont calculées une seule fois.
    rendu.shadowMap.autoUpdate = false;
    rendu.toneMapping = THREE.NeutralToneMapping;
    rendu.toneMappingExposure = 1.0;
    el.appendChild(rendu.domElement);
    rendu.domElement.style.touchAction = "none";
    rendu.domElement.style.display = "block";

    RectAreaLightUniformsLib.init();
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(rendu);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.42;

    const camera = new THREE.PerspectiveCamera(50, 1, 0.03, 60);
    camera.position.copy(VUE_ENSEMBLE.camera);

    // Lumière du jour : ciel diffus, soleil d'hiver qui entre par la fenêtre, reflet du ciel
    // sur la vitre (lumière rectangulaire), plafonnier tamisé.
    scene.add(new THREE.HemisphereLight("#fdf6ee", "#7a5f45", 0.8));
    const soleil = new THREE.DirectionalLight("#ffeccc", 2.4);
    soleil.position.set(0.35, 3.3, -2.4);
    soleil.target.position.set(1.45, 0, 1.7);
    soleil.castShadow = true;
    const taille = telephone ? 2048 : 4096;
    soleil.shadow.mapSize.set(taille, taille);
    Object.assign(soleil.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 0.5, far: 9 });
    soleil.shadow.bias = -0.0004;
    soleil.shadow.normalBias = 0.015;
    soleil.shadow.radius = 3;
    // Les murs et le plafond projettent leur ombre même quand on les efface (calque 1).
    soleil.shadow.camera.layers.enable(1);
    scene.add(soleil, soleil.target);
    const ciel = new THREE.RectAreaLight("#dfe9ff", 4.5, 0.8, 1.46);
    ciel.position.set(0.9, 1.65, 0.02);
    ciel.lookAt(0.9, 1.3, 2);
    scene.add(ciel);
    const plafonnier = new THREE.PointLight("#fff2e2", 0.35, 6, 1.6);
    plafonnier.position.set(PIECE.l / 2, PIECE.h - 0.25, PIECE.p / 2);
    scene.add(plafonnier);

    const { murs, dehorsLoin, dehorsPres } = construireChambre(scene, telephone);

    const controles = new OrbitControls(camera, rendu.domElement);
    controles.target.copy(VUE_ENSEMBLE.cible);
    controles.enableDamping = true;
    controles.dampingFactor = 0.08;
    controles.minDistance = 0.35;
    controles.maxDistance = 8;
    controles.maxPolarAngle = Math.PI * 0.62;
    controles.screenSpacePanning = true;
    controles.update();

    // ——— Rendu à la demande ———
    let aRendre = true;
    const demander = () => (aRendre = true);
    controles.addEventListener("change", demander);

    const redimensionner = () => {
      const { clientWidth: w, clientHeight: h } = el;
      rendu.setSize(w, h);
      camera.aspect = w / h;
      camera.fov = w < h ? 62 : 50;
      camera.updateProjectionMatrix();
      demander();
    };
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
    };
    const visibleVraiment = (o: THREE.Object3D | null) => {
      for (; o; o = o.parent) if (!o.visible) return false;
      return true;
    };

    // Ombres : un seul calcul, tous les murs présents.
    for (const m of murs) for (const o of m.objets) o.visible = true;
    rendu.shadowMap.needsUpdate = true;
    rendu.compile(scene, camera);
    rendu.render(scene, camera);

    // ——— Mise en valeur d'un objet ———
    const groupes = (id: string) => scene.children.filter((o) => o.userData.id === id);
    const originaux = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
    let surligne: string | null = null;
    let pulsation = 0;
    let centres: THREE.Vector3[] = [];
    const eteindre = () => {
      originaux.forEach((m, mesh) => (mesh.material = m));
      originaux.clear();
      if (surligne)
        for (const g of groupes(surligne)) {
          g.scale.set(1, 1, 1);
          g.position.set(0, 0, 0);
        }
      surligne = null;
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
      pulsation = performance.now();
    };

    // ——— Voyage de la caméra ———
    let voyage: { de: Vue; a: Vue; debut: number; duree: number } | null = null;
    const partirVers = (a: Vue, duree = 900) => {
      voyage = { de: { camera: camera.position.clone(), cible: controles.target.clone() }, a, debut: performance.now(), duree };
      demander();
    };
    const vueSur = (id: string): Vue => {
      const boite = new THREE.Box3();
      for (const g of groupes(id)) boite.expandByObject(g);
      const centre = boite.getCenter(new THREE.Vector3());
      const rayon = Math.max(0.18, boite.getSize(new THREE.Vector3()).length() / 2);
      // On regarde l'objet depuis l'intérieur de la pièce, du côté de la caméra actuelle.
      const milieu = new THREE.Vector3(PIECE.l / 2, centre.y, PIECE.p / 2);
      const dir = milieu.sub(centre);
      dir.y = 0;
      if (dir.lengthSq() < 0.01) dir.copy(camera.position).sub(centre).setY(0);
      dir.normalize();
      dir.y = 0.45;
      dir.normalize();
      const distance = Math.min(2.6, rayon * (camera.aspect < 1 ? 3.4 : 2.6));
      const pos = centre.clone().add(dir.multiplyScalar(distance));
      pos.x = THREE.MathUtils.clamp(pos.x, 0.15, PIECE.l - 0.15);
      pos.z = THREE.MathUtils.clamp(pos.z, 0.15, PIECE.p - 0.15);
      pos.y = THREE.MathUtils.clamp(pos.y, 0.3, PIECE.h - 0.1);
      return { camera: pos, cible: centre };
    };

    api.current = {
      choisir: (id) => {
        if (id) {
          allumer(id);
          partirVers(vueSur(id));
        } else {
          eteindre();
          partirVers(VUE_ENSEMBLE);
        }
        setChoisi(id);
      },
    };

    // Pour les captures de vérification (développement seulement).
    if (process.env.NODE_ENV !== "production")
      (window as unknown as { __palais?: unknown }).__palais = {
        voir: (c: number[], t: number[]) => {
          voyage = null;
          camera.position.set(c[0], c[1], c[2]);
          controles.target.set(t[0], t[1], t[2]);
          controles.update();
          demander();
        },
        infos: () => rendu.info.render,
      };

    // ——— Toucher un objet ———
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

    // ——— Boucle ———
    let anim = 0;
    const boucle = (t: number) => {
      anim = requestAnimationFrame(boucle);
      if (voyage) {
        const k = Math.min(1, (t - voyage.debut) / voyage.duree);
        const e = lisse(k);
        camera.position.lerpVectors(voyage.de.camera, voyage.a.camera, e);
        controles.target.lerpVectors(voyage.de.cible, voyage.a.cible, e);
        if (k >= 1) voyage = null;
        aRendre = true;
      }
      if (surligne) {
        const k = (t - pulsation) / 650;
        if (k < 1) {
          const s = 1 + Math.sin(k * Math.PI) * 0.045;
          groupes(surligne).forEach((g, i) => {
            const c = centres[i];
            g.scale.setScalar(s);
            g.position.set(c.x * (1 - s), c.y * (1 - s), c.z * (1 - s));
          });
          aRendre = true;
        } else {
          for (const g of groupes(surligne)) {
            g.scale.setScalar(1);
            g.position.set(0, 0, 0);
          }
        }
      }
      const bouge = controles.update();
      if (!aRendre && !bouge) return;
      aRendre = false;
      majMurs();
      rendu.render(scene, camera);
    };
    anim = requestAnimationFrame(boucle);

    return () => {
      cancelAnimationFrame(anim);
      observateur.disconnect();
      controles.dispose();
      rendu.domElement.removeEventListener("pointerdown", bas);
      rendu.domElement.removeEventListener("pointerup", haut);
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
      pmrem.dispose();
      rendu.dispose();
      rendu.domElement.remove();
      api.current = null;
    };
  }, []);

  const objet = OBJETS.find((o) => o.id === choisi);

  return (
    <div className="grid gap-4">
      <div className="relative scroll-mt-20 overflow-hidden rounded-[22px] border border-line bg-blush shadow-card">
        <div ref={hote} className="h-[62dvh] min-h-[360px] w-full sm:h-[68dvh]" aria-label="Ta chambre en 3D" role="img" />
        {!choisi && (
          <p className="pointer-events-none absolute left-3 top-3 rounded-full bg-surface/85 px-3 py-1.5 text-[12.5px] font-medium text-muted shadow-card">
            <span className="sm:hidden">Glisse · pince · touche un objet</span>
            <span className="hidden sm:inline">Glisse pour tourner · pince pour t&apos;approcher · touche un objet</span>
          </p>
        )}
        {choisi && (
          <button
            type="button"
            onClick={() => api.current?.choisir(null)}
            className="absolute right-3 top-3 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-surface/90 px-3 text-[13px] font-semibold shadow-card hover:text-accent"
          >
            <Maximize2 size={15} /> Toute la chambre
          </button>
        )}
        {objet && (
          <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-line bg-surface/95 p-4 shadow-card sm:inset-x-auto sm:left-3 sm:w-[340px]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="surtitre text-accent">Objet n° {OBJETS.indexOf(objet) + 1}</p>
                <h2 className="mt-0.5 text-[21px] leading-tight">{objet.nom}</h2>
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
            <p className="mt-1 text-[14px] leading-snug text-muted">{objet.detail}</p>
            <p className="mt-3 rounded-xl bg-accent-soft px-3 py-2 text-[13px] leading-snug text-accent">
              Bientôt : y accrocher une notion, une date ou une citation.
            </p>
          </div>
        )}
      </div>

      <div>
        <h2 className="mb-2 text-[18px]">Le parcours</h2>
        <div className="flex flex-wrap gap-1.5">
          {OBJETS.map((o, i) => (
            <button
              key={o.id}
              type="button"
              onClick={() => {
                api.current?.choisir(o.id);
                const cadre = hote.current?.parentElement;
                if (cadre && cadre.getBoundingClientRect().top < 60)
                  cadre.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className={`min-h-9 rounded-full border px-3 text-[13px] font-medium transition-colors ${
                choisi === o.id ? "border-accent bg-accent text-on-accent" : "border-line bg-surface hover:border-ink/30"
              }`}
            >
              <span className="mr-1 text-[11px] opacity-60">{i + 1}</span>
              {o.nom.replace(/^(La |Le |Les |L')/, "")}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
