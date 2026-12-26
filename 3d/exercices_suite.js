// Deuxième série de mouvements (24/12/2026) : paires salle / calisthénie 21 à 37 du catalogue.
// Mêmes règles que exercices_base.js : positions clés écrites à la main (choix d'animation), « src » pour ce qui est sourcé, sinon « a_sourcer ».
import { S, membres, couche, debout, pompe, developpe, rowingInverse, squatPDC } from './exercices_base.js';

const rad = Math.PI / 180, sin = (a) => Math.sin(a * rad), cos = (a) => Math.cos(a * rad);
const pendus = (x = 0.09, z = 0.03, y = -0.555) => membres('bras', (c, s) => ({ vers: [x * s, y, z], pole: [0.4 * s, -0.2, -1], paume: [-s, 0, 0], main: 'barre' }));
export const aConfirmer = (point, texte) => ({ point, texte, a_sourcer: true });
export const M = (primaires, secondaires = [], stabilisateurs = [], src) => ({ primaires, secondaires, stabilisateurs, ...(src ? { src } : { a_sourcer: true }) });
// Répétition classique : départ, aller, tenue courte, retour. aller et bas sont des poses ; durées en secondes.
export const cycle = (noms, milieu, bout, { d = 0.35, a = 1.0, tenue = 0.3, r = 1.3, retour } = {}) => {
  const [n0, n1, n2, n3] = noms, m = milieu && { effort: 0.8, ...milieu }, m2 = retour || m, B = { effort: 1, ...bout };
  return [{ t: 0, phase: n0, pose: {} }, { t: d, phase: n1, pose: {} }, ...(m ? [{ t: d + a * 0.5, phase: n1, pose: m }] : []), { t: d + a, phase: n2, pose: B }, { t: d + a + tenue, phase: n2, pose: B },
    ...(m2 ? [{ t: d + a + tenue + r * 0.5, phase: n3, pose: m2 }] : []), { t: d + a + tenue + r, phase: n3, pose: {} }].map((k) => ({ ...k, t: +k.t.toFixed(2) }));
};
export const regardsCycle = (d, a, tenue, haut = 'content') => [[0, 'determine'], [d, 'concentre'], [d + a * 0.5, 'force'], [d + a + tenue * 0.5, haut], [d + a + tenue + 0.5, 'concentre', { fondu: 0.6 }]];
export const ex = (id, nom, famille, paire, muscles, o) => ({ id, nom, famille, paire, muscles, materiel: [], ...o });

// ---------- 21. Soulevé de terre / pont ischios pieds surélevés ----------
const souleve = ex('souleve-de-terre', 'Soulevé de terre', 'salle', 'pont-ischios', M(['grand_fessier', 'quadriceps', 'erecteurs_du_rachis'], ['ischio_jambiers', 'trapeze'], ['avant_bras', 'grand_dorsal']), {
  materiel: [{ type: 'barre' }],
  base: { effort: 0.3, bassin: { pos: [0, 0.745, -0.31], tangage: 71 }, tete: { flex: -24 }, omoplate: { avant: 2 }, barre: { d: [0, 0.226, 0.080] },
    ...membres('jambe', (c, s) => ({ cible: [0.13 * s, 0.075, 0], pole: [0.65 * s, 0.2, 1] })), ...membres('pied', () => ({ lacet: 18 })), ...membres('bras', (c, s) => ({ prise: 0.32, pole: [0.8 * s, 0.1, -1], extension: 0 })) },
  regards: [[0, 'determine'], [0.3, 'force'], [1.5, 'content'], [2.0, 'concentre', { fondu: 0.6 }], [3.1, 'souffle']],
  cles: [
    { t: 0, phase: 'Barre au-dessus du milieu du pied, dos plat', pose: {} }, { t: 0.35, phase: 'Pousser le sol avec les jambes', pose: {} },
    { t: 0.85, phase: 'Pousser le sol avec les jambes', pose: { effort: 1, bassin: { pos: [0, 0.875, -0.25], tangage: 63 }, barre: { d: [0, 0.425, 0.088] } } },
    { t: 1.2, phase: 'Barre aux genoux, les hanches avancent', pose: { effort: 1, bassin: { pos: [0, 0.94, -0.18], tangage: 45 }, tete: { flex: -14 }, barre: { d: [0, 0.62, 0.105] } } },
    { t: 1.6, phase: 'Debout, fessiers serrés', pose: { effort: 0.8, bassin: { pos: [0, 0.980, 0], tangage: 1 }, tete: { flex: -2 }, omoplate: { avant: -4 }, barre: { d: [0, 0.795, 0.156] } } },
    { t: 1.95, phase: 'Debout, fessiers serrés', pose: { effort: 0.8, bassin: { pos: [0, 0.980, 0], tangage: 1 }, tete: { flex: -2 }, omoplate: { avant: -4 }, barre: { d: [0, 0.795, 0.156] } } },
    { t: 2.5, phase: 'Descente : les hanches reculent d’abord', pose: { effort: 0.7, bassin: { pos: [0, 0.94, -0.18], tangage: 45 }, tete: { flex: -14 }, barre: { d: [0, 0.62, 0.105] } } },
    { t: 2.95, phase: 'Descente, dos plat', pose: { effort: 0.6, bassin: { pos: [0, 0.875, -0.25], tangage: 63 }, barre: { d: [0, 0.425, 0.088] } } },
    { t: 3.4, phase: 'Barre posée au sol', pose: {} }],
  attention: [aConfirmer('lombaire', 'Dos plat du sol jusqu’en haut'), aConfirmer('barre', 'Barre collée aux jambes, au-dessus du milieu du pied'), aConfirmer('epaules', 'Épaules et hanches montent ensemble')],
});
const pontIschios = ex('pont-ischios', 'Pont ischios, talons sur un banc', 'calisthenie', 'souleve-de-terre', M(['ischio_jambiers'], ['grand_fessier'], ['erecteurs_du_rachis']), {
  materiel: [{ type: 'banc', centre: [0, 0.20, 0.86], taille: [0.95, 0.40, 0.34] }], ancres: [{ point: 'epaules', vers: [0, 0.106, -0.35], axes: [0, 1, 1] }],
  base: { effort: 0.2, bassin: { pos: [0, 0.12, 0.13], tangage: -91 }, tete: { flex: -6 }, ...membres('jambe', (c, s) => ({ cible: [0.11 * s, 0.482, 0.775], pole: [0.08 * s, 1, -0.4] })), ...membres('pied', () => ({ talon: -58 })),
    ...membres('bras', (c, s) => ({ sol: [0.33 * s, 0.032, 0.17], doigts: [0.1 * s, 0, 1], pole: [1 * s, 0.3, 0] })) },
  regards: regardsCycle(0.3, 0.8, 0.6),
  cles: cycle(['Dos au sol, talons sur le banc', 'Appuyer les talons, monter les hanches', 'Hanches hautes, ischios serrés', 'Descente lente'], null, { bassin: { tangage: -116 }, tete: { flex: 41 } }, { d: 0.3, a: 0.8, tenue: 0.6 }),
  attention: [aConfirmer('talon_g', 'Appuyer fort les talons dans le banc'), aConfirmer('bassin', 'Monter jusqu’à aligner épaules, hanches et genoux'), aConfirmer('genou_g', 'Plus dur : une seule jambe, l’autre en l’air')],
});

