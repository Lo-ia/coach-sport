// Séances de musculation et de calisthénie. Un exercice prescrit = { exo (identifiant 3D) ou nom libre, series, reps, charge, rir, repos (s), note }.
import { EXERCICES } from '../3d/exercices.js';

export const exercice = (id) => EXERCICES.find((e) => e.id === id) || null;
export const nomExo = (x) => exercice(x.exo)?.nom || x.nom || 'Exercice';
export const equivalent = (id) => exercice(exercice(id)?.paire) || null;
// Rangement de la bibliothèque, par partie du corps travaillée en premier (nom long, nom court). Chaque exercice est dans un seul type ; l'ordre est celui affiché.
export const TYPES = [
  { id: 'pecs', nom: 'Pectoraux', court: 'Pecs', exos: ['developpe-couche', 'pompe', 'developpe-incline', 'pompe-pieds-sureleves', 'ecarte-halteres', 'pompe-large', 'pompe-inclinee', 'pompe-genoux', 'pompe-archer', 'pompe-une-main'] },
  { id: 'dos', nom: 'Dos', court: 'Dos', exos: ['tirage-vertical', 'traction', 'rowing-barre', 'rowing-inverse', 'tirage-horizontal', 'rowing-inverse-serre', 'rowing-un-bras', 'rowing-archer', 'pull-over-poulie', 'traction-scapulaire', 'traction-negative', 'traction-poitrine', 'traction-archer', 'traction-un-bras', 'extension-dos', 'superman'] },
  { id: 'epaules', nom: 'Épaules', court: 'Épaules', exos: ['developpe-militaire', 'pompe-pike', 'elevation-laterale', 'equilibre-mur', 'oiseau-poulie', 'ytw', 'face-pull', 'rowing-coudes-hauts', 'rotation-externe-poulie', 'rotation-externe-sol', 'pompe-pike-surelevee'] },
  { id: 'bras', nom: 'Bras', court: 'Bras', exos: ['curl-halteres', 'traction-supination', 'triceps-poulie', 'dips', 'couche-serre', 'pompe-diamant', 'dips-barre'] },
  { id: 'cuisses', nom: 'Cuisses', court: 'Cuisses', exos: ['squat-barre', 'squat-pdc', 'presse', 'pistol', 'pistol-banc', 'goblet-squat', 'chaise-mur', 'leg-extension', 'sissy-squat', 'fente-bulgare-halteres', 'fente-bulgare', 'fente-arriere-halteres', 'fente-avant', 'montee-banc-halteres', 'montee-banc', 'adducteurs-machine', 'copenhagen'] },
  { id: 'fessiers', nom: 'Fessiers et arrière des cuisses', court: 'Fessiers', exos: ['souleve-de-terre', 'pont-ischios', 'souleve-roumain', 'souleve-une-jambe', 'hip-thrust', 'pont-une-jambe', 'leg-curl', 'nordic'] },
  { id: 'mollets', nom: 'Mollets et tibias', court: 'Mollets', exos: ['mollets-halteres', 'mollets-un-pied', 'mollets-assis', 'releve-pointes'] },
  { id: 'abdos', nom: 'Abdos et gainage', court: 'Abdos', exos: ['crunch-poulie', 'releve-jambes', 'crunch-machine', 'hollow', 'roulette', 'planche', 'pallof', 'planche-laterale', 'dead-bug-poulie', 'dead-bug', 'releve-genoux', 'pointes-barre', 'marche-fermier', 'marche-ours'] },
  { id: 'figures', nom: 'Figures', court: '', exos: ['muscle-up', 'front-lever-groupe', 'front-lever-groupe-avance', 'front-lever-une-jambe', 'front-lever-ecart', 'front-lever', 'skin-the-cat', 'back-lever-groupe', 'back-lever', 'planche-inclinee', 'pompe-pseudo-planche', 'grenouille', 'planche-groupee', 'planche-ecart', 'full-planche', 'equilibre-libre', 'pompe-equilibre', 'l-sit-groupe', 'l-sit-une-jambe', 'l-sit', 'dragon-flag-groupe', 'dragon-flag', 'drapeau-groupe', 'drapeau'] },
];
export const FAMILLES = { salle: 'Salle', calisthenie: 'Calisthénie' };

