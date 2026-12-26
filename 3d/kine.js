// Mouvements de kiné (25/12/2026) : renforcement doux, reprise après blessure, mobilité et étirements.
// Mêmes règles que les autres fichiers : positions écrites à la main (choix d'animation), « src » pour ce qui est lu dans une étude, sinon « a_sourcer ».
// kine : { but, dose: [séries, répétitions, repos en s, consigne], src: études de la dose ou du but, prudence, etire: vrai si les muscles sont étirés }
// Une dose sans étude est un usage courant de kiné ; la fiche le dit (doseSrc absent).
import { S, membres, debout } from './exercices_base.js';
import { M, aConfirmer, cycle, regardsCycle, ex } from './exercices_suite.js';

const rad = Math.PI / 180, sin = (a) => Math.sin(a * rad), cos = (a) => Math.cos(a * rad);
const TAPIS = 0.025, tapis = (cz = 0.05, l = 2.0, cx = 0) => ({ type: 'tapis', centre: [cx, 0.0125, cz], taille: [0.75, TAPIS, l] });
const oreiller = (h = 0.152, x = 0.72, z = 0.02) => ({ type: 'boite', centre: [x, 0.025 + h / 2, z], taille: [0.24, h, 0.32], mat: 'serviette' });   // cale la tête dans l'axe, couché sur le côté
const tapisCote = { type: 'tapis', centre: [-0.1, 0.0125, 0.17], taille: [1.95, TAPIS, 0.95] };
const kine = (id, nom, muscles, k, o) => ex(id, nom, 'kine', null, muscles, { kine: k, ...o });
const dit = (point, texte, ...src) => ({ point, texte, src });
// Tenir une position (étirement, équilibre) : entrer doucement, rester, revenir.
const tenir = (noms, bout, o = {}) => cycle([noms[0], noms[1], noms[2], noms[3] || 'Relâcher doucement'], o.milieu, { effort: 0.3, ...bout }, { d: 0.4, a: 1.3, tenue: 2.6, r: 1.3, ...o });
const regardsDoux = [[0, 'calme'], [0.5, 'concentre'], [1.7, 'souffle'], [3.2, 'calme'], [4.4, 'content', { fondu: 0.5 }]];

// ---------- Poses de départ ----------
const brasRepos = membres('bras', (c, s) => ({ vers: [0.20 * s, -0.515, 0.06], pole: [0.5 * s, -0.2, -1], paume: [-s, 0, -0.2] }));
const mainsHanches = membres('bras', (c, s) => ({ vers: [0.045 * s, -0.385, 0.0], buste: true, pole: [s, 0, -0.5], poleTorse: true, paume: [0, 0.6, -0.8], extension: 65 }));
const surDos = { bassin: { pos: [0, 0.128, 0], tangage: -92 }, lombaire: { flex: 2 }, tete: { flex: -14 } };
const brasSol = membres('bras', (c, s) => ({ sol: [0.31 * s, 0.057, 0.0], doigts: [0.1 * s, 0, 1], pole: [s, 0.15, 0] }));
const piedPose = (c, z = 0.46, x = 0.11, y = 0.100) => ({ ['jambe_' + c]: { cible: [x * S(c), y, z], pole: [0.05 * S(c), 1, 0.3] }, ['pied_' + c]: { lacet: 3, talon: 0 } });
const jambeSol = (c) => ({ ['jambe_' + c]: { flex: -3, genou: 2, abd: -4 }, ['pied_' + c]: { extension: 12 } });
// Assis par terre, jambes devant, mains en appui derrière. t : inclinaison du bassin.
const assisSol = (t = -25) => ({ bassin: { pos: [0, 0.118, 0], tangage: t }, lombaire: { flex: 6 }, thorax: { flex: 4 }, tete: { flex: 10 }, ...membres('bras', (c, s) => ({ sol: [0.25 * s, 0.020, -0.40], doigts: [0.5 * s, 0, -1], pole: [0.4 * s, 0.2, -1] })) });
const jambeDevant = (c, t, a = -2, genou = 0, ext = 0) => ({ ['jambe_' + c]: { flex: 90 + t + a, genou, abd: -4 }, ['pied_' + c]: { extension: ext } });
const quatrePattes = (t = 84) => ({ bassin: { pos: [0, 0.503, 0], tangage: t }, tete: { flex: -12 }, omoplate: { avant: 8 }, ...membres('jambe', () => ({ flex: t, genou: 90, abd: -5 })), ...membres('pied', () => ({ extension: 62 })), ...membres('bras', (c, s) => ({ sol: [0.20 * s, 0.057, 0.49], doigts: [0.1 * s, 0, 1], pole: [0.5 * s, 0.1, -1] })) });
const surCote = { bassin: { pos: [0, 0.262, 0], roulis: -88.8 }, tete: { incl: 0 }, bras_g: { sol: [0.50, 0.062, 0.48], doigts: [0, 0, 1], normale: [0, 1, 0], pole: [-1, 0.1, 0] }, bras_d: { sol: [0.24, 0.057, 0.30], doigts: [0.5, 0, 0.9], pole: [-1, 0.3, 0.6] } };
const marche = { type: 'banc', centre: [0, 0.07, 0.13], taille: [0.75, 0.14, 0.32] }, rampe = { type: 'barre_fixe', hauteur: 1.24, z: 0.40 };
const mainsRampe = membres('bras', (c, s) => ({ prise: 0.21, pole: [0.4 * s, -1, -0.4], extension: 0 }));

// ---------- Cheville et pied ----------
const equilibre = kine('equilibre-un-pied', 'Équilibre sur un pied', M(['moyen_fessier', 'triceps_sural'], ['quadriceps'], ['grand_fessier'], ['martinezlozano2026']),
  { but: 'Réapprendre à la cheville à se stabiliser après une entorse.', dose: [3, '30 s par jambe', 30, 'Trop facile ? Les yeux fermés, puis sur un coussin'], src: ['martinezlozano2026', 'smith2021'] }, {
    base: { effort: 0.3, bassin: { pos: [0.045, 0.970, -0.01], tangage: 3 }, tete: { flex: 2 }, jambe_g: { cible: [0.075, 0.075, 0] }, pied_g: { lacet: 5 }, jambe_d: { flex: 28, genou: 62, abd: -4 }, pied_d: { extension: 18 }, ...membres('bras', (c, s) => ({ vers: [0.40 * s, -0.33, 0.12], pole: [0.3 * s, -0.6, -1], paume: [0, -1, 0] })) },
    regards: [[0, 'calme'], [0.8, 'surpris', { dx: 0.12 }], [1.4, 'concentre'], [2.4, 'surpris', { dx: -0.12 }], [3.0, 'determine'], [3.8, 'clin']],
    cles: [[0, {}], [1.0, { bassin: { roulis: 2.5 }, thorax: { incl: -3 }, ...membres('bras', (c, s) => ({ vers: [0.42 * s, -0.33 + 0.10 * s, 0.12] })) }], [2.0, { jambe_d: { flex: 34 } }], [3.0, { bassin: { roulis: -2.5 }, thorax: { incl: 3 }, ...membres('bras', (c, s) => ({ vers: [0.42 * s, -0.33 - 0.10 * s, 0.12] })) }], [4.2, {}]].map(([t, pose]) => ({ t, phase: 'Tenir, corps grand', pose })),
    attention: [aConfirmer('genou_g', 'Genou à peine plié, au-dessus du pied'), aConfirmer('pointe_g', 'Pied bien à plat : talon, gros et petit orteil au sol'), aConfirmer('bassin', 'Bassin horizontal, près d’un mur pour se rattraper')],
  });
const phasesMollet = (haut, bas, plie) => {
  const g = (y, talon, z = -0.055) => ({ bassin: { pos: [0.02, y, z] }, pied_g: { talon }, jambe_g: { pointe: [0.11, talon < 0 ? 0.153 : 0.146, 0] } }), leve = { jambe_d: { pointe: [-0.12, 0.30, -0.16] }, pied_d: { talon: 66 } }, z = plie ? -0.09 : -0.055;
  return [{ t: 0, phase: 'Monter sur les deux pieds', pose: {} }, { t: 0.5, phase: 'Lever l’autre pied', pose: {} }, { t: 0.95, phase: 'Lever l’autre pied', pose: { ...g(haut, 34, z), ...leve, bassin: { pos: [0.045, haut, z] } } },
    { t: 1.15, phase: 'Descendre sur un pied, en 3 secondes', pose: { effort: 0.8, ...leve, bassin: { pos: [0.045, haut, z] } } }, { t: 3.3, phase: 'Descendre sur un pied, en 3 secondes', pose: { effort: 1, ...g(bas, -14, z), ...leve, bassin: { pos: [0.045, bas, z] } } }, { t: 3.6, phase: 'Talon sous la marche', pose: { effort: 0.8, ...g(bas, -14, z), ...leve, bassin: { pos: [0.045, bas, z] } } },
    { t: 4.0, phase: 'Reposer l’autre pied', pose: { effort: 0.4, ...g(bas, -14, z), pied_d: { talon: -14 }, jambe_d: { pointe: [-0.11, 0.153, 0] } } }, { t: 4.7, phase: 'Remonter à deux pieds', pose: {} }];
};
const descente = (plie) => kine(plie ? 'descente-mollet-plie' : 'descente-mollet', plie ? 'Descente de mollet, genou plié' : 'Descente de mollet, genou tendu', M(['triceps_sural'], plie ? ['quadriceps'] : [], [], ['alfredson1998', 'reid2012']),
  { but: plie ? 'Tendon d’Achille : charger le muscle profond du mollet.' : 'Tendon d’Achille ou mollet : remettre de la charge, lentement.', dose: [3, '15 par jambe', 60, 'Dans l’étude : matin et soir pendant 12 semaines'], doseSrc: ['alfredson1998', 'habets2021'], src: ['alfredson1998', 'habets2021', 'devos2021', 'silbernagel2007', 'reid2012'], prudence: 'Douleur au talon même, là où le tendon s’attache ? Reste à plat au sol, sans descendre sous la marche.' }, {
    materiel: [marche, rampe],
    base: { effort: 0.3, tete: { flex: -3 }, bassin: { pos: [0.0, plie ? 1.135 : 1.189, plie ? -0.09 : -0.055], tangage: 3 }, ...membres('jambe', (c, s) => ({ pointe: [0.11 * s, 0.146, 0] })), ...membres('pied', () => ({ lacet: 5, talon: 34, orteilsAuSol: true })), ...mainsRampe },
    regards: [[0, 'determine'], [1.1, 'concentre'], [2.2, 'force'], [3.6, 'souffle'], [4.2, 'content']],
    cles: phasesMollet(plie ? 1.135 : 1.189, plie ? 1.020 : 1.095, plie),
    attention: [dit('genou_g', plie ? 'Genou plié du début à la fin' : 'Genou tendu du début à la fin', 'alfredson1998'), dit('talon_g', 'Descendre sur un pied, remonter avec les deux', 'alfredson1998'), dit('pointe_g', 'Trop facile et sans douleur : ajouter du poids dans un sac à dos', 'habets2021')],
  });