// ---------- 22. Presse à cuisses / pistol ----------
const chariot = (d, g = 0.2) => ({ ...membres('jambe', (c, s) => ({ cible: [0.15 * s, 0.40 + d * sin(45), d * cos(45)], pole: [g * s, 1, -0.4] })) });
const presse = ex('presse', 'Presse à cuisses', 'salle', 'pistol', M(['quadriceps', 'grand_fessier'], ['adducteurs', 'ischio_jambiers'], ['triceps_sural']), {
  materiel: [{ type: 'banc_incline', angle: 38, charniere: [0.334, -0.055], assise: 0.21, dossier: 0.86 }, { type: 'platine', taille: [0.62, 0.05, 0.42] }, ...[-0.40, 0.40].map((x) => ({ type: 'boite', centre: [x, 0.66, 0.90], taille: [0.05, 0.05, 1.45], angle: -45, mat: 'metal' })), { type: 'boite', centre: [0, 0.085, 0.42], taille: [0.85, 0.05, 0.05] }, { type: 'paralleles', x: 0.27, hauteur: 0.36, long: 0.20, z: 0.02 }],
  base: { effort: 0.3, bassin: { pos: [0, 0.42, 0], tangage: -52 }, tete: { flex: 20 }, ...chariot(0.868), ...membres('pied', () => ({ talon: -135 })), ...membres('bras', (c, s) => ({ tient: { d: [0.27 * s, 0.36, 0.02], axe: [0, 0, -s] }, pole: [1 * s, 0, -0.6], extension: 0 })) },
  regards: regardsCycle(0.35, 1.3, 0.2, 'force'),
  cles: cycle(['Jambes presque tendues', 'Descente contrôlée', 'Genoux vers la poitrine', 'Poussée dans tout le pied'], { ...chariot(0.75) }, { ...chariot(0.66, 0.35) }, { a: 1.3, tenue: 0.2, r: 1.1 }),
  attention: [aConfirmer('bassin', 'Bas du dos et fessiers collés au dossier : arrêter avant qu’ils décollent'), aConfirmer('genou_g', 'Genoux dans l’axe des pieds, jamais verrouillés en haut'), aConfirmer('talon_g', 'Pousser avec tout le pied, talons compris')],
});
const brasDevant = (h = -0.05) => membres('bras', (c, s) => ({ vers: [-0.05 * s, h, 0.545], pole: [0.8 * s, -0.7, -0.3], paume: [-0.5 * s, -1, 0] }));
export const pistol = ex('pistol', 'Pistol squat (une jambe)', 'calisthenie', 'presse', M(['quadriceps', 'grand_fessier'], ['adducteurs', 'ischio_jambiers'], ['moyen_fessier', 'triceps_sural', 'abdominaux']), {
  base: { effort: 0.2, bassin: { pos: [0.045, 0.972, -0.01], tangage: 3 }, tete: { flex: -4 }, jambe_g: { cible: [0.07, 0.075, 0], pole: [0.12, 0, 1] }, pied_g: { lacet: 8 }, jambe_d: { flex: 38, genou: 8, abd: -6 }, pied_d: { extension: 4 }, ...brasDevant(-0.12) },
  regards: [[0, 'calme'], [0.4, 'concentre', { dy: 0.1 }], [1.7, 'surpris', { dx: 0.12 }], [2.2, 'force'], [3.4, 'clin']],
  cles: [{ t: 0, phase: 'Debout sur une jambe', pose: {} }, { t: 0.4, phase: 'Descente lente, jambe libre devant', pose: {} },
    { t: 1.2, phase: 'Descente lente, jambe libre devant', pose: { effort: 0.7, bassin: { pos: [0.045, 0.70, -0.17], tangage: 26 }, tete: { flex: -16 }, jambe_d: { flex: 82, genou: 6 }, ...brasDevant() } },
    { t: 2.0, phase: 'En bas, talon au sol', pose: { effort: 1, bassin: { pos: [0.045, 0.415, -0.19], tangage: 24 }, lombaire: { flex: 3 }, thorax: { flex: 9 }, tete: { flex: -30 }, jambe_d: { flex: 104, genou: 3 }, ...brasDevant() } },
    { t: 2.3, phase: 'Pousser dans le talon', pose: { effort: 1, bassin: { pos: [0.045, 0.418, -0.19], tangage: 24 }, lombaire: { flex: 3 }, thorax: { flex: 9 }, tete: { flex: -30 }, jambe_d: { flex: 104, genou: 3 }, ...brasDevant() } },
    { t: 3.1, phase: 'Pousser dans le talon', pose: { effort: 1, bassin: { pos: [0.045, 0.70, -0.17], tangage: 30 }, tete: { flex: -18 }, jambe_d: { flex: 86, genou: 6 }, ...brasDevant() } }, { t: 3.9, phase: 'Debout sur une jambe', pose: {} }],
  attention: [aConfirmer('talon_g', 'Talon d’appui collé au sol'), aConfirmer('genou_g', 'Genou dans l’axe du pied, il ne rentre pas'), aConfirmer('pointe_d', 'Jambe libre tendue devant ; trop dur ? s’asseoir sur un banc')],
});

// ---------- 23. Leg extension / sissy squat ----------
const legExtension = ex('leg-extension', 'Leg extension', 'salle', 'sissy-squat', M(['quadriceps']), {
  materiel: [{ type: 'banc_incline', angle: 80, charniere: [0.56, -0.083], assise: 0.37, dossier: 0.72 }, { type: 'rouleau', long: 0.40, recul: -0.092 }, { type: 'paralleles', x: 0.33, hauteur: 0.62, long: 0.20, z: -0.07 }],
  base: { effort: 0.2, bassin: { pos: [0, 0.655, 0], tangage: -9 }, tete: { flex: 6 }, ...membres('jambe', () => ({ flex: 80, genou: 86, abd: -3 })), ...membres('pied', () => ({ extension: -4 })), ...membres('bras', (c, s) => ({ tient: { d: [0.33 * s, 0.62, -0.05], axe: [0, 0, -s] }, pole: [0.6 * s, 0, -1], extension: 0 })) },
  regards: regardsCycle(0.3, 0.8, 0.4), cles: cycle(['Assis, genoux pliés', 'Tendre les jambes', 'Jambes tendues, cuisses serrées', 'Retour lent'], null, { ...membres('jambe', () => ({ genou: 4 })) }, { d: 0.3, a: 0.8, tenue: 0.4, r: 1.4 }),
  attention: [aConfirmer('genou_g', 'Genou en face de l’axe de la machine'), aConfirmer('bassin', 'Fessiers et dos collés au siège'), aConfirmer('cheville_g', 'Retour lent, sans laisser retomber')],
});
// Sissy : avant du pied fixe, talon levé de « t », tibia et cuisse inclinés ; la hanche en est déduite.
const sissyPose = (t, tib, cui, av = 0.545) => { const ay = 0.010 + 0.0663 * cos(t) + 0.1318 * sin(t), az = 0.132 - 0.1318 * cos(t) + 0.0663 * sin(t); return { bassin: { pos: [0, ay + 0.456 * cos(tib) + 0.452 * cos(cui), az + 0.456 * sin(tib) - 0.452 * sin(cui)], tangage: -cui }, ...membres('pied', () => ({ talon: t })), tete: { flex: cui * 0.45 }, ...membres('bras', (c, s) => ({ vers: [0.02 * s, -0.10 - 0.1 * cos(cui * 2), av] })) }; };
const sissy = ex('sissy-squat', 'Sissy squat', 'calisthenie', 'leg-extension', M(['quadriceps'], [], ['abdominaux', 'triceps_sural']), {
  base: { effort: 0.2, ...sissyPose(4, 3, 1, 0.50), ...membres('jambe', (c, s) => ({ pointe: [0.10 * s, 0.010, 0.132] })), ...membres('pied', () => ({ talon: 4, orteilsAuSol: true })), ...membres('bras', (c, s) => ({ vers: [0.02 * s, -0.2, 0.50], pole: [0.8 * s, -0.7, -0.4], paume: [-0.4 * s, -1, 0] })) },
  regards: regardsCycle(0.35, 1.5, 0.2, 'force'), cles: cycle(['Debout sur la pointe des pieds', 'Les genoux avancent, le corps reste droit', 'Genoux loin devant, hanches ouvertes', 'Remonter avec les cuisses'], { ...sissyPose(30, 34, 20) }, { ...sissyPose(48, 56, 40) }, { a: 1.5, tenue: 0.2, r: 1.4 }),
  attention: [aConfirmer('bassin', 'Des genoux aux épaules : une seule ligne, on ne plie pas aux hanches'), aConfirmer('genou_g', 'Très exigeant pour les genoux : descendre peu au début'), aConfirmer('main_g', 'Se tenir à un support si l’équilibre manque')],
});