// Exercices tenus (en secondes) et leurs équivalents en répétitions : la dose ne se transpose pas d'un genre à l'autre. Doses du programme d'origine, sinon usage d'entraîneur.
const TENUS = ['equilibre-mur', 'planche', 'planche-laterale', 'copenhagen', 'chaise-mur', 'hollow', 'marche-fermier', 'marche-ours', 'front-lever-groupe', 'front-lever-groupe-avance', 'front-lever-une-jambe', 'front-lever-ecart', 'front-lever', 'back-lever-groupe', 'back-lever', 'planche-inclinee', 'grenouille', 'planche-groupee', 'planche-ecart', 'full-planche', 'equilibre-libre', 'l-sit-groupe', 'l-sit-une-jambe', 'l-sit', 'drapeau-groupe', 'drapeau'];
const DOSES = { 'equilibre-mur': '30-45 s', planche: '30-45 s', 'planche-laterale': '30-45 s', copenhagen: '8-12 s', 'elevation-laterale': '12-20', roulette: '8-12', pallof: '10-12', 'adducteurs-machine': '12-15',
  'goblet-squat': '8-12', 'chaise-mur': '30-45 s', 'crunch-machine': '10-15', hollow: '20-40 s', 'pull-over-poulie': '10-15', 'marche-fermier': '30-40 s', 'marche-ours': '20-30 s', 'planche-inclinee': '10-20 s', grenouille: '10-30 s', 'equilibre-libre': '10-20 s',
  'traction-negative': '3-5', 'traction-poitrine': '3-6', 'traction-archer': '3-6', 'traction-un-bras': '1-3', 'muscle-up': '1-3', 'skin-the-cat': '3-5', 'pompe-pseudo-planche': '5-8', 'pompe-pike-surelevee': '5-8', 'pompe-equilibre': '3-6', 'pompe-archer': '5-8', 'pompe-une-main': '3-5', pistol: '3-6', 'pistol-banc': '5-8', 'dragon-flag-groupe': '5-8', 'dragon-flag': '3-5', 'souleve-de-terre': '5-8' };
const COTES = { 'souleve-une-jambe': 'par jambe', 'pont-une-jambe': 'par jambe', 'fente-bulgare': 'par jambe', 'fente-bulgare-halteres': 'par jambe', 'mollets-un-pied': 'par jambe', 'rowing-un-bras': 'par bras', 'rowing-archer': 'par bras', 'planche-laterale': 'par côté', pallof: 'par côté', copenhagen: 'par côté',
  pistol: 'par jambe', 'pistol-banc': 'par jambe', 'fente-arriere-halteres': 'par jambe', 'fente-avant': 'par jambe', 'montee-banc-halteres': 'par jambe', 'montee-banc': 'par jambe', 'front-lever-une-jambe': 'par jambe', 'l-sit-une-jambe': 'par jambe', 'traction-archer': 'par bras', 'traction-un-bras': 'par bras', 'pompe-archer': 'par bras', 'pompe-une-main': 'par bras',
  'rotation-externe-poulie': 'par côté', 'rotation-externe-sol': 'par côté', 'dead-bug': 'par côté', 'dead-bug-poulie': 'par côté', 'drapeau-groupe': 'par côté', drapeau: 'par côté' };
// Dose proposée quand on choisit un exercice : figures tenues par défaut 5 à 10 s, sinon 8 à 12 répétitions.
export const doseDe = (id) => exercice(id)?.kine?.dose[1] || [DOSES[id] || (TENUS.includes(id) ? '5-10 s' : '8-12'), COTES[id]].filter(Boolean).join(' ');
// Exercice prêt à prescrire : dose et consigne du mouvement de kiné, sinon la dose d'usage en muscu.
export function prescrire(id) { const d = exercice(id)?.kine?.dose; return { exo: id, series: d ? d[0] : 3, reps: doseDe(id), charge: '', rir: d ? '' : '2', repos: d ? d[2] : 90, note: d?.[3] || '' }; }
export const tenu = (x) => /\d\s*s\b/i.test(x.reps || '');
// Version maison (ou salle) d'une séance : chaque exercice de l'autre famille est remplacé par son équivalent ; ni la charge ni la consigne propre à l'exercice ne se transposent.
export function basculer(x, famille) {
  const e = exercice(x.exo); if (!e || e.famille === famille || !equivalent(x.exo)) return x;
  const y = { ...x, exo: e.paire, charge: '' }; if (x.note) y.note = '';
  if (x.reps) y.reps = [TENUS.includes(e.paire) !== TENUS.includes(x.exo) ? DOSES[e.paire] || doseDe(e.paire).replace(/ par (jambe|bras|côté)$/, '') : x.reps.replace(/ par (jambe|bras|côté)$/, ''), COTES[e.paire]].filter(Boolean).join(' ');
  return y;
}
export const blocsVus = (s) => (s.retour?.version ? s.blocs.map((b) => ({ ...b, exos: b.exos.map((x) => basculer(x, s.retour.version)) })) : s.blocs);
// Famille principale d'une séance : de kiné, prévue en salle ou sans machine.
export function familleDe(s) { const l = s.blocs.flatMap((b) => b.exos).map((x) => exercice(x.exo)?.famille); const n = l.filter((f) => f === 'kine').length; if (n && n * 2 >= l.length) return 'kine'; return l.filter((f) => f === 'salle').length * 2 > l.length ? 'salle' : 'calisthenie'; }
// Ordre des séries pendant la séance : dans un bloc on alterne les exercices, tour après tour.
export const ordreSeries = (blocs) => blocs.flatMap((b, ib) => Array.from({ length: Math.max(...b.exos.map((x) => x.series)) }, (_, n) => b.exos.flatMap((x, ie) => (n < x.series ? [{ ib, ie, n, x, cle: `${ib}.${ie}` }] : []))).flat());
// Ce qui a été noté la dernière fois sur cet exercice, pour pré-remplir : la même série, sinon la dernière notée.
export function derniereFois(seances, s, exo, n) {
  for (const p of seances.filter((q) => q.sport === 'muscu' && q.id !== s.id && q.date <= s.date && q.retour).sort((a, b) => b.date.localeCompare(a.date)))
    for (const [ib, b] of blocsVus(p).entries()) for (const [ie, x] of b.exos.entries()) if (x.exo === exo) { const l = p.retour.series?.[`${ib}.${ie}`] || [], q = l[n]?.fait ? l[n] : l.findLast((z) => z?.fait); if (q) return q; }
  return null;
}

