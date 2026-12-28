// Les animations de l'avatar : chaque geste part de la position debout et y revient. Choix de dessin, pas des consignes d'exercice.
// pose(t) rend une pose pour mouvement.js ; tour : le corps entier pivote sur place (degrés) ; plus : force ajoutée à l'aura ; recul : la caméra s'écarte d'autant ; centre : milieu du corps, ramené au milieu du décor.
import { EXPRESSIONS } from './regards.js';

export const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mel = (a, b, k) => a + (b - a) * k;
// Un réglage présent d'un seul côté est gardé tel quel ; la pointe du pied au sol commande toute la jambe : seulement une fois en place, sinon la jambe saute.
export const meler = (a, b, k) => (typeof a === 'number' || typeof b === 'number' ? mel(a || 0, b || 0, k) : Array.isArray(a) ? a.map((x, i) => mel(x, b[i], k)) : typeof a === 'string' ? (k < 0.5 ? a : b) : Object.fromEntries([...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].map((q) => [q, typeof (a?.[q] ?? b?.[q]) === 'object' ? (a?.[q] && b?.[q] ? meler(a[q], b[q], k) : q !== 'pointe' ? (Array.isArray(a?.[q] ?? b[q]) ? a?.[q] ?? b[q] : meler(a?.[q] ?? {}, b?.[q] ?? {}, k)) : k <= 0 ? a?.[q] : k >= 1 ? b?.[q] : undefined) : meler(a?.[q] ?? (typeof b[q] === 'string' ? b[q] : 0), b?.[q] ?? (typeof a?.[q] === 'string' ? a[q] : 0), k)])));
const deux = (nom, f) => ({ [nom + '_g']: f(1), [nom + '_d']: f(-1) }), R = Math.PI / 180;
// Toutes les poses portent les mêmes réglages, pour passer de l'une à l'autre sans à-coup : mains par rapport à l'épaule (vers, mêlées à une cible au sol par « appui »), pieds à un point de la scène.
const bras = (s, vers, pole, paume, main = 'barre') => ({ vers: [vers[0] * s, vers[1], vers[2]], pole: [pole[0] * s, pole[1], pole[2]], paume: [paume[0] * s, paume[1], paume[2]], main });
const pieds = (x, z = 0, y = 0.075) => deux('jambe', (s) => ({ cible: [x * s, y, z], pole: [0.35 * s, 0, 1] })), lacet = (l, talon = 0) => deux('pied', () => ({ lacet: l, talon }));
export const DEBOUT = { effort: 0, bassin: { pos: [0, 0.972, 0], tangage: 1 }, thorax: { flex: -3 }, tete: { flex: 1 }, omoplate: { avant: -3 }, ...deux('jambe', (s) => ({ cible: [0.185 * s, 0.075, s > 0 ? 0.03 : -0.03], pole: [0.35 * s, 0, 1] })), ...lacet(20), ...deux('bras', (s) => bras(s, [0.21, -0.47, 0.03], [0.8, -0.1, -1], [-1, 0, -0.25])) };
const avec = (...l) => Object.assign({}, DEBOUT, ...l);
// Suite de positions : [instant, pose]. Chaque passage est adouci ; « vif » le rend plus sec.
const suite = (l) => (t) => { let i = 0; while (i < l.length - 2 && t >= l[i + 1][0]) i++; const [a, p] = l[i], [b, q, vif] = l[i + 1]; return meler(p, q, vif ? lisse(a, mel(a, b, vif), t) : lisse(a, b, t)); };