// ---------- 24. Goblet squat / chaise au mur ----------
const tientHaltere = membres('bras', (c, s) => ({ vers: [-0.140 * s, -0.14, 0.255], buste: true, pole: [0.25 * s, -1, 0.35], poleTorse: true, paume: [-s, 0, 0.1], main: 'barre' }));
const goblet = ex('goblet-squat', 'Goblet squat', 'salle', 'chaise-mur', M(['quadriceps', 'grand_fessier'], ['adducteurs', 'ischio_jambiers'], ['erecteurs_du_rachis', 'abdominaux']), {
  materiel: [{ type: 'haltere_mains', rayon: 0.065 }],
  base: { ...squatPDC.base, effort: 0.2, omoplate: { avant: 4 }, ...tientHaltere, ...membres('jambe', (c, s) => ({ cible: [0.20 * s, 0.075, 0] })), ...membres('pied', () => ({ lacet: 30 })) },
  regards: squatPDC.regards, cles: cycle(['Debout, haltère contre la poitrine', 'Descente, coudes vers l’intérieur des genoux', 'En bas, buste droit', 'Remontée'], { bassin: { pos: [0, 0.73, -0.14], tangage: 19 }, tete: { flex: -10 } }, { bassin: { pos: [0, 0.442, -0.17], tangage: 26 }, tete: { flex: -14 } }, { a: 1.7, tenue: 0.3, r: 1.5 }),
  attention: [aConfirmer('main_g', 'Haltère collé à la poitrine'), aConfirmer('genou_g', 'Genoux dans l’axe des pieds'), aConfirmer('lombaire', 'Buste droit, dos sans arrondi en bas')],
});
const chaise = ex('chaise-mur', 'Chaise au mur', 'calisthenie', 'goblet-squat', M(['quadriceps'], ['grand_fessier'], ['triceps_sural']), {
  materiel: [{ type: 'mur', z: -0.100, hauteur: 2.0 }],
  base: { effort: 0.3, bassin: { pos: [0, 0.80, 0], tangage: 0 }, tete: { flex: 2 }, ...membres('jambe', (c, s) => ({ cible: [0.14 * s, 0.075, 0.44] })), ...membres('pied', () => ({ lacet: 6 })), ...membres('bras', (c, s) => ({ vers: [0.10 * s, -0.545, 0.06], pole: [0.5 * s, -0.2, -1], paume: [-s, 0, -0.2] })) },
  regards: [[0, 'calme'], [0.4, 'determine'], [1.6, 'force'], [2.4, 'surpris'], [2.9, 'force'], [3.7, 'souffle']], cles: cycle(['Dos au mur, pieds avancés', 'Glisser le long du mur', 'Cuisses à l’horizontale, tenir', 'Remonter le long du mur'], null, { bassin: { pos: [0, 0.535, 0] } }, { d: 0.3, a: 0.9, tenue: 2.0, r: 0.9 }),
  attention: [aConfirmer('genou_g', 'Genoux à angle droit, au-dessus des chevilles'), aConfirmer('lombaire', 'Tout le dos contre le mur'), aConfirmer('talon_g', 'Talons au sol, respirer normalement')],
});

// ---------- 25. Fente arrière haltères / fente avant ----------
const fente = (salle) => {
  const recule = salle, un = recule ? 'd' : 'g', p0 = { d: [-0.10, 0.011, 0.132], g: [0.10, 0.075, 0] };
  // un = jambe qui bouge ; z : avancée du pied avant et de l'avant du pied arrière.
  const bas = recule ? { bassin: { pos: [0, 0.545, -0.44], tangage: 10 }, jambe_d: { pointe: [-0.10, 0.011, -0.76] }, pied_d: { talon: 62 } } : { bassin: { pos: [0, 0.545, 0.45], tangage: 8 }, jambe_g: { cible: [0.10, 0.075, 0.89] }, pied_d: { talon: 62 } };
  const passe = recule ? { bassin: { pos: [0.02, 0.90, -0.14], tangage: 9 }, jambe_d: { pointe: [-0.10, 0.10, -0.36] }, pied_d: { talon: 40 } } : { bassin: { pos: [-0.02, 0.92, 0.17], tangage: 4 }, jambe_g: { cible: [0.10, 0.20, 0.46] }, pied_d: { talon: 14 } };
  const pose = recule ? { bassin: { pos: [0.01, 0.76, -0.36], tangage: 10 }, jambe_d: { pointe: [-0.10, 0.011, -0.76] }, pied_d: { talon: 48 } } : { bassin: { pos: [0, 0.78, 0.38], tangage: 6 }, jambe_g: { cible: [0.10, 0.075, 0.89] }, pied_d: { talon: 40 } };
  const n = recule ? 'Reculer d’un grand pas' : 'Avancer d’un grand pas';
  return ex(recule ? 'fente-arriere-halteres' : 'fente-avant', recule ? 'Fente arrière haltères' : 'Fente avant sans charge', recule ? 'salle' : 'calisthenie', recule ? 'fente-avant' : 'fente-arriere-halteres', M(['quadriceps', 'grand_fessier'], ['ischio_jambiers', 'adducteurs'], ['moyen_fessier']), {
    materiel: salle ? [{ type: 'halteres' }] : [],
    base: { effort: 0.15, bassin: { pos: [0, 0.978, 0], tangage: 3 }, tete: { flex: -3 }, jambe_g: { cible: p0.g }, pied_g: { lacet: 4 }, jambe_d: { pointe: p0.d }, pied_d: { lacet: 4, talon: 0, orteilsAuSol: true }, ...(salle ? pendus() : membres('bras', (c, s) => ({ vers: [0.20 * s, -0.515, 0.06], pole: [0.5 * s, -0.2, -1], paume: [-s, 0, -0.2] }))) },
    regards: [[0, 'calme'], [0.3, 'determine', { dy: 0.1 }], [1.3, 'concentre'], [1.9, 'force'], [2.9, 'content']],
    cles: [{ t: 0, phase: 'Debout, pieds sous les hanches', pose: {} }, { t: 0.3, phase: n, pose: {} }, { t: 0.7, phase: n, pose: { effort: 0.4, ...passe } }, { t: 1.05, phase: 'Descente à la verticale', pose: { effort: 0.7, ...pose } },
      { t: 1.65, phase: 'Genou arrière près du sol', pose: { effort: 1, ...bas } }, { t: 1.85, phase: 'Pousser dans le pied avant', pose: { effort: 1, ...bas } }, { t: 2.4, phase: 'Pousser dans le pied avant', pose: { effort: 0.9, ...pose } }, { t: 2.8, phase: 'Revenir debout', pose: { effort: 0.5, ...passe } }, { t: 3.2, phase: 'Debout, puis changer de jambe', pose: {} }],
    attention: [aConfirmer('genou_g', 'Genou avant dans l’axe du pied'), aConfirmer('talon_g', 'Pousser dans le talon avant'), aConfirmer('epaules', recule ? 'Buste stable ; reculer ménage souvent plus le genou qu’avancer' : 'Buste droit, pas assez long pour garder le talon avant au sol')],
  });
};

