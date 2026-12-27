// Cotes de la bibliothèque en escalier (tour 17, photos calibrées : vers_porte, depuis_lit, biblio_gone). Trois modules de
// 83 cm empilés en quinconce : celui du milieu dépasse de 28 cm vers la porte, les deux autres sont côté fenêtre.
/** Épaisseur des planches. */
export const ep = 0.02;
/** Profondeur. */
export const P = 0.247;
/** Dessous de chaque planche. */
export const N = { bas: 0.036, b2: 0.3, b3: 0.615, haut: 0.932 };
/** Début et fin (z) : planches, puis montants de chaque niveau (leur milieu). */
export const PLANCHE = { z0: 1.672, z1: 2.782, haut: 2.791 };
export const MONTANTS = { bas: [1.681, 2.488], milieu: [1.965, 2.771], dessus: [1.681, 2.496] };