// ---------- Debout ----------
const FORT1 = avec({ effort: 1, bassin: { pos: [0, 0.955, 0], tangage: -3 }, thorax: { flex: -8 }, tete: { flex: -4 }, omoplate: { avant: -6, haut: 2 } }, pieds(0.24), lacet(24), deux('bras', (s) => bras(s, [0.36, 0.17, 0.05], [1, -0.7, 0.2], [-1, 0.1, -0.2])));
const FORT2 = avec({ effort: 1, bassin: { pos: [0, 0.94, 0], tangage: 9 }, thorax: { flex: 12 }, tete: { flex: -8 }, omoplate: { avant: 14 } }, pieds(0.24), lacet(24), deux('bras', (s) => bras(s, [0.05, -0.36, 0.27], [1, 0.25, -0.1], [-0.2, 0.9, -0.3])));
const DAB = avec({ bassin: { pos: [0.02, 0.93, 0], tangage: 4, lacet: -8 }, thorax: { flex: 10, rot: -10, incl: 6 }, tete: { flex: 26, rot: -34, incl: 14 }, omoplate: { avant: 6, haut: 4 } }, pieds(0.26), lacet(26),
  { bras_g: bras(1, [0.42, 0.36, 0.06], [0.4, -1, -0.3], [0, -0.6, 0.6], 'libre'), bras_d: { vers: [0.17, 0.10, 0.25], pole: [-1, 0.25, 0.5], paume: [0, -0.7, -0.6], main: 'libre' } });
const retourne = (p) => { const m = (o) => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? [-v[0], v[1], v[2]] : v])); return { ...p, bassin: { ...p.bassin, pos: [-p.bassin.pos[0], p.bassin.pos[1], p.bassin.pos[2]], lacet: -(p.bassin.lacet || 0) }, thorax: { ...p.thorax, rot: -(p.thorax.rot || 0), incl: -(p.thorax.incl || 0) }, tete: { ...p.tete, rot: -(p.tete.rot || 0), incl: -(p.tete.incl || 0) }, bras_g: m(p.bras_d), bras_d: m(p.bras_g), jambe_g: m(p.jambe_d), jambe_d: m(p.jambe_g), pied_g: p.pied_d, pied_d: p.pied_g }; };
const COUCOU = (x) => avec({ tete: { flex: -3, incl: -6 } }, { bras_d: { vers: [-0.24 - 0.09 * x, 0.36, 0.10], pole: [-1, -0.6, 0], paume: [0, 0.1, 1], main: 'libre' } });
const saut = (h) => ({ bassin: { pos: [0, 0.955 + h, 0], tangage: 2 } });
// Jumping jack : k va de 0 (bras en bas) à 1 (bras au-dessus de la tête, jambes ouvertes).
const jack = (k, h) => { const a = mel(12, 158, k) * R; return avec(saut(h), pieds(mel(0.1, 0.36, k), 0, 0.075 + h * 0.9), lacet(20, 14 * Math.min(1, h * 14)), deux('bras', (s) => bras(s, [Math.sin(a) * 0.53, -Math.cos(a) * 0.53, 0.03], [0.6, -0.3, -1], [mel(-1, 0.3, k), 0, 0.6], 'libre'))); };
// Course sur place : p en tours ; un pied en l'air, le bras d'en face devant.
const courir = (p) => { const w = 2 * Math.PI * p, h = 0.03 * Math.abs(Math.sin(w)); return avec({ effort: 0.5, bassin: { pos: [0, 0.945 + h, 0], tangage: 7, lacet: 5 * Math.sin(w) }, thorax: { flex: 2, rot: -9 * Math.sin(w) } },
  deux('jambe', (s) => { const u = Math.max(0, s * Math.sin(w)), r = Math.max(0, -s * Math.cos(w)) * u; return { cible: [0.10 * s, 0.075 + 0.40 * u + h, 0.20 * u - 0.30 * r], pole: [0.1 * s, 0.1, 1] }; }), deux('pied', (s) => ({ lacet: 6, talon: 38 * Math.max(0, s * Math.sin(w)) })),
  deux('bras', (s) => { const b = -s * Math.sin(w); return bras(s, [mel(0.10, 0.03, Math.max(0, b)), -0.20 + 0.13 * b, 0.13 + 0.20 * b], [0.35, -0.5, -1], [-1, 0, 0]); })); };
