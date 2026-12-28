// « Toi il y a 3 mois » : les 4 dernières semaines face aux 4 semaines d'il y a 12 semaines. La personne n'est comparée qu'à elle-même. Calculs seulement.
import { alluresDepuis, chronoPrevu } from './course.js';
import { aComparer, liee } from './courses.js';
import { lireObjectif } from './notes.js';
import { charges } from './progres.js';
import { plusJours } from './outils.js';

export const RECUL = 84, FENETRE = 28; const SORTIES = 3, PREVUES = 4, MINUTES = 20, EGAL = 0.005;   // au moins trois sorties, ou quatre séances prévues, de chaque côté ; à moins d'un demi pour cent, c'est égalité (choix d'usage)
const mediane = (l) => { const t = [...l].sort((a, b) => a - b), k = t.length >> 1; return t.length % 2 ? t[k] : (t[k - 1] + t[k]) / 2; }, moyenne = (l) => l.reduce((s, x) => s + x, 0) / l.length;
// Mètres parcourus par battement de cœur, sur les sorties sans répétitions : plus il y en a, plus l'effort est facile pour la même vitesse. Repère d'usage : chaleur, relief et fatigue le font bouger.
const parBattement = (c) => c.m / ((c.s / 60) * c.fc);
// E : { seances, allures, tests, objectif, courses (lues chez Intervals, ou vide), faite (séance -> vrai si elle a été faite) }. Rend { manches: [{ id, avant, apres, gain }], course, gagnees, perdues, jour } ; gain : 0.03 = 3 % de mieux.
export function double(E, jour) {
  const la = plusJours(jour, -RECUL), dans = (d, fin) => d <= fin && d > plusJours(fin, -FENETRE), courses = E.courses || [], vives = new Set(E.seances.filter(aComparer).map((s) => s.date)), prevues = E.seances.filter((s) => s.sport === 'course'), vive = (c) => { const s = liee(c, prevues); return s ? aComparer(s) : vives.has(c.d); }, manches = [], ajouter = (id, avant, apres, plus = {}) => { if (avant > 0 && apres > 0) manches.push({ id, avant, apres, gain: apres / avant - 1, ...plus }); };
  const test = (fin) => [...(E.tests || [])].filter((t) => t.le && t.le <= fin && t.le > plusJours(fin, -RECUL)).sort((a, b) => a.le.localeCompare(b.le)).at(-1), t0 = test(la), t1 = test(jour), neuf = t0 && t1 && t1.le > la; let course = null;
  if (neuf) { const v = (t) => 3600 / alluresDepuis(t.m, t.s).V, m = lireObjectif(E.objectif)?.m || t1.m, s = (t) => Math.round(chronoPrevu(t.m, t.s, m)); ajouter('vma', v(t0), v(t1), { le: [t0.le, t1.le] }); course = { m, avant: s(t0), apres: s(t1) }; }
  const douces = (fin) => courses.filter((c) => dans(c.d, fin) && c.fc && c.s >= MINUTES * 60 && !vive(c)).map(parBattement), d0 = douces(la), d1 = douces(jour); if (d0.length >= SORTIES && d1.length >= SORTIES) ajouter('aisance', mediane(d0), mediane(d1));
  { const mieux = (e, fin) => Math.max(0, ...e.l.filter((p) => dans(p.d, fin)).map((p) => p.v)), l = charges(E.seances, true).map((e) => [mieux(e, la), mieux(e, jour)]).filter(([a, b]) => a && b); if (l.length) ajouter('force', 1, moyenne(l.map(([a, b]) => b / a)), { exercices: l.length }); }
  { const tenues = (fin) => { const l = E.seances.filter((s) => dans(s.date, fin) && (s.date < jour || E.faite(s))); return l.length >= PREVUES ? l.filter(E.faite).length / l.length : null; }, a = tenues(la), b = tenues(jour); if (a !== null && b !== null && a + b > 0) manches.push({ id: 'regularite', avant: a, apres: b, gain: a ? b / a - 1 : 1 }); }   // part des séances prévues qui ont été faites : en ajouter ne fait rien gagner. Zéro séance faite est une vraie mesure, pas un manque de données
  return { manches, course, gagnees: manches.filter((x) => x.gain > EGAL).length, perdues: manches.filter((x) => x.gain < -EGAL).length, jour: la };
}
