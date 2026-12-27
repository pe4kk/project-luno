// Objets simulés hors du site et posés à leur place : élastiques de musculation et leur sac, près
// de la porte (glb calculés à part, en coordonnées de la pièce, voir modeles.ts). Sans les fichiers,
// les tracés dessinés par chambre-bibliotheque.ts restent.
import * as THREE from "three";
import { texture, tissu } from "./outils";
import { enPlace } from "./modeles";

/** Latex des super bandes : satiné, un peu de vernis (vp_elast). */
function latex(couleur: THREE.ColorRepresentation) {
  return new THREE.MeshPhysicalMaterial({ color: couleur, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.35 });
}

export function poserElastiques(scene: THREE.Object3D) {
  const groupe = scene.getObjectByName("elastiques");
  const bandes = enPlace("elastiques");
  const sac = enPlace("sac-elastiques");
  if (!groupe || !bandes || !sac) return false;
  // Le sac et les bandes dessinés sont posés directement dans le groupe ; le tapis plié est un
  // sous-groupe, on le garde.
  for (const o of [...groupe.children]) if ((o as THREE.Mesh).isMesh) groupe.remove(o);
  const matieres: Record<string, THREE.Material> = {
    // (couleurs relevées sur vp_elast ; plus claires au tour 7 : le vert sortait à 40 % sous la photo)
    rose: latex("#e07a72"),
    vert: latex("#a3dcb9"),
    violet: latex("#a898d2"),
    // (noir chaud un peu relevé : à #232428, il sortait d'un noir absolu, 2, 2, 4 contre 14, 10, 9 sur vp_elast)
    sac: tissu("#3a3634", { roughness: 0.8, sheen: 0.4, sheenRoughness: 0.45, sheenColor: new THREE.Color("#5a5654") }),
  };
  for (const o of [bandes, sac])
    o.traverse((x) => {
      const m = x as THREE.Mesh;
      if (!m.isMesh) return;
      const nom = (m.material as THREE.Material).name;
      if (matieres[nom]) m.material = matieres[nom];
      // Ombre de contact entre les bandes cuite dans Blender (tour 11), seulement si l'attribut existe
      if (m.geometry.attributes.color) (m.material as THREE.MeshStandardMaterial).vertexColors = true;
      m.castShadow = m.receiveShadow = true;
      m.userData.garder = true;
    });
  // Les modèles sont en coordonnées de la pièce : on annule le décalage du groupe.
  const place = new THREE.Group();
  place.position.copy(groupe.position).negate();
  place.add(bandes, sac);
  // Le sac écrase la mousse du tapis : ombre de contact sous lui (le tapis fait 2 cm).
  const boite = new THREE.Box3().setFromObject(sac);
  const taille = boite.getSize(new THREE.Vector3());
  const centre = boite.getCenter(new THREE.Vector3());
  const degrade = texture(64, 64, (g, L) => {
    const d = g.createRadialGradient(L / 2, L / 2, 0, L / 2, L / 2, L / 2);
    d.addColorStop(0, "rgba(0,0,0,1)");
    d.addColorStop(0.55, "rgba(0,0,0,0.6)");
    d.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = d;
    g.fillRect(0, 0, L, L);
  });
  const ombre = new THREE.Mesh(
    new THREE.PlaneGeometry(taille.x + 0.05, taille.z + 0.05),
    new THREE.MeshBasicMaterial({ map: degrade, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  );
  ombre.rotation.x = -Math.PI / 2;
  ombre.position.set(centre.x, boite.min.y + 0.0006, centre.z);
  ombre.userData.garder = true;
  place.add(ombre);
  groupe.add(place);
  return true;
}