const molletServiette = kine('mollet-serviette', 'Mollet, orteils sur une serviette', M(['triceps_sural'], [], [], ['rathleff2015']),
  { but: 'Douleur sous le talon (fascia plantaire) : renforcer le mollet et la voûte du pied.', dose: [3, '12 par jambe', 90, 'Un jour sur deux, lentement'], rythmeSrc: ['rathleff2015'], src: ['rathleff2015'], prudence: 'Trop dur sur un pied ? Commence avec les deux.' }, {
    materiel: [marche, rampe, { type: 'tube', axe: 'x', rayon: 0.022, long: 0.20, centre: [0.075, 0.160, 0.045], mat: 'serviette' }],
    base: { effort: 0.3, tete: { flex: -3 }, bassin: { pos: [0.045, 1.095, -0.055], tangage: 3 }, jambe_g: { pointe: [0.075, 0.156, 0] }, pied_g: { lacet: 3, talon: -14, orteils: -14 }, jambe_d: { flex: 12, genou: 70, abd: -4 }, pied_d: { extension: 24 }, ...mainsRampe },
    regards: regardsCycle(0.3, 1.5, 0.8), cles: cycle(['Talon sous la marche', 'Monter en 3 secondes', 'Tenir en haut', 'Descendre en 3 secondes'], null, { bassin: { pos: [0.045, 1.195, -0.055] }, pied_g: { talon: 32, orteils: -60 } }, { d: 0.3, a: 1.6, tenue: 0.8, r: 1.8 }),
    attention: [dit('pointe_g', 'Serviette roulée sous les orteils : ils restent relevés, la voûte se tend', 'rathleff2015'), dit('talon_g', 'Un jour sur deux', 'rathleff2015'), aConfirmer('genou_g', 'Genou tendu, sans élan')],
  });
const eversion = kine('eversion-elastique', 'Pieds vers l’extérieur à l’élastique', M(['triceps_sural'], [], [], ['wang2022_cheville']),
  { but: 'Après une entorse : renforcer les muscles du côté de la jambe, qui retiennent la cheville.', dose: [3, '15', 45, '3 fois par semaine pendant 6 semaines'], rythmeSrc: ['wang2022_cheville'], src: ['wang2022_cheville', 'smith2021'] }, {
    materiel: [tapis(0.35, 1.7), { type: 'boucle', autour: 'pieds', large: 0.045 }],
    base: { effort: 0.3, ...assisSol(), ...jambeDevant('g', -25), ...jambeDevant('d', -25), ...membres('jambe', () => ({ flex: 63, genou: 0, abd: 0 })) },
    regards: regardsCycle(0.3, 0.8, 0.6), cles: cycle(['Pointes de pieds vers le plafond', 'Écarter les avant-pieds', 'Tenir 1 seconde', 'Revenir lentement'], null, membres('pied', () => ({ extension: 4, tourne: 24, eversion: 16 })), { d: 0.3, a: 0.8, tenue: 0.7, r: 1.3 }),
    attention: [aConfirmer('cheville_g', 'Seules les chevilles bougent, genoux et cuisses immobiles'), aConfirmer('pointe_g', 'Les muscles visés sont sur le côté de la jambe (non dessinés ici)'), aConfirmer('talon_g', 'Retour freiné : c’est là que l’élastique travaille le mieux')],
  });
const murDevant = (zf, l = 1.0) => ({ type: 'mur', z: zf + 0.06, hauteur: 2.0, largeur: l });
const mainsMur = (y, zf, x = 0.20) => membres('bras', (c, s) => ({ sol: [x * s, y, zf - 0.030], doigts: [0.05 * s, 1, 0], normale: [0, 0, 1], pole: [0.7 * s, -1, -0.2] }));
const DE_COTE = [1, 0.18, -0.42];   // caméra : le mur est devant, on regarde de profil arrière
const genouMur = kine('genou-au-mur', 'Genou vers le mur', M(['triceps_sural'], [], [], ['cady2024']),
  { but: 'Rendre à la cheville sa souplesse vers l’avant, souvent perdue après une entorse.', dose: [2, '12 par jambe', 30], src: ['cady2024', 'smith2021'], prudence: 'Un pincement devant la cheville : réduis l’amplitude.', etire: true }, {
    materiel: [murDevant(0.32, 0.9)], angle: DE_COTE,
    base: { effort: 0.2, bassin: { pos: [0, 0.80, -0.20], tangage: 6 }, tete: { flex: 8 }, jambe_g: { cible: [0.08, 0.075, 0.02] }, pied_g: { lacet: 2 }, jambe_d: { pointe: [-0.10, 0.016, -0.52] }, pied_d: { talon: 42, orteilsAuSol: true }, ...mainsMur(1.24, 0.32) },
    regards: regardsCycle(0.3, 1.0, 0.6), cles: cycle(['Pied à plat, près du mur', 'Avancer le genou vers le mur', 'Le genou touche, talon au sol', 'Revenir'], null, { bassin: { pos: [0.01, 0.735, -0.085], tangage: 6 } }, { d: 0.3, a: 1.0, tenue: 0.8, r: 1.0 }),
    attention: [aConfirmer('talon_g', 'Le talon ne décolle jamais'), aConfirmer('genou_g', 'Le genou va droit devant, dans l’axe du pied'), aConfirmer('pointe_g', 'Mesure la distance entre pied et mur : compare avec l’autre côté')],
  });

// ---------- Genou ----------
const contraction = kine('contraction-quadriceps', 'Écraser la serviette avec le genou', M(['quadriceps'], [], [], ['kotsifaki2023', 'frerichs2025']),
  { but: 'Réveiller le quadriceps juste après une blessure ou une opération du genou.', dose: [3, '10', 30, 'Serrer 5 s à chaque fois'], src: ['kotsifaki2023', 'frerichs2025'] }, {
    materiel: [tapis(0.35, 1.7), { type: 'tube', axe: 'x', rayon: 0.036, long: 0.26, centre: [0.14, 0.061, 0.455], mat: 'serviette' }],
    base: { effort: 0.2, ...assisSol(), ...jambeDevant('g', -25, 5, 13, 14), ...piedPose('d', 0.47) },
    regards: regardsCycle(0.3, 0.6, 1.2, 'force'), cles: cycle(['Serviette sous le genou', 'Écraser la serviette', 'Serrer 5 secondes', 'Relâcher'], null, jambeDevant('g', -25, 2, 2, -8), { d: 0.3, a: 0.6, tenue: 1.6, r: 0.6 }),
    attention: [aConfirmer('genou_g', 'Pousser l’arrière du genou vers le sol, cuisse dure'), dit('cheville_g', 'Regarder ou toucher sa cuisse aide à la contracter plus fort', 'frerichs2025'), aConfirmer('bassin', 'Le reste du corps ne bouge pas')],
  });
const leverJambe = kine('lever-jambe-tendue', 'Lever de jambe tendue', M(['quadriceps'], ['moyen_fessier'], ['abdominaux'], ['felicio2019']),
  { but: 'Renforcer la cuisse sans plier le genou, après une blessure ou une opération.', dose: [3, '10 par jambe', 45], src: ['felicio2019', 'kotsifaki2023'], prudence: 'Si le genou plie en montant, reviens à la serviette écrasée.' }, {
    materiel: [tapis()],
    base: { effort: 0.2, ...surDos, ...jambeSol('g'), pied_g: { extension: -4 }, ...piedPose('d'), ...brasSol },
    regards: regardsCycle(0.3, 1.0, 0.5), cles: cycle(['Une jambe pliée, l’autre tendue', 'Serrer la cuisse, puis lever', 'Hauteur de l’autre genou', 'Descendre lentement'], null, { jambe_g: { flex: 38, genou: 0 } }, { d: 0.3, a: 1.0, tenue: 0.6, r: 1.4 }),
    attention: [aConfirmer('genou_g', 'Genou tendu avant de décoller, et jusqu’en bas'), aConfirmer('lombaire', 'Bas du dos posé, il ne se creuse pas'), aConfirmer('pointe_g', 'Pointe de pied vers soi')],
  });
const extensionCourte = kine('extension-courte', 'Extension courte sur coussin', M(['quadriceps'], [], [], ['kotsifaki2023']),
  { but: 'Travailler les derniers degrés d’extension du genou, sans charge.', dose: [3, '12 par jambe', 45], src: ['kotsifaki2023'], prudence: 'Après une opération, suis d’abord les consignes de ton chirurgien ou de ton kiné.' }, {
    materiel: [tapis(), { type: 'tube', axe: 'x', rayon: 0.080, long: 0.30, centre: [0.14, 0.105, 0.42], mat: 'serviette' }],
    base: { effort: 0.2, ...surDos, jambe_g: { flex: 12, genou: 31, abd: -4 }, pied_g: { extension: 6 }, ...piedPose('d'), ...brasSol },
    regards: regardsCycle(0.3, 0.8, 0.7), cles: cycle(['Coussin sous le genou, talon posé', 'Tendre le genou', 'Tenir 3 secondes', 'Reposer lentement'], null, { jambe_g: { genou: 0 }, pied_g: { extension: -6 } }, { d: 0.3, a: 0.8, tenue: 0.9, r: 1.1 }),
    attention: [aConfirmer('genou_g', 'La cuisse reste posée sur le coussin'), aConfirmer('cheville_g', 'Aller jusqu’au genou complètement tendu')],
  });
const talonGlisse = kine('talon-glisse', 'Talon glissé', M(['ischio_jambiers'], ['quadriceps']),
  { but: 'Retrouver la flexion du genou, en douceur.', dose: [2, '15 par jambe', 30], src: [], prudence: 'S’arrêter dès que ça tire franchement ; le genou ne doit pas gonfler ensuite.' }, {
    materiel: [tapis()],
    base: { effort: 0.2, ...surDos, jambe_g: { cible: [0.13, 0.095, 0.885], pole: [0.05, 1, 0.2] }, pied_g: { suitJambe: 8 }, ...jambeSol('d'), ...brasSol },
    regards: regardsCycle(0.3, 1.2, 0.5), cles: cycle(['Jambe tendue', 'Glisser le talon vers la fesse', 'Tenir 2 secondes', 'Glisser pour retendre'], { jambe_g: { cible: [0.125, 0.095, 0.62] }, pied_g: { suitJambe: 4 } }, { jambe_g: { cible: [0.12, 0.095, 0.30] }, pied_g: { suitJambe: 22 } }, { d: 0.3, a: 1.3, tenue: 0.6, r: 1.3 }),
    attention: [aConfirmer('talon_g', 'Le talon reste au contact du sol (une chaussette aide à glisser)'), aConfirmer('genou_g', 'Genou vers le plafond, il ne tombe pas sur le côté')],
  });
const descenteMarche = kine('descente-marche', 'Descente de marche', M(['quadriceps', 'moyen_fessier'], ['grand_fessier'], ['triceps_sural'], ['neal2024']),
  { but: 'Douleur à l’avant du genou, reprise de la course : contrôler le genou en descente.', dose: [3, '10 par jambe', 60, 'Commencer sur une marche basse'], src: ['neal2024', 'collins2018'] }, {
    materiel: [{ type: 'banc', centre: [0.10, 0.09, -0.01], taille: [0.30, 0.18, 0.40] }],
    base: { effort: 0.3, bassin: { pos: [0.055, 1.145, -0.02], tangage: 4 }, tete: { flex: 4 }, jambe_g: { cible: [0.085, 0.255, 0] }, pied_g: { lacet: 4 }, jambe_d: { cible: [-0.13, 0.285, 0.07] }, pied_d: { lacet: 4, talon: -12 }, ...mainsHanches },
    regards: regardsCycle(0.3, 1.4, 0.2), cles: cycle(['Debout au bord de la marche', 'Descendre en 3 secondes', 'Le talon effleure le sol', 'Remonter'], { bassin: { pos: [0.06, 1.085, -0.07], tangage: 11 }, jambe_d: { cible: [-0.13, 0.19, 0.11] } }, { bassin: { pos: [0.06, 1.005, -0.115], tangage: 20 }, tete: { flex: -2 }, jambe_d: { cible: [-0.13, 0.095, 0.14] } }, { d: 0.3, a: 1.6, tenue: 0.2, r: 1.0 }),
    attention: [aConfirmer('genou_g', 'Le genou reste au-dessus du pied, il ne rentre pas vers l’intérieur'), aConfirmer('bassin', 'Bassin horizontal, fesses un peu en arrière'), aConfirmer('talon_d', 'Effleurer le sol sans s’y appuyer')],
  });