const GARDE = avec({ effort: 0.6, bassin: { pos: [0, 0.915, 0], tangage: 6, lacet: -24 }, thorax: { flex: 8, rot: -6 }, tete: { flex: 4, rot: 26 }, omoplate: { avant: 8 } }, { jambe_g: { cible: [0.15, 0.075, 0.20], pole: [0.3, 0, 1] }, jambe_d: { cible: [-0.17, 0.095, -0.22], pole: [-0.5, 0, 1] }, pied_g: { lacet: -8, talon: 0 }, pied_d: { lacet: 45, talon: 16 } }, deux('bras', (s) => bras(s, [-0.05, 0.03, 0.27], [0.7, -1, 0], [-0.9, 0, -0.4])));
const coup = (s) => ({ ...GARDE, effort: 1, bassin: { ...GARDE.bassin, lacet: s > 0 ? -38 : 12, pos: [0, 0.905, s > 0 ? 0.02 : 0.05] }, thorax: { flex: 9, rot: s > 0 ? -12 : 16 }, tete: { flex: 4, rot: s > 0 ? 46 : -26 }, omoplate: { avant: 16 }, [s > 0 ? 'bras_g' : 'bras_d']: { vers: [-0.14 * s, 0.03, 0.55], pole: [0.8 * s, -0.4, 0], paume: [0, -1, 0], main: 'barre' } });

// ---------- Au sol, sur les mains, en l'air ----------
// Corps d'un seul bloc : bassin à pos, penché de a degrés ; pieds et mains donnés dans le repère du corps.
const monde = (pos, a, [x, y, z]) => [pos[0] + x, pos[1] + y * Math.cos(a * R) - z * Math.sin(a * R), pos[2] + y * Math.sin(a * R) + z * Math.cos(a * R)], tourne = (a, v) => monde([0, 0, 0], a, v);
const bloc = (pos, a, { pied, genou = [0.25, 0.1, 1], main, coude = [0.8, -0.1, -1], paume = [-1, 0, -0.25], doigts = 'barre', pointe = 0 }) => ({ bassin: { pos, tangage: a }, ...deux('jambe', (s) => ({ cible: monde(pos, a, [pied[0] * s, pied[1], pied[2]]), pole: tourne(a, [genou[0] * s, genou[1], genou[2]]) })), ...deux('pied', () => ({ lacet: 0, talon: a + pointe })),
  ...(main ? deux('bras', (s) => ({ vers: tourne(a, [main[0] * s, main[1], main[2]]), pole: tourne(a, [coude[0] * s, coude[1], coude[2]]), paume: tourne(a, [paume[0] * s, paume[1], paume[2]]), main: doigts })) : {}) });
