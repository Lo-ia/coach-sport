// Séances de course : zones d'allure, durée estimée, et texte au format Intervals.icu.
// Une étape = { mesure: 'temps' (s) | 'distance' (m), valeur, cible, lap }. Une cible = { genre: 'zone', zone } | { genre: 'allure', min, max } | { genre: 'fc', zone } | { genre: 'effort', niveau } | { genre: 'libre' }.
// Une cible en zone peut porter { min, max } : séance passée, figée aux allures du moment.
import { deux, dureeTexte } from './outils.js';

// Du plus lent au plus rapide.
export const ZONES = {
  E: { nom: 'Facile', aide: 'footings, sortie longue' }, M: { nom: 'Allure marathon', aide: 'endurance active' }, S: { nom: 'Allure semi', aide: 'blocs longs' }, T: { nom: 'Seuil', aide: '5 à 20 min' }, A10: { nom: 'Allure 10 km', aide: '1000 à 3000 m' },
  A5: { nom: 'Allure 5 km', aide: '800 à 1600 m' }, I: { nom: 'VO2max', aide: '3 à 5 min' }, V: { nom: 'VMA', aide: '30 s à 2 min' }, R: { nom: 'Vitesse', aide: '200 à 300 m' },
};
export const MARGE = { vite: 4, lent: 3 };   // fourchette affichée autour d'une allure : −4 / +3 s/km (usage d'entraîneur)