// ---------- Hanche et adducteurs ----------
const coquille = kine('coquille', 'Coquille', M(['moyen_fessier', 'grand_fessier'], [], [], ['selkowitz2013', 'distefano2009']),
  { but: 'Réveiller les fessiers sans charger la hanche ni le genou.', dose: [3, '15 par jambe', 45, 'Trop facile ? Élastique au-dessus des genoux'], src: ['selkowitz2013', 'distefano2009'] }, {
    materiel: [tapisCote, oreiller()], angle: [-0.45, 0.42, 1],
    base: { effort: 0.2, ...surCote, jambe_g: { flex: 45, genou: 85, abd: 2, rot: 5 }, pied_g: { extension: 14 }, jambe_d: { cible: [-0.665, 0.190, 0.03], pole: [-0.2, 0.12, 1] }, pied_d: { suitJambe: 14 } },
    regards: regardsCycle(0.3, 0.8, 0.4), cles: cycle(['Sur le côté, genoux pliés', 'Ouvrir le genou du haut', 'Pieds joints, bassin immobile', 'Refermer lentement'], null, { jambe_d: { pole: [0.1, 1.05, 1] } }, { d: 0.3, a: 0.8, tenue: 0.5, r: 1.2 }),
    attention: [aConfirmer('bassin', 'Le bassin ne roule pas vers l’arrière : ouvrir moins, mais propre'), aConfirmer('cheville_d', 'Les pieds restent l’un sur l’autre'), aConfirmer('genou_d', 'L’effort se sent sur le côté de la fesse')],
  });
const abduction = kine('abduction-allonge', 'Lever de jambe sur le côté', M(['moyen_fessier'], ['grand_fessier'], ['obliques'], ['distefano2009']),
  { but: 'Renforcer le côté de la hanche, qui tient le bassin quand on court.', dose: [3, '12 par jambe', 45], src: ['distefano2009', 'neal2024'] }, {
    materiel: [tapisCote, oreiller()], angle: [-0.45, 0.42, 1],
    base: { effort: 0.2, ...surCote, jambe_g: { flex: 35, genou: 65, abd: 2, rot: 5 }, pied_g: { extension: 14 }, jambe_d: { flex: -3, genou: 1, abd: -9 }, pied_d: { extension: 2 } },
    regards: regardsCycle(0.3, 0.9, 0.5), cles: cycle(['Jambe du haut tendue', 'Lever la jambe', 'Tenir 1 seconde', 'Descendre lentement'], null, { jambe_d: { abd: 26, flex: -5 } }, { d: 0.3, a: 0.9, tenue: 0.6, r: 1.4 }),
    attention: [aConfirmer('pointe_d', 'Pointe de pied vers l’avant, pas vers le plafond'), aConfirmer('genou_d', 'Jambe dans l’axe du corps, plutôt un peu en arrière'), aConfirmer('bassin', 'Bassin immobile, épaules et hanches empilées')],
  });
const pasCote = (xg, yg, xd, yd, xb) => ({ bassin: { pos: [xb, 0.845, -0.115] }, jambe_g: { cible: [xg, yg, 0] }, jambe_d: { cible: [xd, yd, 0] } });
const marcheLaterale = kine('marche-laterale', 'Marche latérale à l’élastique', M(['moyen_fessier', 'grand_fessier'], ['quadriceps'], [], ['selkowitz2013', 'cambridge2012']),
  { but: 'Fessiers et stabilité du genou, debout.', dose: [3, '10 pas de chaque côté', 45], src: ['cambridge2012', 'gonzalezdlf2025', 'selkowitz2013'] }, {
    materiel: [{ type: 'boucle', autour: 'chevilles', large: 0.05 }],
    base: { effort: 0.5, ...debout, bassin: { pos: [0, 0.845, -0.115], tangage: 26 }, tete: { flex: -14 }, ...membres('jambe', (c, s) => ({ cible: [0.13 * s, 0.075, 0], pole: [0.12 * s, 0, 1] })), ...membres('bras', (c, s) => ({ vers: [-0.13 * s, -0.24, 0.30], pole: [s, -0.6, 0], paume: [-s, 0, 0.2] })) },
    regards: [[0, 'determine'], [0.6, 'force', { dx: 0.12 }], [1.5, 'content'], [2.0, 'force', { dx: -0.12 }], [3.1, 'souffle']],
    cles: [[0, {}, 'Demi-squat, élastique tendu'], [0.3, {}, 'Un pas de côté'], [0.6, pasCote(0.25, 0.105, -0.13, 0.075, 0.03), 'Un pas de côté'], [0.9, { ...pasCote(0.36, 0.075, -0.13, 0.075, 0.115), effort: 1 }, 'Freiner le deuxième pied'], [1.25, pasCote(0.36, 0.075, 0.0, 0.100, 0.21), 'Freiner le deuxième pied'], [1.6, pasCote(0.36, 0.075, 0.10, 0.075, 0.23), 'Demi-squat, élastique tendu'], [2.0, pasCote(0.36, 0.075, 0.10, 0.075, 0.23), 'Dans l’autre sens'], [2.3, pasCote(0.36, 0.075, -0.02, 0.105, 0.20), 'Dans l’autre sens'], [2.6, { ...pasCote(0.36, 0.075, -0.13, 0.075, 0.115), effort: 1 }, 'Freiner le deuxième pied'], [2.95, pasCote(0.23, 0.100, -0.13, 0.075, 0.02), 'Freiner le deuxième pied'], [3.3, {}, 'Demi-squat, élastique tendu']].map(([t, pose, phase]) => ({ t, phase, pose })),
    attention: [dit('cheville_g', 'Plus l’élastique est bas, plus c’est dur : genoux, chevilles, puis pieds', 'cambridge2012'), dit('genou_g', 'Rester en demi-squat pendant toute la marche', 'gonzalezdlf2025'), aConfirmer('genou_d', 'Les genoux ne rentrent pas vers l’intérieur')],
  });
const pontPose = (t, tete) => ({ bassin: { tangage: t }, tete: { flex: tete } });
const pont = (ballon) => kine(ballon ? 'ballon-genoux' : 'pont-fessier', ballon ? 'Serrer un ballon entre les genoux' : 'Pont fessier', ballon ? M(['adducteurs'], ['abdominaux'], [], ['holmich1999', 'pippas2025']) : M(['grand_fessier'], ['ischio_jambiers'], ['erecteurs_du_rachis', 'moyen_fessier'], ['selkowitz2013']),
  ballon ? { but: 'Douleur d’aine, reprise après une élongation des adducteurs.', dose: [2, '10', 60, 'Serrer 5 à 10 s ; 2 fois par semaine'], rythmeSrc: ['pippas2025'], src: ['pippas2025', 'holmich1999'], prudence: 'Une gêne légère est acceptable ; si elle monte, serre moins fort.' }
    : { but: 'Fessiers et arrière des cuisses, en douceur, pour le dos et les ischios.', dose: [3, '12', 45, 'Trop facile ? Passe au pont sur une jambe'], src: ['selkowitz2013', 'george2021'] }, {
    materiel: ballon ? [tapis(), { type: 'ballon', rayon: 0.115, entre: ['genou_g', 'genou_d'], d: [0, -0.03, 0.02] }] : [tapis()], ...(ballon ? {} : { ancres: [{ point: 'epaules', vers: [0, 0.131, -0.47], axes: [0, 1, 1] }] }),
    base: { effort: 0.2, ...surDos, tete: { flex: 8 }, ...membres('jambe', (c, s) => ({ cible: [(ballon ? 0.15 : 0.12) * s, 0.100, 0.40], pole: [(ballon ? 0.13 : 0.05) * s, 1, 0.3] })), ...membres('pied', () => ({ lacet: 4 })), ...brasSol },
    regards: ballon ? regardsCycle(0.3, 0.5, 1.6, 'force') : regardsCycle(0.3, 0.8, 0.6),
    cles: ballon ? cycle(['Ballon entre les genoux', 'Serrer progressivement', 'Tenir 5 à 10 secondes', 'Relâcher doucement'], null, membres('jambe', (c, s) => ({ pole: [0.085 * s, 1, 0.3] })), { d: 0.3, a: 0.6, tenue: 1.8, r: 0.7 })
      : cycle(['Dos au sol, genoux pliés', 'Pousser dans les talons', 'Épaules, hanches et genoux alignés', 'Dérouler le dos'], null, pontPose(-114, 30), { d: 0.3, a: 0.8, tenue: 0.8, r: 1.2 }),
    attention: ballon ? [dit('genou_g', 'Serrer fort, sans douleur vive à l’aine', 'pippas2025'), aConfirmer('bassin', 'Bas du dos et bassin immobiles'), aConfirmer('genou_d', 'Un oreiller plié remplace le ballon')]
      : [aConfirmer('bassin', 'Serrer les fessiers avant de monter, sans cambrer'), aConfirmer('talon_g', 'Talons proches des fesses, poids dans les talons'), aConfirmer('genou_g', 'Genoux écartés de la largeur du bassin')],
  });

// ---------- Ischio-jambiers ----------
const mainsCuisse = (z, y) => ({ bras_g: { sol: [0.225, y, z], doigts: [-1, 0.1, 0.12], normale: [0, 0.2, -1], pole: [1, 0.2, 0], main: 'creux' }, bras_d: { sol: [0.0, y - 0.015, z], doigts: [1, 0.25, 0.12], normale: [0, 0.2, -1], pole: [-1, 0.2, 0], main: 'creux' } });
const extender = kine('extender', 'Extension de jambe, cuisse tenue', M(['ischio_jambiers'], ['quadriceps'], [], ['severini2018']),
  { but: 'Première étape après une déchirure des ischios : les allonger sans forcer.', dose: [3, '12 par jambe', 45, 'S’arrêter juste avant la douleur'], src: ['askling2013', 'askling2014', 'severini2018', 'hickey2020'], prudence: 'Dans les premiers jours, attends l’accord de ton kiné.', etire: true }, {
    materiel: [tapis()],
    base: { effort: 0.2, ...surDos, omoplate: { avant: 12 }, tete: { flex: 12 }, jambe_g: { flex: 104, genou: 104, abd: -2 }, pied_g: { extension: 8 }, ...jambeSol('d'), ...mainsCuisse(0.030, 0.425) },
    regards: regardsCycle(0.3, 1.2, 0.3, 'souffle'), cles: cycle(['Cuisse tenue à deux mains', 'Tendre le genou lentement', 'S’arrêter juste avant la douleur', 'Replier lentement'], null, { jambe_g: { genou: 22 } }, { d: 0.3, a: 1.3, tenue: 0.3, r: 1.3 }),
    attention: [aConfirmer('genou_g', 'La cuisse ne bouge pas : seul le genou se tend'), dit('cheville_g', 'Ici, le muscle s’étire et force très peu', 'severini2018'), aConfirmer('bassin', 'L’autre jambe reste allongée au sol')],
  });