// ---------- 26. Montée sur banc ----------
const montee = (salle) => ex(salle ? 'montee-banc-halteres' : 'montee-banc', salle ? 'Montée sur banc haltères' : 'Montée sur banc sans charge', salle ? 'salle' : 'calisthenie', salle ? 'montee-banc' : 'montee-banc-halteres', M(['quadriceps', 'grand_fessier'], ['ischio_jambiers', 'triceps_sural'], ['moyen_fessier']), {
  materiel: [{ type: 'banc', centre: [0, 0.20, 0.50], taille: [0.75, 0.40, 0.44] }, ...(salle ? [{ type: 'halteres' }] : [])],
  base: { effort: 0.2, bassin: { pos: [0, 0.965, 0.03], tangage: 8 }, tete: { flex: -6 }, jambe_g: { cible: [0.10, 0.476, 0.45], pole: [0.1, 0.3, 1] }, pied_g: { lacet: 4 }, jambe_d: { cible: [-0.10, 0.075, -0.02], pole: [-0.1, 0, 1] }, pied_d: { lacet: 4, talon: 0 }, ...(salle ? pendus(0.12, 0.02) : membres('bras', (c, s) => ({ vers: [0.20 * s, -0.515, 0.06], pole: [0.5 * s, -0.2, -1], paume: [-s, 0, -0.2] }))) },
  regards: [[0, 'determine'], [0.35, 'force'], [1.6, 'content'], [2.1, 'concentre', { dy: 0.1 }], [3.2, 'souffle']],
  cles: [{ t: 0, phase: 'Un pied entier sur le banc', pose: {} }, { t: 0.3, phase: 'Pousser dans le talon du haut', pose: { bassin: { pos: [0.02, 0.965, 0.09], tangage: 20 } } },
    { t: 0.85, phase: 'Pousser dans le talon du haut', pose: { effort: 1, bassin: { pos: [0.05, 1.17, 0.27], tangage: 20 }, tete: { flex: -14 }, jambe_d: { cible: [-0.10, 0.36, 0.03] }, pied_d: { talon: 35 } } },
    { t: 1.2, phase: 'Pousser dans le talon du haut', pose: { effort: 0.9, bassin: { pos: [0.04, 1.31, 0.39], tangage: 10 }, tete: { flex: -8 }, jambe_d: { cible: [-0.10, 0.57, 0.22] }, pied_d: { talon: 20 } } },
    { t: 1.55, phase: 'Debout sur le banc', pose: { effort: 0.6, bassin: { pos: [0, 1.379, 0.44], tangage: 3 }, tete: { flex: -3 }, jambe_d: { cible: [-0.10, 0.476, 0.45] } } }, { t: 1.9, phase: 'Debout sur le banc', pose: { effort: 0.5, bassin: { pos: [0, 1.379, 0.44], tangage: 3 }, tete: { flex: -3 }, jambe_d: { cible: [-0.10, 0.476, 0.45] } } },
    { t: 2.3, phase: 'Redescendre lentement', pose: { effort: 0.8, bassin: { pos: [0.04, 1.30, 0.38], tangage: 12 }, tete: { flex: -8 }, jambe_d: { cible: [-0.10, 0.57, 0.20] }, pied_d: { talon: 20 } } },
    { t: 2.75, phase: 'Redescendre lentement', pose: { effort: 1, bassin: { pos: [0.05, 1.14, 0.24], tangage: 20 }, tete: { flex: -14 }, jambe_d: { cible: [-0.10, 0.30, 0.0] }, pied_d: { talon: 35 } } }, { t: 3.4, phase: 'Un pied entier sur le banc', pose: {} }],
  attention: [aConfirmer('talon_g', 'Tout le pied sur le banc, pousser dans le talon'), aConfirmer('pointe_d', 'Ne pas s’aider de la jambe du bas'), aConfirmer('genou_g', 'Genou dans l’axe du pied')],
});

// ---------- 27. Écarté haltères / pompe large ----------
const ecarteB = (b) => membres('bras', (c, s) => ({ vers: [0.545 * sin(b) * s, 0.545 * cos(b), 0.045], paume: [-s * cos(b), sin(b), 0] }));
const eb = ecarteB(2);
const ecarte = ex('ecarte-halteres', 'Écarté couché haltères', 'salle', 'pompe-large', M(['grand_pectoral'], ['deltoide_anterieur'], ['biceps_brachial']), {
  materiel: [developpe.materiel[0], { type: 'halteres' }],
  base: { ...developpe.base, barre: undefined, ...membres('bras', (c, s) => ({ ...eb['bras_' + c], pole: [0.8 * s, -0.8, 0.25], main: 'barre' })) },
  regards: regardsCycle(0.35, 1.4, 0.2, 'force'), cles: cycle(['Haltères au-dessus de la poitrine', 'Ouvrir les bras, coudes un peu pliés', 'Bras ouverts à hauteur de poitrine', 'Refermer comme pour serrer un arbre'], ecarteB(46), ecarteB(84), { a: 1.4, tenue: 0.2, r: 1.2 }),
  attention: [aConfirmer('coude_g', 'Coudes à peine pliés, toujours au même angle'), aConfirmer('main_g', 'S’arrêter à hauteur de poitrine : pas plus bas'), aConfirmer('epaule_g', 'Omoplates serrées sur le banc')],
});
const pompeVariante = (id, nom, paire, x, z, doigts, pole, muscles, attention, bas = 87) => ({ ...pompe, id, nom, paire, muscles, base: { ...pompe.base, ...membres('bras', (c, s) => ({ sol: [x * s, 0.032, z], doigts: [doigts * s, 0, 1], pole: [pole[0] * s, pole[1], pole[2]] })) },
  cles: pompe.cles.map((k) => (k.pose.bassin?.tangage > 80 ? { ...k, pose: { ...k.pose, bassin: { tangage: k.pose.bassin.tangage - 87 + bas } } } : k)), attention });
const pompeLarge = pompeVariante('pompe-large', 'Pompe prise large', 'ecarte-halteres', 0.34, 0.20, 0.3, [0.9, 0.35, -0.7], M(['grand_pectoral'], ['deltoide_anterieur', 'triceps_brachial'], ['abdominaux', 'dentele_anterieur']), [aConfirmer('main_g', 'Mains plus larges que les épaules, sans exagérer'), aConfirmer('bassin', 'Corps gainé, bassin ni creusé ni levé'), aConfirmer('epaule_g', 'Descendre lentement, poitrine entre les mains')]);
const pompeDiamant = pompeVariante('pompe-diamant', 'Pompe diamant', 'couche-serre', 0.095, 0.16, -0.18, [0.8, 0.3, -0.9], M(['triceps_brachial'], ['grand_pectoral', 'deltoide_anterieur'], ['abdominaux', 'dentele_anterieur']), [aConfirmer('main_g', 'Pouces et index forment un losange sous la poitrine'), aConfirmer('coude_g', 'Coudes près du corps'), aConfirmer('bassin', 'Corps gainé des talons à la tête')], 85.6);