export const allureTexte = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${deux(s % 60)}`; };
export function lireAllure(t) { const m = /^\s*(\d{1,2})\s*[:'hm]\s*(\d{2})\s*$/.exec(t || ''); if (!m || +m[2] > 59) return null; const s = +m[1] * 60 + +m[2]; return s >= 120 && s <= 900 ? s : null; }
export function lireChrono(t) { const p = String(t || '').trim().split(':').map((x) => (x.trim() ? Number(x) : NaN)); if (p.length < 2 || p.length > 3 || p.some((x, i) => !Number.isFinite(x) || x < 0 || (i && x > 59))) return null; return p.reduce((a, x) => a * 60 + x, 0); }

// ---------- D'un test à la VMA, puis à toutes les allures ----------
// Formules de Daniels et Gilbert (modèle, pas une mesure). VMA = vitesse tenue 6 minutes à fond : durée moyenne tenue à cette vitesse (Billat et Koralsztein, 1996).
const vo2 = (v) => -4.6 + 0.182258 * v + 0.000104 * v * v;
const part = (t) => 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t);
const vitesse = (o) => (-0.182258 + Math.sqrt(0.182258 ** 2 + 4 * 0.000104 * (o + 4.6))) / (2 * 0.000104);
// Chrono prévu sur une autre distance, d'après un chrono récent.
export function chronoPrevu(m, sec, d) { const min = sec / 60, vdot = vo2(m / min) / part(min); let a = d / 600, b = d / 60; for (let i = 0; i < 50; i++) { const x = (a + b) / 2; if (vo2(d / x) / part(x) > vdot) a = x; else b = x; } return a * 60; }
export function alluresDepuis(m, sec) {
  const min = sec / 60, vdot = vo2(m / min) / part(min), auKm = (o) => 60000 / vitesse(o), arrondi = Math.round;
  const course = (d) => { let a = d / 600, b = d / 60; for (let i = 0; i < 50; i++) { const x = (a + b) / 2; if (vo2(d / x) / part(x) > vdot) a = x; else b = x; } return (a * 60000) / d; };   // allure prévue sur une distance
  const V = auKm(vdot * part(6));
  return { E: [arrondi(auKm(0.64 * vdot)), arrondi(auKm(0.58 * vdot))], M: arrondi(course(42195)), S: arrondi(course(21097.5)), T: arrondi(auKm(0.87 * vdot)), A10: arrondi(course(10000)), A5: arrondi(course(5000)), I: arrondi(auKm(0.99 * vdot)), V: arrondi(V * 10) / 10, R: arrondi(V / 1.03) };
}
export const kmh = (allure) => (3600 / allure).toFixed(1).replace('.', ',');
export const vmaTexte = (allures) => (allures?.V ? `${kmh(allures.V)} km/h` : '');
// Un test valable, ou une erreur en clair. En dehors de ces bornes le modèle ne veut plus rien dire.
// Trente tests gardés au plus, dont le dernier et tous ceux qui ont été un record : sans eux, un chrono moins bon passerait un jour pour un record.
export function garderTests(l) {
  if (l.length <= 30) return l; const V = (x) => { try { return alluresDepuis(x.m, x.s).V || Infinity; } catch { return Infinity; } }, garde = new Set(); let haut = Infinity;
  for (const x of l) { const v = V(x); if (v < haut) { haut = v; garde.add(x); } } const records = [...garde].slice(-30), dernier = l.at(-1); if (!records.includes(dernier)) { if (records.length > 29) records.shift(); records.push(dernier); } garde.clear(); for (const x of records) garde.add(x);
  for (const x of [...l].reverse()) if (garde.size < 30) garde.add(x); return l.filter((x) => garde.has(x));
}
// Deux historiques du même athlète : tous les tests, une seule fois, dans l'ordre.
export const unirTests = (a, b) => garderTests([...new Map([...(a || []), ...b].map((x) => [JSON.stringify([x.m, x.s, x.le]), x])).values()].sort((x, y) => x.le.localeCompare(y.le)));
export function verifierTest(m, s) {
  if (!m || m < 800 || m > 42195) throw new Error('Distance attendue entre 800 m et 42 km.');
  if (!s || s < 180 || s > 18000) throw new Error('Temps attendu entre 3 minutes et 5 heures.');
  const v = 3600 / alluresDepuis(m, s).V; if (v < 8 || v > 25) throw new Error(`Cela donnerait une VMA de ${v.toFixed(1).replace('.', ',')} km/h : vérifie la distance et le temps.`);
  return { m: Math.round(m), s: Math.round(s) };
}
// « 6 km », « 1300 m », « 6 » (km), « 1300 » (m).
export function lireDistance(t) { const x = /^\s*(\d+(?:[.,]\d+)?)\s*(km|m)?\s*$/i.exec(t || ''); if (!x) return null; const n = +x[1].replace(',', '.'); return Math.round((x[2] ? x[2].toLowerCase() === 'km' : n <= 100) ? n * 1000 : n); }
// « 21:24 », « 1:23:45 », « 4 » ou « 4 min », ou une allure : « 3:34/km ».
export function lireTemps(t, m) {
  const q = String(t || '').trim().toLowerCase().replace(/['’′]{2}|["“”″]|\s+/g, '').replace(/['’′]/g, ':').replace(/:$/, ''), auKm = /^(\d{1,2}):?(\d{2}):?\/?(?:au)?km$/.exec(q); if (auKm) return m && +auKm[2] < 60 ? Math.round(((+auKm[1] * 60 + +auKm[2]) * m) / 1000) : null;
  const h = /^(\d)h(\d{2})(?::?(\d{2}))?(?:min|m)?$/.exec(q); if (h) return +h[2] > 59 || +(h[3] || 0) > 59 ? null : +h[1] * 3600 + +h[2] * 60 + +(h[3] || 0);
  const n = /^(\d{1,3})(?:min|mn|m)?(\d{2})?s?$/.exec(q); if (n && (n[2] === undefined || /m/.test(q))) return +(n[2] || 0) > 59 ? null : +n[1] * 60 + +(n[2] || 0);
  return lireChrono(q);
}
// Zones absentes (fiche ou lien d'avant la VMA) : calculées depuis le dernier test, sinon depuis l'allure 5 km. Ce qui a été réglé à la main ne bouge pas.
export function completer(allures, test) {
  if (!Object.keys(allures).length || Object.keys(ZONES).every((z) => allures[z])) return allures;
  const base = test ? alluresDepuis(test.m, test.s) : allures.A5 ? alluresDepuis(5000, allures.A5 * 5) : {}, o = {};
  for (const z of Object.keys(ZONES)) if (allures[z] || base[z]) o[z] = allures[z] || base[z]; return o;
}
// Une séance passée garde les allures du jour où elle a été courue ; recopiée, elle suit de nouveau la VMA.
export const geler = (blocs, allures) => blocs.map((b) => ({ ...b, etapes: b.etapes.map((e) => { const f = e.cible?.genre === 'zone' && !e.cible.min && fourchette(e.cible, allures); return f ? { ...e, cible: { ...e.cible, min: Math.round(f[0]), max: Math.round(f[1]) } } : e; }) }));
export const degeler = (blocs) => blocs.map((b) => ({ ...b, etapes: b.etapes.map((e) => (e.cible?.genre === 'zone' ? { ...e, cible: { genre: 'zone', zone: e.cible.zone } } : e)) }));

// Séances données à quelqu'un d'autre : les zones suivent déjà sa VMA ; une allure écrite en chiffres garde le même pourcentage de VMA. Sans sa VMA : null.
export function pourUnAutre(blocs, de, a) {
  const z = ['V', 'T', 'A10', 'A5'].find((k) => +de?.[k] && +a?.[k]); if (!z) return null; const r = a[z] / de[z], x = (v) => Math.round(v * r);
  return degeler(blocs).map((b) => ({ ...b, etapes: b.etapes.map((e) => (e.cible?.genre === 'allure' ? { ...e, cible: { ...e.cible, min: x(e.cible.min), ...(e.cible.max ? { max: x(e.cible.max) } : {}) } } : e)) }));
}
// Fourchette [rapide, lent] en s/km d'une cible, ou null sans allure.
export function fourchette(cible, allures) {
  if (cible?.genre === 'allure') return [cible.min, cible.max ?? cible.min];
  if (cible?.genre !== 'zone') return null;
  if (cible.min) return [cible.min, cible.max];
  const a = allures?.[cible.zone]; if (!a) return null;
  return Array.isArray(a) ? a : [a - MARGE.vite, a + MARGE.lent];
}
const LENTE = 330;   // sans allure connue (échauffement, récupération) : 5:30/km, seulement pour estimer la durée et la distance
const rythme = (e, allures) => { const f = fourchette(e.cible, allures) || (allures?.E && [allures.E[0], allures.E[1]]); return f ? (f[0] + f[1]) / 2 : LENTE; };
// Séries de répétitions : un bloc { fois: 10, series: 2, pause: 180 } vaut « 10 fois, 3 min de pause, 10 fois ». Déplié ici pour les calculs et la montre, qui ne connaît pas deux niveaux.
const blocPause = (s) => ({ nom: 'Pause', fois: 1, etapes: [temps(s, fc(1))] });
export const deplier = (blocs) => blocs.flatMap(({ series = 1, pause = 0, ...b }) => Array.from({ length: series }, (_, i) => [...(i && pause ? [blocPause(pause)] : []), b]).flat());
// L'inverse : les séances écrites avant ce réglage, bloc recopié avec une pause entre les deux, redeviennent des séries.
export function replier(blocs) {
  const o = [], cle = (b) => JSON.stringify([b.nom, b.fois, b.etapes]), pause = (b) => (b && b.nom === 'Pause' && b.etapes.length === 1 && cle(b) === cle(blocPause(b.etapes[0].valeur)) ? b.etapes[0].valeur : 0);
  for (let i = 0; i < blocs.length; i++) {
    const b = blocs[i], p = pause(blocs[i + 1]); let n = 1; if (!b.series && p && !pause(b)) while (n < 10 && pause(blocs[i + 2 * n - 1]) === p && blocs[i + 2 * n] && !blocs[i + 2 * n].series && cle(blocs[i + 2 * n]) === cle(b)) n++;
    o.push(n > 1 ? { ...b, series: n, pause: p } : b); i += 2 * (n - 1);
  }
  return o;
}
// « 2 séries de 10 », « 10 fois » ou rien.
export const foisTexte = (b) => (b.series > 1 ? (b.fois > 1 ? `${b.series} séries de ${b.fois}` : `${b.series} fois`) : b.fois > 1 ? `${b.fois} fois` : '');
export const pauseTexte = (b) => (b.series > 1 && b.pause ? `${mesureTexte({ mesure: 'temps', valeur: b.pause })} entre les séries` : '');
export function total(seance, allures) {
  let s = 0, m = 0;
  for (const b of deplier(seance.blocs)) for (const e of b.etapes) { const r = rythme(e, allures), n = b.fois || 1; if (e.mesure === 'distance') { m += n * e.valeur; s += n * e.valeur * r / 1000; } else { s += n * e.valeur; m += n * e.valeur * 1000 / r; } }
  return { s: Math.round(s), m: Math.round(m) };
}
export const distanceTexte = (m) => m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(m)} m`;
export const mesureTexte = (e) => e.mesure === 'distance' ? `${e.valeur} m` : e.valeur % 60 ? (e.valeur < 60 ? `${e.valeur} s` : `${Math.floor(e.valeur / 60)} min ${deux(e.valeur % 60)}`) : `${e.valeur / 60} min`;
export function cibleTexte(cible, allures) {
  const f = fourchette(cible, allures), nom = cible?.genre === 'zone' ? ZONES[cible.zone].nom : '';
  if (f) return `${nom ? nom + ' · ' : ''}${f[0] === f[1] ? allureTexte(f[0]) : `${allureTexte(f[0])} à ${allureTexte(f[1])}`}/km`;
  if (cible?.genre === 'zone') return `${nom} (allure à renseigner)`;
  return cible?.genre === 'fc' ? `Cardio zone ${cible.zone}` : cible?.genre === 'effort' ? `Effort ${cible.niveau}/10` : 'Libre';
}
// Temps à lire sur sa montre pour une répétition courte : « 1:16 à 1:19 ». Vide au-delà de 1000 m ou sans allure.
export function repereTexte(e, allures) { const f = e.mesure === 'distance' && e.valeur <= 1000 && fourchette(e.cible, allures); if (!f) return ''; const [a, b] = f.map((x) => { const s = (x * e.valeur) / 1000; return s < 60 ? `${Math.round(s)} s` : allureTexte(s); }); return a === b ? a : `${a} à ${b}`; }

