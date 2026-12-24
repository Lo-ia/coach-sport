// Regards du casque : chaque exercice raconte sa répétition avec les yeux (choix d'animation, pas une mesure).
// h : ouverture, w : largeur, arc : sourire (yeux en arche), pente : sourcils froncés, dx/dy : direction, clin : clin d'oeil, tremble : effort.
const E = (o) => ({ h: 0.95, w: 0.60, arc: 0, pente: 0, dx: 0, dy: 0, clin: 0, tremble: 0, ...o });
export const EXPRESSIONS = {
  calme: E(), content: E({ h: 0.26, w: 0.74, arc: 0.42 }), clin: E({ h: 0.95, arc: 0.05, clin: 1 }),
  concentre: E({ h: 0.62, w: 0.70, pente: 0.24 }), determine: E({ h: 0.44, w: 0.74, pente: 0.38 }),
  force: E({ h: 0.34, w: 0.80, pente: 0.46, arc: -0.06, tremble: 1 }), surpris: E({ h: 1.35, w: 0.70 }),
  souffle: E({ h: 0.42, w: 0.66, pente: -0.20, arc: 0.06 }),
};
const FONDU = 0.28;   // secondes pour passer d'une expression à la suivante
export function regardAuTemps(ex, t, duree) {
  const l = ex.regards || [[0, 'calme'], [duree * 0.2, 'concentre'], [duree * 0.6, 'force'], [duree * 0.88, 'content']];
  t = ((t % duree) + duree) % duree;
  let i = l.length - 1; while (i > 0 && t < l[i][0]) i--;
  const voir = ([, nom, plus]) => ({ ...EXPRESSIONS[nom], ...plus }), a = voir(l[(i - 1 + l.length) % l.length]), b = voir(l[i]);
  let k = Math.min(1, Math.max(0, (t - l[i][0]) / (l[i][2]?.fondu || FONDU))); k = k * k * (3 - 2 * k);
  const r = {}; for (const c in EXPRESSIONS.calme) r[c] = a[c] + (b[c] - a[c]) * k;
  return r;
}
