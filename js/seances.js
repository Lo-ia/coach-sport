// Vérification d'une séance venue de l'extérieur (lien reçu, réponse d'une IA, sauvegarde) : on ne garde que ce qui est attendu, avec des bornes.
import { ZONES, garderTests, lireChrono, replier, verifierTest } from './course.js';
import { exercice } from './muscu.js';
import { dateValide, heureValide, id } from './outils.js';

export const MAX_SEANCES = 1000;   // au plus dans un programme ; au-delà on refuse, on ne coupe jamais en silence
const texte = (v, max = 200) => (typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, max) : '');
const nombre = (v, min, max, quoi) => { const n = Number(v); if (!Number.isFinite(n) || n < min || n > max) throw new Error(`${quoi} : valeur « ${texte(v, 20)} » hors limites (${min} à ${max}).`); return Math.round(n); };
const liste = (v, max, quoi) => { if (!Array.isArray(v) || !v.length) throw new Error(`${quoi} : liste vide ou absente.`); if (v.length > max) throw new Error(`${quoi} : trop d'éléments (${v.length}).`); return v; };

function cible(c) {
  if (!c || c.genre === 'libre') return { genre: 'libre' };
  if (c.genre === 'zone') { if (!Object.hasOwn(ZONES, c.zone)) throw new Error(`Zone d'allure inconnue : « ${texte(c.zone, 20)} ».`); const f = { genre: 'zone', zone: c.zone }; if (c.min) { const a = nombre(c.min, 90, 1200, 'Allure (s/km)'), b = nombre(c.max ?? c.min, 90, 1200, 'Allure (s/km)'); f.min = Math.min(a, b); f.max = Math.max(a, b); } return f; }
  if (c.genre === 'fc') return { genre: 'fc', zone: nombre(c.zone, 1, 7, 'Zone cardio') };
  if (c.genre === 'effort') return { genre: 'effort', niveau: nombre(c.niveau, 1, 10, 'Effort') };
  if (c.genre === 'allure') { const a = nombre(c.min, 120, 900, 'Allure (s/km)'), b = nombre(c.max ?? c.min, 120, 900, 'Allure (s/km)'); return { genre: 'allure', min: Math.min(a, b), max: Math.max(a, b) }; }
  throw new Error(`Cible inconnue : « ${texte(c.genre, 20)} ».`);
}
const etape = (e) => { if (e?.mesure !== 'temps' && e?.mesure !== 'distance') throw new Error('Étape : « mesure » doit être « temps » ou « distance ».'); return { mesure: e.mesure, valeur: e.mesure === 'temps' ? nombre(e.valeur, 5, 28800, 'Durée (s)') : nombre(e.valeur, 50, 100000, 'Distance (m)'), cible: cible(e.cible), lap: !!e.lap }; };
function exo(x) {
  const connu = x?.exo && exercice(x.exo); if (!connu && !texte(x?.nom)) throw new Error(`Exercice inconnu : « ${texte(x?.exo, 40)} ».`);
  return { ...(connu ? { exo: x.exo } : { nom: texte(x.nom, 80) }), series: nombre(x.series ?? 3, 1, 20, 'Séries'), reps: texte(x.reps, 40) || '10', charge: texte(x.charge, 40), rir: texte(x.rir, 10), repos: nombre(x.repos ?? 90, 0, 900, 'Repos (s)'), note: texte(x.note, 300) };
}
export function verifierSeance(s) {
  if (!s || typeof s !== 'object') throw new Error('Séance illisible.');
  if (s.sport !== 'course' && s.sport !== 'muscu') throw new Error('Séance : « sport » doit être « course » ou « muscu ».');
  if (!dateValide(s.date)) throw new Error(`Date invalide : « ${texte(s.date, 20)} ».`);
  const o = { id: texte(s.id, 40) || id(), sport: s.sport, date: s.date, heure: heureValide(s.heure) ? s.heure : '', titre: texte(s.titre, 120) || 'Séance', note: texte(s.note, 1500), prioritaire: !!s.prioritaire };
  o.blocs = liste(s.blocs, 30, 'Blocs').map((b) => s.sport === 'course'
    ? { nom: texte(b?.nom, 60) || 'Bloc', fois: nombre(b?.fois ?? 1, 1, 50, 'Répétitions'), etapes: liste(b?.etapes, 20, 'Étapes').map(etape), ...(b?.series > 1 ? { series: nombre(b.series, 1, 10, 'Séries'), pause: nombre(b.pause ?? 180, 0, 1800, 'Pause (s)') } : {}) }
    : { nom: texte(b?.nom, 60) || 'Bloc', exos: liste(b?.exos, 20, 'Exercices').map(exo) });
  if (s.sport === 'course') o.blocs = replier(o.blocs);
  return o;
}
const borne = (v, min, max) => (v === '' || v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Math.min(max, Math.max(min, Number(v))));
export function verifierRetour(r) {
  if (!r || typeof r !== 'object') return null;
  const series = {}; for (const [k, l] of Object.entries(r.series || {}).slice(0, 700)) if (/^\d+\.\d+$/.test(k) && Array.isArray(l)) series[k] = l.slice(0, 20).map((q) => (q ? { reps: texte(q.reps, 12), charge: texte(q.charge, 12), fait: !!q.fait, ...(q.exo ? { exo: texte(q.exo, 80) } : {}) } : null));   // 30 blocs de 20 exercices, plus les séries d'exercices retirés depuis
  return { fait: !!r.fait, le: texte(r.le, 30), effort: borne(r.effort, 0, 10), douleur: borne(r.douleur, 0, 10), commentaire: texte(r.commentaire, 1000), series, version: r.version === 'salle' || r.version === 'calisthenie' ? r.version : '' };
}
export const commencee = (s) => !!s.retour?.fait || Object.values(s.retour?.series || {}).some((l) => l?.some((q) => q?.fait));
// Un retour reçu remplace-t-il celui qu'on a ? Jamais un plus ancien, jamais une séance faite par une séance commencée.
export const retourPlusRecent = (neuf, ancien) => !ancien || (ancien.fait && !neuf.fait ? false : (neuf.fait && !ancien.fait) || (neuf.le || '') >= (ancien.le || ''));
// Bilan rempli pendant qu'il changeait ailleurs (autre onglet, autre appareil). avant : à l'ouverture ; ici : maintenant. Ce que la personne n'a pas touché reste comme il est maintenant, et deux commentaires différents sont gardés.
export function bilanNote(avant, ici, saisi) {
  const o = { ...ici }; for (const [k, v] of Object.entries(saisi)) if ((v || null) !== (avant[k] || null)) o[k] = v;
  const [a, b, c] = [avant, ici, saisi].map((x) => x.commentaire || ''); if (b && b !== a && c !== a && !c.includes(b)) o.commentaire = [b, c].filter(Boolean).join('\n').slice(0, 1000);
  o.effort ??= saisi.effort; o.douleur ??= saisi.douleur; return o;
}
const dixieme = (x) => Math.round(x * 10) / 10;
export function verifierAllures(a) {
  const o = {}, bon = (x) => x >= 120 && x <= 900; for (const z of Object.keys(ZONES)) { const v = a?.[z]; if (Array.isArray(v) ? v.length === 2 && v.every(bon) : bon(v)) o[z] = Array.isArray(v) ? [Math.min(...v), Math.max(...v)].map(Math.round) : dixieme(v); } return o;
}
// Tests de l'athlète, du plus ancien au dernier. Les fiches d'avant la VMA n'avaient qu'un temps sur 5 km.
export function verifierTests(l, chrono5 = '') {
  const o = garderTests((Array.isArray(l) ? l : []).slice(-500).flatMap((t) => { try { return [{ ...verifierTest(Number(t?.m), Number(t?.s)), le: dateValide(t?.le) ? t.le : '' }]; } catch { return []; } })); if (o.length || !chrono5) return o;
  try { return [{ ...verifierTest(5000, lireChrono(String(chrono5))), le: '' }]; } catch { return []; }
}
