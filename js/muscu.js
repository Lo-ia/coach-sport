// Séances de musculation et de calisthénie. Un exercice prescrit = { exo (identifiant 3D) ou nom libre, series, reps, charge, rir, repos (s), note }.
import { EXERCICES } from '../3d/exercices.js';

export const exercice = (id) => EXERCICES.find((e) => e.id === id) || null;
export const nomExo = (x) => exercice(x.exo)?.nom || x.nom || 'Exercice';
export const equivalent = (id) => exercice(exercice(id)?.paire) || null;
export const FAMILLES = { salle: 'Salle', calisthenie: 'Calisthénie' };

// Exercices tenus (en secondes) et leurs équivalents en répétitions : la dose ne se transpose pas d'un genre à l'autre. Doses du programme d'origine, sinon usage d'entraîneur.
const TENUS = ['equilibre-mur', 'planche', 'planche-laterale', 'copenhagen'];
const DOSES = { 'equilibre-mur': '30-45 s', planche: '30-45 s', 'planche-laterale': '30-45 s', copenhagen: '8-12 s', 'elevation-laterale': '12-20', roulette: '8-12', pallof: '10-12', 'adducteurs-machine': '12-15' };
const COTES = { 'souleve-une-jambe': 'par jambe', 'pont-une-jambe': 'par jambe', 'fente-bulgare': 'par jambe', 'fente-bulgare-halteres': 'par jambe', 'mollets-un-pied': 'par jambe', 'rowing-un-bras': 'par bras', 'rowing-archer': 'par bras', 'planche-laterale': 'par côté', pallof: 'par côté', copenhagen: 'par côté' };
export const tenu = (x) => /\d\s*s\b/i.test(x.reps || '');
// Version maison (ou salle) d'une séance : chaque exercice de l'autre famille est remplacé par son équivalent ; ni la charge ni la consigne propre à l'exercice ne se transposent.
export function basculer(x, famille) {
  const e = exercice(x.exo); if (!e || e.famille === famille || !equivalent(x.exo)) return x;
  const y = { ...x, exo: e.paire, charge: '' }; if (x.note) y.note = '';
  if (x.reps) y.reps = [TENUS.includes(e.paire) !== TENUS.includes(x.exo) ? DOSES[e.paire] : x.reps.replace(/ par (jambe|bras|côté)$/, ''), COTES[e.paire]].filter(Boolean).join(' ');
  return y;
}
export const blocsVus = (s) => (s.retour?.version ? s.blocs.map((b) => ({ ...b, exos: b.exos.map((x) => basculer(x, s.retour.version)) })) : s.blocs);
// Famille principale d'une séance : dit si elle est prévue en salle ou sans machine.
export function familleDe(s) { const l = s.blocs.flatMap((b) => b.exos).map((x) => exercice(x.exo)?.famille); return l.filter((f) => f === 'salle').length * 2 > l.length ? 'salle' : 'calisthenie'; }
// Ordre des séries pendant la séance : dans un bloc on alterne les exercices, tour après tour.
export const ordreSeries = (blocs) => blocs.flatMap((b, ib) => Array.from({ length: Math.max(...b.exos.map((x) => x.series)) }, (_, n) => b.exos.flatMap((x, ie) => (n < x.series ? [{ ib, ie, n, x, cle: `${ib}.${ie}` }] : []))).flat());
// Ce qui a été noté la dernière fois sur cet exercice, pour pré-remplir : la même série, sinon la dernière notée.
export function derniereFois(seances, s, exo, n) {
  for (const p of seances.filter((q) => q.sport === 'muscu' && q.id !== s.id && q.date <= s.date && q.retour).sort((a, b) => b.date.localeCompare(a.date)))
    for (const [ib, b] of blocsVus(p).entries()) for (const [ie, x] of b.exos.entries()) if (x.exo === exo) { const l = p.retour.series?.[`${ib}.${ie}`] || [], q = l[n]?.fait ? l[n] : l.findLast((z) => z?.fait); if (q) return q; }
  return null;
}

// Durée estimée : 4 s par répétition (ou la durée tenue), plus le repos, plus 6 min d'échauffement. Un ordre de grandeur, pas une mesure.
export function dureeMuscu(seance) {
  let s = 360;
  for (const b of seance.blocs) for (const x of b.exos) { const n = (String(x.reps).match(/\d+/g) || ['10']).map(Number), v = Math.max(...n), tenu = /s\b/i.test(x.reps), cotes = /(côté|jambe|bras)/i.test(x.reps) ? 2 : 1; s += (x.series || 1) * ((tenu ? v : v * 4) * cotes + (x.repos ?? 90)); }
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
];