// ---------- 28. Développé couché prise serrée ----------
const coucheSerre = { ...developpe, id: 'couche-serre', nom: 'Développé couché prise serrée', paire: 'pompe-diamant', muscles: M(['triceps_brachial'], ['grand_pectoral', 'deltoide_anterieur'], ['biceps_brachial']),
  base: { ...developpe.base, ...membres('bras', (c, s) => ({ prise: 0.19, pole: [0.25 * s, -0.7, 0.75], extension: 14 })) }, attention: [aConfirmer('main_g', 'Mains à largeur d’épaules : plus serré n’apporte rien et fatigue les poignets'), aConfirmer('coude_g', 'Coudes près du corps'), aConfirmer('epaule_g', 'Omoplates serrées, posées sur le banc')] };

// ---------- 29. Tirage horizontal / rowing inversé prise serrée ----------
const tirageHorizontal = ex('tirage-horizontal', 'Tirage horizontal à la poulie', 'salle', 'rowing-inverse-serre', M(['grand_dorsal', 'trapeze_moyen'], ['rhomboides', 'biceps_brachial', 'deltoide_posterieur'], ['erecteurs_du_rachis']), {
  materiel: [{ type: 'boite', centre: [0, 0.32, -0.02], taille: [0.40, 0.07, 0.42], mat: 'banc' }, { type: 'boite', centre: [0, 0.14, 0], taille: [0.10, 0.28, 0.30] }, { type: 'boite', centre: [0, 0.03, 0.55], taille: [0.08, 0.06, 1.3] }, { type: 'boite', centre: [0, 0.30, 0.894], taille: [0.50, 0.30, 0.03], angle: 15 }, { type: 'cable', tige: 0.44, poulie: [0, 0.72, 1.20], colonne: [0, 1.46], repos: 0.95 }],
  base: { effort: 0.2, bassin: { pos: [0, 0.45, 0], tangage: 6 }, tete: { flex: -6 }, omoplate: { avant: 12 }, barre: { d: [0, 0.80, 0.63] }, ...membres('jambe', (c, s) => ({ cible: [0.14 * s, 0.30, 0.80], pole: [0.1 * s, 1, 0] })), ...membres('pied', () => ({ talon: -75 })), ...membres('bras', (c, s) => ({ prise: 0.16, pole: [0.35 * s, -1, -0.4], extension: 2 })) },
  regards: regardsCycle(0.35, 0.9, 0.3), cles: cycle(['Assis, bras tendus, dos droit', 'Serrer les omoplates, puis tirer', 'Poignée au ventre, poitrine sortie', 'Retour contrôlé'], { bassin: { tangage: 0 }, tete: { flex: -2 }, omoplate: { avant: -4 }, barre: { d: [0, 0.75, 0.43] } }, { bassin: { tangage: -4 }, thorax: { flex: -5 }, tete: { flex: 2 }, omoplate: { avant: -16, haut: -6 }, barre: { d: [0, 0.695, 0.185] } }, { a: 0.9 }),
  attention: [aConfirmer('epaules', 'Buste presque immobile, sans se jeter en arrière'), aConfirmer('epaule_g', 'Les omoplates se serrent avant que les coudes plient'), aConfirmer('coude_g', 'Coudes près du corps, vers l’arrière')],
});
const rowingVariante = (id, nom, paire, prise, pole, talons, bas, muscles, attention) => ({ ...rowingInverse, id, nom, paire, muscles, ancres: [{ point: 'talon_g', vers: [0, 0.012, talons], axes: [0, 1, 1] }], base: { ...rowingInverse.base, ...membres('bras', (c, s) => ({ prise, pole: [pole[0] * s, pole[1], pole[2]], extension: 2 })) },
  cles: rowingInverse.cles.map((k) => (k.pose.bassin?.tangage === -58.9 ? { ...k, pose: { ...k.pose, bassin: { tangage: bas } } } : k)), attention });
const rowingSerre = rowingVariante('rowing-inverse-serre', 'Rowing inversé prise serrée', 'tirage-horizontal', 0.22, [0.5, -1, 0.1], 1.03, -59.6, M(['grand_dorsal', 'trapeze_moyen'], ['biceps_brachial', 'rhomboides'], ['erecteurs_du_rachis', 'abdominaux']), [aConfirmer('coude_g', 'Coudes le long du corps'), aConfirmer('epaules', 'Serrer les omoplates en haut'), aConfirmer('bassin', 'Corps droit des talons à la tête')]);
const rowingCoudes = rowingVariante('rowing-coudes-hauts', 'Rowing inversé coudes hauts', 'face-pull', 0.37, [1, -0.35, -0.35], 1.13, -61, M(['deltoide_posterieur', 'trapeze_moyen'], ['rhomboides', 'coiffe_des_rotateurs', 'biceps_brachial'], ['erecteurs_du_rachis', 'abdominaux']), [aConfirmer('coude_g', 'Coudes ouverts, à hauteur d’épaules'), aConfirmer('barre', 'Barre vers le haut de la poitrine'), aConfirmer('bassin', 'Corps droit des talons à la tête')]);

// ---------- 30. Face pull ----------
const fp = (x, y, z, px, pz) => membres('bras', (c, s) => ({ vers: [x * s, y, z], pole: [1 * s, 0.05, -0.3], paume: [px * s, -0.3, pz] }));
const facePull = ex('face-pull', 'Face pull à la poulie', 'salle', 'rowing-coudes-hauts', M(['deltoide_posterieur', 'trapeze_moyen'], ['coiffe_des_rotateurs', 'rhomboides'], ['abdominaux']), {
  materiel: [{ type: 'cable', vers: 'g', corde: 'd', poulie: [0, 1.62, 1.20], colonne: [0, 1.42], repos: 0.62 }],
  base: { effort: 0.2, ...debout, tete: { flex: -2 }, omoplate: { avant: 10 }, ...membres('bras', (c, s) => ({ ...fp(-0.095, 0.05, 0.54, -1, 0)['bras_' + c], main: 'barre' })) },
  regards: regardsCycle(0.35, 0.9, 0.5), cles: cycle(['Bras tendus devant soi', 'Tirer la corde vers le visage', 'Mains à côté des oreilles, coudes hauts', 'Retour contrôlé'], { omoplate: { avant: -2 }, ...fp(-0.02, 0.09, 0.40, -1, 0) }, { omoplate: { avant: -14 }, thorax: { flex: -3 }, ...fp(0.075, 0.20, 0.17, -1, 0) }, { a: 0.9, tenue: 0.5 }),
  attention: [aConfirmer('coude_g', 'Coudes à hauteur d’épaules ou un peu plus haut'), aConfirmer('main_g', 'Finir pouces vers l’arrière, mains à côté des oreilles'), aConfirmer('lombaire', 'Charge légère, sans cambrer')],
});

// ---------- 31. Pull-over à la poulie (équivalent : front lever groupé, dans figures.js) ----------
const pull = (a) => ({ barre: { d: [0, -0.645 * cos(a), 0.645 * sin(a) + 0.02] } });
const pullOver = ex('pull-over-poulie', 'Pull-over à la poulie, bras tendus', 'salle', 'front-lever-groupe', M(['grand_dorsal'], ['grand_rond', 'triceps_brachial', 'grand_pectoral'], ['abdominaux']), {
  materiel: [{ type: 'cable', tige: 0.62, poulie: [0, 2.05, 0.95], colonne: [0, 1.13], repos: 0.62 }],
  base: { effort: 0.2, ...debout, bassin: { pos: [0, 0.965, -0.06], tangage: 22 }, tete: { flex: -10 }, omoplate: { haut: 4 }, barre: { rel: 'epaules', ...pull(118).barre }, ...membres('bras', (c, s) => ({ prise: 0.21, pole: [0.9 * s, 0.1, -0.8], extension: 0 })) },
  regards: regardsCycle(0.35, 1.1, 0.4), cles: cycle(['Bras tendus, buste un peu penché', 'Descendre la barre en arc de cercle', 'Barre aux cuisses, dorsaux serrés', 'Remontée contrôlée'], { omoplate: { haut: -4 }, ...pull(68) }, { omoplate: { haut: -10 }, bassin: { tangage: 16 }, ...pull(17) }, { a: 1.1, tenue: 0.4 }),
  attention: [aConfirmer('coude_g', 'Bras presque tendus : ce sont les dorsaux qui tirent'), aConfirmer('epaule_g', 'Épaules basses, loin des oreilles'), aConfirmer('lombaire', 'Buste immobile, abdos serrés')],
});