// L'essentiel d'une séance en une ligne : { gros: '4 × 2000 m', allure: '3:38 à 3:45/km', recup: '2 min', tour: '1:16 à 1:19' }.
const vise = (e) => ['zone', 'allure', 'effort'].includes(e.cible?.genre);
export function essentiel(s, allures) {
  const duree = (b) => total({ blocs: [{ ...b, etapes: b.etapes.filter(vise) }] }, allures).s, cle = (b) => JSON.stringify([b.fois, b.etapes]), l = deplier(s.blocs).filter((b) => b.etapes.some(vise));
  if (!l.length) return { gros: distanceTexte(total(s, allures).m), allure: '', recup: '' };
  const b = l.reduce((x, y) => (duree(y) > duree(x) ? y : x)), actives = b.etapes.filter((e) => vise(e) && !(b.etapes.length > 1 && e.cible.zone === 'E')), e = actives[0] || b.etapes.find(vise), autre = b.etapes.find((x, i) => i > b.etapes.indexOf(e) && (!vise(x) || (x !== e && x.cible.zone === 'E'))), n = l.filter((x) => cle(x) === cle(b)).length, f = fourchette(e.cible, allures);
  // Pyramide ou échelle : « 1-2-3-2-1 min ». Sinon une seule mesure.
  // Accélération en continu, ou fartlek de plusieurs formats : le temps total de travail parle mieux.
  const long = actives.length > 1 && b.fois === 1 && !autre && actives.every((x) => x.mesure === 'temps') ? actives.reduce((t, x) => t + x.valeur, 0) : e.cible.genre === 'effort' && new Set(l.map(cle)).size > 2 ? l.reduce((t, x) => t + total({ blocs: [x] }, allures).s, 0) : 0;
  const suite = !long && actives.length > 1 && new Set(actives.map((x) => x.mesure)).size === 1 && (e.mesure === 'distance' ? ['m', 1] : actives.every((x) => x.valeur % 60 === 0) ? ['min', 60] : ['s', 1]);
  const mesure = suite ? `${actives.map((x) => x.valeur / suite[1]).join('-')} ${suite[0]}` : e.mesure === 'distance' && e.valeur >= 5000 ? `${e.valeur / 1000} km`.replace('.', ',') : mesureTexte(e);
  const meme = actives.every((x) => JSON.stringify(x.cible) === JSON.stringify(e.cible)), bornes = !meme && actives.map((x) => fourchette(x.cible, allures)), dit = (g) => (g[0] === g[1] ? allureTexte(g[0]) : `${allureTexte(g[0])} à ${allureTexte(g[1])}`);
  const allure = !meme ? (bornes.every(Boolean) ? `${dit([Math.min(...bornes.map((x) => x[0])), Math.max(...bornes.map((x) => x[1]))])}/km` : '') : f ? `${dit(f)}/km` : e.cible.genre === 'effort' ? `effort ${e.cible.niveau} sur 10` : '';
  if (long) return { gros: `${Math.round(long / 60)} min`, allure, recup: '' };
  const court = !suite && b.fois > 1 && b.etapes.length === 2 && autre && b.etapes.every((x) => x.mesure === 'temps' && x.valeur < 60) && `${e.valeur}/${autre.valeur}`;   // « 30/30 »
  return { gros: `${n > 1 ? n + ' × ' : ''}${b.fois > 1 ? b.fois + ' × ' : ''}${court || mesure}`, allure, recup: autre && (b.fois > 1 || suite) ? mesureTexte(autre) : '', tour: (!suite && b.fois > 1 && repereTexte(e, allures)) || undefined, entre: pauseTexte(s.blocs.find((x) => x.series > 1 && cle(x) === cle(b)) || {}) || undefined };
}
// Le nom affiché dit ce qu'il y a à faire : { nom: '8 × 400 m', genre: 'Rythme' }. Calculé à l'affichage : le titre enregistré ne change pas (il sert à reconnaître tests et courses).
const MESURE = String.raw`\d+(?:[-/ ]+\d+)*\s*(?:km|min|m|s)`, FINALE = new RegExp(String.raw`[\s:·,/]*(?<![\d-])${MESURE}$`, 'i');
const genreDe = (titre) => { if (/^allure\b/i.test(titre)) return titre; let t = titre.trim(), a; do { a = t; t = t.replace(FINALE, '').trim(); } while (t !== a); t = t.replace(/\s+\d+(-\d+)+$/, ''); return /^\d+ km$/.test(titre.split(':')[0].trim()) ? `Allure ${titre.split(':')[0].trim()}` : t; };
export function nommer(s, allures) {
  const titre = s.titre || 'Séance'; if (s.sport !== 'course' || /^(test\b|course\b.)/i.test(titre) || /\d\s*[x×]\s*\d/i.test(titre)) return { nom: titre, genre: '' };
  const vifs = s.blocs.filter((b) => b.etapes.some((e) => vise(e) && e.cible.zone !== 'E')), longue = /^(?:sortie )?longue\b[\s,:]*/i, e = essentiel(s, allures);
  if (longue.test(titre) || /^footing\b/i.test(titre) || !vifs.length) {   // facile ou longue : la durée (ou la distance) totale
    if (/\d\s*(km|min|h|m)\b/i.test(titre)) return { nom: titre, genre: '' };
    const l = s.blocs.flatMap((b) => b.etapes), t = total(s, allures), combien = l.every((x) => x.mesure === 'distance') ? distanceTexte(t.m).replace(',0 km', ' km') : dureeTexte(t.s), facile = l.every((x) => x.cible?.zone === 'E');
    if (longue.test(titre)) { const reste = titre.replace(longue, ''); return { nom: `Sortie longue ${combien}`, genre: reste && reste[0].toUpperCase() + reste.slice(1) }; }
    return /^footing\b/i.test(titre) || !facile ? { nom: `${titre} ${combien}`, genre: '' } : { nom: `Footing ${combien}`, genre: titre };
  }
  // Un ou deux morceaux distincts (« 6 × 45 s en côte + 2 × 5 min ») ; au-delà, l'essentiel. Un petit bloc d'éveil n'entre pas dans le nom.
  const groupes = new Map(); for (const b of vifs) { const k = JSON.stringify([b.fois, b.etapes]); groupes.set(k, [...(groupes.get(k) || []), b]); }
  const duree = (g) => total({ blocs: g }, allures).s, tous = [...groupes.values()], max = Math.max(...tous.map(duree)), gros = tous.filter((g) => duree(g) >= max / 4);
  const dit = (g) => essentiel({ blocs: g }, allures).gros + (/^côtes?\b/i.test(g[0].nom) ? ' en côte' : ''), nom = gros.length <= 2 ? gros.map(dit).join(' + ') : e.gros;
  if (/×|\d-\d/.test(nom)) return { nom, genre: genreDe(titre).replace(/^course$/i, '') };
  return { nom: titre.includes(nom) ? titre : `${genreDe(titre) || 'Course'} ${nom}`, genre: '' };
}
export const nomSeance = (s, allures) => nommer(s, allures).nom;
export const nomComplet = (s, allures) => { const { nom, genre } = nommer(s, allures); return genre ? `${nom} · ${genre}` : nom; };   // hors de l'appli : montre, agenda du téléphone, IA
// Profil de la séance, étape par étape : { s: durée, force: 0 à 1, par rapport à la VMA de l'athlète }, pour le petit graphique.
export function profil(s, allures) {
  const vma = allures?.V || (allures?.A5 ? allures.A5 * 0.92 : 195);
  return deplier(s.blocs).flatMap((b) => Array.from({ length: b.fois || 1 }, () => b.etapes.map((e) => { const f = fourchette(e.cible, allures), r = rythme(e, allures); return { s: e.mesure === 'temps' ? e.valeur : (e.valeur * r) / 1000, force: f ? Math.min(e.cible.zone === 'E' ? 0.38 : 1, Math.max(0.3, 1 - 1.1 * ((f[0] + f[1]) / 2 / vma - 1))) : e.cible?.genre === 'zone' ? (e.cible.zone === 'E' ? 0.35 : 0.7 + 0.035 * Object.keys(ZONES).indexOf(e.cible.zone)) : e.cible?.genre === 'effort' ? e.cible.niveau / 10 : e.cible?.genre === 'fc' && e.cible.zone === 1 ? 0.14 : 0.28 }; }))).flat();
}