// Durée estimée : 4 s par répétition (ou la durée tenue), plus le repos, plus 6 min d'échauffement (sauf séance de kiné). Un ordre de grandeur, pas une mesure.
export function dureeMuscu(seance) {
  let s = familleDe(seance) === 'kine' ? 0 : 360;
  for (const b of seance.blocs) for (const x of b.exos) { const n = (String(x.reps).match(/\d+/g) || ['10']).map(Number), v = Math.max(...n), cotes = /(côté|jambe|bras)/i.test(x.reps) ? 2 : 1; s += (x.series || 1) * ((tenu(x) ? v : v * 4) * cotes + (x.repos ?? 90)); }
  return Math.round(s);
}

// Modèles : trois séances équilibrées et un circuit léger, avec les mouvements disponibles en 3D.
const p = (exo, series, reps, rir, repos, note = '') => ({ exo, series, reps, rir, repos, charge: '', note });
export const MODELES_MUSCU = [
  { cle: 'haut_dos', titre: 'Haut du corps, accent dos', blocs: () => [
    { nom: 'Tour 1', exos: [p('tirage-vertical', 3, '6-10', '1-2', 90), p('developpe-incline', 3, '8-12', '1-2', 90)] },
    { nom: 'Tour 2', exos: [p('elevation-laterale', 3, '12-20', '0-1', 90), p('rowing-un-bras', 3, '8-12 par bras', '1-2', 90)] },
    { nom: 'Tour 3', exos: [p('roulette', 3, '8-12', '1-2', 90), p('oiseau-poulie', 3, '12-15', '1-2', 90)] }] },
  { cle: 'jambes', titre: 'Jambes lourdes', blocs: () => [
    { nom: 'Bloc principal', exos: [p('fente-bulgare-halteres', 3, '5-6 par jambe', '2-3', 120), p('nordic', 3, '3-6', '2-3', 120)] },
    { nom: 'Compléments', exos: [p('copenhagen', 3, '8-12 s par côté', '2-3', 60), p('mollets-un-pied', 3, '6-8 par jambe', '2-3', 90)] }] },
  { cle: 'haut_poussee', titre: 'Haut du corps, accent poussée', blocs: () => [
    { nom: 'Tour 1', exos: [p('developpe-couche', 3, '6-10', '1-2', 90), p('rowing-un-bras', 3, '8-12 par bras', '1-2', 90)] },
    { nom: 'Tour 2', exos: [p('developpe-militaire', 3, '6-10', '1-2', 90), p('elevation-laterale', 3, '12-20', '0-1', 90)] },
    { nom: 'Tour 3', exos: [p('dips', 3, '6-10', '1-2', 90), p('curl-halteres', 3, '8-12', '1-2', 90)] }] },
  { cle: 'cali_legere', titre: 'Calisthénie légère', blocs: () => [
    { nom: 'Circuit', exos: [p('pont-une-jambe', 3, '10-15 par jambe', '3', 60), p('planche-laterale', 3, '30-45 s par côté', '2-3', 60), p('releve-jambes', 3, '8-12', '1-2', 60), p('mollets-un-pied', 3, '12-15 par jambe', '3', 60), p('traction-supination', 3, '10-12', '2', 60)] }] },
  { cle: 'cali_figures', titre: 'Figures, haut du corps', blocs: () => [
    { nom: 'Figures, frais', exos: [p('front-lever-groupe', 4, '8-12 s', '2', 120), p('grenouille', 4, '10-30 s', '2', 90)] },
    { nom: 'Force', exos: [p('traction-poitrine', 3, '3-6', '1-2', 120), p('pompe-pseudo-planche', 3, '5-8', '1-2', 120)] },
    { nom: 'Compléments', exos: [p('pompe-pike-surelevee', 3, '5-8', '1-2', 90), p('l-sit-groupe', 3, '10-15 s', '2', 60)] }] },
  { cle: 'jambes_maison', titre: 'Jambes sans matériel', blocs: () => [
    { nom: 'Bloc principal', exos: [p('pistol-banc', 3, '5-8 par jambe', '2', 90), p('nordic', 3, '3-6', '2', 120)] },
    { nom: 'Compléments', exos: [p('fente-avant', 3, '8-12 par jambe', '2', 60), p('mollets-un-pied', 3, '10-15 par jambe', '1-2', 60), p('hollow', 3, '20-40 s', '2', 60)] }] },
];