// ---------- 32. Marche du fermier / marche de l'ours ----------
const pasF = (c) => (c === 'g' ? { bassin: { pos: [-0.035, 0.978, 0] }, jambe_g: { cible: [0.10, 0.225, 0.10] }, pied_g: { talon: 14 } } : { bassin: { pos: [0.035, 0.978, 0] }, jambe_d: { cible: [-0.10, 0.225, 0.10] }, pied_d: { talon: 14 } });
const fermier = ex('marche-fermier', 'Marche du fermier', 'salle', 'marche-ours', M(['avant_bras', 'trapeze'], ['obliques', 'quadriceps', 'grand_fessier'], ['abdominaux', 'erecteurs_du_rachis']), {
  materiel: [{ type: 'halteres', rayon: 0.075 }], base: { effort: 0.6, bassin: { pos: [0, 0.970, 0], tangage: 3 }, tete: { flex: -2 }, omoplate: { avant: -6, haut: 0 }, ...membres('jambe', (c, s) => ({ cible: [0.10 * s, 0.075, 0] })), ...membres('pied', () => ({ lacet: 4, talon: 0 })), ...pendus(0.11, 0.01) },
  regards: [[0, 'determine'], [0.7, 'force'], [1.4, 'determine'], [2.0, 'souffle']], cles: [['Marcher grand et droit', {}], ['Petits pas réguliers', pasF('g')], ['Marcher grand et droit', {}], ['Petits pas réguliers', pasF('d')], ['Marcher grand et droit', {}]].map(([phase, pose], i) => ({ t: +(i * 0.6).toFixed(2), phase, pose })),
  attention: [aConfirmer('epaules', 'Grand et droit, épaules basses et en arrière'), aConfirmer('main_g', 'Serrer fort les poignées'), aConfirmer('lombaire', 'Petits pas, sans se balancer (montré ici sur place)')],
});
const appuiMain = (y = 0.032, z = 0.42) => (c, s) => ({ sol: [0.19 * s, y, z], doigts: [0.1 * s, 0, 1], pole: [0.7 * s, 0, -1] });
const ours = ex('marche-ours', 'Marche de l’ours', 'calisthenie', 'marche-fermier', M(['deltoide_anterieur', 'quadriceps', 'abdominaux'], ['triceps_brachial', 'dentele_anterieur'], ['obliques']), {
  base: { effort: 0.5, bassin: { pos: [0, 0.55, -0.09], tangage: 83 }, tete: { flex: -26 }, omoplate: { avant: 12 }, ...membres('jambe', (c, s) => ({ pointe: [0.11 * s, 0.018, -0.43], pole: [0.1 * s, -0.4, 1] })), ...membres('pied', () => ({ talon: 62, orteilsAuSol: true })), ...membres('bras', appuiMain()) },
  regards: [[0, 'determine'], [0.7, 'concentre', { dx: 0.12 }], [1.7, 'concentre', { dx: -0.12 }], [2.3, 'force']],
  cles: [['Genoux juste au-dessus du sol', {}], ['Main et pied opposés avancent', { effort: 0.9, bras_d: { sol: [-0.19, 0.115, 0.46] }, jambe_g: { pointe: [0.11, 0.085, -0.37] } }], ['Genoux juste au-dessus du sol', {}], ['Puis les deux autres', { effort: 0.9, bras_g: { sol: [0.19, 0.115, 0.46] }, jambe_d: { pointe: [-0.11, 0.085, -0.37] } }], ['Genoux juste au-dessus du sol', {}]].map(([phase, pose], i) => ({ t: +(i * 0.65).toFixed(2), phase, pose })),
  attention: [aConfirmer('genou_g', 'Genoux à quelques centimètres du sol'), aConfirmer('lombaire', 'Dos plat et immobile, comme avec un verre posé dessus'), aConfirmer('main_g', 'Main et pied opposés en même temps (montré ici sur place)')],
});

// ---------- 33. Rotation externe ----------
const re = (b, h = 0) => ({ vers: [0.09 + 0.272 * sin(b), -0.282 + h, 0.03 + 0.272 * cos(b)], paume: [-cos(b), 0, sin(b)] });
const rotationPoulie = ex('rotation-externe-poulie', 'Rotation externe à la poulie', 'salle', 'rotation-externe-sol', M(['coiffe_des_rotateurs'], ['deltoide_posterieur']), {
  materiel: [{ type: 'cable', vers: 'g', poulie: [-0.95, 1.17, 0.30], colonne: [-1.11, 0.30], repos: 0.85 }],
  base: { effort: 0.2, ...debout, tete: { flex: -2 }, omoplate: { avant: -4 }, bras_g: { ...re(-34), pole: [0.3, -1, -0.5], main: 'barre' }, bras_d: { vers: [-0.13, -0.40, 0.03], pole: [-1, 0, -0.5], paume: [1, 0, 0], extension: 30 } },
  regards: regardsCycle(0.35, 0.9, 0.4), cles: cycle(['Coude plié, collé aux côtes', 'Ouvrir l’avant-bras vers l’extérieur', 'Main ouverte, coude toujours au corps', 'Retour lent'], { bras_g: re(4) }, { bras_g: re(48) }, { a: 0.9, tenue: 0.4, r: 1.5 }),
  attention: [aConfirmer('coude_g', 'Coude plié à angle droit, collé aux côtes'), aConfirmer('main_g', 'Charge légère, mouvement lent'), aConfirmer('epaule_g', 'Épaule basse, elle ne part pas vers l’avant')],
});
const rs = (b) => ({ vers: [-0.108 - 0.272 * sin(b), -0.284, 0.01 + 0.272 * cos(b)], paume: [cos(b), 0, -sin(b)] });
const rotationSol = ex('rotation-externe-sol', 'Rotation externe, allongé sur le côté', 'calisthenie', 'rotation-externe-poulie', M(['coiffe_des_rotateurs'], ['deltoide_posterieur']), {
  materiel: [{ type: 'tapis', centre: [-0.1, 0.0125, 0.17], taille: [1.95, 0.025, 0.95] }, { type: 'boite', centre: [0.72, 0.101, 0.02], taille: [0.24, 0.152, 0.32], mat: 'serviette' }, { type: 'halteres', cotes: ['d'], rayon: 0.036 }],
  base: { effort: 0.2, bassin: { pos: [0, 0.262, 0], roulis: -88.8 }, tete: { incl: 0 }, omoplate: { avant: 2 }, jambe_g: { flex: 38, genou: 60, abd: 2, rot: 5 }, jambe_d: { flex: 38, genou: 60, abd: -13, rot: 4 }, ...membres('pied', () => ({ extension: 14 })), bras_g: { sol: [0.50, 0.062, 0.48], doigts: [0, 0, 1], normale: [0, 1, 0], pole: [-1, 0.1, 0] }, bras_d: { ...rs(-20), buste: true, pole: [0, -1, -0.6], poleTorse: true, main: 'barre' } },
  regards: regardsCycle(0.35, 0.9, 0.4), cles: cycle(['Sur le côté, coude plié contre les côtes', 'Lever la main, coude collé', 'Avant-bras au-dessus de l’horizontale', 'Retour lent'], { bras_d: rs(14) }, { bras_d: rs(42) }, { a: 0.9, tenue: 0.4, r: 1.5 }),
  attention: [aConfirmer('coude_d', 'Coude collé aux côtes, plié à angle droit'), aConfirmer('main_d', 'Petit poids : une bouteille d’eau suffit'), aConfirmer('epaule_d', 'Le buste ne roule pas vers l’arrière')],
});