const plongeur = (t, y, z) => ({ bassin: { pos: [0.045, y, z], tangage: t } });
const diver = kine('plongeur', 'Le plongeur (sur une jambe)', M(['ischio_jambiers', 'grand_fessier'], ['moyen_fessier', 'erecteurs_du_rachis'], [], ['severini2018']),
  { but: 'Deuxième étape pour les ischios : force en allongement et équilibre.', dose: [3, '6 par jambe', 60, 'Très lentement'], src: ['askling2013', 'askling2014', 'severini2018', 'hickey2020'] }, {
    base: { effort: 0.3, ...plongeur(6, 0.955, -0.02), tete: { flex: 0 }, jambe_g: { cible: [0.075, 0.075, 0] }, pied_g: { lacet: 4 }, jambe_d: { flex: 6, genou: 78, abd: -5 }, pied_d: { extension: 26 }, ...membres('bras', (c, s) => ({ vers: [0.04 * s, -0.36, 0.40], pole: [0.8 * s, -0.4, -0.4], paume: [-s, 0, 0] })) },
    regards: [[0, 'calme'], [0.4, 'concentre', { dy: 0.12 }], [1.6, 'force'], [2.2, 'determine'], [3.3, 'clin']],
    cles: cycle(['Debout sur une jambe, genou à peine plié', 'Plonger vers l’avant, bras tendus', 'Buste et bras à l’horizontale', 'Remonter par la hanche'], { ...plongeur(38, 0.930, -0.075), ...membres('bras', (c, s) => ({ vers: [0.04 * s, -0.20, 0.50] })) }, { ...plongeur(76, 0.895, -0.135), tete: { flex: -16 }, jambe_d: { flex: -4 }, ...membres('bras', (c, s) => ({ vers: [0.03 * s, 0.02, 0.555], pole: [0.8 * s, -0.8, 0] })) }, { a: 1.4, tenue: 0.3, r: 1.4 }),
    attention: [dit('hanche_g', 'La hanche plie, le dos reste droit : l’ischio travaille en s’allongeant', 'severini2018'), aConfirmer('bassin', 'Bassin de face, il ne s’ouvre pas'), aConfirmer('genou_g', 'Genou d’appui à peine plié, immobile')],
  });
const glider = kine('grand-ecart-freine', 'Glissé arrière freiné', M(['ischio_jambiers'], ['grand_fessier', 'adducteurs'], ['quadriceps'], ['severini2018']),
  { but: 'Dernière étape pour les ischios, avant le retour au sprint.', dose: [3, '4 par jambe', 90, 'Remonter en s’aidant des bras'], src: ['askling2013', 'askling2014', 'severini2018', 'paton2023'], prudence: 'Seulement quand le plongeur est facile et sans douleur.' }, {
    materiel: [{ type: 'barre_fixe', hauteur: 1.02, z: 0.42 }],
    base: { effort: 0.3, bassin: { pos: [0.01, 0.965, 0.02], tangage: 4 }, tete: { flex: 2 }, jambe_g: { cible: [0.085, 0.075, 0.06] }, pied_g: { lacet: 2 }, jambe_d: { pointe: [-0.09, 0.014, 0.10] }, pied_d: { talon: 6, orteilsAuSol: true }, ...membres('bras', (c, s) => ({ prise: 0.24, pole: [0.8 * s, -1, -0.4], extension: 0 })) },
    regards: regardsCycle(0.3, 1.6, 0.2, 'force'), cles: cycle(['Poids sur le talon de devant', 'Laisser glisser le pied arrière', 'S’arrêter avant la douleur', 'Remonter avec les bras'], { bassin: { pos: [0.01, 0.925, -0.16], tangage: 22 }, jambe_d: { pointe: [-0.09, 0.014, -0.36] }, pied_d: { talon: 26 } }, { bassin: { pos: [0.01, 0.820, -0.375], tangage: 44 }, tete: { flex: -22 }, jambe_d: { pointe: [-0.09, 0.016, -0.86] }, pied_d: { talon: 46 } }, { a: 1.8, tenue: 0.2, r: 1.3 }),
    attention: [dit('genou_g', 'Tout le freinage vient de l’arrière de la cuisse de devant', 'severini2018'), aConfirmer('pointe_d', 'Une chaussette sous le pied arrière pour glisser'), aConfirmer('main_g', 'Les bras aident à remonter, pas la jambe blessée')],
  });

// ---------- Dos ----------
const brasTendu = (c) => ({ vers: [0.03 * S(c), 0.02, 0.555], pole: [0.8 * S(c), -0.8, 0], paume: [-S(c), 0, 0] });
const versAvant = (c, y = -0.488, z = 0.02) => ({ vers: [0.02 * S(c), y, z], pole: [0.5 * S(c), 0.1, -1], paume: [0, -0.2, -1], extension: 78 });
const birdDog = kine('bird-dog', 'Bras et jambe opposés', M(['erecteurs_du_rachis', 'grand_fessier'], ['moyen_fessier', 'deltoide_anterieur'], ['abdominaux'], ['callaghan1998', 'ekstrom2007']),
  { but: 'Rendre le dos solide sans le charger beaucoup.', dose: [3, '8 par côté', 45, 'Tenir 5 à 8 s à chaque fois'], src: ['callaghan1998', 'ekstrom2007', 'george2021'], prudence: 'Dos sensible ? Lève seulement la jambe, les deux mains au sol : la charge est plus faible.' }, {
    materiel: [tapis(0.05, 1.5)],
    base: { effort: 0.3, ...quatrePattes(), ...membres('bras', (c) => versAvant(c)) },
    regards: [[0, 'calme'], [0.4, 'concentre'], [1.2, 'determine'], [2.5, 'souffle'], [3.0, 'concentre'], [3.8, 'determine'], [5.0, 'content']],
    cles: [{ t: 0, phase: 'À quatre pattes, dos plat', pose: {} }, ...['d', 'g'].flatMap((c, i) => { const o = c === 'g' ? 'd' : 'g', t0 = 0.3 + i * 2.7, pose = { effort: 0.8, ['bras_' + c]: { ...brasTendu(c), extension: 0 }, ['jambe_' + o]: { flex: -6, genou: 0 }, ['pied_' + o]: { extension: 10 } }; return [{ t: t0, phase: 'Tendre un bras et la jambe opposée', pose: {} }, { t: +(t0 + 0.3).toFixed(2), phase: 'Tendre un bras et la jambe opposée', pose: { ['bras_' + c]: { ...versAvant(c, -0.40, 0.20), extension: 48 }, ['jambe_' + o]: { flex: 62, genou: 66 } } }, { t: +(t0 + 0.9).toFixed(2), phase: 'Tenir, dos immobile', pose }, { t: +(t0 + 1.7).toFixed(2), phase: 'Tenir, dos immobile', pose }, { t: +(t0 + 2.2).toFixed(2), phase: 'Revenir', pose: { ['bras_' + c]: { ...versAvant(c, -0.40, 0.20), extension: 48 }, ['jambe_' + o]: { flex: 62, genou: 66 } } }, { t: +(t0 + 2.5).toFixed(2), phase: 'Revenir', pose: {} }]; }), { t: 5.7, phase: 'À quatre pattes, dos plat', pose: {} }],
    attention: [aConfirmer('lombaire', 'Dos plat et immobile, sans creuser quand la jambe monte'), aConfirmer('bassin', 'Bassin horizontal, il ne tourne pas'), dit('pointe_g', 'La jambe seule charge moins le dos que jambe et bras ensemble', 'callaghan1998')],
  });
const curlUp = kine('curl-up', 'Enroulement court (McGill)', M(['abdominaux'], ['obliques'], [], ['axler1997']),
  { but: 'Muscler les abdominaux sans plier beaucoup le bas du dos.', dose: [3, '8', 45, 'Tenir 5 à 8 s à chaque fois'], src: ['axler1997', 'george2021'] }, {
    materiel: [tapis()],
    base: { effort: 0.2, ...surDos, ...jambeSol('g'), ...piedPose('d'), ...membres('bras', (c, s) => ({ sol: [0.13 * s, 0.045, -0.13], doigts: [-s, 0, 0.35], pole: [s, 0.1, 0.1] })) },
    regards: regardsCycle(0.3, 0.6, 1.4, 'force'), cles: cycle(['Mains sous le bas du dos', 'Décoller tête et épaules', 'Tenir en respirant', 'Reposer doucement'], null, { thorax: { flex: 17 }, lombaire: { flex: 5 }, tete: { flex: 3 } }, { d: 0.3, a: 0.7, tenue: 1.7, r: 0.9 }),
    attention: [aConfirmer('epaules', 'Monter de quelques centimètres seulement'), aConfirmer('nuque', 'Tête et cou suivent le buste, menton rentré'), aConfirmer('genou_d', 'Une jambe pliée, l’autre tendue : le dos garde son creux naturel')],
  });
const plancheGenoux = kine('planche-laterale-genoux', 'Gainage de côté sur les genoux', M(['obliques'], ['abdominaux', 'moyen_fessier'], [], ['ekstrom2007']),
  { but: 'Tenir le tronc de côté, version douce de la planche latérale.', dose: [3, '20 s par côté', 45], src: ['ekstrom2007', 'george2021'] }, {
    materiel: [tapisCote], angle: [-0.2, 0.25, 1],
    base: { effort: 0.3, bassin: { pos: [0, 0.275, 0], roulis: -79 }, lombaire: { incl: 20 }, thorax: { incl: 4 }, tete: { incl: -8 }, jambe_g: { flex: 0, genou: 88, abd: -5, rot: 14 }, jambe_d: { flex: 0, genou: 88, abd: -5 }, ...membres('pied', () => ({ extension: 40 })), bras_g: { sol: [0.505, 0.057, 0.265], doigts: [0, 0, 1], pole: [0, -1, -0.9] }, bras_d: { vers: [-0.045, -0.385, 0.0], buste: true, pole: [-1, 0, -0.5], poleTorse: true, paume: [0, 0.6, -0.8], extension: 65 } },
    regards: regardsCycle(0.3, 0.7, 1.8, 'force'), cles: cycle(['Coude sous l’épaule, genoux pliés', 'Monter les hanches', 'Tenir, corps aligné', 'Redescendre'], null, { bassin: { pos: [0, 0.351, 0], roulis: -67.5 }, lombaire: { incl: 0 }, thorax: { incl: 0 }, tete: { incl: 0 } }, { d: 0.3, a: 0.7, tenue: 2.0, r: 0.8 }),
    attention: [aConfirmer('bassin', 'Une ligne droite des genoux à la tête'), aConfirmer('coude_g', 'Coude juste sous l’épaule'), aConfirmer('genou_g', 'Trop facile ? Tendre les jambes : c’est la planche latérale')],
  });