const mainsAuSol = (x, z, y = 0.032, plie = [1, 0.2, -0.8]) => deux('bras', (s) => ({ sol: [x * s, y, z], normale: [0, -1, 0], doigts: [0.12 * s, 0, 1], pole: [plie[0] * s, plie[1], plie[2]] }));
const ACCROUPI = avec({ effort: 0.3, bassin: { pos: [0, 0.40, -0.16], tangage: 48 }, thorax: { flex: 14 }, tete: { flex: -26 }, omoplate: { avant: 10 } }, pieds(0.13, -0.12, 0.10), lacet(12, 22), mainsAuSol(0.215, 0.32));
const DESCENTE = { ...ACCROUPI, bassin: { pos: [0, 0.56, -0.12], tangage: 40 }, tete: { flex: -12 }, ...deux('bras', (s) => bras(s, [0.05, -0.50, 0.12], [1, 0.2, -0.8], [0, 0, -1], 'sol')) };
// Même place au même instant, la main visant déjà le sol : elle s'y pose sans à-coup.
const VERS_SOL = { ...DESCENTE, ...deux('bras', (s) => ({ sol: [0.244 * s, 0.346, 0.382], normale: [0, 0, -1], doigts: [0, -1, 0], pole: [s, 0.2, -0.8], main: 'sol' })) };
// Planche haute (k = 0) à poitrine près du sol (k = 1) : les épaules tournent autour des orteils.
const POINTE = [0.10, 0.016, -0.98];
const pompe = (k) => { const a = mel(69, 86, k), pos = [0, POINTE[1] + 0.02 + 0.97 * Math.cos(a * R) + 0.055, POINTE[2] + 0.95 * Math.sin(a * R) - 0.02]; return avec({ effort: 0.3 + 0.7 * k, bassin: { pos, tangage: a }, lombaire: { flex: 1 }, thorax: { flex: mel(2, -1, k) }, tete: { flex: mel(-16, -22, k) }, omoplate: { avant: mel(14, -14, k), haut: -4 } }, deux('jambe', (s) => ({ pointe: [POINTE[0] * s, POINTE[1], POINTE[2]], cible: [POINTE[0] * s, 0.11, POINTE[2] - 0.06], pole: [0, -0.4, 1] })), deux('pied', () => ({ lacet: 0, talon: 62, orteilsAuSol: true })), mainsAuSol(0.215, 0.32, 0.032, [0.85, 0.25, -1])); };
// Sur les mains : l'épaule reste au-dessus des mains, une main se lève puis l'autre pendant que le corps tourne sur place.
const MAINS_Z = 0.32, equilibre = (p, w = 0) => { const c = 0.022 * Math.sin(w), a = 178 + 2 * Math.sin(w * 0.5), pos = [c, 1.150, MAINS_Z + 0.005]; return avec({ effort: 0.8, ...bloc(pos, a, { pied: [0.09, -0.88, 0], pointe: 40 }), thorax: { flex: 0, incl: 2 * Math.sin(w) }, tete: { flex: -20 }, omoplate: { haut: 2 } },
  deux('jambe', (s) => ({ cible: monde(pos, a, [0.10 * s - c * 0.6, -0.86, 0.10 * s * p * Math.sin(w)]), pole: tourne(a, [0.1 * s, 0, 1]) })), deux('bras', (s) => ({ sol: [0.20 * s, 0.032 + 0.07 * p * Math.max(0, -s * Math.sin(w)), MAINS_Z], doigts: [0.1 * s, 0, 1], pole: [s, 0, 0.5] }))); };
