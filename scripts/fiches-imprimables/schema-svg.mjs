/** Dessine un `Schema` de Luno (`lib/types.ts`) en SVG autonome, pour les fiches imprimables. */
const TONS = { encre: "#2a2a2d", accent: "#b5573d", cuivre: "#a8632f", doux: "#75696a", ok: "#4f7a5a" };
const lisse = (p) => {
  let d = `M${p[0]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [p[i - 1] ?? p[i], p[i], p[i + 1], p[i + 2] ?? p[i + 1]];
    d += ` C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c}`;
  }
  return d;
};
const texte = (t) => t.replace(/'/g, "’").replace(/_(\S+)/g, '<tspan dy="3" font-size="75%">$1</tspan><tspan dy="-3">\u200a</tspan>').replace(/([λσΔ])/g, '<tspan font-family="Liberation Serif" font-style="italic" font-size="110%">$1</tspan>');
function element(e) {
  const c = TONS[e.ton ?? (e.f === "fleche" ? "accent" : e.f === "point" ? "encre" : "doux")];
  const tirets = e.pointille ? ' stroke-dasharray="3 4"' : "";
  const plein = e.plein ? `fill="${c}" fill-opacity=".15"` : 'fill="none"';
  switch (e.f) {
    case "fleche": {
      const a = Math.atan2(e.a[1] - e.de[1], e.a[0] - e.de[0]);
      const p = (s) => [e.a[0] - 7 * Math.cos(a + s * 0.5), e.a[1] - 7 * Math.sin(a + s * 0.5)];
      return `<path d="M${e.de} L${e.a} M${p(1)} L${e.a} L${p(-1)}" fill="none" stroke="${c}" stroke-width="1.5"${tirets}/>`;
    }
    case "trait":
      return `<path d="${e.courbe ? lisse(e.points) : `M${e.points.join(" L")}`}${e.ferme ? " Z" : ""}" ${plein} stroke="${c}" stroke-width="${e.fin ? 0.9 : 1.6}"${tirets}/>`;
    case "cercle":
      return `<circle cx="${e.centre[0]}" cy="${e.centre[1]}" r="${e.r}" ${plein} stroke="${c}" stroke-width="1.3"${tirets}/>`;
    case "rect":
      return `<rect x="${e.de[0]}" y="${e.de[1]}" width="${e.a[0] - e.de[0]}" height="${e.a[1] - e.de[1]}" rx="${e.arrondi ?? 4}" ${plein} stroke="${c}"/>`;
    case "texte":
      return `<text x="${e.en[0]}" y="${e.en[1]}" text-anchor="${e.ancre ?? "middle"}" font-size="${e.taille ?? 13}" font-weight="500" fill="${c}">${texte(e.t)}</text>`;
    case "sol":
      return `<path d="M${e.de} L${e.a}" stroke="${c}" stroke-width="1.2"/>`;
    case "axes":
      return `<path d="M${e.origine[0]},${e.origine[1] - e.y} V${e.origine[1]} H${e.origine[0] + e.x}" fill="none" stroke="${c}"/>`;
    default:
      throw new Error(`Élément de schéma non dessiné : ${e.f}`);
  }
}
/** `cadre` : [x, y, largeur, hauteur] pour rogner les marges. */
export const svg = (s, cadre = [0, 0, s.l, s.h]) =>
  `<svg viewBox="${cadre.join(" ")}" style="display:block;width:100%;font-family:Outfit">${s.elements.map(element).join("")}</svg>`;