const chatVache = kine('chat-vache', 'Dos rond, dos creux', M(['erecteurs_du_rachis'], ['abdominaux']),
  { but: 'Délier le dos, bouger sans charge quand il est raide.', dose: [2, '10', 20, 'Au rythme de la respiration'], src: ['george2021'], etire: true }, {
    materiel: [tapis(0.05, 1.5)], base: { effort: 0.1, ...quatrePattes() },
    regards: [[0, 'calme'], [0.8, 'souffle', { dy: -0.1 }], [2.2, 'calme'], [3.2, 'content', { dy: 0.12 }]],
    cles: [['À quatre pattes', {}, 0], ['Souffler, dos rond', { bassin: { tangage: 62 }, lombaire: { flex: 24 }, thorax: { flex: 26 }, tete: { flex: 26 }, omoplate: { avant: 16 }, ...membres('jambe', () => ({ flex: 62 })) }, 1.3], ['Souffler, dos rond', { bassin: { tangage: 62 }, lombaire: { flex: 24 }, thorax: { flex: 26 }, tete: { flex: 26 }, omoplate: { avant: 16 }, ...membres('jambe', () => ({ flex: 62 })) }, 1.8], ['Inspirer, dos creux', { bassin: { tangage: 99 }, lombaire: { flex: -20 }, thorax: { flex: -12 }, tete: { flex: -34 }, omoplate: { avant: -6 }, ...membres('jambe', () => ({ flex: 99 })) }, 3.3], ['Inspirer, dos creux', { bassin: { tangage: 99 }, lombaire: { flex: -20 }, thorax: { flex: -12 }, tete: { flex: -34 }, omoplate: { avant: -6 }, ...membres('jambe', () => ({ flex: 99 })) }, 3.8], ['À quatre pattes', {}, 4.8]].map(([phase, pose, t]) => ({ t, phase, pose })),
    attention: [aConfirmer('lombaire', 'Tout le dos bouge, lentement, sans forcer aux extrêmes'), aConfirmer('main_g', 'Bras tendus, mains sous les épaules')],
  });
const bascule = kine('bascule-bassin', 'Bascule du bassin', M(['abdominaux'], ['grand_fessier']),
  { but: 'Premier mouvement quand le dos est bloqué : petit et sans douleur.', dose: [2, '12', 20], src: ['george2021'] }, {
    materiel: [tapis()], base: { effort: 0.1, ...surDos, lombaire: { flex: -9 }, thorax: { flex: 5 }, bassin: { pos: [0, 0.134, 0], tangage: -86 }, ...piedPose('g', 0.42), ...piedPose('d', 0.42), ...brasSol },
    regards: regardsCycle(0.3, 0.9, 0.6, 'souffle'), cles: cycle(['Bas du dos légèrement creusé', 'Écraser le bas du dos au sol', 'Tenir 3 secondes en soufflant', 'Relâcher'], null, { bassin: { pos: [0, 0.141, 0.012], tangage: -104 }, lombaire: { flex: 10 }, thorax: { flex: 4 }, tete: { flex: -10 } }, { d: 0.3, a: 0.9, tenue: 0.9, r: 1.0 }),
    attention: [aConfirmer('lombaire', 'Le creux du dos vient toucher le sol'), aConfirmer('bassin', 'Mouvement petit : seul le bassin roule, les fesses restent posées')],
  });
const mckenzie = kine('extension-mckenzie', 'Extension du dos, bras au sol', M(['abdominaux'], []),
  { but: 'Mal de dos soulagé quand on se cambre : répéter ce sens-là.', dose: [3, '10', 30], src: ['long2004', 'hennemann2025', 'mckenzie2023'], prudence: 'À garder seulement si la douleur diminue ou remonte vers le dos. Si elle descend dans la jambe, arrête et consulte.', etire: true }, {
    materiel: [tapis(-0.05, 2.1)],
    base: { effort: 0.1, bassin: { pos: [0, 0.156, -0.05], tangage: 89 }, lombaire: { flex: -6 }, thorax: { flex: -4 }, tete: { flex: -14 }, ...membres('jambe', () => ({ flex: -1, genou: 1, abd: -4 })), ...membres('pied', () => ({ extension: 62 })), ...membres('bras', (c, s) => ({ sol: [0.27 * s, 0.057, 0.44], doigts: [0.1 * s, 0, 1], pole: [0.6 * s, 0.4, -1] })) },
    regards: regardsCycle(0.3, 1.2, 0.8, 'souffle'), cles: cycle(['À plat ventre, mains sous les épaules', 'Pousser sur les bras', 'Bassin posé, dos relâché', 'Redescendre'], null, { bassin: { pos: [0, 0.165, -0.05], tangage: 80 }, lombaire: { flex: -40 }, thorax: { flex: -20 }, tete: { flex: -8 }, ...membres('jambe', () => ({ flex: -10 })) }, { d: 0.3, a: 1.3, tenue: 0.9, r: 1.3 }),
    attention: [aConfirmer('bassin', 'Le bassin reste au sol, fessiers relâchés'), aConfirmer('main_g', 'Ce sont les bras qui poussent, pas le dos'), dit('lombaire', 'Utile seulement si ce sens-là soulage', 'long2004')],
  });
const mainsTibias = (y, z) => membres('bras', (c, s) => ({ sol: [0.15 * s, y, z], doigts: [-0.7 * s, -0.2, 0.7], normale: [0, -1, -0.35], pole: [s, 0.1, 0] }));
const genouxPoitrine = kine('genoux-poitrine', 'Genoux vers la poitrine', M(['erecteurs_du_rachis', 'grand_fessier'], []),
  { but: 'Relâcher le bas du dos, surtout si se pencher en avant soulage.', dose: [3, '30 s', 15], src: ['turci2023', 'long2004'], etire: true }, {
    materiel: [tapis()],
    base: { effort: 0.1, ...surDos, omoplate: { avant: 14 }, tete: { flex: 6 }, ...membres('jambe', () => ({ flex: 116, genou: 126, abd: -2 })), ...membres('pied', () => ({ extension: 22 })), ...mainsTibias(0.612, -0.150) },
    regards: regardsDoux, cles: tenir(['Mains sur les genoux', 'Ramener les genoux', 'Rester, respirer lentement'], { bassin: { pos: [0, 0.142, 0], tangage: -103 }, lombaire: { flex: 14 }, ...membres('jambe', () => ({ flex: 122, genou: 132 })), ...mainsTibias(0.545, -0.255) }),
    attention: [aConfirmer('lombaire', 'Le bas du dos s’arrondit et se pose'), aConfirmer('epaules', 'Épaules et tête relâchées au sol'), aConfirmer('genou_g', 'Mal aux genoux ? Tenir l’arrière des cuisses')],
  });
const genouxCote = (k) => ({ bassin: { vrille: 34 * k }, lombaire: { rot: -26 * k }, thorax: { rot: -8 * k }, tete: { rot: -14 * k }, jambe_g: { pole: [0.05 + 1.35 * k, 1, 0.3] }, jambe_d: { pole: [-0.05 + 1.35 * k, 1, 0.3] } });
const rotationGenoux = kine('rotation-genoux', 'Rotation des genoux', M(['obliques', 'erecteurs_du_rachis'], ['moyen_fessier']),
  { but: 'Redonner de la rotation au bas du dos, en douceur.', dose: [2, '10 par côté', 20], src: ['turci2023'], etire: true }, {
    materiel: [tapis()],
    base: { effort: 0.1, ...surDos, ...piedPose('g', 0.42, 0.06), ...piedPose('d', 0.42, 0.06), ...membres('bras', (c, s) => ({ sol: [0.70 * s, 0.022, -0.42], doigts: [s, 0, 0], normale: [0, 1, 0], pole: [0, -0.2, 1] })) },
    regards: [[0, 'calme'], [0.6, 'concentre', { dx: -0.12 }], [2.2, 'souffle'], [3.0, 'concentre', { dx: 0.12 }], [4.6, 'content']],
    cles: [['Genoux pliés, bras écartés', {}, 0], ['Laisser descendre les genoux', genouxCote(1), 1.3], ['Laisser descendre les genoux', genouxCote(1), 1.8], ['Puis de l’autre côté', genouxCote(-1), 3.9], ['Puis de l’autre côté', genouxCote(-1), 4.4], ['Genoux pliés, bras écartés', {}, 5.6]].map(([phase, pose, t]) => ({ t, phase, pose })),
    attention: [aConfirmer('epaules', 'Les deux épaules restent au sol'), aConfirmer('genou_g', 'Genoux ensemble, sans forcer en bas')],
  });
const enfant = kine('posture-enfant', 'Posture de l’enfant', M(['erecteurs_du_rachis', 'grand_dorsal'], ['grand_fessier']),
  { but: 'Se relâcher : dos, hanches et épaules, en fin de séance.', dose: [2, '30 s', 15], src: ['turci2023'], prudence: 'À éviter si le genou est gonflé ou opéré récemment.', etire: true }, {
    materiel: [tapis(0.0, 1.9)], ancres: [{ point: 'genou_g', vers: [0, 0.060, -0.10], axes: [0, 1, 1] }],
    base: { effort: 0.1, ...quatrePattes(), bassin: { pos: [0, 0.520, -0.10], tangage: 84 }, ...membres('jambe', () => ({ flex: 84, genou: 90, abd: 2 })), ...membres('bras', (c, s) => ({ sol: [0.20 * s, 0.057, 0.46], doigts: [0.1 * s, 0, 1], pole: [0.6 * s, 0.3, -1] })) },
    regards: regardsDoux, cles: tenir(['À quatre pattes', 'Reculer les fesses vers les talons', 'Rester, respirer dans le dos'], { bassin: { tangage: 80 }, lombaire: { flex: 13 }, thorax: { flex: 6 }, tete: { flex: 4 }, omoplate: { avant: 0, haut: 8 }, ...membres('jambe', () => ({ flex: 134, genou: 146 })) }, { milieu: { bassin: { tangage: 92 }, lombaire: { flex: 9 }, ...membres('jambe', () => ({ flex: 118, genou: 116 })) } }),
    attention: [aConfirmer('bassin', 'Fesses vers les talons, sans forcer'), aConfirmer('main_g', 'Mains loin devant, épaules relâchées'), aConfirmer('genou_g', 'Genoux écartés si le ventre gêne')],
  });

// ---------- Épaule, coude et cou ----------
const poteau = (x, z, h = 1.7) => ({ type: 'tube', centre: [x, h / 2, z], rayon: 0.028, long: h });
const table = (x, z, h = 0.74) => ({ type: 'banc', centre: [x, h / 2, z], taille: [0.46, h, 0.66] });
const cercle = (a) => ({ bras_d: { vers: [-0.02 + 0.10 * cos(a), -0.553, 0.02 + 0.10 * sin(a)] } });
const pendulaire = kine('pendulaire', 'Pendulaire (petits cercles)', M(['coiffe_des_rotateurs'], [], [], ['longjl2010']),
  { but: 'Bouger l’épaule sans la faire forcer, après une opération ou une crise.', dose: [2, '30 s par bras', 30, 'Petits cercles, puis dans l’autre sens'], src: ['longjl2010'], prudence: 'Après une opération, suis d’abord les consignes de ton chirurgien ou de ton kiné.' }, {
    materiel: [table(0.30, 0.62)], angle: [-1, 0.25, 0.55],
    base: { effort: 0.1, bassin: { pos: [0, 0.900, -0.19], tangage: 62 }, tete: { flex: -4 }, ...membres('jambe', (c, s) => ({ cible: [0.15 * s, 0.075, c === 'g' ? 0.10 : -0.16] })), ...membres('pied', () => ({ lacet: 8 })), bras_g: { sol: [0.27, 0.772, 0.46], doigts: [0, 0, 1], pole: [1, 0.2, -0.4] }, bras_d: { pole: [-0.5, -0.2, -1], paume: [1, 0, 0] } },
    regards: [[0, 'calme'], [1.6, 'souffle'], [3.0, 'content']],
    cles: Array.from({ length: 9 }, (_, i) => ({ t: +(i * 0.4).toFixed(2), phase: 'Le bras pend et dessine de petits cercles', pose: cercle(i * 45) })),
    attention: [dit('main_d', 'Petits cercles de 20 cm : l’épaule se repose. Trop grands, elle travaille', 'longjl2010'), aConfirmer('epaule_d', 'Bras mou : c’est le balancement du corps qui le fait tourner'), aConfirmer('main_g', 'L’autre main s’appuie sur une table')],
  });
