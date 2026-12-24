// Séances de course : zones d'allure, durée estimée, et texte au format Intervals.icu.
// Une étape = { mesure: 'temps' (s) | 'distance' (m), valeur, cible, lap }. Une cible = { genre: 'zone', zone } | { genre: 'allure', min, max } | { genre: 'fc', zone } | { genre: 'libre' }.
import { deux } from './outils.js';

export const ZONES = {
  E: { nom: 'Facile', aide: 'footings, sortie longue' }, A10: { nom: 'Allure 10 km', aide: 'séances spécifiques' }, T: { nom: 'Seuil', aide: 'blocs longs' },
  A5: { nom: 'Allure 5 km', aide: 'test' }, I: { nom: 'VO2max', aide: '800 à 1600 m' }, R: { nom: 'Répétitions', aide: '200 à 300 m' },
};
export const MARGE = { vite: 4, lent: 3 };   // fourchette affichée autour d'une allure : −4 / +3 s/km (usage d'entraîneur)

export const allureTexte = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${deux(s % 60)}`; };
export function lireAllure(t) { const m = /^\s*(\d{1,2})\s*[:'hm]\s*(\d{2})\s*$/.exec(t || ''); if (!m || +m[2] > 59) return null; const s = +m[1] * 60 + +m[2]; return s >= 120 && s <= 900 ? s : null; }
export function lireChrono(t) { const p = String(t || '').trim().split(':').map(Number); if (p.length < 2 || p.length > 3 || p.some((x) => !Number.isFinite(x) || x < 0)) return null; return p.reduce((a, x) => a * 60 + x, 0); }

// Allures d'après un 5 km : formules de Daniels (modèle, pas une mesure), réglées sur le tableau du plan 10 km (§ 2).
const vo2 = (v) => -4.6 + 0.182258 * v + 0.000104 * v * v;
const part = (t) => 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t);
const vitesse = (o) => (-0.182258 + Math.sqrt(0.182258 ** 2 + 4 * 0.000104 * (o + 4.6))) / (2 * 0.000104);
export function alluresDepuis5km(sec) {
  const min = sec / 60, vdot = vo2(5000 / min) / part(min), auKm = (o) => 60000 / vitesse(o);
  let a = min * 1.9, b = min * 2.4;
  for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (vo2(10000 / m) / part(m) > vdot) a = m; else b = m; }
  const I = auKm(0.99 * vdot);
  return { E: [Math.round(auKm(0.64 * vdot)), Math.round(auKm(0.58 * vdot))], A10: Math.round(a * 6), T: Math.round(auKm(0.87 * vdot)), A5: Math.round(sec / 5), I: Math.round(I), R: Math.round(I - 18), vdot: Math.round(vdot * 10) / 10 };
}

// Fourchette [rapide, lent] en s/km d'une cible, ou null sans allure.
export function fourchette(cible, allures) {
  if (cible?.genre === 'allure') return [cible.min, cible.max ?? cible.min];
  if (cible?.genre !== 'zone') return null;
  const a = allures?.[cible.zone]; if (!a) return null;
  return Array.isArray(a) ? a : [a - MARGE.vite, a + MARGE.lent];
}
const LENTE = 330;   // sans allure connue (échauffement, récupération) : 5:30/km, seulement pour estimer la durée et la distance
const rythme = (e, allures) => { const f = fourchette(e.cible, allures) || (allures?.E && [allures.E[0], allures.E[1]]); return f ? (f[0] + f[1]) / 2 : LENTE; };
export function total(seance, allures) {
  let s = 0, m = 0;
  for (const b of seance.blocs) for (const e of b.etapes) { const r = rythme(e, allures), n = b.fois || 1; if (e.mesure === 'distance') { m += n * e.valeur; s += n * e.valeur * r / 1000; } else { s += n * e.valeur; m += n * e.valeur * 1000 / r; } }
  return { s: Math.round(s), m: Math.round(m) };
}
export const distanceTexte = (m) => m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(m)} m`;
export const mesureTexte = (e) => e.mesure === 'distance' ? `${e.valeur} m` : e.valeur % 60 ? (e.valeur < 60 ? `${e.valeur} s` : `${Math.floor(e.valeur / 60)} min ${deux(e.valeur % 60)}`) : `${e.valeur / 60} min`;
export function cibleTexte(cible, allures) {
  const f = fourchette(cible, allures), nom = cible?.genre === 'zone' ? ZONES[cible.zone].nom : '';
  if (f) return `${nom ? nom + ' · ' : ''}${f[0] === f[1] ? allureTexte(f[0]) : `${allureTexte(f[0])} à ${allureTexte(f[1])}`}/km`;
  if (cible?.genre === 'zone') return `${nom} (allure à renseigner)`;
  return cible?.genre === 'fc' ? `Cardio zone ${cible.zone}` : 'Libre';
}