const MONTEE = avec({ effort: 0.9, thorax: { flex: 6 }, tete: { flex: -22 }, omoplate: { haut: 2 }, ...bloc([0, 1.02, MAINS_Z - 0.22], 128, { pied: [0.10, -0.55, 0.42], genou: [0.2, 0, 1], pointe: 20 }) }, mainsAuSol(0.20, MAINS_Z, 0.032, [1, 0, 0.3]));
// Salto arrière : appel, saut, corps groupé qui fait un tour complet, réception.
const salto = (t) => {
  if (t < 0.75) return meler(DEBOUT, APPEL, lisse(0, 0.75, t)); if (t < 1.02) { const k = lisse(0.75, 1.02, t), b = mel(-43, 168, (t - 0.75) / 0.27) * R; return { ...meler(APPEL, ENVOL, k), ...deux('bras', (s) => bras(s, [0.12, -0.495 * Math.cos(b), 0.495 * Math.sin(b)], [mel(0.5, 1, k), mel(0.4, -0.2, k), mel(-1, -0.4, k)], [-1, 0, -0.25 * k])) }; } if (t > 1.98) return t < 2.2 ? meler(ARRIVEE, RECEPTION, lisse(1.98, 2.2, t)) : meler(RECEPTION, DEBOUT, lisse(2.2, 3.0, t));
  const u = (t - 1.02) / 0.96, a = -360 * lisse(0.04, 0.96, u), g = lisse(0.05, 0.30, u) * (1 - lisse(0.66, 0.94, u)), y = 1.02 + 4 * 0.62 * u * (1 - u);
  return avec({ effort: 1, ...bloc([0, y, 0], a, { pied: [mel(0.12, 0.10, g), mel(-0.88, -0.30, g), mel(0.02, 0.22, g)], main: [mel(0.12, 0.10, g), mel(mel(0.48, -0.40, lisse(0, 0.3, u)), -0.30, g), mel(0.1, 0.34, g)], coude: [1, -0.2, -0.4], doigts: 'barre', pointe: 30 * (1 - g) }), thorax: { flex: mel(-6, 24, g) }, tete: { flex: mel(-10, 16, g) }, omoplate: { avant: 8 * g } });
};
const APPEL = avec({ effort: 0.8, bassin: { pos: [0, 0.74, -0.10], tangage: 34 }, thorax: { flex: 8 }, tete: { flex: -22 } }, pieds(0.13), lacet(10), deux('bras', (s) => bras(s, [0.12, -0.36, -0.34], [0.5, 0.4, -1], [-1, 0, 0])));
const ENVOL = avec({ effort: 1, bassin: { pos: [0, 1.02, 0], tangage: 0 }, thorax: { flex: -6 }, tete: { flex: -10 } }, pieds(0.12, 0.02, 0.14), lacet(0, 30), deux('bras', (s) => bras(s, [0.12, 0.48, 0.1], [1, -0.2, -0.4], [-1, 0, -0.25])));
const ARRIVEE = avec({ effort: 1, bassin: { pos: [0, 1.02, 0], tangage: 0 }, thorax: { flex: -6 }, tete: { flex: -10 } }, pieds(0.12, 0.02, 0.14), lacet(0, 30), deux('bras', (s) => bras(s, [0.12, -0.40, 0.1], [1, -0.2, -0.4], [-1, 0, -0.25])));
const RECEPTION = avec({ effort: 0.9, bassin: { pos: [0, 0.70, -0.12], tangage: 30 }, thorax: { flex: 10 }, tete: { flex: -20 } }, pieds(0.17), lacet(16), deux('bras', (s) => bras(s, [0.30, -0.16, 0.36], [0.8, -0.4, -0.6], [0, -1, 0], 'libre')));
// Lévitation : assis en tailleur, au-dessus du sol.
const zen = (t) => { const y = 0.93 + 0.035 * Math.sin(t * 1.5); return avec({ effort: 0, bassin: { pos: [0, y, 0], tangage: -4 }, thorax: { flex: -2 }, tete: { flex: 6 }, omoplate: { avant: 2 } }, { jambe_g: { cible: [-0.13, y - 0.13, 0.30], pole: [1, -0.15, 0.55] }, jambe_d: { cible: [0.13, y - 0.19, 0.36], pole: [-1, -0.15, 0.55] }, pied_g: { lacet: -60, talon: 20 }, pied_d: { lacet: -60, talon: 20 } }, deux('bras', (s) => bras(s, [0.17, -0.42, 0.22], [1, -0.3, -0.6], [0, 1, 0.2], 'creux'))); };
// Planche : bras tendus, corps à l'horizontale au-dessus du sol.
const PLANCHE = avec({ effort: 1, ...bloc([0, 0.50, -0.02], 88, { pied: [0.09, -0.89, 0], pointe: 40 }), lombaire: { flex: 2 }, thorax: { flex: 6 }, tete: { flex: -24 }, omoplate: { avant: 16, haut: -8 } }, mainsAuSol(0.23, 0.17, 0.032, [0.5, 0, -1]));
const GROUPEE = avec({ effort: 0.8, ...bloc([0, 0.50, -0.10], 74, { pied: [0.09, -0.26, 0.30], genou: [0.2, 0.3, 1], pointe: 30 }), lombaire: { flex: 12 }, thorax: { flex: 10 }, tete: { flex: -20 }, omoplate: { avant: 16, haut: -8 } }, mainsAuSol(0.23, 0.17, 0.032, [0.5, 0, -1]));
const PRET = { ...ACCROUPI, ...mainsAuSol(0.23, 0.17) };