const arcBaton = (a) => ({ barre: { d: [0, 0.17 + 0.535 * sin(a), -0.475 + 0.535 * cos(a)] } });
const flexionBaton = kine('flexion-baton', 'Lever les bras avec un bâton', M(['deltoide_anterieur'], ['coiffe_des_rotateurs']),
  { but: 'Épaule raide : le bras valide aide l’autre à monter.', dose: [2, '12', 30], src: [], etire: true }, {
    materiel: [tapis(-0.1, 2.2), { type: 'barre', nu: 0.80 }],
    base: { effort: 0.1, ...surDos, omoplate: { avant: 4 }, ...piedPose('g'), ...piedPose('d'), ...arcBaton(28), ...membres('bras', (c, s) => ({ prise: 0.23, pole: [s, -0.2, 0.4], extension: 0 })) },
    regards: regardsCycle(0.3, 1.4, 0.8, 'souffle'), cles: cycle(['Bâton au-dessus des cuisses', 'Monter les bras tendus', 'Aussi loin que possible sans douleur', 'Redescendre lentement'], arcBaton(92), arcBaton(152), { d: 0.3, a: 1.6, tenue: 0.9, r: 1.6 }),
    attention: [aConfirmer('epaule_g', 'Le bras valide fait le travail, l’autre se laisse porter'), aConfirmer('lombaire', 'Le dos ne se creuse pas pour aller plus loin'), aConfirmer('main_g', 'Un manche à balai suffit')],
  });
const rotBras = (b, h = 0) => ({ vers: [0.09 + 0.272 * sin(b), -0.282 + h, 0.03 + 0.272 * cos(b)], paume: [-cos(b), 0, sin(b)] });
const rotationElastique = (ext) => kine(ext ? 'rotation-externe-elastique' : 'rotation-interne-elastique', ext ? 'Rotation vers l’extérieur, élastique' : 'Rotation vers l’intérieur, élastique', M(['coiffe_des_rotateurs'], ext ? ['deltoide_posterieur'] : ['grand_pectoral', 'grand_dorsal'], [], ext ? ['hintermeister1998', 'reinold2004'] : ['hintermeister1998']),
  { but: ext ? 'Renforcer la coiffe, le muscle qui centre l’épaule.' : 'Renforcer l’avant de la coiffe et équilibrer l’épaule.', dose: [3, '15 par bras', 45], src: ext ? ['hintermeister1998', 'reinold2004'] : ['hintermeister1998'] }, {
    materiel: [poteau(ext ? -0.80 : 1.15, 0.30), { type: 'elastique', de: [ext ? -0.80 : 1.15, 1.17, 0.30], vers: 'g' }],
    base: { effort: 0.2, ...debout, tete: { flex: -2 }, omoplate: { avant: -4 }, bras_g: { ...rotBras(ext ? -34 : 48), pole: [0.3, -1, -0.5], main: 'barre' }, bras_d: brasRepos.bras_d },
    regards: regardsCycle(0.35, 0.9, 0.4), cles: cycle(ext ? ['Coude plié, collé aux côtes', 'Ouvrir l’avant-bras', 'Main ouverte, coude au corps', 'Retour lent'] : ['Avant-bras ouvert, coude au corps', 'Ramener la main vers le ventre', 'Main devant le ventre', 'Retour lent'], { bras_g: rotBras(ext ? 4 : 6) }, { bras_g: rotBras(ext ? 48 : -36) }, { a: 0.9, tenue: 0.4, r: 1.5 }),
    attention: [aConfirmer('coude_g', 'Coude à angle droit, une serviette coincée contre les côtes'), dit('main_g', 'Élastique léger : ce travail reste doux pour l’épaule', 'hintermeister1998'), aConfirmer('epaule_g', 'Épaule basse, elle ne part pas vers l’avant')],
  });
const avantBrasMur = (y) => membres('bras', (c, s) => ({ sol: [0.23 * s, y, 0.258], doigts: [0.05 * s, 1, 0], normale: [-0.9 * s, 0, 0.4], pole: [0.25 * s, -1, 0.40] }));
const glissadeMur = kine('glissade-mur', 'Glissade des bras au mur', M(['dentele_anterieur'], ['trapeze', 'deltoide_anterieur'], [], ['hardwick2006']),
  { but: 'Réapprendre à l’omoplate à accompagner le bras vers le haut.', dose: [3, '12', 45], src: ['hardwick2006'] }, {
    materiel: [murDevant(0.33, 0.9)], angle: [1, 0.22, -0.75],
    base: { effort: 0.2, ...debout, bassin: { pos: [0, 0.970, -0.10], tangage: 5 }, omoplate: { avant: 8 }, ...membres('jambe', (c, s) => ({ cible: [0.12 * s, 0.075, c === 'g' ? 0.05 : -0.22] })), ...avantBrasMur(1.56) },
    regards: regardsCycle(0.3, 1.2, 0.4), cles: cycle(['Avant-bras contre le mur', 'Glisser vers le haut', 'Bras hauts, omoplates ouvertes', 'Redescendre lentement'], null, { omoplate: { avant: 14 }, tete: { flex: -6 }, ...avantBrasMur(1.88) }, { d: 0.3, a: 1.3, tenue: 0.5, r: 1.4 }),
    attention: [aConfirmer('coude_g', 'Les avant-bras poussent un peu dans le mur tout du long'), aConfirmer('epaules', 'Épaules loin des oreilles'), dit('main_g', 'Plus les bras montent, plus le dentelé travaille', 'hardwick2006')],
  });
const tirageElastique = kine('tirage-elastique', 'Tirage à l’élastique', M(['rhomboides', 'trapeze_moyen'], ['grand_dorsal', 'deltoide_posterieur', 'biceps_brachial'], [], ['hintermeister1998']),
  { but: 'Omoplates et haut du dos : posture et épaules, avec peu de charge.', dose: [3, '15', 45], src: ['hintermeister1998'] }, {
    materiel: [poteau(0, 1.05), { type: 'elastique', de: [0, 1.18, 1.05], vers: 'g' }, { type: 'elastique', de: [0, 1.18, 1.05], vers: 'd' }],
    base: { effort: 0.2, ...debout, omoplate: { avant: 12 }, ...membres('bras', (c, s) => ({ vers: [-0.05 * s, -0.20, 0.49], pole: [0.6 * s, -1, -0.2], paume: [-s, 0, 0], main: 'barre' })) },
    regards: regardsCycle(0.3, 0.8, 0.6), cles: cycle(['Bras devant, élastique tendu', 'Serrer les omoplates, tirer', 'Coudes contre le corps', 'Retour freiné'], null, { omoplate: { avant: -14 }, ...membres('bras', (c, s) => ({ vers: [0.02 * s, -0.315, 0.135], pole: [0.4 * s, -0.4, -1] })) }, { d: 0.3, a: 0.8, tenue: 0.7, r: 1.3 }),
    attention: [aConfirmer('epaules', 'Les omoplates se rapprochent d’abord, les bras suivent'), aConfirmer('lombaire', 'Le buste ne part pas en arrière'), aConfirmer('coude_g', 'Coudes près du corps')],
  });
const pompePlus = kine('pompe-omoplates', 'Pompe des omoplates', M(['dentele_anterieur'], ['grand_pectoral'], ['abdominaux'], ['ludewig2004']),
  { but: 'Renforcer le dentelé, qui plaque l’omoplate contre les côtes.', dose: [3, '12', 45, 'Trop dur ? Sur les genoux ou mains au mur'], src: ['ludewig2004'] }, {
    ancres: [{ point: 'pointes', vers: [0, 0.016, -1.08] }],
    base: { effort: 0.3, bassin: { pos: [0, 0.4, -0.4], tangage: 71 }, lombaire: { flex: 1 }, thorax: { flex: -2 }, tete: { flex: -14 }, omoplate: { avant: -20, haut: -4 }, ...membres('jambe', () => ({ flex: 0, genou: 1, abd: -5 })), ...membres('pied', () => ({ extension: 4, orteilsAuSol: true })), ...membres('bras', (c, s) => ({ sol: [0.20 * s, 0.032, 0.20], doigts: [0.1 * s, 0, 1], pole: [0.6 * s, 0.25, -1] })) },
    regards: regardsCycle(0.3, 0.7, 0.6, 'force'), cles: cycle(['Bras tendus, omoplates serrées', 'Pousser le sol sans plier les coudes', 'Haut du dos arrondi', 'Laisser revenir'], null, { bassin: { tangage: 68 }, thorax: { flex: 7 }, omoplate: { avant: 24 } }, { d: 0.3, a: 0.7, tenue: 0.7, r: 0.9 }),
    attention: [dit('epaules', 'Pousser encore le sol une fois les bras tendus', 'ludewig2004'), aConfirmer('coude_g', 'Les coudes restent tendus : seules les omoplates bougent'), aConfirmer('lombaire', 'Corps gainé, ventre serré')],
  });
const flexionNuque = kine('flexion-nuque', 'Petit oui de la tête', M(['trapeze'], [], [], ['blomgren2018']),
  { but: 'Réveiller les muscles profonds du cou, contre les douleurs de nuque.', dose: [3, '10', 30, 'Tenir 5 à 10 s à chaque fois'], src: ['blomgren2018', 'iqbal2021'], prudence: 'Vertiges, fourmis dans le bras ou mal de tête brutal : arrête et consulte.' }, {
    materiel: [tapis(), { type: 'boite', centre: [0, 0.050, -0.71], taille: [0.30, 0.050, 0.20], mat: 'serviette' }],
    base: { effort: 0.1, ...surDos, tete: { flex: -2 }, ...piedPose('g'), ...piedPose('d'), ...brasSol },
    regards: [[0, 'calme'], [0.4, 'concentre', { dy: -0.12 }], [1.6, 'souffle', { dy: -0.12 }], [2.8, 'content']],
    cles: cycle(['Allongé, regard au plafond', 'Rentrer doucement le menton', 'Tenir, cou long', 'Relâcher'], null, { effort: 0.3, tete: { flex: 8 } }, { d: 0.3, a: 0.9, tenue: 1.5, r: 0.9 }),
    attention: [aConfirmer('tete', 'La tête reste posée : elle roule, elle ne se soulève pas'), aConfirmer('nuque', 'Les muscles visés sont devant le cou, en profondeur (non dessinés ici)'), aConfirmer('epaules', 'Effort léger, gorge et épaules souples')],
  });
const poignet = kine('poignet-excentrique', 'Descente lente du poignet', M(['avant_bras'], [], [], ['yoon2021', 'tyler2010']),
  { but: 'Coude douloureux (tennis elbow) : recharger le tendon petit à petit.', dose: [3, '12 par bras', 60, 'Descendre en 3 à 4 s'], src: ['yoon2021', 'chen2021_coude', 'tyler2010'] }, {
    materiel: [{ type: 'banc', centre: [0, 0.225, 0.02], taille: [0.50, 0.45, 0.42] }, { type: 'halteres', cotes: ['g'], rayon: 0.042 }],
    base: { effort: 0.2, bassin: { pos: [0, 0.545, 0], tangage: 24 }, lombaire: { flex: 6 }, tete: { flex: 6 }, ...membres('jambe', (c, s) => ({ cible: [0.13 * s, 0.075, 0.44], pole: [0, 1, 1] })), ...membres('pied', () => ({ lacet: 6 })), bras_g: { vers: [-0.045, -0.300, 0.275], pole: [0.25, -1, -0.7], paume: [0, -1, 0], main: 'barre', extension: 42 }, bras_d: { vers: [0.045, -0.330, 0.115], pole: [-0.8, -0.2, -0.9], paume: [0.2, -1, 0.2] } },
    regards: regardsCycle(0.3, 1.8, 0.2, 'force'), cles: cycle(['Poignet haut, avant-bras posé', 'Descendre le poids lentement', 'Main en bas', 'Remonter avec l’autre main'], null, { bras_g: { extension: -42 } }, { d: 0.3, a: 2.0, tenue: 0.3, r: 0.9 }),
    attention: [aConfirmer('coude_g', 'Avant-bras posé sur la cuisse, paume vers le bas, main dans le vide'), aConfirmer('main_g', 'L’autre main aide à remonter : on ne travaille que la descente'), dit('main_d', 'Effet surtout démontré à court terme', 'chen2021_coude')],
  });