// ---------- 34. Mollets assis / relevé de pointes ----------
const molletsAssis = ex('mollets-assis', 'Mollets assis à la machine', 'salle', 'releve-pointes', M(['triceps_sural']), {
  materiel: [{ type: 'boite', centre: [0, 0.455, -0.02], taille: [0.42, 0.07, 0.34], mat: 'banc' }, { type: 'boite', centre: [0, 0.21, -0.02], taille: [0.10, 0.42, 0.10] }, { type: 'boite', centre: [0, 0.07, 0.62], taille: [0.60, 0.14, 0.22] }, { type: 'boudin', suit: 'genoux', d: [0, 0.112, -0.055], rayon: 0.05, long: 0.62, pivot: [0.70, 0.95] }, { type: 'boite', centre: [0, 0.35, 1.0], taille: [0.60, 0.70, 0.05] }],
  base: { effort: 0.2, bassin: { pos: [0, 0.585, 0], tangage: -4 }, tete: { flex: 4 }, ...membres('jambe', (c, s) => ({ pointe: [0.12 * s, 0.156, 0.545], pole: [0, 1, 1] })), ...membres('pied', () => ({ lacet: 3, talon: -14, orteilsAuSol: true })), ...membres('bras', (c, s) => ({ vers: [0.03 * s, -0.285, 0.165], pole: [0.8 * s, -0.3, -0.9], paume: [-0.4 * s, -1, 0.2] })) },
  regards: regardsCycle(0.3, 0.7, 0.4), cles: cycle(['Talons bas, mollets étirés', 'Monter sur la pointe', 'Tout en haut', 'Descente lente'], null, { ...membres('pied', () => ({ talon: 30 })), ...membres('bras', (c, s) => ({ vers: [0.03 * s, -0.225, 0.165] })) }, { d: 0.3, a: 0.7, tenue: 0.4, r: 1.3 }),
  attention: [aConfirmer('genou_g', 'Genoux pliés : c’est surtout le soléaire, muscle profond du mollet, qui travaille'), aConfirmer('talon_g', 'Descendre le talon sous la marche, puis monter haut')],
});
const relevePointes = ex('releve-pointes', 'Relevé de pointes, dos au mur', 'calisthenie', 'mollets-assis', M(['triceps_sural']), {
  materiel: [{ type: 'mur', z: -0.100, hauteur: 2.0 }],
  base: { effort: 0.2, bassin: { pos: [0, 0.922, 0], tangage: 0 }, tete: { flex: 2 }, ...membres('jambe', (c, s) => ({ cible: [0.11 * s, 0.075, 0.30] })), ...membres('pied', () => ({ lacet: 4, talon: 0 })), ...membres('bras', (c, s) => ({ vers: [0.10 * s, -0.545, 0.06], pole: [0.5 * s, -0.2, -1], paume: [-s, 0, -0.2] })) },
  regards: regardsCycle(0.3, 0.6, 0.4), cles: cycle(['Dos au mur, pieds avancés', 'Lever les pointes', 'Pointes hautes, sur les talons', 'Descente lente'], null, { ...membres('jambe', (c, s) => ({ cible: [0.11 * s, 0.090, 0.272] })), ...membres('pied', () => ({ talon: -27 })) }, { d: 0.3, a: 0.6, tenue: 0.4, r: 1.0 }),
  attention: [aConfirmer('pointe_g', 'Le muscle de devant du tibia lève la pointe : le complément du mollet'), aConfirmer('genou_g', 'Genoux tendus, dos collé au mur'), aConfirmer('talon_g', 'Plus dur : avancer les pieds')],
});

// ---------- 35. Extension du dos / superman ----------
const extensionDos = ex('extension-dos', 'Extension du dos au banc', 'salle', 'superman', M(['erecteurs_du_rachis', 'grand_fessier', 'ischio_jambiers']), {
  materiel: [{ type: 'boite', centre: [0, 0.673, -0.015], taille: [0.42, 0.08, 0.24], angle: -45, mat: 'banc' }, { type: 'boite', centre: [0, 0.35, -0.06], taille: [0.07, 0.60, 0.07] }, { type: 'boite', centre: [0, 0.225, -0.655], taille: [0.46, 0.03, 0.34], angle: 45 }, { type: 'tube', centre: [0, 0.395, -0.73], rayon: 0.045, long: 0.46, axe: 'x', mat: 'banc' }, { type: 'boite', centre: [0, 0.03, -0.33], taille: [0.08, 0.06, 0.95] }],
  base: { effort: 0.3, bassin: { pos: [0, 0.965, 0], tangage: 122 }, lombaire: { flex: 8 }, thorax: { flex: 6 }, tete: { flex: 0 }, ...membres('jambe', (c, s) => ({ cible: [0.11 * s, 0.325, -0.635], pole: [0, -0.6, 1] })), ...membres('pied', () => ({ talon: 45 })), ...membres('bras', (c, s) => ({ vers: [-0.20 * s, c === 'g' ? -0.05 : -0.12, c === 'g' ? 0.19 : 0.25], buste: true, pole: [1 * s, -1, 0.3], poleTorse: true, paume: [-0.3 * s, 0.2, -1] })) },
  regards: regardsCycle(0.35, 1.1, 0.4), cles: cycle(['Buste en bas, hanches pliées', 'Remonter en serrant les fessiers', 'Corps aligné, sans cambrer', 'Descente lente'], { bassin: { tangage: 82 }, lombaire: { flex: 3 }, thorax: { flex: 2 } }, { bassin: { tangage: 45 }, lombaire: { flex: 0 }, thorax: { flex: 0 }, tete: { flex: -4 } }, { a: 1.1, tenue: 0.4, r: 1.4 }),
  attention: [aConfirmer('hanche_g', 'Coussin sous le pli des hanches : ce sont elles qui plient'), aConfirmer('lombaire', 'S’arrêter corps aligné, sans se cambrer'), aConfirmer('epaules', 'Plus dur : un disque contre la poitrine')],
});
const superman = ex('superman', 'Superman', 'calisthenie', 'extension-dos', M(['erecteurs_du_rachis', 'grand_fessier'], ['trapeze_inferieur', 'deltoide_posterieur']), {
  materiel: [{ type: 'tapis', centre: [0, 0.0125, -0.1], taille: [0.75, 0.025, 2.1] }],
  base: { effort: 0.2, bassin: { pos: [0, 0.156, 0], tangage: 89 }, lombaire: { flex: -3 }, thorax: { flex: -4 }, tete: { flex: -4 }, omoplate: { avant: -2 }, ...membres('jambe', () => ({ flex: 0, genou: 2, abd: -5 })), ...membres('pied', () => ({ extension: 62 })), ...membres('bras', (c, s) => ({ vers: [0.03 * s, -0.070, 0.54], pole: [0.4 * s, 1, -0.2], paume: [-0.15 * s, -1, 0] })) },
  regards: regardsCycle(0.3, 0.7, 1.0, 'force'), cles: cycle(['À plat ventre, bras devant', 'Décoller bras et jambes', 'Tenir, long et léger', 'Reposer lentement'], null, { lombaire: { flex: -10 }, thorax: { flex: -13 }, tete: { flex: -2 }, ...membres('jambe', () => ({ flex: -13 })), ...membres('bras', (c, s) => ({ vers: [0.03 * s, 0.09, 0.545] })) }, { d: 0.3, a: 0.7, tenue: 1.0, r: 0.9 }),
  attention: [aConfirmer('nuque', 'Regard au sol, nuque longue'), aConfirmer('genou_g', 'S’allonger plutôt que monter haut'), aConfirmer('lombaire', 'Douleur dans le bas du dos : arrêter')],
});