const entre = (t, debut, fin, l = 0.35) => lisse(debut, debut + l, t) * (1 - lisse(fin - l, fin, t));
const descendre = (t, bas = ACCROUPI) => (t < 0.55 ? meler(DEBOUT, DESCENTE, lisse(0, 0.55, t)) : meler(VERS_SOL, bas, lisse(0.55, 0.85, t)));
export const GESTES = {
  coucou: { duree: 2.8, regard: 'content', pose: (t) => meler(DEBOUT, COUCOU(Math.sin(t * 9)), entre(t, 0, 2.8, 0.45)) },
  fort: { duree: 4.4, regard: 'force', plus: 0.35, pose: suite([[0, DEBOUT], [0.6, FORT1, 0.8], [1.9, { ...FORT1, thorax: { flex: -10 } }], [2.4, FORT2, 0.8], [3.7, { ...FORT2, thorax: { flex: 14 } }], [4.4, DEBOUT]]) },
  dab: { duree: 3.4, regard: 'content', plus: 0.2, pose: suite([[0, DEBOUT], [0.45, DAB, 0.7], [1.35, DAB], [1.85, retourne(DAB), 0.75], [2.75, retourne(DAB)], [3.4, DEBOUT]]) },
  jack: { duree: 5.2, recul: 0.2, regard: 'content', pose: (t) => { const p = (t - 0.3) / 0.92, k = 0.5 - 0.5 * Math.cos(2 * Math.PI * p), h = 0.07 * Math.abs(Math.sin(2 * Math.PI * p)); return meler(DEBOUT, jack(k, h), entre(t, 0, 5.2, 0.3)); } },
  pompes: { duree: 8.6, regard: 'force', recul: 0.06, centre: -0.1, tour: (t) => -26 * entre(t, 0, 8.6, 0.8), pose: (t) => { if (t < 0.85) return descendre(t); if (t > 7.75) return descendre(8.6 - t); if (t < 1.35) return meler(ACCROUPI, pompe(0), lisse(0.85, 1.35, t)); if (t > 7.25) return meler(ACCROUPI, pompe(0), lisse(7.75, 7.25, t)); return pompe(0.5 - 0.5 * Math.cos(2 * Math.PI * (t - 1.35) / 1.475)); } },
  course: { duree: 5.4, regard: 'concentre', plus: 0.15, tour: (t) => -48 * entre(t, 0, 5.4, 0.7), pose: (t) => meler(DEBOUT, courir((t - 0.2) * 1.45), entre(t, 0, 5.4, 0.45)) },
  boxe: { duree: 4.6, regard: 'determine', plus: 0.25, pose: suite([[0, DEBOUT], [0.5, GARDE], [0.75, GARDE], [0.95, coup(1), 0.8], [1.2, GARDE], [1.4, coup(1), 0.8], [1.6, GARDE], [1.85, coup(-1), 0.8], [2.15, GARDE], [2.7, GARDE], [2.9, coup(1), 0.8], [3.1, GARDE], [3.35, coup(-1), 0.8], [3.75, GARDE], [4.6, DEBOUT]]) },
  mains: { duree: 10.4, recul: 0.24, regard: 'concentre', plus: 0.3, tour: (t) => 360 * lisse(2.4, 8.2, t), pose: (t) => { const u = t > 5.3 ? 10.4 - t : t; if (u < 0.85) return descendre(u); if (u < 1.35) return meler(ACCROUPI, MONTEE, lisse(0.85, 1.35, u)); if (u < 1.9) return meler(MONTEE, equilibre(0), lisse(1.35, 1.9, u)); return equilibre(entre(t, 1.9, 8.5, 0.6), (t - 1.9) * 2 * Math.PI / 1.1); } },
  salto: { duree: 3.0, recul: 0.3, regard: 'force', plus: 0.4, tour: (t) => -50 * entre(t, 0, 3, 0.6), pose: salto },
  planche: { duree: 6.6, regard: 'force', plus: 0.5, recul: 0.06, centre: -0.1, tour: (t) => -26 * entre(t, 0, 6.6, 0.8), pose: (t) => { const u = t > 3.3 ? 6.6 - t : t; if (u < 0.85) return descendre(u, PRET); if (u < 1.35) return meler(PRET, GROUPEE, lisse(0.85, 1.35, u)); return meler(GROUPEE, PLANCHE, lisse(1.45, 2.05, u)); } },
  zen: { duree: 8.5, regard: 'souffle', plus: 0.55, pose: (t) => meler(DEBOUT, zen(t), entre(t, 0, 8.5, 1.3)) },
};
export const regardDe = (id) => EXPRESSIONS[GESTES[id].regard];