// ---------- Étirements ----------
const ETIRE = { src: ['bandy1997', 'ingram2025', 'warneke2025'] };
const mollet = (plie) => kine(plie ? 'etirement-soleaire' : 'etirement-mollet', plie ? 'Étirement du mollet, genou plié' : 'Étirement du mollet, genou tendu', M(['triceps_sural'], [], [], plie ? undefined : ['medeiros2018']),
  { but: plie ? 'Mollet profond et cheville : utile après une entorse.' : 'Assouplir le mollet et la cheville.', dose: [2, '30 s par jambe', 15], src: ['medeiros2018', 'warneke2025', 'ingram2025'], prudence: 'Douleur au talon, à l’attache du tendon ? N’étire pas fort.', etire: true }, {
    materiel: [murDevant(plie ? 0.50 : 0.58, 0.9)], angle: DE_COTE,
    base: { effort: 0.1, bassin: { pos: [0, plie ? 0.845 : 0.865, plie ? -0.12 : -0.13], tangage: plie ? 6 : 12 }, tete: { flex: 2 }, jambe_g: { cible: [0.09, 0.075, plie ? -0.26 : -0.46] }, pied_g: { lacet: 0 }, jambe_d: { cible: [-0.10, 0.075, plie ? 0.10 : 0.14] }, pied_d: { lacet: 3 }, ...mainsMur(1.32, plie ? 0.50 : 0.58) },
    regards: regardsDoux, cles: tenir(['Mains au mur, un pied derrière', plie ? 'Plier les deux genoux' : 'Avancer le bassin', plie ? 'Talon au sol, genou plié' : 'Talon au sol, genou tendu'], plie ? { bassin: { pos: [0, 0.755, -0.075], tangage: 6 } } : { bassin: { pos: [0, 0.850, -0.015], tangage: 13 } }),
    attention: [aConfirmer('talon_g', 'Le talon arrière reste collé au sol'), aConfirmer('genou_g', plie ? 'Genou plié : on vise le muscle profond, le soléaire' : 'Genou arrière tendu, pied droit devant'), dit('cheville_g', 'Étiré régulièrement : environ 5 degrés de cheville gagnés', 'medeiros2018')],
  });
const ischios = kine('etirement-ischios', 'Étirement des ischios, sangle', M(['ischio_jambiers'], ['triceps_sural'], [], ['bandy1997']),
  { but: 'Assouplir l’arrière des cuisses.', dose: [2, '30 s par jambe', 15, 'Une fois par jour suffit'], doseSrc: ['bandy1997'], ...ETIRE, prudence: 'Pas d’étirement fort sur une déchirure récente.', etire: true }, {
    materiel: [tapis(), { type: 'elastique', mat: 'serviette', rayon: 0.009, de: 'pointe_g', vers: 'g' }, { type: 'elastique', mat: 'serviette', rayon: 0.009, de: 'pointe_g', vers: 'd' }],
    base: { effort: 0.1, ...surDos, jambe_g: { flex: 48, genou: 8, abd: -2 }, pied_g: { extension: -2 }, ...jambeSol('d'), ...membres('bras', (c, s) => ({ vers: [(c === 'g' ? 0.02 : 0.10), 0.36, 0.30], pole: [s, -0.6, 0.2], paume: [-s, 0, 0], main: 'barre' })) },
    regards: regardsDoux, cles: tenir(['Sangle ou serviette autour du pied', 'Monter la jambe', 'Tenir sans rebond'], { jambe_g: { flex: 80, genou: 3 }, pied_g: { extension: -6 }, ...membres('bras', (c) => ({ vers: [(c === 'g' ? 0.02 : 0.10), 0.36, 0.14] })) }),
    attention: [aConfirmer('genou_g', 'Genou presque tendu, sans le bloquer'), aConfirmer('bassin', 'L’autre jambe et les fesses restent au sol'), dit('cheville_g', '30 secondes suffisent : 60 n’apportent rien de plus', 'bandy1997')],
  });
const quadriceps = kine('etirement-quadriceps', 'Étirement de l’avant de la cuisse', M(['quadriceps'], [], [], ['elgendy2022']),
  { but: 'Assouplir la cuisse et soulager l’avant du genou.', dose: [2, '30 s par jambe', 15], src: ['elgendy2022', 'warneke2025', 'ingram2025'], etire: true }, {
    materiel: [poteau(-0.52, 0.16, 1.25)],
    base: { effort: 0.2, bassin: { pos: [-0.04, 0.972, 0], tangage: 4 }, jambe_d: { cible: [-0.075, 0.075, 0] }, pied_d: { lacet: 5 }, jambe_g: { flex: 8, genou: 128, abd: -6 }, pied_g: { extension: 42 }, omoplate: { avant: -6 }, bras_d: { tient: { d: [-0.52, 1.14, 0.16], axe: [0, 1, 0] }, pole: [-0.6, -1, -0.4], extension: 0 }, bras_g: { vers: [0.0, -0.475, -0.275], pole: [0.5, 0.1, -1], paume: [0, -0.4, 1], main: 'barre' } },
    regards: regardsDoux, cles: tenir(['Pied attrapé derrière', 'Rapprocher le talon de la fesse', 'Genou vers le bas, tenir'], { jambe_g: { flex: 0, genou: 138 }, pied_g: { extension: 46 }, bassin: { tangage: 1 } }),
    attention: [aConfirmer('genou_g', 'Genoux côte à côte, celui du haut pointe vers le sol'), aConfirmer('lombaire', 'Fessiers serrés, le dos ne se creuse pas'), aConfirmer('main_d', 'Une main sur un appui pour l’équilibre')],
  });
const psoas = kine('etirement-psoas', 'Étirement de l’avant de la hanche', M(['quadriceps'], [], ['grand_fessier'], ['winters2004']),
  { but: 'Hanche raide devant (position assise, course) : ouvrir la foulée.', dose: [2, '30 s par jambe', 15], src: ['winters2004', 'warneke2025', 'ingram2025'], etire: true }, {
    materiel: [tapis(-0.15, 1.5)], ancres: [{ point: 'genou_g', vers: [0, 0.072, -0.08], axes: [0, 1, 1] }],
    base: { effort: 0.2, bassin: { pos: [0, 0.520, -0.08], tangage: 0 }, jambe_g: { flex: 0, genou: 90, abd: -4 }, pied_g: { extension: 66 }, jambe_d: { cible: [-0.13, 0.100, 0.42], pole: [-0.05, 0.6, 1] }, pied_d: { lacet: 3 }, ...mainsHanches },
    regards: regardsDoux, cles: tenir(['Un genou au sol, buste droit', 'Serrer la fesse, avancer le bassin', 'Tenir, buste droit'], { bassin: { tangage: -3 }, jambe_g: { flex: -27, genou: 67 } }),
    attention: [aConfirmer('bassin', 'Serrer la fesse du côté étiré avant d’avancer'), aConfirmer('lombaire', 'Sans creuser le bas du dos'), aConfirmer('hanche_g', 'Le muscle visé (psoas) est profond, non dessiné ici')],
  });
const cheville4 = (f) => ({ jambe_d: { flex: f, genou: 98 }, jambe_g: { cible: [-0.140, 0.15 + 0.37 * sin(f) + 0.162 * cos(f), 0.37 * cos(f) - 0.162 * sin(f)] } });
const mains4 = (f) => { const y = 0.15 + 0.235 * sin(f) - 0.108 * cos(f), z = 0.235 * cos(f) + 0.108 * sin(f); return { bras_g: { sol: [0.0, y, z - 0.012], doigts: [-1, 0.1, 0.12], normale: [0, 0.2, -1], pole: [1, 0.2, 0], main: 'creux' }, bras_d: { sol: [-0.225, y - 0.015, z], doigts: [1, 0.25, 0.12], normale: [0, 0.2, -1], pole: [-1, 0.2, 0], main: 'creux' } }; };
const fessier = kine('etirement-fessier', 'Étirement du fessier, jambes croisées', M(['grand_fessier', 'moyen_fessier'], [], [], undefined),
  { but: 'Relâcher les fessiers et la hanche.', dose: [2, '30 s par jambe', 15], src: ['turci2023', 'sadiq2025', 'warneke2025'], etire: true }, {
    materiel: [tapis()],
    base: { effort: 0.1, ...surDos, omoplate: { avant: 12 }, tete: { flex: 8 }, pied_d: { extension: 6 }, pied_g: { suitJambe: 4 }, ...mains4(103), jambe_g: { ...cheville4(103).jambe_g, pole: [1, 0.35, 0.1] }, jambe_d: { ...cheville4(103).jambe_d, abd: -3 } },
    regards: regardsDoux, cles: tenir(['Cheville posée sur l’autre cuisse', 'Ramener la cuisse vers soi', 'Tenir, dos posé'], { bassin: { tangage: -94 }, ...cheville4(119), ...mains4(119) }),
    attention: [aConfirmer('genou_g', 'Le genou de la jambe croisée s’ouvre vers l’extérieur'), aConfirmer('lombaire', 'Tête et dos restent au sol'), aConfirmer('hanche_g', 'L’étirement se sent dans la fesse, pas dans le genou')],
  });
const papillon = kine('papillon', 'Papillon', M(['adducteurs'], [], [], ['fjerstad2018']),
  { but: 'Assouplir l’intérieur des cuisses.', dose: [2, '30 s', 15], src: ['fjerstad2018', 'warneke2025', 'ingram2025'], prudence: 'Douleur d’aine : le renforcement passe avant l’étirement.', etire: true }, {
    materiel: [tapis(0.15, 1.3)],
    base: { effort: 0.1, bassin: { pos: [0, 0.125, 0], tangage: -4 }, lombaire: { flex: 6 }, thorax: { flex: 3 }, ...membres('jambe', (c, s) => ({ cible: [0.075 * s, 0.085, 0.37], pole: [s, 0.95, 0.35] })), ...membres('pied', () => ({ suitJambe: 6 })), ...membres('bras', (c, s) => ({ vers: [-0.14 * s, -0.40, 0.33], pole: [s, -0.2, -0.3], paume: [-0.5 * s, -1, 0], main: 'barre' })) },
    regards: regardsDoux, cles: tenir(['Assis, plantes de pieds jointes', 'Laisser descendre les genoux', 'Tenir, dos grand'], { bassin: { tangage: 8 }, ...membres('jambe', (c, s) => ({ pole: [s, 0.30, 0.35] })), ...membres('bras', (c, s) => ({ vers: [-0.14 * s, -0.395, 0.235] })) }),
    attention: [aConfirmer('genou_g', 'Les genoux descendent tout seuls, sans appuyer dessus'), aConfirmer('lombaire', 'Dos droit, pencher à partir des hanches')],
  });