// ---------- 36. Crunch à la machine / hollow ----------
const crunchMachine = ex('crunch-machine', 'Crunch à la machine', 'salle', 'hollow', M(['abdominaux'], ['obliques']), {
  materiel: [{ type: 'banc_incline', angle: 80, charniere: [0.56, -0.150], assise: 0.42, dossier: 0.40 }, { type: 'boudin', suit: 'poitrine', d: [0, 0.155, 0.228], rayon: 0.05, long: 0.40, pivot: [0.66, 0.06] }],
  base: { effort: 0.2, bassin: { pos: [0, 0.655, 0], tangage: -7 }, tete: { flex: 4 }, ...membres('jambe', (c, s) => ({ cible: [0.14 * s, 0.20, 0.46], pole: [0, 1, 1] })), ...membres('pied', () => ({ lacet: 4, talon: 0 })), ...membres('bras', (c, s) => ({ vers: [0.0 * s, -0.045, 0.32], buste: true, pole: [0.9 * s, -1, 0], poleTorse: true, paume: [-0.6 * s, -0.2, -1], main: 'barre' })) },
  regards: regardsCycle(0.3, 0.9, 0.4, 'force'), cles: cycle(['Assis, boudin contre la poitrine', 'Enrouler le dos', 'Côtes vers le bassin', 'Dérouler lentement'], null, { lombaire: { flex: 27 }, thorax: { flex: 22 }, tete: { flex: 10 } }, { d: 0.3, a: 0.9, tenue: 0.4, r: 1.5 }),
  attention: [aConfirmer('lombaire', 'Le dos s’enroule, les hanches ne bougent pas'), aConfirmer('main_g', 'Les bras ne tirent pas'), aConfirmer('bassin', 'Souffler en s’enroulant')],
});
const hollow = ex('hollow', 'Hollow (gainage creux)', 'calisthenie', 'crunch-machine', M(['abdominaux'], ['obliques', 'quadriceps']), {
  materiel: [{ type: 'tapis', centre: [0, 0.0125, 0.0], taille: [0.75, 0.025, 2.2] }],
  base: { effort: 0.2, bassin: { pos: [0, 0.128, 0], tangage: -92 }, lombaire: { flex: 3 }, thorax: { flex: 4 }, tete: { flex: -14 }, omoplate: { avant: 4 }, ...membres('jambe', () => ({ flex: 48, genou: 88, abd: -8 })), ...membres('pied', () => ({ extension: 20 })), ...membres('bras', (c, s) => ({ vers: [0.0 * s, 0.42, 0.36], pole: [0.8 * s, -0.6, 0], paume: [-s, 0, 0] })) },
  regards: regardsCycle(0.3, 0.9, 1.4, 'force'), cles: cycle(['Bas du dos collé au sol', 'Allonger bras et jambes', 'Tenir, bas du dos collé', 'Revenir'], null, { lombaire: { flex: 13 }, thorax: { flex: 17 }, tete: { flex: 10 }, ...membres('jambe', () => ({ flex: 16, genou: 2 })), ...membres('pied', () => ({ extension: 40 })), ...membres('bras', (c, s) => ({ vers: [0.01 * s, 0.315, -0.465], pole: [0.8 * s, 0.6, 0.6] })) }, { d: 0.3, a: 0.9, tenue: 1.4, r: 0.9 }),
  attention: [aConfirmer('lombaire', 'Bas du dos écrasé au sol : s’il décolle, plier les genoux'), aConfirmer('epaules', 'Épaules décollées, menton rentré'), aConfirmer('pointe_g', 'Base de toutes les figures : front lever, planche, équilibre')],
});

// ---------- 37. Dead bug ----------
const etendue = { flex: 14, genou: 5 };
const deadBug = (salle) => ex(salle ? 'dead-bug-poulie' : 'dead-bug', salle ? 'Dead bug à la poulie' : 'Dead bug', salle ? 'salle' : 'calisthenie', salle ? 'dead-bug' : 'dead-bug-poulie', M(['abdominaux'], ['obliques'], salle ? ['grand_dorsal'] : []), {
  materiel: [{ type: 'tapis', centre: [0, 0.0125, 0.15], taille: [0.75, 0.025, 1.9] }, ...(salle ? [{ type: 'cable', tige: 0.60, poulie: [0, 0.55, -1.40], colonne: [0, -1.58], repos: 1.05 }] : [])],
  base: { effort: 0.3, bassin: { pos: [0, 0.128, 0], tangage: -92 }, lombaire: { flex: 5 }, thorax: { flex: -2 }, tete: { flex: -14 }, ...membres('jambe', () => ({ flex: 90, genou: 90, abd: -6 })), ...membres('pied', () => ({ extension: 4 })), ...(salle ? { barre: { d: [0, 0.80, -0.44] }, ...membres('bras', (c, s) => ({ prise: 0.18, pole: [0.8 * s, -0.4, 0.3], extension: 0 })) } : membres('bras', (c, s) => ({ vers: [0.02 * s, 0.56, 0.02], pole: [0.8 * s, -0.6, 0.2], paume: [-s, 0, 0] }))) },
  regards: [[0, 'calme'], [0.4, 'concentre'], [1.1, 'force'], [1.9, 'concentre'], [2.7, 'force'], [3.5, 'souffle']],
  cles: [{ t: 0, phase: 'Bas du dos collé, genoux au-dessus des hanches', pose: {} }, { t: 0.3, phase: 'Allonger une jambe' + (salle ? '' : ' et le bras opposé'), pose: {} }, ...['g', 'd'].flatMap((c, i) => { const o = c === 'g' ? 'd' : 'g', s = S(o), pose = { effort: 1, ['jambe_' + c]: etendue, ['pied_' + c]: { extension: 30 }, ...(salle ? {} : { ['bras_' + o]: { vers: [0.02 * s, 0.10, -0.55], pole: [0.8 * s, 0.6, 0.6] } }) }, t0 = 0.3 + i * 1.75; return [{ t: +(t0 + 0.75).toFixed(2), phase: 'Bas du dos toujours collé', pose }, { t: +(t0 + 1.05).toFixed(2), phase: 'Bas du dos toujours collé', pose }, { t: +(t0 + 1.75).toFixed(2), phase: i ? 'Position de départ' : 'Puis l’autre côté', pose: {} }]; })],
  attention: [aConfirmer('lombaire', 'Bas du dos écrasé au sol pendant tout le mouvement'), aConfirmer('pointe_g', 'Descendre la jambe seulement tant que le dos ne décolle pas'), aConfirmer('epaules', salle ? 'Bras tendus : le câble oblige les abdos à résister' : 'Lentement, en soufflant')],
});

export const SUITE = [souleve, pontIschios, presse, pistol, legExtension, sissy, goblet, chaise, fente(true), fente(false), montee(true), montee(false), ecarte, pompeLarge, coucheSerre, pompeDiamant, tirageHorizontal, rowingSerre, facePull, rowingCoudes, pullOver, fermier, ours, rotationPoulie, rotationSol, molletsAssis, relevePointes, extensionDos, superman, crunchMachine, hollow, deadBug(true), deadBug(false)];