// ---------- Texte Intervals.icu ----------
// « m » = minutes et « mtr » = mètres ; le nombre de répétitions est sur le titre du bloc ; « Press lap » attend un appui.
// Une consigne se met avant la durée ; un effort y est écrit en lettres, car un chiffre serait lu comme une durée ou une intensité.
const CHIFFRES = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'];
function etapeIntervals(e, allures) {
  const v = e.mesure === 'distance' ? `${e.valeur}mtr` : e.valeur % 60 ? `${e.valeur}s` : `${e.valeur / 60}m`, f = fourchette(e.cible, allures);
  if (e.cible?.genre === 'zone' && !f) throw new Error(`Allure « ${ZONES[e.cible.zone].nom} » manquante pour cet athlète.`);
  const c = f ? ` ${f[0] === f[1] ? allureTexte(f[0]) : `${allureTexte(f[0])}-${allureTexte(f[1])}`}/km Pace` : e.cible?.genre === 'fc' ? ` Z${e.cible.zone} HR` : '';
  return `- ${e.cible?.genre === 'effort' ? `Effort ${CHIFFRES[e.cible.niveau]} sur dix ` : ''}${v}${c}${e.lap ? ' Press lap' : ''}`;
}
const titreBloc = (n) => (n || 'Bloc').replace(/\d+\s*[x×]\s*/gi, '').replace(/[\r\n]+/g, ' ').replace(/^[\s\-–—]+/, '').trim() || 'Bloc';   // un « 3x » dans le nom serait lu comme des répétitions
export const texteIntervals = (seance, allures) => deplier(seance.blocs).map((b) => [`${titreBloc(b.nom)} ${b.fois || 1}x`, ...b.etapes.map((e) => etapeIntervals(e, allures))].join('\n')).join('\n\n');

// ---------- Écrire une étape ----------
export const zone = (z) => ({ genre: 'zone', zone: z }), fc = (z) => ({ genre: 'fc', zone: z }), effort = (n) => ({ genre: 'effort', niveau: n });
export const temps = (s, cible = { genre: 'libre' }, lap = false) => ({ mesure: 'temps', valeur: s, cible, lap });
export const metres = (m, cible = { genre: 'libre' }, lap = false) => ({ mesure: 'distance', valeur: m, cible, lap });