const pectoraux = kine('etirement-pectoraux', 'Étirement des pectoraux, encadrement de porte', M(['grand_pectoral'], ['deltoide_anterieur'], [], ['borstad2006', 'reiner2023']),
  { but: 'Ouvrir les épaules, contre la posture enroulée.', dose: [2, '30 s par bras', 15], src: ['borstad2006', 'reiner2023', 'warneke2025'], prudence: 'Épaule qui s’est déjà déboîtée : évite cette position.', etire: true }, {
    materiel: [{ type: 'boite', centre: [0.50, 1.05, 0.135], taille: [0.08, 2.10, 0.10], mat: 'banc' }], angle: [-0.5, 0.15, 1],
    base: { effort: 0.1, ...debout, bassin: { pos: [0, 0.965, -0.08], tangage: 2 }, jambe_g: { cible: [0.12, 0.075, -0.20] }, jambe_d: { cible: [-0.12, 0.075, 0.18] }, bras_g: { sol: [0.50, 1.70, 0.052], doigts: [0, 1, 0], normale: [0, 0, 1], pole: [0.7, -1, -0.35] }, bras_d: brasRepos.bras_d },
    regards: regardsDoux, cles: tenir(['Avant-bras contre l’encadrement', 'Avancer le buste', 'Tenir, épaule basse'], { bassin: { pos: [-0.01, 0.950, 0.055], lacet: -14 }, thorax: { rot: -8 }, tete: { rot: 8 } }),
    attention: [aConfirmer('coude_g', 'Coude à hauteur d’épaule'), aConfirmer('epaule_g', 'Épaule basse, elle ne roule pas vers l’avant'), dit('main_g', 'Bras contre un mur ou une porte : la version qui étire le plus', 'borstad2006')],
  });
const epauleCroisee = kine('etirement-epaule', 'Étirement de l’épaule, bras croisé', M(['deltoide_posterieur'], ['coiffe_des_rotateurs', 'trapeze_moyen'], [], ['mcclure2007']),
  { but: 'Assouplir l’arrière de l’épaule (lancers, épaule raide).', dose: [5, '30 s par bras', 10, 'Dans l’étude : tous les jours pendant 4 semaines'], doseSrc: ['mcclure2007'], src: ['mcclure2007', 'guo2025'], etire: true }, {
    base: { effort: 0.1, ...debout, omoplate: { avant: 6 }, bras_g: { vers: [-0.30, -0.09, 0.42], pole: [0.9, -0.5, 0.4], paume: [0, -0.2, -1] }, bras_d: { vers: [0.21, -0.20, 0.38], pole: [-1, -0.8, 0], paume: [0, 0.3, -1] } },
    regards: regardsDoux, cles: tenir(['Bras devant soi', 'Ramener le bras contre la poitrine', 'Tenir, épaule basse'], { bras_g: { vers: [-0.46, -0.07, 0.24], pole: [0.6, -0.6, 0.8] }, bras_d: { vers: [0.235, -0.125, 0.275], pole: [-1, -0.8, 0.1] } }),
    attention: [aConfirmer('epaule_g', 'Épaule basse, loin de l’oreille'), aConfirmer('main_d', 'L’autre main appuie au-dessus du coude, pas dessus'), aConfirmer('epaules', 'Le buste reste de face')],
  });
const cou = kine('etirement-cou', 'Étirement du côté du cou', M(['trapeze_superieur'], [], [], ['hakkinen2008']),
  { but: 'Relâcher les trapèzes et la nuque.', dose: [2, '30 s par côté', 15], src: ['hakkinen2008', 'warneke2025'], prudence: 'Vertiges, fourmis dans le bras ou douleur vive : arrête et consulte.', etire: true }, {
    materiel: [{ type: 'banc', centre: [0, 0.225, 0.0], taille: [0.46, 0.45, 0.42] }],
    base: { effort: 0.1, bassin: { pos: [0, 0.545, 0], tangage: 0 }, omoplate: { haut: -4 }, ...membres('jambe', (c, s) => ({ cible: [0.13 * s, 0.075, 0.42], pole: [0, 1, 1] })), ...membres('pied', () => ({ lacet: 6 })), bras_g: { vers: [0.12, -0.50, -0.02], pole: [0.6, 0, -1], paume: [-1, 0, 0] }, tete: { incl: 8 }, bras_d: { sol: [0.0, 1.415, 0.02], doigts: [1, -0.55, 0], normale: [-0.55, -1, 0], pole: [-1, 0.5, 0.2], main: 'creux' } },
    regards: regardsDoux, cles: tenir(['Assis, dos grand', 'Incliner la tête sur le côté', 'Tenir, épaule opposée basse'], { tete: { incl: 31 }, bras_d: { sol: [-0.05, 1.400, 0.02], doigts: [1, -0.15, 0], normale: [-0.15, -1, 0] }, bras_g: { vers: [0.13, -0.515, -0.03] } }),
    attention: [aConfirmer('main_d', 'La main pose son poids, elle ne tire pas'), aConfirmer('epaule_g', 'L’épaule du côté étiré descend vers le sol'), aConfirmer('tete', 'Regard droit devant, sans tourner la tête')],
  });
const livreOuvert = kine('livre-ouvert', 'Livre ouvert', M(['grand_pectoral', 'obliques'], ['erecteurs_du_rachis'], [], ['bayram2026']),
  { but: 'Rendre de la rotation au haut du dos.', dose: [2, '8 par côté', 20], src: ['bayram2026'], etire: true }, {
    materiel: [{ type: 'tapis', centre: [0.17, 0.0125, 0.12], taille: [1.75, TAPIS, 1.10] }, oreiller(0.138)], angle: [-0.25, 0.55, 1],
    base: { effort: 0.1, bassin: { pos: [0, 0.257, 0], roulis: -88.8 }, tete: { incl: 0 }, jambe_g: { flex: 80, genou: 90, abd: 1, rot: 3 }, jambe_d: { flex: 80, genou: 90, abd: -15, rot: 9 }, ...membres('pied', () => ({ extension: 14 })), bras_g: { sol: [0.50, 0.062, 0.48], doigts: [0, 0, 1], normale: [0, 1, 0], pole: [-1, 0.1, 0] }, bras_d: { vers: [0.02, -0.25, 0.48], pole: [-1, 0.3, 0], paume: [0, -1, -0.5] } },
    regards: [[0, 'calme'], [0.5, 'concentre'], [1.9, 'souffle'], [3.0, 'content']],
    cles: cycle(['Sur le côté, mains jointes devant', 'Ouvrir le bras vers l’arrière', 'Poitrine vers le plafond, souffler', 'Refermer'], { lombaire: { rot: -6, incl: -6 }, thorax: { rot: -30, flex: -5 }, tete: { rot: -18 }, bras_d: { vers: [0.02, 0.545, 0.08], pole: [-1, 0, -0.3], paume: [0, 0, 1] } }, { effort: 0.2, lombaire: { rot: -12, incl: -11 }, thorax: { rot: -62, flex: -5 }, tete: { rot: -30, flex: 34 }, bras_d: { vers: [0.02, 0.12, -0.535], pole: [-1, -0.3, 0], paume: [0, 1, 0.2] } }, { d: 0.4, a: 1.8, tenue: 1.0, r: 1.8 }),
    attention: [aConfirmer('genou_d', 'Les genoux restent empilés au sol'), aConfirmer('main_d', 'Les yeux suivent la main'), dit('epaules', '6 semaines d’exercices de ce type : nettement plus de rotation', 'bayram2026')],
  });
const avantBras = kine('etirement-avant-bras', 'Étirement de l’avant-bras', M(['avant_bras'], [], [], ['shirato2017']),
  { but: 'Détendre l’avant-bras (coude douloureux, clavier, tractions).', dose: [2, '30 s par bras', 15], src: ['shirato2017', 'warneke2025'], etire: true }, {
    base: { effort: 0.1, ...debout, omoplate: { avant: 8 }, bras_g: { vers: [-0.16, -0.17, 0.46], pole: [0.5, -1, -0.2], paume: [0, -1, 0], extension: -8 }, bras_d: { vers: [0.13, -0.13, 0.47], pole: [-1, -0.7, 0], paume: [0.2, -0.2, -1], extension: 0 } },
    regards: regardsDoux, cles: tenir(['Bras devant, paume vers le bas', 'Plier le poignet avec l’autre main', 'Tenir, coude presque tendu'], { bras_g: { extension: -68 }, bras_d: { vers: [0.155, -0.235, 0.475] } }),
    attention: [dit('coude_g', 'Coude presque tendu et poignet plié : la position qui étire le plus', 'shirato2017'), aConfirmer('main_g', 'Pour l’autre face : paume vers le haut, tirer les doigts vers soi')],
  });
const voute = kine('etirement-voute', 'Étirement de la voûte du pied', M(['triceps_sural'], [], [], ['digiovanni2003']),
  { but: 'Douleur sous le talon, surtout aux premiers pas du matin.', dose: [3, '10 par jambe', 15, 'Tenir 10 s ; avant les premiers pas du matin'], src: ['digiovanni2003', 'siriphorn2020'], etire: true }, {
    materiel: [{ type: 'banc', centre: [0, 0.225, 0.0], taille: [0.50, 0.45, 0.42] }],
    base: { effort: 0.1, bassin: { pos: [0, 0.545, 0], tangage: 10 }, lombaire: { flex: 14 }, thorax: { flex: 12 }, tete: { flex: 14 }, jambe_d: { cible: [-0.13, 0.075, 0.44], pole: [0, 1, 1] }, pied_d: { lacet: 6 }, jambe_g: { cible: [-0.135, 0.645, 0.365], pole: [1, 0.25, 0.55] }, pied_g: { suitJambe: 14, orteils: 0 }, bras_g: { sol: [-0.135, 0.745, 0.565], doigts: [-1, -0.45, -0.1], normale: [0.1, -0.5, -1], pole: [1, -0.4, 0], main: 'creux' }, bras_d: { sol: [-0.262, 0.640, 0.300], doigts: [0.12, 0.2, 1], normale: [1, 0, -0.1], pole: [-1, -0.4, -0.3], main: 'creux' } },
    regards: regardsDoux, cles: tenir(['Pied posé sur l’autre genou', 'Tirer les orteils vers soi', 'Voûte tendue, tenir 10 secondes'], { pied_g: { suitJambe: -4, orteils: -38 }, bras_g: { sol: [-0.085, 0.745, 0.580] } }),
    attention: [dit('pointe_g', 'Tirer les orteils vers le tibia jusqu’à sentir la voûte se tendre', 'digiovanni2003'), aConfirmer('main_d', 'De l’autre main, sentir la corde tendue sous le pied')],
  });

export const KINE = [equilibre, descente(false), descente(true), molletServiette, eversion, genouMur, contraction, leverJambe, extensionCourte, talonGlisse, descenteMarche, coquille, abduction, marcheLaterale, pont(false), pont(true), extender, diver, glider,
  birdDog, curlUp, plancheGenoux, chatVache, bascule, mckenzie, genouxPoitrine, rotationGenoux, enfant,
  pendulaire, flexionBaton, rotationElastique(true), rotationElastique(false), glissadeMur, tirageElastique, pompePlus, flexionNuque, poignet,
  mollet(false), mollet(true), ischios, quadriceps, psoas, fessier, papillon, pectoraux, epauleCroisee, cou, livreOuvert, avantBras, voute];