// L'essentiel d'une séance en une ligne : { gros: '4 × 2000 m', allure: '3:38 à 3:45/km', recup: '2 min' }.
export function essentiel(s, allures) {
  const vise = (e) => e.cible?.genre === 'zone' || e.cible?.genre === 'allure', duree = (b) => total({ blocs: [{ ...b, etapes: b.etapes.filter(vise) }] }, allures).s, l = s.blocs.filter((b) => b.etapes.some(vise));
  if (!l.length) return { gros: distanceTexte(total(s, allures).m), allure: '', recup: '' };
  const b = l.reduce((x, y) => (duree(y) > duree(x) ? y : x)), e = b.etapes.find(vise), autre = b.etapes.find((x) => !vise(x)), n = l.filter((x) => JSON.stringify([x.fois, x.etapes]) === JSON.stringify([b.fois, b.etapes])).length, f = fourchette(e.cible, allures);
  const mesure = e.mesure === 'distance' && e.valeur >= 5000 ? `${e.valeur / 1000} km`.replace('.', ',') : mesureTexte(e);
  return { gros: `${n > 1 ? n + ' × ' : ''}${b.fois > 1 ? b.fois + ' × ' : ''}${mesure}`, allure: f ? `${f[0] === f[1] ? allureTexte(f[0]) : `${allureTexte(f[0])} à ${allureTexte(f[1])}`}/km` : '', recup: autre && b.fois > 1 ? mesureTexte(autre) : '' };
}
// Profil de la séance, étape par étape : { s: durée, force: 0 à 1 }, pour le petit graphique.
export function profil(s, allures) {
  return s.blocs.flatMap((b) => Array.from({ length: b.fois || 1 }, () => b.etapes.map((e) => { const f = fourchette(e.cible, allures), r = rythme(e, allures); return { s: e.mesure === 'temps' ? e.valeur : (e.valeur * r) / 1000, force: f ? Math.min(1, Math.max(0.3, 1 - ((f[0] + f[1]) / 2 - 190) / 190)) : e.cible?.genre === 'fc' && e.cible.zone === 1 ? 0.14 : 0.28 }; }))).flat();
}

// ---------- Texte Intervals.icu ----------
// « m » = minutes et « mtr » = mètres ; le nombre de répétitions est sur le titre du bloc ; « Press lap » attend un appui.
function etapeIntervals(e, allures) {
  const v = e.mesure === 'distance' ? `${e.valeur}mtr` : e.valeur % 60 ? `${e.valeur}s` : `${e.valeur / 60}m`, f = fourchette(e.cible, allures);
  if (e.cible?.genre === 'zone' && !f) throw new Error(`Allure « ${ZONES[e.cible.zone].nom} » manquante pour cet athlète.`);
  const c = f ? ` ${f[0] === f[1] ? allureTexte(f[0]) : `${allureTexte(f[0])}-${allureTexte(f[1])}`}/km Pace` : e.cible?.genre === 'fc' ? ` Z${e.cible.zone} HR` : '';
  return `- ${v}${c}${e.lap ? ' Press lap' : ''}`;
}
const titreBloc = (n) => (n || 'Bloc').replace(/\d+\s*[x×]\s*/gi, '').replace(/[\r\n]+/g, ' ').replace(/^[\s\-–—]+/, '').trim() || 'Bloc';   // un « 3x » dans le nom serait lu comme des répétitions
export const texteIntervals = (seance, allures) => seance.blocs.map((b) => [`${titreBloc(b.nom)} ${b.fois || 1}x`, ...b.etapes.map((e) => etapeIntervals(e, allures))].join('\n')).join('\n\n');

// ---------- Modèles (structure du plan 10 km : échauffement 15 min, 4 foulées, bloc, retour 8 min) ----------
export const zone = (z) => ({ genre: 'zone', zone: z }), fc = (z) => ({ genre: 'fc', zone: z });
export const temps = (s, cible = { genre: 'libre' }, lap = false) => ({ mesure: 'temps', valeur: s, cible, lap });
export const metres = (m, cible = { genre: 'libre' }, lap = false) => ({ mesure: 'distance', valeur: m, cible, lap });
const autour = (nom, fois, ...etapes) => [
  { nom: 'Échauffement', fois: 1, etapes: [temps(900, fc(2), true)] }, { nom: 'Foulées', fois: 4, etapes: [temps(20, zone('R')), temps(40, fc(1))] },
  { nom, fois, etapes }, { nom: 'Retour au calme', fois: 1, etapes: [temps(480, fc(2), true)] }];
export const MODELES_COURSE = [
  { cle: 'footing', titre: 'Footing 30 min', blocs: () => [{ nom: 'Footing', fois: 1, etapes: [temps(1800, zone('E'))] }] },
  { cle: 'longue', titre: 'Sortie longue 60 min', prioritaire: true, blocs: () => [{ nom: 'Sortie longue', fois: 1, etapes: [temps(3600, zone('E'))] }] },
  { cle: 'seuil', titre: 'Seuil 3 × 1600 m', prioritaire: true, blocs: () => autour('Seuil', 3, metres(1600, zone('T')), temps(90, fc(1))) },
  { cle: 'vo2', titre: 'VO2max 5 × 800 m', prioritaire: true, blocs: () => autour('VO2max', 5, metres(800, zone('I')), temps(120, fc(1))) },
  { cle: 'a10', titre: 'Allure 10 km 4 × 2000 m', prioritaire: true, blocs: () => autour('Allure 10 km', 4, metres(2000, zone('A10')), temps(120, fc(1))) },
  { cle: 'test5', titre: 'Test 5 km', prioritaire: true, blocs: () => autour('Test 5 km', 1, metres(5000, zone('A5'))) },
];
